// Kinetic lights above the channel. One draw call shared by the main
// camera, rear cameras and both water and wet-asphalt reflection passes.
import { riverLights } from './wharflight.js'
import { T, V } from './kit.js'
import { choreography } from './pelagic.js'

import { phaseAt } from './gala-book.js'

const vertex = `
 attribute vec4 cetacean;
 attribute vec3 blue;
 attribute vec4 iris;
 attribute vec3 brass;
 attribute vec4 bloom;
 attribute vec3 pollen;
 uniform float sequence;
 uniform float reduced;
 uniform vec2 apertureScale;
 varying vec2 xy;
 varying vec3 radiance;
 varying float energy;
 mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
 const float cycle=6.28318530718;
 vec3 swim(float t,float a){
  vec3 p=cetacean.xyz;
  float stem=1.-smoothstep(-86.,6.,p.x);
  float wave=sin(a*6.+.036*p.x+.9);
  p.y+=wave*(1.9+18.7*stem*stem);
  p.z+=sin(a*4.+.041*p.x+1.1)*(1.16+3.57*stem);
  // Hinged pectorals and flexing tips of the horizontal tailplane.
  if(cetacean.w>.5&&cetacean.w<1.5){
    float side=sign(p.z);
    vec2 wing=vec2(p.y+7.,abs(p.z)-12.);
    wing=spin(.32*sin(a*3.+1.5)+.08)*wing;
    p.y=wing.x-7.;
    p.z=(wing.y+12.)*side;
  }
  if(cetacean.w>1.5&&cetacean.w<2.5){
    p.y+=.187*abs(p.z)*sin(a*6.+.036*p.x+2.57);
    p.y+=.49*wave*(-77.-p.x);
  }
  p.yz=spin(.24+.314*sin(3.*a-.87))*p.yz;
  p.xy=spin(.096+.267*sin(2.*a+.359)+.043*sin(a*6.))*p.xy;
  p.x+=41.*sin(a-.874);
  p.y+=19.3*sin(a*2.-.72);
  p.z+=9.47*sin(a*2.-1.);
  return p;
 }
 vec3 lens(float t,float a){
   vec3 p=iris.xyz;
   float close=smoothstep(.384,.997,.5+.5*cos(7.*a+1.2));
   p.xy*=1.-.892*iris.w*close;
   p.xy=spin(a*2.+.743*iris.w*close)*p.xy;
   p.xz=spin(.47*sin(a*4.-.3))*p.xz;
   p.yz=spin(.138*cos(a*5.))*p.yz;
   p.y+=7.7;
   return p;
 }
 vec3 burst(float t,float a){
   float id=floor(bloom.w);
   vec3 base=id<.5?vec3(-64.,-3.,-12.):id<1.5?vec3(3.,13.,9.):vec3(63.,-13.,-17.);
   vec3 ray=bloom.xyz-base;
   float head=fract(bloom.w)*2.;
   float q=(t-37.7-id*1.264)-.228*(1.-head);
   float open=smoothstep(-.88,1.86,q);
   ray*=.28+.736*open;
   ray.xz=spin(a*2.+id)*ray.xz;
   ray.y-=smoothstep(1.05,7.4,q)*19.11*(.73+.48*head);
   return base+ray;
 }
 void main(){
   float t=mod(sequence+6.,56.);
   float a=t*cycle/56.;
   float seed=fract(sin(dot(cetacean.xz,vec2(73.111,49.37)))*4128.3163);
   float lag=(seed-.5)*1.596;
   float irisPart=smoothstep(18.7+lag,25.7+lag,t);
   float bouquet=smoothstep(32.3+lag,37.81+lag,t);
   float recall=smoothstep(47.+lag,55.+lag,t);
   float arc1=4.*irisPart*(1.-irisPart);
   float arc2=4.*bouquet*(1.-bouquet);
   float arc3=4.*recall*(1.-recall);
   vec3 w=swim(t,a);
   vec3 p=mix(mix(w,lens(t,a),irisPart),burst(t,a),bouquet);
   p=mix(p,w,recall);
   p.y+=(arc1+arc2+arc3)*(seed*19.4+7.2);
   p.z+=(arc1-arc2+arc3)*sin(cetacean.x*.052+2.*a)*25.6;
   float yaw=1.119+.126*sin(a*3.);
   p.xz=spin(yaw)*p.xz;
   vec3 center=vec3(0.,92.,362.);
   p+=center;
   vec4 view=modelViewMatrix*vec4(p,1.);
   float d=max(.1,-view.z);
   vec3 eye=(cameraPosition-center);
   eye.xz=spin(-yaw)*eye.xz;
   float hollow=.094+.906*smoothstep(-14.,4.,cetacean.z*sign(eye.z));
   if(cetacean.w>2.5)hollow*=smoothstep(-.431,.46,eye.z*sign(cetacean.z)/max(1.,length(eye)));
   float ridges=.98+.12*sin(cetacean.x*.23-a*8.);
   float run=pow(max(.0,cos(cetacean.x*.041-a*3.)),13.);
   vec3 body=blue*(hollow*ridges*(1.+run*.74));
   float id=floor(bloom.w);
   float local=t-37.7-id*1.264;
   float ignite=smoothstep(-.73,.08,local)*(1.-smoothstep(1.9,7.5,local));
   float tip=smoothstep(.15,.48,fract(bloom.w));
   float trails=pow(max(.0,cos(a*21.-fract(bloom.w)*4.+id)),2.);
   vec3 fire=pollen*(.153+ignite*(.8+tip+trails*.58));
   vec3 lit=mix(mix(body,brass,irisPart),fire,bouquet);
   lit=mix(lit,body,recall);
   float micro=.934+.154*sin(a*33.+seed*41.);
   float haze=(.186+.814*exp(-.00121*d))*(1.-smoothstep(809.,1741.,d));
   radiance=lit*mix(micro,.94,reduced)*haze;
   energy=apertureScale.y;
   float size=clamp(.636+d*.00452,1.24,4.69);
   size=max(size,d*apertureScale.x/max(1.1,projectionMatrix[1][1]));
   size*=mix(.74,1.,smoothstep(0.,57.,d));
   view.xy+=position.xy*size;
   gl_Position=projectionMatrix*view;
   xy=position.xy;
 }
`
const fragment = `
 varying vec2 xy;
 varying vec3 radiance;
 varying float energy;
 void main(){
  float d=dot(xy,xy);
  if(d>1.)discard;
  float core=exp(-150.*d);
  float mid=exp(-29.*d);
  float haze=exp(-4.46*d);
  vec3 led=radiance*(core*3.71+mid*.464+haze*.046)*(1.-d);
  gl_FragColor=vec4(led*energy,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`

