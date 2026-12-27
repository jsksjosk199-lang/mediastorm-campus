// An approaching tree has anchored trunks and leaf cards. A view down
// through those cards needs the horizontal spread of the branches as well.
// All lobes below share the original tree roots and the game's sun.
import { T, random } from './kit.js'
import { airShader } from './atmosphere.js'
import { occlusion } from './dayprint.js'
import { crownPlan } from './branch-plan.js'

// A tile of correlated bands. Filtering the noise in a mip chain keeps the
// lobes from glittering when viewed as small patches on a phone.
function variation() {
  const side = 256,
    r = random(89479321)
  const data = new Uint8Array(side * side * 4)
  const layer = (n) => {
    const a = Float32Array.from({ length: n * n }, () => r())
    return (x, y) => {
      x *= n / side
      y *= n / side
      const i = Math.floor(x),
        j = Math.floor(y),
        fx = x - i,
        fy = y - j
      const p = j * n + i,
        right = j * n + ((i + 1) % n),
        bottom = ((j + 1) % n) * n
      const u = fx * fx * (3 - 2 * fx),
        v = fy * fy * (3 - 2 * fy)
      return (
        (1 - v) * (a[p] * (1 - u) + a[right] * u) +
        v * (a[bottom + i] * (1 - u) + a[bottom + ((i + 1) % n)] * u)
      )
    }
  }
  const a = layer(7),
    b = layer(16),
    c = layer(37),
    d = layer(75),
    e = layer(139)
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      const k = 4 * (x + y * side)
      data[k] = 255 * (a(x, y) * 0.38 + b(x, y) * 0.334 + c(x, y) * 0.286)
      data[k + 1] = 255 * (0.461 * c(x, y) + 0.37 * d(x, y) + 0.169 * e(x, y))
      data[k + 2] = 255 * (0.565 * e(x, y) + 0.435 * r())
      data[k + 3] = 255 * r()
    }
  const t = new T.DataTexture(data, side, side, T.RGBAFormat)
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  t.wrapT = t.wrapS = T.RepeatWrapping
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}

const VS = `
attribute vec3 crownMid;
attribute vec3 crownSize;
attribute vec4 pigment;
uniform float weatherTime;
uniform float storm;
varying vec3 vP;
varying vec3 vN;
varying vec4 hue;
varying float top;
void main(){
 vec3 v=position;
 float key=pigment.w;
 float shape=1.09+.088*sin(dot(v,vec3(6.,5.,-8.))+key)
                + .049*cos(dot(v,vec3(-9.,7.,3.))+key*3.17);
 v*=shape;
 vec3 p=crownMid+v*crownSize;
 #ifndef PAPER
 float wind=.012*sin(.843*weatherTime+key)+.003*sin(weatherTime*1.49+key*1.55);
 p.xz+=vec2(1.,-.53)*wind*(.45+storm)*crownSize.x*(.945+.83*v.y);
 #endif
 vP=p;
 vN=normalize(v/crownSize);
 hue=pigment;
 top=clamp(.44+.52*v.y,0.,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

const FS =
  airShader +
  occlusion +
  `
