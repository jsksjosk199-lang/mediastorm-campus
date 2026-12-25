// Optically thin dust. March in the main directional shadow map at a reduced
// resolution, then reconstruct against the full-resolution surface distance.
// No radial blur: a skylight still makes a beam when it is behind the camera.
import { T, V } from './kit.js'
import { reconstruct } from './contact.js'

export const extinction =
  reconstruct +
  `
#include <packing>
uniform mat4 sunProjection;
uniform mat4 worldPose;
uniform sampler2D sunOcclusion;
uniform vec3 towardLight;
varying vec2 vTex;

float visibilityAt(vec3 samplePos) {
  float z=unpackRGBAToDepth(textureLod(sunOcclusion,samplePos.xy,0.));
  return smoothstep(-.00014,.00013,z-samplePos.z);
}
float interleaved(vec2 p){
  return fract(52.982*(fract(dot(p,vec2(.06711056,.00583715)))));
}
float airDensity(vec3 p) {
  // A little more suspended dust in high-ceilinged workshops than in
  // the pooled courtyard air. Feather the doors so the rooms don't pop.
  vec3 slabA=abs(p-vec3(-20.5,4.8,-2.))-vec3(11.45,5.,24.);
  vec3 slabB=abs(p-vec3(19.52,5.3,-2.))-vec3(10.57,5.66,24.);
  float a=max(max(slabA.x,slabA.y),slabA.z);
  float b=max(max(slabB.x,slabB.y),slabB.z);
  float hall=1.-smoothstep(-.21,.65,min(a,b));
  float air=1.-smoothstep(7.,14.,p.y);
  return hall+.103*air*(1.-hall);
}
void main(){
 vec2 uv=(floor(vTex/invSize)+.5)*invSize;
 float clipZ=linearZ(uv);
 vec3 ray=(mat3(worldPose)*atDepth(uv,1.));
 float len=length(ray);
 ray*=1./len;
 float distanceToSurface=min(clipZ*len,38.);
 float stop=distanceToSurface*(1./48.);
 vec3 eye=worldPose[3].xyz;
 vec3 origin=(sunProjection*vec4(eye,1.)).xyz;
 vec3 stepLight=mat3(sunProjection)*ray*stop;
 float k=interleaved(gl_FragCoord.xy);
 vec3 densityStep=ray*stop;
 vec3 pos=eye+densityStep*k;
 vec3 lookup=origin+stepLight*k;
 vec2 fog=vec2(0.);
 for(int j=0;j<48;j++){
   float density=airDensity(pos);
   float lit=visibilityAt(lookup);
   fog+=density*vec2(lit,1.);
   pos+=densityStep;
   lookup+=stepLight;
 }
 fog*=stop;
 // Modified Henyey-Greenstein with a small isotropic lobe.
 float c=clamp(dot(ray,towardLight),-1.,1.);
 float phase=.32+.68*.798/pow(max(.185,1.2025-.9*c),1.5);
 gl_FragColor=vec4(fog.x*phase,fog.y,min(clipZ,38.),1.);
}
`

export const rimLight = `
 uniform sampler2D particleField;
 uniform vec2 fogStep;
 uniform vec3 sunTint;
 uniform vec3 ambientTint;
 uniform vec2 scatter;
 vec3 airVeil(vec3 base, vec2 uv){
   if(scatter.x<=.00001)return base;
   float z=min(38.,linearZ(uv));
   vec2 o=(floor(uv/fogStep-.5)+.5)*fogStep;
   vec2 s=(uv-o)/fogStep;
   float border=.01;
   vec2 sampleSum=vec2(0.);
   for(int j=0;j<2;j++)for(int i=0;i<2;i++){
     vec2 corner=vec2(float(i),float(j));
     vec3 q=textureLod(particleField,o+corner*fogStep,0.).rgb;
     vec2 w=1.-abs(s-corner);
     float m=(q.z-z)/(.21+z*.063);
     float ww=(.032+w.x*w.y)/(1.+m*m);
     sampleSum+=q.xy*ww;
     border+=ww;
   }
   vec2 field=sampleSum/border;
   float lost=1.-exp(-scatter.y*field.y);
   float brightest=max(max(base.r,base.g),base.b);
   float shield=.34+.66*smoothstep(.021,.344,brightest);
   return mix(base,ambientTint,lost*shield)+sunTint*min(.489,field.x*scatter.x);
 }
`