function points(art) {
  const members = choreography()
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  const array = new Float32Array(members.length * 21)
  members.forEach((pt, i) => {
    const { aperture: b, floret: c } = pt
    array.set([...pt.p, pt.part, ...pt.c, ...b.p, b.part, ...b.c, ...c.p, c.part, ...c.c], i * 21)
  })
  const store = new T.InstancedInterleavedBuffer(array, 21)
  geo.instanceCount = members.length
  for (const [name, n, at] of [
    ['cetacean', 4, 0],
    ['blue', 3, 4],
    ['iris', 4, 7],
    ['brass', 3, 11],
    ['bloom', 4, 14],
    ['pollen', 3, 18],
  ]) {
    geo.setAttribute(name, new T.InterleavedBufferAttribute(store, n, at))
  }
  geo.boundingSphere = new T.Sphere(V(0, 92, 362), 191)
  const material = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: art,
    blending: T.AdditiveBlending,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  })
  const mesh = new T.Mesh(geo, material)
  mesh.name = '天鲸 · 光阵'
  mesh.renderOrder = 867
  const size = new T.Vector2()
  mesh.onBeforeRender = (r) => {
    const dest = r.getRenderTarget()
    const h = dest ? dest.height : r.getDrawingBufferSize(size).y
    const soft = dest && dest.texture.type === T.HalfFloatType
    art.apertureScale.value.set(10.35 / Math.max(136, h), soft ? 1.92 : 1.047)
    material.uniformsNeedUpdate = true
  }
  return mesh
}

export function skyshow(parent, U, metal) {
  const group = new T.Group()
  group.name = '天鲸 · 双岸'
  group.visible = false
  parent.add(group)
  const uniforms = {
    sequence: { value: 0 },
    reduced: { value: 0 },
    apertureScale: { value: new T.Vector2() },
  }
  let mesh = null
  return {
    get mesh() {
      return mesh
    },
    update(g) {
      const active = !!g.drive?.gala && g.state.day === 2
      if (!active) {
        U.nightWash.value.set(0, 0, 0, 0)
        group.visible = false
        return
      }
      if (!mesh) {
        mesh = points(uniforms)
        group.add(mesh)
        riverLights(group, U, uniforms, metal)
      }
      group.visible = true
      uniforms.sequence.value = g.t - g.drive.gala.start
      uniforms.reduced.value = +!!g.p?.settings?.reduce
      const t = phaseAt(uniforms.sequence.value)
      const ring = T.MathUtils.smoothstep(t, 19, 25) * (1 - T.MathUtils.smoothstep(t, 31, 37))
      const bloom = T.MathUtils.smoothstep(t, 32, 39) * (1 - T.MathUtils.smoothstep(t, 45, 54))
      const sea = 1 - ring - bloom
      U.nightWash.value.set(
        0.039 * sea + 1.05 * ring + 0.75 * bloom,
        0.48 * sea + 0.432 * ring + 0.28 * bloom,
        0.994 * sea + 0.144 * ring + 0.487 * bloom,
        1,
      )
    },
  }
}