varying vec3 vP;
varying vec3 vN;
varying vec4 hue;
varying float top;
uniform sampler2D bands;
void main(){
 vec3 n=normalize(vN), ray=vP-cameraPosition;
 vec3 dir=normalize(ray);
 // Sample on two inclined planes so the sides and the cap retain detail.
 vec2 q=vP.xz+vec2(vP.y*.352,-vP.y*.587);
 vec4 nois=texture2D(bands,q*.126,-.39);
 vec4 fine=texture2D(bands,(vP.zy+vP.x*vec2(.528,.707))*.206,-.63);
 float grain=nois.r*.226+nois.g*.36+fine.g*.278+fine.b*.136;
 float edge=clamp(dot(-dir,n),0.,1.);
 // A sparse screen mask at the eaves made dots float between distant leaves.
 // Bring out connected patches of each crown in world space as the drone rises.
 float amount=smoothstep(11.25,36.,cameraPosition.y);
 float density=.67*nois.r+.19*nois.g+.14*fine.r;
 if(density < (1.-amount)*1.06 || edge+2.655*(grain-.50)+.91*(fine.a-.50)<.326)discard;
 float night=step(1.5,weatherDay);
 vec3 direct=weatherDay<.5?vec3(.982,.938,.761):weatherDay<1.5?vec3(1.452,.541,.176):vec3(.064,.089,.184);
 vec3 sky=weatherDay<.5?vec3(.621,.746,.882):weatherDay<1.5?vec3(.271,.342,.456):vec3(.055,.117,.24)+vec3(.33,.54,.93)*flash;
 float exposure=keyVisibility(vP+.18*n,n);
 vec3 leafN=normalize(n+vec3(nois.gb,fine.g)*2.7-vec3(1.35)+vec3(0.,.232,0.));
 float sun=clamp(.23+.76*dot(leafN,weatherSun),0.,1.);
 float occlusion=(.304+.796*top)*(.43+.57*exposure);
 float tone=clamp(1.+3.15*(grain-.5)+1.73*(nois.b-.5)+1.21*(nois.a-.5),.16,2.11);
 vec3 c=hue.rgb*tone*occlusion*(sky*(.401+.665*top)+direct*sun*(.157+1.215*exposure));
 c+=vec3(.109,.136,.044)*pow(max(0.,dot(dir,weatherSun)),4.)*top*(1.-night);
 c+=lampPower*vec3(.016,.022,.009)*(1.-top);
 c=mix(c,airTo(c,ray),.66);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`

function groundShade(U, bands, trees) {
  const g = new T.InstancedBufferGeometry(),
    source = new T.PlaneGeometry(2, 2)
  g.setIndex(source.getIndex())
  g.setAttribute('position', source.getAttribute('position'))
  const floor = trees.filter((t) => t.x >= -96 && t.x <= 66 && t.z >= -65 && t.z <= 64)
  const fields = floor.flatMap((t) => [t.x, 0.072, t.z, t.h, t.radius, t.spread])
  const controls = new T.InstancedInterleavedBuffer(new Float32Array(fields), 6)
  g.setAttribute('trunk', new T.InterleavedBufferAttribute(controls, 3, 0))
  g.setAttribute('sizes', new T.InterleavedBufferAttribute(controls, 3, 3))
  g.instanceCount = floor.length
  const m = new T.ShaderMaterial({
    uniforms: { weatherSun: U.weatherSun, weatherDay: U.weatherDay, bands: { value: bands } },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `
   uniform vec3 weatherSun;
   attribute vec3 trunk;
   attribute vec3 sizes;
   varying vec2 q;
   varying vec2 drift;
   varying vec2 m;
   void main(){
    drift=-weatherSun.xz*.29;
    m=position.xy*1.43;
    vec3 p=trunk;
    p.xz+=(m+drift)*sizes.yz;
    q=p.xz;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
    fragmentShader: `
    uniform float weatherDay;
    uniform sampler2D bands;
    varying vec2 q;
    varying vec2 drift;
    varying vec2 m;
    void main() {
      float height=smoothstep(13.,31.,cameraPosition.y);
      vec3 leaf=texture2D(bands,q*.137).rgb;
      float d=length(m-drift*.31);
      float edge=1.-smoothstep(.776,1.16,d+.275*(leaf.r-.5)+.243*(leaf.b-.5));
      float contact=1.-smoothstep(.1,1.31,length(m+drift));
      float strength=height*(weatherDay>1.5?.35:1.)*(edge*(.364+.145*leaf.g)+.332*contact);
      if(strength<.009)discard;
      gl_FragColor=vec4(.081,.101,.107,strength);
    }`,
  })
  m.forceSinglePass = true
  const o = new T.Mesh(g, m)
  o.frustumCulled = false
  o.renderOrder = -5
  o.name = '俯瞰 · 斑驳树荫'
  o.visible = false
  return o
}

export function treeTops(parent, U, sites) {
  const { pieces, trees } = crownPlan(sites)
  const source = new T.OctahedronGeometry(1, 1)
  const shell = new T.InstancedBufferGeometry()
  shell.setAttribute('position', source.getAttribute('position'))
  const packed = new T.InstancedInterleavedBuffer(new Float32Array(pieces.flat()), 10)
  for (const [name, n, first] of [
    ['crownMid', 3, 0],
    ['crownSize', 3, 3],
    ['pigment', 4, 6],
  ]) {
    shell.setAttribute(name, new T.InterleavedBufferAttribute(packed, n, first))
  }
  shell.instanceCount = pieces.length
  const material = new T.ShaderMaterial({
    uniforms: { ...U, bands: { value: variation() } },
    vertexShader: VS,
    fragmentShader: FS,
  })
  const canopy = new T.Mesh(shell, material)
  canopy.name = '俯瞰 · 河岸树冠'
  canopy.frustumCulled = false
  canopy.renderOrder = 16
  canopy.visible = false
  const shade = groundShade(U, material.uniforms.bands.value, trees)
  parent.add(canopy, shade)
  const shadow = new T.Mesh(
    shell,
    new T.ShaderMaterial({
      vertexShader: VS,
      defines: { PAPER: 1 },
      colorWrite: false,
      fragmentShader: `void main(){gl_FragColor=vec4(1.);}`,
    }),
  )
  shadow.frustumCulled = false
  return { canopy, shadow, shade, count: trees.length, clusters: pieces.length }
}
