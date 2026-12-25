// A tyre lifts a thin jet of water, followed by a much broader spray.
// The wake bends with the track. Fine droplets get dragged back by air
// before settling. Particle age is procedural so a paused frame is stable.
import { T, V, clamp } from './kit.js'
import { ribbons, vapour } from './downpour.js'
import { frame, offset } from './traceway.js'

const size = 7
const spray = `
 attribute vec4 dice;
 uniform float weatherTime;
 uniform mat4 hub[${size}];
 uniform vec4 state[${size}];
 uniform vec4 motion[${size}];
 varying vec4 vLight;
 varying vec3 vCoord;
 void main(){
   int lane=gl_InstanceID%12;
   int i=max(0,lane-5);
   vec4 t=state[i];
   if(t.x<.01){gl_Position=vec4(0.,0.,2.,1.);return;}
   mat4 model=hub[i];
   vec4 a=motion[i];
   float v=abs(a.x);
   float direction=sign(a.x);
   float side=dice.y<.5?-1.:1.;
   float axle=fract(dice.y*2.)<.33?-1.:1.;
   float water=smoothstep(2.,25.,v);
   float age=fract(dice.w+weatherTime*(2.36+1.49*dice.z));
   float smoke=step(dice.z,.053);
   float seconds=age/(2.36+1.49*dice.z);
   float spread=fract(20.653*dice.x);
   float slip=a.z;
   float drag=1.-exp(-7.83*seconds);
   float dz=seconds*v*(.172+.24*dice.z+.41*drag);
   float dx=seconds*(.27+spread*4.11)*water;
   float lift=.645+(1.52+water*1.83)*dice.x*dice.x+smoke*.374;
   float height=.022+.047*dice.z+seconds*(lift-4.906*seconds);
   float lag=min(8.,dz);
   float behind=lag+.19;
   float x=side*(t.y+.18*fract(4.*dice.y)+dx)+behind*slip;
   x+=.5*a.y*lag*lag;
   float z=direction*(t.z*axle+behind);
   vec3 pos=vec3(x,height,z);
   vec4 vPos=viewMatrix*model*vec4(pos,1.);
   if(vPos.z>-.29||height<.024){gl_Position=vec4(0.,0.,2.,1.);return;}
   float farFade=1.-smoothstep(32.,80.,-vPos.z);
   vec2 vel=(mat3(viewMatrix)*mat3(model)*vec3(side*dx,seconds*(lift-9.81*seconds),direction*lag)).xy;
   vec2 tangent=normalize(vel+vec2(.000001));
   float drop=.0011+.0021*spread+.00067*min(10.,-vPos.z);
   float w=mix(drop,.147+.237*dice.x+.428*age,smoke);
   float h=w+mix(.0019+.041*length(vel),.15*age,smoke);
   vPos.xy+=vec2(-tangent.y,tangent.x)*position.x*w+tangent*position.y*h;
   gl_Position=projectionMatrix*vPos;
   float tail=exp(-.802*abs(z-2.14)-1.928*abs(abs(x)-.667));
   float head=exp(-.488*abs(z+2.04)-1.427*abs(abs(x)-.62));
   float bright=.516+.484*fract(17.883*dice.z);
   vec3 lit=(vec3(.119,.217,.365)+vec3(.418,.671,.982)*head+vec3(1.63,.037,.009)*tail*(.744+2.11*t.w))*bright;
   float alpha=smoothstep(.0,.15,age)*(1.-smoothstep(.23,1.,age));
   alpha*=farFade*t.x*(.49+.51*water)*mix(.216,.022,smoke);
   alpha*=1.-smoothstep(1.3,3.04,-vPos.z)*.04;
   alpha*=smoothstep(.65,1.78,-vPos.z);
   vCoord=vec3(position.xy,smoke);
   vLight=vec4(lit,alpha);
 }
`
const micro = `
 varying vec4 vLight;
 varying vec3 vCoord;
 void main(){
   vec2 p=vCoord.xy;
   float d=dot(p,p);
   float f=max(0.,1.-d);
   float a=f*f*mix(1.,f,vCoord.z);
   gl_FragColor=vec4(vLight.rgb,vLight.a*a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`
export function waterThrow(parent, U, route, traffic) {
  const mats = Array.from({ length: size }, () => new T.Matrix4())
  const state = mats.map(() => new T.Vector4()),
    motion = mats.map(() => new T.Vector4())
  const uniforms = { ...U, hub: { value: mats }, state: { value: state }, motion: { value: motion } }
  const mesh = vapour(parent, ribbons(7800, 790841), uniforms, spray, micro, '轮胎 · 水雾', 133)
  const a = frame(),
    x = V(),
    z = V(),
    p = V()
  function update(g) {
    const wet = U.weatherDay.value === 2 ? 1 : U.weatherDay.value === 1 ? 0.104 : 0
    const h = g.mode === 'drive' ? g.chassis : null
    mesh.visible = false
    if (!wet) return
    const q = g.p?.settings?.reduce ? 0 : g.quality
    mesh.geometry.instanceCount = [684, 3720, 7800][q]
    for (let item of state) item.x = 0
    function sprayAt(id, car, width, axle, scale, slip, bend) {
      const v = car.speed
      const weight = wet * scale * (1 - route.tunnel(car.s, 12)) * clamp((Math.abs(v) - 1.246) / 11.8, 0, 1)
      if (weight < 0.012) return
      state[id].set(weight, width, axle, car.brake || 0)
      motion[id].set(v, bend, slip, 0)
      mesh.visible = true
    }
    if (h && g.vehicle?.group.visible) {
      mats[0].copy(g.vehicle.group.matrixWorld)
      sprayAt(0, h, 0.782, 1.371, 1 + 0.268 * h.handbrake, -h.slip, h.road.k)
    }
    let n = 1
    for (const car of traffic.visible) {
      if (n >= size || car.distanceSq > 78 * 78) break
      const { dim } = traffic.models[car.model]
      route.sample(car.s, a)
      offset(a, car.side, -0.017, 0, p)
      x.copy(a.r).multiplyScalar(car.dir)
      z.copy(a.f).multiplyScalar(-car.dir)
      mats[n].makeBasis(x, a.up, z).setPosition(p)
      sprayAt(n++, car, dim.w - 0.179, dim.axle, 2.23, 0, a.k * car.dir)
    }
  }
  return { mesh, update, state }
}
