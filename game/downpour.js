// Rain is simulated in metres, never stuck to the image. Wrap two volumes
// around the lens in world space. The shutter follows relative motion, while
// headlights, bridge poles and open sky contribute separately to each drop.
import { T, V, random } from './kit.js'
import { buildings } from './data.js'
import { frame } from './traceway.js'

export function ribbons(count, seed) {
  const draw = random(seed)
  const shape = new T.InstancedBufferGeometry()
  shape.setIndex([0, 1, 2, 0, 2, 3])
  shape.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  const data = Float32Array.from({ length: count * 4 }, () => draw())
  shape.setAttribute('dice', new T.InstancedBufferAttribute(data, 4))
  shape.instanceCount = count
  return shape
}

export function vapour(parent, geo, uniforms, vertexShader, fragmentShader, name, order) {
  const mat = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader,
    fragmentShader,
  })
  const obj = new T.Mesh(geo, mat)
  obj.name = name
  obj.frustumCulled = false
  obj.visible = false
  obj.renderOrder = order
  parent.add(obj)
  return obj
}
const streams = `
 attribute vec4 dice;
 uniform float weatherTime;
 uniform float postStep;
 uniform float flash;
 uniform vec4 sheet;
 uniform vec3 travel, roadF, roadR, roadY, origin;
 uniform vec4 span;
 uniform vec4 lamp;
 uniform vec4 shelter[${buildings.length}];
 uniform vec2 tube;
 uniform vec3 cab, forwardCar, rightCar;
 uniform float rolling;
 varying vec2 vCoord;
 varying vec4 vLight;
 void main(){
  float w=dice.w;
  vec3 speed=vec3(1.83+.82*dice.y,-6.57-3.23*w,-.863-.56*dice.x);
  // Parallel slabs wrap only behind the spherical falloff.
  vec3 rel=mod(dice.xyz*sheet.x-cameraPosition+speed*weatherTime,sheet.x)-sheet.x*.5;
  vec3 world=rel+cameraPosition;
  float distanceToEye=length(rel);
  float fade=smoothstep(sheet.y,sheet.z,distanceToEye)*(1.-smoothstep(.28*sheet.x,.494*sheet.x,distanceToEye));
  vec3 dc=world-origin;
  float s=dot(dc,roadF)+span.x;
  float side=dot(dc,roadR);
  float h=dot(dc,roadY);
  float rise=abs(side)<10. ? h : world.y;
  vec3 delta=world-cab;
  vec3 local=vec3(dot(delta,rightCar),dot(delta,roadY),dot(delta,forwardCar));
  bool roof=(s>tube.x&&s<tube.y&&abs(side)<11.);
  bool cockpit=rolling>.5&&abs(local.x)<1.01&&abs(local.z)<2.29&&local.y<1.413;
  if(world.y<13.12&&span.w<.5){
    for(int j=0;j<${buildings.length};j++){
      vec4 b=shelter[j];
      if(all(greaterThan(world.xz,b.xy))&&all(lessThan(world.xz,b.zw))) roof=true;
    }
  }
  vec4 v=viewMatrix*vec4(world,1.);
  if(roof||cockpit||rise<.038||v.z>-.23||fade<.001){
    gl_Position=vec4(0.,0.,2.,1.);return;
  }
  // Cold and amber pools are aligned with the real posts on the road.
  float post=mod(s+postStep*.5,postStep)-postStep*.5;
  vec3 gap=vec3(post,abs(side)-7.62,h-8.2);
  float lamplight=1./(1.+.060*dot(gap,gap));
  vec3 eye=rel/distanceToEye;
  float incoming=clamp(dot(eye,-normalize(gap.x*roadF+gap.y*roadR*sign(side)+gap.z*roadY+vec3(.001))),0.,1.);
  float lane=1.-smoothstep(1.1,1.93,abs(local.x)/(1.+.107*max(0.,local.z)));
  float beam=rolling*lane*smoothstep(1.,3.,local.z)*(1.-smoothstep(11.,26.,local.z))*(1.-smoothstep(.23,1.85,abs(local.y-.48)));
  vec3 back=vec3(1.,.047,.002)*rolling*exp(-.84*length(local*vec3(1.,2.,1.)-vec3(0.,1.2,-2.3)));
  vec3 lit=vec3(.128,.193,.299)+flash*vec3(.43,.54,1.);
  lit+=lamp.rgb*lamplight*(.32+1.36*pow(incoming,4.))+vec3(.51,.74,1.)*beam*.839+back*.61;
  // Offset view positions before projection, so the wind and camera
  // velocity also affect the vanishing point from a rear-facing camera.
  vec3 dv=mat3(viewMatrix)*(speed-travel);
  vec2 motion=dv.xy-v.xy*(dv.z/v.z);
  float thick=clamp(.0014+.00103*w+.000886*(-v.z),.001,.0334);
  vec2 tangent=normalize(motion+vec2(.0001));
  float shutter=min(.0093*(.76+.422*w),.102*(-v.z)/max(.01,length(motion)));
  v.xy+=tangent*length(motion)*(.5*position.y*shutter)+vec2(tangent.y,-tangent.x)*position.x*thick;
  gl_Position=projectionMatrix*v;
  float micro=.31+.69*pow(.5+.5*sin(dice.z*583.1+weatherTime*14.41),2.);
  float alpha=(.125+.579*w*w)*fade*(.59+.69*micro)*sheet.w;
  alpha*=1./(1.+.08*distanceToEye);
  vLight=vec4(lit,alpha);
  vCoord=position.xy;
 }
`
const streak = `
 varying vec4 vLight;
 varying vec2 vCoord;
 void main(){
  vec2 p=abs(vCoord);
  float v=(1.-p.x*p.x)*(1.-p.y*p.y)*(.61+.39*smoothstep(-1.,1.,vCoord.y));
  gl_FragColor=vec4(vLight.rgb,vLight.a*v);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`

