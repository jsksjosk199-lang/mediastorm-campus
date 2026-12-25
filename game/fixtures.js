import { T, V } from './kit.js'
import { airShader } from './atmosphere.js'
import { litVertex, surface, sundown, finish, ink } from './stagecraft.js'

export const steel = (tone = 0x81898d, k = 0.32) => ink(tone, 1, 0, k, 0)
export const lumen = (tone, power = 1, base = 0.02, stable = 0) => ink(tone, 2, base, power, stable)
export const enamel = (tone, power = 1) => ink(tone, 4, 0, power, 0)
export const beacon = (phase) => ink(0xff341c, 3, phase, 4.1)
export const paintColor = (amber) => (amber ? 0xffa357 : 0x7ee2ff)
export function construction(uniforms) {
  return new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: litVertex,
    fragmentShader:
      surface +
      airShader +
      sundown +
      `
    uniform sampler2D tarMap;
    void main(){
      vec3 v=normalize(vWorld-cameraPosition);
      vec3 n=normalize(vNorm);
      float d=distance(vWorld,cameraPosition);
      float type=vPart.x;
      float sky=max(0.,n.y);
      vec3 sun=sunLight();
      vec3 direct=irradiance(n);
      vec3 c=vInk*direct;
      vec2 uv=vUv+.287;
      vec3 r=reflect(v,n);
      float fr=max(0.,1.-abs(dot(v,n)));
      float k=lampPower;
      vec3 grain=texture2D(tarMap,uv*.234,1.821).rgb;
      float rough=clamp(.69+.62*grain.r,.66,1.35);
      if(type<.5) {
        // Cast concrete with shutter marks, limescale and a rounded wet lip.
        c*=rough;
        float seam=1.-stripe(fract(uv.x*.326)-.5,.494,fwidth(uv.x)*.326);
        float moss=texture2D(tarMap,uv*vec2(.104,.031),2.681).g;
        c*=.829+.325*moss-.216*seam;
        c+=skylight()*pow(fr,4.)*mix(.03,.113,storm);
      }else if(type<1.5) {
        vec3 sheen=skylight()*(.46+.48*r.y);
        c*=rough*.67;
        c+=vPart.z*(sheen*(.47+fr*fr)+sun*pow(max(dot(weatherSun,r),.0),146.)*.828);
      }else if(type<2.5){
        c=vInk*(vPart.y+vPart.z*mix(k,1.,vPart.w));
      }else if(type<3.5){
        c=vInk*(.064+vPart.z*pow(max(0.,sin(weatherTime*3.09+vPart.y)),7.));
      }else if(type<4.5){
        c*=rough;
        c+=vInk*(k*.617)*vPart.z;
      }else if(type<5.5){
        // Uplighting decays away from the bottom of each pylon.
        float floorY=vPart.y;
        float root=exp(-.051*abs(vWorld.y-floorY));
        float high=exp(-abs(vWorld.y-floorY-64.)*.106);
        c=c*rough+k*(vec3(.095,.163,.326)*(.31+.82*fr+root)+vec3(.87,.347,.156)*high*.54);
        c+=vInk*vec3(.851,.373,.102)*root*root*k*1.73;
      }else if(type<6.5){
        float caution=step(.492,fract((vUv.x*.71+vUv.y)*1.189));
        c=mix(vec3(.015),vec3(.787,.44,.062),caution)*(direct+vec3(.55)*k)*rough;
      } else if(type<7.5){
        float s=vUv.x,y=vUv.y;
        float accent=vPart.y;
        float lamp=mod(s+4.5,9.)-4.5;
        float x=mod(s,1.53);
        vec3 hue=mix(vec3(.29,.58,1.2),vec3(1.,.426,.215),accent);
        float wash=exp(-abs(y-5.)*.587)*(.59+1.27*exp(-abs(lamp)*.764));
        float emit=exp(-abs(y-.85)*2.994);
        float edge=1.-.57*step(x,.019)-.39*step(mod(y,.768),.017);
        c=(vec3(.043,.048,.068)+hue*(.14+.86*wash+.427*emit))*vInk*rough*edge;
        c+=hue*(.033+.12*pow(fr,3.))*vPart.z;
      }else if(type<8.5){
        float lamp=mod(vUv.x+4.5,9.)-4.5;
        vec3 hue=mix(vec3(.31,.637,1.4),vec3(1.,.397,.177),vPart.y);
        c=(vec3(.031,.032,.046)+hue*(.14+.486*exp(-abs(lamp)*.964)))*vInk*rough;
      }else if(type<9.5){
        c+=vInk*(.069+.153*k)*(.182+.59*vPart.z);
        c+=k*vec3(.023,.037,.054);
      }
   ` +
      finish,
  })
}

// Analytic halos sit in world space and respect the depth buffer. The small
// forward offset covers the visible area of the luminaire, not objects in
// front of it. The halo fades out in daylight unless constant is specified.
export class Flashes {
  constructor() {
    this.data = []
  }
  add(p, hex, r = 1, power = 1, streak = 0, constant = 0, pulse = -1) {
    const c = new T.Color(hex)
    this.data.push(p.x, p.y, p.z, c.r * power, c.g * power, c.b * power, r, streak, constant, pulse)
  }
  mount(parent, uniforms, name) {
    if (!this.data.length) return
    const geo = new T.InstancedBufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    geo.setIndex([0, 1, 2, 0, 2, 3])
    const ib = new T.InstancedInterleavedBuffer(new Float32Array(this.data), 10)
    geo.instanceCount = this.data.length / 10
    for (const [key, num, at] of [
      ['location', 3, 0],
      ['ink', 3, 3],
      ['part', 4, 6],
    ])
      geo.setAttribute(key, new T.InterleavedBufferAttribute(ib, num, at))
    const m = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
       attribute vec3 location;
       attribute vec3 ink;
       attribute vec4 part;
       varying vec2 vUv;
       varying vec3 vLight;
       varying float vStreak;
       uniform float lampPower;
       uniform float weatherTime;
       void main(){
         vec4 v=modelViewMatrix*vec4(location,1.);
         float d=max(.7,-v.z);
         float size=part.x+.0027*d;
         float near=clamp((d-1.4)*.444,0.,1.);
         float far=1.-smoothstep(174.,669.,d);
         float blink=part.w<.0?1.:pow(max(.0,sin(weatherTime*3.09+part.w)),7.);
         v.z+=min(.166*size,.274);
         v.xy+=position.xy*vec2(1.+part.y,1.)*size;
         gl_Position=projectionMatrix*v;
         vLight=ink*mix(lampPower*lampPower,1.,part.z)*far*near*blink;
         vUv=position.xy;
         vStreak=part.y;
       }
      `,
      fragmentShader: `
       varying vec2 vUv;
       varying vec3 vLight;
       varying float vStreak;
       void main(){
          float dist=length(vUv*vec2(1.+vStreak,1.));
          float halo=exp(-4.16*dist)*.37+exp(-12.3*dist)*1.28+exp(-29.1*dist)*1.81;
          float streak=exp(-46.*abs(vUv.y)-4.7*abs(vUv.x))*min(1.,vStreak)*.35;
          float a=(halo+streak)*max(0.,1.-dot(vUv,vUv));
          gl_FragColor=vec4(vLight*a,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
       }
      `,
    })
    const obj = new T.Mesh(geo, m)
    obj.name = name
    obj.frustumCulled = false
    obj.renderOrder = 545
    parent.add(obj)
    return obj
  }
}
