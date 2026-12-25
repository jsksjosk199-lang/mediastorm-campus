// Each droplet has an arrival time. Two sweeps through an arbitrary point
// of the fan are solved analytically, with angles shared by the blade mesh.
// Store normals and height in the glass' own coordinates, not in phone or
// monitor pixels. Head motion, screen aspect and cropping can't move rain.
import { T, clamp } from './kit.js'
import { ribbons } from './downpour.js'
import { lid } from './coachwork.js'
import { sweepCage, arms, ratio, lift, duty } from './wiper.js'

const fall = `
 attribute vec4 dice;
 uniform float phase, flow, clockSec, strength, cycle, shake;
 uniform vec4 pivots[2];
 uniform vec2 reach[2];
 varying vec4 info;
 const float duty=${duty};
 float cleared(vec2 position2,vec4 wiper,vec2 span){
   vec2 q=position2-wiper.xy;
   float dist=length(q);
   float angle=(atan(q.y,q.x)-wiper.z)/wiper.w;
   if(angle<0.||angle>1.||dist<span.x||dist>span.y)return 8.;
   float touch=acos(clamp(1.-2.*angle,-1.,1.))*duty/6.283185;
   float outStroke=fract(phase-touch);
   float inStroke=fract(phase+touch-duty);
   return min(outStroke,inStroke)*cycle;
 }
 void main(){
   float h=fract(dice.w*2346.418);
   float big=dice.z*dice.z;
   float interval=mix(1.83,.563,big);
   float age=fract(clockSec/interval+dice.w)*interval;
   float born=floor(clockSec/interval+dice.w);
   vec2 p=fract(dice.xy+born*vec2(.182,.7331));
   p=(p-vec2(.5,0.))*vec2(1.72,1.15);
   float slide=smoothstep(.35,.94,h)*(.028+.114*flow)*big;
   p.y+=age*slide*mix(-.676,1.,flow);
   p.x+=age*slide*(1.1*p.x+shake+.13*sin(72.*dice.x+17.13*age));
   float t=min(cleared(p,pivots[0],reach[0]),cleared(p,pivots[1],reach[1]));
   float fade=1.-smoothstep(interval*.822,interval,age);
   fade*=smoothstep(.0,.031,age);
   if(t<age||strength<.001){gl_Position=vec4(0.,0.,2.,1.);return;}
   float radius=(.00166+.00586*big*big)*(.87+.18*h)*(.708+.292*fade);
   float pull=slide*(2.46+age*6.15);
   vec2 bead=position.xy*radius*vec2(1.,1.+pull);
   gl_Position=vec4((p+bead)*vec2(2./1.72,2./1.15)-vec2(0.,1.),.0,1.);
   info=vec4(position.xy,strength*fade*(.61+.39*h),big);
 }
`
const shape = `
 varying vec4 info;
 void main(){
   vec2 p=info.xy;
   p.x*=.981+.088*p.y;
   float r=dot(p,p);
   float shell=(1.-smoothstep(.48,1.,r))*info.z;
   float h=sqrt(max(0.,1.-r));
   gl_FragColor=vec4(.5+.5*p, (.41+.59*info.w)*h,shell);
 }
`

const vertex = `
 varying vec2 onGlass;
 varying vec3 axisR, axisH;
 void main(){
   onGlass=vec2(.5+position.x/1.72,(position.z+1.096)*${ratio}/1.15);
   axisR=mat3(modelViewMatrix)*vec3(1.,0.,0.);
   axisH=mat3(modelViewMatrix)*vec3(0.,.53,.848);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }
`
const light = `
 varying vec2 onGlass;
 varying vec3 axisR,axisH;
 uniform sampler2D original,beads,front;
 uniform vec2 size;
 uniform bool useDepth;
 void main(){
    vec4 drop=texture2D(beads,onGlass);
    if(drop.a<.017)discard;
    vec2 p=gl_FragCoord.xy/size;
    if(useDepth&&texture2D(front,p).x+.00008<gl_FragCoord.z) discard;
    vec3 field=drop.rgb/max(.001,drop.a);
    vec2 v=field.xy*2.-1.;
    vec2 n=axisR.xy*v.x+axisH.xy*v.y;
    float r=clamp(length(v),0.,1.);
    // A convex bead acts as a small positive lens. Integrate a few rays
    // so a distant line light produces a soft crescent, not a white dot.
    vec2 k=vec2(size.y/size.x,1.);
    vec2 shift=k*(n*.046+vec2(.0,-.017))*field.z;
    vec2 pt=p-shift;
    vec3 c=texture2D(original,pt).rgb*.474;
    c+=texture2D(original,pt+vec2(.003,-.004)*k).rgb*.263;
    c+=texture2D(original,pt+vec2(-.004,.003)*k).rgb*.263;
    vec3 top=texture2D(original,p+vec2(.0,.047)).rgb;
    vec3 sky=texture2D(original,p+vec2(.0,-.089)).rgb;
    float spec=exp(-43.*dot(v-vec2(-.214,.41),v-vec2(-.214,.41)));
    float rim=smoothstep(.37,.79,r);
    float glow=max(.0,-v.y)*(.57+.43*rim);
    c*=1.-.57*rim;
    c+=spec*(.141+.674*top)+(.057+.381*sky.gbr)*glow;
    c+=vec3(.031,.056,.064)*(1.-rim)*field.z;
    float opacity=.867*drop.a;
    gl_FragColor=vec4(c,opacity);
 }
`