export function rainfall(parent, U, route, street) {
  const zone = frame()
  const { eastStart, eastEnd, westStart, westEnd, ferry, tunnelIn, tunnelOut } = route.marks
  const uniforms = {
    ...U,
    postStep: { value: street.postStep },
    travel: { value: V() },
    cab: { value: V() },
    forwardCar: { value: V() },
    rightCar: { value: V() },
    rolling: { value: 0 },
    origin: { value: zone.p },
    roadF: { value: zone.f },
    roadR: { value: zone.r },
    roadY: { value: zone.up },
    span: { value: new T.Vector4() },
    lamp: { value: new T.Vector4() },
    shelter: { value: buildings.map((b) => new T.Vector4(b.x0 - 0.2, b.z0 - 0.2, b.x1 + 0.2, b.z1 + 0.2)) },
    tube: { value: new T.Vector2(tunnelIn, tunnelOut) },
  }
  const layers = [
    [[1308, 4832, 7824], new T.Vector4(18, 0.84, 1.73, 0.86)],
    [[0, 7010, 14624], new T.Vector4(56, 4.35, 7.48, 1.046)],
  ].map(([count, range], i) => {
    const geom = ribbons(count[2], 818239 + i)
    return {
      count,
      mesh: vapour(
        parent,
        geom,
        { ...uniforms, sheet: { value: range } },
        streams,
        streak,
        '雨线 · ' + (i ? '远' : '近'),
        i ? 151 : 152,
      ),
    }
  })
  function update(g, near) {
    const night = U.weatherDay.value === 2 && !g.drive?.gala
    const moving = !g.drive?.air && g.mode === 'drive' && g.vehicle?.group.visible
    const h = moving && g.chassis
    const reduced = g.p?.settings?.reduce
    let s = h ? h.s : near.s
    let show = night && (!h || route.tunnel(s, 40) < 1)
    for (const { mesh, count } of layers) {
      const n = count[reduced ? 0 : g.quality]
      mesh.visible = show && n > 0
      mesh.geometry.instanceCount = n
    }
    if (!show) return
    route.sample(s, zone)
    uniforms.span.value.set(s, 0, 0, +!!moving)
    const cold =
      (s > eastStart && s < eastEnd) || (s > ferry && s < tunnelIn) || (s > westStart && s < westEnd)
    if (cold) uniforms.lamp.value.set(0.394, 0.683, 1, 0)
    else uniforms.lamp.value.set(1, 0.55, 0.281, 0)
    uniforms.rolling.value = +!!moving
    const speed = uniforms.travel.value.set(0, 0, 0)
    if (g.drive?.air && !reduced) speed.copy(g.drive.air.velocity)
    if (moving) {
      const m = g.vehicle.group.matrixWorld
      uniforms.cab.value.setFromMatrixPosition(m)
      uniforms.forwardCar.value.setFromMatrixColumn(m, 2).negate()
      uniforms.rightCar.value.setFromMatrixColumn(m, 0)
      if (h) {
        speed.copy(uniforms.forwardCar.value).multiplyScalar(h.speed * Math.cos(h.slip))
        speed.addScaledVector(uniforms.rightCar.value, h.speed * Math.sin(h.slip))
      }
    }
  }
  return { layers, update, uniforms }
}