export function airPass(pass, depth, fullscreen) {
  const field = new T.WebGLRenderTarget(2, 2, {
    type: T.HalfFloatType,
    depthBuffer: false,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  field.texture.name = '厂房 · 悬浮尘'
  const source = {
    ...depth,
    sunProjection: { value: null },
    worldPose: { value: null },
    towardLight: { value: V() },
    sunOcclusion: { value: null },
  }
  const mix = {
    particleField: { value: field.texture },
    ambientTint: { value: V() },
    sunTint: { value: V() },
    fogStep: { value: new T.Vector2() },
    scatter: { value: new T.Vector2(0, 0) },
  }
  const mat = pass(extinction, source)
  function draw(g, w, h) {
    const c = g?.camera,
      p = c?.position,
      sun = g?.light?.sun,
      display = mix.scatter.value
    display.set(0, 0)
    if (
      !c ||
      !sun?.shadow.map ||
      g.drive ||
      g.state.day === 2 ||
      p.y > 15 ||
      p.z > 50 ||
      p.z < -39 ||
      Math.abs(p.x) > 41 ||
      (__DEV__ && g.disableShafts)
    )
      return
    const nightfall = g.state.day === 1
    const W = Math.min(668, Math.ceil(w / 3.51)),
      H = Math.min(438, Math.ceil(h / 3.51))
    if (field.width !== W || field.height !== H) field.setSize(W, H)
    source.sunProjection.value = sun.shadow.matrix
    source.sunOcclusion.value = sun.shadow.map.texture
    source.worldPose.value = c.matrixWorld
    source.towardLight.value.subVectors(sun.position, sun.target.position).normalize()
    mix.fogStep.value.set(1 / W, 1 / H)
    const golden = nightfall ? 1 : 0
    mix.ambientTint.value.set(0.352 + 0.098 * golden, 0.367 - 0.136 * golden, 0.409 - 0.257 * golden)
    mix.sunTint.value.set(sun.color.r, sun.color.g, sun.color.b)
    const intensity = __DEV__ ? (g.shaftAmount ?? 1) : 1
    display.set((nightfall ? 0.0224 : 0.0337) * intensity, (nightfall ? 0.00274 : 0.00182) * intensity)
    fullscreen(mat, field)
  }
  return { mat, field, draw, mix, motes: suspended(source, mix) }
}

// Place dust in fixed world cells. Recycle only beyond the fade radius. The
// same sun projection that makes a shaft illuminates single flakes in it.
function suspended(source, mix) {
  const count = 5276
  let seed = 127781
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.BufferAttribute(Float32Array.from({ length: 3 * count }, rand), 3))
  const U = {
    sunProjection: source.sunProjection,
    sunOcclusion: source.sunOcclusion,
    sunTint: mix.sunTint,
    moment: { value: 0 },
    pixelScale: { value: 1 },
  }
  const material = new T.ShaderMaterial({
    uniforms: U,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `
     #include <packing>
     uniform mat4 sunProjection;
     uniform sampler2D sunOcclusion;
     uniform float pixelScale, moment;
     varying float glint;
     void main(){
       vec3 seed=position;
       float t=moment;
       float phase=seed.y*53.;
       float rate=.46+seed.x*.32;
       vec3 path=vec3(
         .24*sin(phase+t*rate)+.051*t,
         .105*cos(seed.z*27.+t*rate)-(.015+.022*seed.z)*t,
         .149*cos(phase*.38-t*rate*.77)+.035*t
       );
       vec3 offset=mod(seed*12.+path-cameraPosition+6.,12.)-6.;
       vec3 place=cameraPosition+offset;
       vec3 proj=(sunProjection*vec4(place,1.)).xyz;
       float depth=unpackRGBAToDepth(textureLod(sunOcclusion,proj.xy,0.));
       float light=smoothstep(-.00045,.00045,depth-proj.z);
       float tower=min(max(abs(place.x+20.5)-11.45,abs(place.z+2.)-24.),
                       max(abs(place.x-19.52)-10.57,abs(place.z+2.)-24.));
       float air=1.-smoothstep(-.9,-.04,max(tower,abs(place.y-5.1)-5.1));
       float d=length(offset);
       float fade=(1.-smoothstep(3.2,5.95,d))*smoothstep(.13,.65,d);
       float radius=.00011+.00065*pow(seed.z,3.);
       float diam=radius*pixelScale/max(.3,d);
       float size=clamp(1.56+diam*2.+.58/max(.25,d),1.55,6.);
       float shimmer=.49+.51*sin(seed.y*171.+t*(1.2+seed.z));
       glint=light*fade*air*(.38+1.52*shimmer)*min(.75,.093+3.76*diam*diam/(size*size));
       gl_Position=projectionMatrix*viewMatrix*vec4(place,1.);
       gl_PointSize=size;
     }`,
    fragmentShader: `
     uniform vec3 sunTint;
     varying float glint;
     void main(){
       vec2 uv=gl_PointCoord-.5;
       float core=max(0.,1.-dot(uv,uv)*4.);
       gl_FragColor=vec4(sunTint*(glint*core*core),1.);
     }`,
  })
  const points = new T.Points(geom, material)
  points.name = '天窗 · 光尘'
  points.frustumCulled = false
  points.renderOrder = 8
  function enable(g, height) {
    if (
      !g ||
      g.drive ||
      g.state.day === 2 ||
      !g.light.sun.shadow.map ||
      g.light.sun.shadow.needsUpdate ||
      (__DEV__ && (g.disableShafts || g.disableDust))
    )
      return
    const p = g.camera.position
    if (p.y > 12.4 || Math.abs(p.x) < 4.1 || Math.abs(p.x) > 38 || Math.abs(p.z + 2) > 28.6) return
    const sun = g.light.sun
    U.sunProjection.value = sun.shadow.matrix
    U.sunOcclusion.value = sun.shadow.map.texture
    U.sunTint.value.set(sun.color.r, sun.color.g, sun.color.b)
    U.moment.value = g.t
    U.pixelScale.value = height * g.camera.projectionMatrix.elements[5] * 0.5
    g.scene.add(points)
  }
  function dispose() {
    geom.dispose()
    material.dispose()
  }
  return { points, enable, dispose }
}