function curvedGlass() {
  const geom = new T.PlaneGeometry(1, 1, 26, 18)
  const pos = geom.attributes.position
  for (let y = 0; y <= 18; y++)
    for (let x = 0; x <= 26; x++) {
      const t = x / 13 - 1,
        z = -1.096 + (0.93 * y) / 18
      const p = lid(z, 0.982 * Math.abs(t), Math.sign(t) || 1)
      pos.setXYZ(y * 27 + x, p.x, p.y, p.z)
    }
  pos.needsUpdate = true
  return geom
}
export function beadfield(suspension, material, g) {
  const arms3d = sweepCage(suspension, material)
  const r = g.renderer
  const field = new T.WebGLRenderTarget(1152, 768, { depthBuffer: false })
  const geom = ribbons(18824, 28894177)
  const cycle = 1.736
  const size = new T.Vector2()
  const sprayer = {
    pivots: { value: arms.map((a) => new T.Vector4(a.x, a.y, a.angle, a.sweep)) },
    reach: { value: arms.map((a) => new T.Vector2(a.lo, a.hi)) },
    phase: { value: 0 },
    cycle: { value: cycle },
    clockSec: { value: 0 },
    strength: { value: 0 },
    flow: { value: 0 },
    shake: { value: 0 },
  }
  const bed = new T.Mesh(
    geom,
    new T.ShaderMaterial({
      uniforms: sprayer,
      vertexShader: fall,
      fragmentShader: shape,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      transparent: true,
    }),
  )
  bed.frustumCulled = false
  const card = new T.Camera()
  const coat = {
    original: { value: null },
    front: { value: null },
    beads: { value: field.texture },
    size: { value: size },
    useDepth: { value: false },
  }
  const layer = new T.Mesh(
    curvedGlass(),
    new T.ShaderMaterial({
      uniforms: coat,
      vertexShader: vertex,
      fragmentShader: light,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
      side: T.DoubleSide,
      forceSinglePass: true,
    }),
  )
  layer.frustumCulled = false
  layer.matrixAutoUpdate = false
  const colour = new T.Color()
  let oldTime = -1,
    active = false,
    wet = 0,
    last = null,
    elapsed = 0
  function update(h, requested, day, time, quality, reduced) {
    const wetRide = day === 2 && !!h
    const moving = wetRide && h.route.tunnel(h.s, 1.87) < 1
    const dt = oldTime < 0 ? 0 : clamp(time - oldTime, 0, 0.243)
    const jumped = last !== h
    if (jumped) {
      last = h
      wet = moving ? 1 : 0
      elapsed = 0
    }
    oldTime = time
    if (moving) {
      elapsed += dt
      wet = clamp(wet + dt * 2.56, 0, 1)
    } else {
      if (elapsed % cycle < cycle * duty) elapsed += dt
      wet = clamp(wet - dt * 1.451, 0, 1)
    }
    if (!wetRide || reduced) {
      elapsed = 0
      wet = 0
    }
    const phase = (elapsed % cycle) / cycle
    arms3d.set(lift(phase))
    active = !!requested && wet > 0.001
    if (!active) return
    sprayer.phase.value = phase
    sprayer.clockSec.value = time
    sprayer.strength.value = wet
    sprayer.flow.value = clamp(Math.abs(h.speed) * 0.051, 0, 1)
    sprayer.shake.value = clamp(h.yawRate, -0.675, 0.675)
    geom.instanceCount = [5756, 13006, 18824][quality]
    const alpha = r.getClearAlpha()
    r.getClearColor(colour)
    const target = r.getRenderTarget(),
      shadow = r.shadowMap.enabled
    try {
      r.shadowMap.enabled = false
      r.setClearColor(0, 0)
      r.setRenderTarget(field)
      r.render(bed, card)
    } finally {
      r.setRenderTarget(target)
      r.setClearColor(colour, alpha)
      r.shadowMap.enabled = shadow
    }
  }
  function display(depth) {
    if (!active) return
    const { x: w, y: h } = r.getDrawingBufferSize(size)
    if (w < 2 || h < 2 || r.getRenderTarget()) return
    let src = coat.original.value
    if (!src || src.image.width !== w || src.image.height !== h) {
      src?.dispose()
      src = coat.original.value = new T.FramebufferTexture(w, h)
      src.minFilter = src.magFilter = T.LinearFilter
    }
    r.copyFramebufferToTexture(src)
    coat.front.value = depth || null
    coat.useDepth.value = !!depth
    layer.material.depthTest = !depth
    layer.matrix.copy(suspension.matrixWorld)
    layer.matrixWorldNeedsUpdate = true
    const auto = r.autoClear,
      shadow = r.shadowMap.enabled
    try {
      r.autoClear = false
      r.shadowMap.enabled = false
      r.render(layer, g.camera)
    } finally {
      r.autoClear = auto
      r.shadowMap.enabled = shadow
    }
  }
  function release() {
    active = false
    wet = elapsed = 0
    last = null
    coat.original.value?.dispose()
    coat.original.value = null
    arms3d.set(0)
  }
  function warm() {
    const target = r.getRenderTarget(),
      shadow = r.shadowMap.enabled
    try {
      r.shadowMap.enabled = false
      r.setRenderTarget(field)
      r.compile(bed, card, new T.Scene())
      r.setRenderTarget(null)
      r.compile(layer, g.camera, new T.Scene())
    } finally {
      r.shadowMap.enabled = shadow
      r.setRenderTarget(target)
    }
  }
  return {
    arms3d,
    field,
    display,
    update,
    sprayer,
    release,
    warm,
    get enabled() {
      return active
    },
  }
}
