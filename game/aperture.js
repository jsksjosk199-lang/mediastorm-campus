// Thin-lens approximation for the virtual full-frame camera. All depths
// come from the current WebGL view, including skinned meshes and props.
// Render targets exist only when depth of field is enabled.
import { T, clamp } from './kit.js'

const vertexShader = `
 varying vec2 vUv;
 void main(){
  vUv=position.xy*.5+.5;
  gl_Position=vec4(position.xy,0.,1.);
 }
`
// The standard perspective depth buffer is affine in reciprocal distance.
// z is in metres. Focal length and the 36 x 20.25 sensor are in millimetres.
const depth = `
 uniform highp sampler2D zBuffer;
 uniform vec2 clip;
 uniform vec2 px;
 uniform float fixedDepth;
 uniform float lens;
 uniform float iris;
 uniform float sensorWidth;
 varying vec2 vUv;
 float diopter(vec2 uv){
  float dz=textureLod(zBuffer,uv,0.).x;
  return mix(1./clip.x,1./clip.y,dz);
 }
 float focused(){
  return fixedDepth>0.?1./fixedDepth:diopter(vec2(.5));
 }
 float coc(float invZ,float focusedAt){
  float k=max(160.,1000.-lens*focusedAt);
  float radius=lens*lens*(focusedAt-invZ)*sensorWidth/(72.*iris*k);
  return clamp(radius,-.022*sensorWidth,.022*sensorWidth);
 }
`
const measure =
  depth +
  `
 uniform vec2 locationUV;
 void main(){
  float d=1./max(.001,diopter(locationUV));
  float mm=floor(clamp(d,.03,999.)*1000.+.5);
  vec3 bytes=floor(mod(vec3(mm/65536.,mm/256.,mm),256.));
  gl_FragColor=vec4(bytes/255.,1.);
 }
`
// A soft-edged disk kernel with a golden-angle sample sequence. Reject
// samples that would bleed a sharp foreground subject into the far field.
const scatter =
  depth +
  `
 uniform sampler2D radiance;
 void main(){
  vec3 c=texture2D(radiance,vUv).rgb;
  float center=diopter(vUv),target=focused();
  float blur=coc(center,target);
  float r=abs(blur);
  if(r<.52){
   gl_FragColor=vec4(c,0.);
   return;
  }
  float phase=6.2831853*fract(dot(floor(gl_FragCoord.xy),vec2(.7548777,.5698403)));
  vec2 u=vec2(cos(phase),sin(phase));
  mat2 stepAngle=mat2(-.73736888,.67549029,-.67549029,-.73736888);
  vec3 total=c;
  float sum=1.;
  for(int i=0;i<34;i++){
   float a=sqrt((float(i)+.5)/34.);
   vec2 pos=vUv+u*(r*a)*px;
   float rad=coc(diopter(pos),target);
   float weight=blur>0.?smoothstep(-.24,min(r*.42,3.4)+.38,rad):1.;
   vec3 col=clamp(textureLod(radiance,pos,0.).rgb,vec3(0.),vec3(6.));
   weight*=1.+min(1.3,dot(col,vec3(.206,.592,.102))*.39);
   total+=col*weight;sum+=weight;
   u=stepAngle*u;
  }
  gl_FragColor=vec4(total/sum,min(1.,r/12.));
 }
`
const compose =
  depth +
  `
 uniform sampler2D radiance,defocused;
 uniform vec2 blurStep;
 uniform vec3 tone;
 void main(){
  float blur=abs(coc(diopter(vUv),focused()));
  vec3 original=texture2D(radiance,vUv).rgb;
  vec4 c=texture2D(defocused,vUv);
  vec2 d=blurStep*min(.967,.114*blur);
  vec4 around=texture2D(defocused,vUv+d)+texture2D(defocused,vUv-d)
             +texture2D(defocused,vUv+vec2(-d.x,d.y))+texture2D(defocused,vUv+vec2(d.x,-d.y));
  vec3 soft=mix(c.rgb,around.rgb*.25,.66*c.a);
  vec3 rgb=mix(original,soft,smoothstep(.51,1.87,blur));
  rgb*=tone.x;
  float l=dot(rgb,vec3(.2627,.678,.0593));
  rgb=mix(vec3(l),rgb,tone.y);
  rgb+=vec3(.0017,.0024,.00365)*exp(-l*4.6);
  vec2 edge=vUv-.5;
  rgb*=1.-tone.z*dot(edge,edge);
  gl_FragColor=vec4(max(vec3(0.),rgb),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`
export function optics(renderer) {
  const gl = renderer.getContext(),
    hdr = !!renderer.extensions.has('EXT_color_buffer_float')
  const fmt = hdr ? gl.RGBA16F : gl.RGBA8
  const counts = gl.getInternalformatParameter(gl.RENDERBUFFER, fmt, gl.SAMPLES)
  const max =
    Array.from(counts || [])
      .filter((n) => n > 0 && n <= 4)
      .sort((a, b) => b - a)[0] || 0
  const format = hdr ? T.HalfFloatType : T.UnsignedByteType
  const rgb = new T.WebGLRenderTarget(2, 2, {
    type: format,
    depthBuffer: true,
    samples: max,
    resolveDepthBuffer: true,
  })
  rgb.depthTexture = new T.DepthTexture(2, 2, T.UnsignedIntType)
  const blur = new T.WebGLRenderTarget(2, 2, { type: format, depthBuffer: false })
  const point = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const u = {
    zBuffer: { value: rgb.depthTexture },
    radiance: { value: rgb.texture },
    defocused: { value: blur.texture },
    clip: { value: new T.Vector2() },
    px: { value: new T.Vector2() },
    blurStep: { value: new T.Vector2() },
    sensorWidth: { value: 1 },
    lens: { value: 35 },
    iris: { value: 2.8 },
    fixedDepth: { value: 0 },
    locationUV: { value: new T.Vector2(0.5, 0.5) },
    tone: { value: new T.Vector3(1, 1, 0.1) },
  }
  const bytes = new Uint8Array(4)
  const material = (fragmentShader, last = false) =>
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader,
      fragmentShader,
      toneMapped: last,
      depthTest: false,
      depthWrite: false,
      blending: T.NoBlending,
    })
  const focus = material(measure),
    gather = material(scatter),
    finish = material(compose, true)
  const tri = new T.BufferGeometry()
  tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const mesh = new T.Mesh(tri, focus),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  mesh.frustumCulled = false
  const buffer = new T.Vector2()
  function pass(mat, target) {
    mesh.material = mat
    renderer.setRenderTarget(target)
    renderer.render(mesh, ortho)
  }
  function render(G, portrait = null) {
    const a = portrait || G.iris,
      c = G.camera
    const { x: w, y: h } = renderer.getDrawingBufferSize(buffer)
    if (w < 1 || h < 1) return
    if (w !== rgb.width || h !== rgb.height) {
      rgb.setSize(w, h)
      const rw = Math.ceil(w / 2),
        rh = Math.ceil(h / 2)
      blur.setSize(rw, rh)
      u.blurStep.value.set(1 / rw, 1 / rh)
      u.px.value.set(1 / w, 1 / h)
    }
    u.clip.value.set(c.near, c.far)
    u.sensorWidth.value = Math.min(w, (h * 16) / 9)
    u.lens.value = portrait?.lens ?? G.photoLens
    u.iris.value = a.f
    const phase = G.state.day
    if (G.quality !== 2) u.tone.value.set(1, 0.999, 0.034)
    else if (phase === 0) u.tone.value.set(1.146, 0.978, 0.141)
    else u.tone.value.set(1.088, 0.973, 0.177)
    renderer.setRenderTarget(rgb)
    renderer.render(G.scene, c)
    if (a.pending) {
      const { x, y } = a.pending
      u.locationUV.value.set(x, 1 - y)
      pass(focus, point)
      renderer.readRenderTargetPixels(point, 0, 0, 1, 1, bytes)
      const z = (bytes[0] * 65536 + bytes[1] * 256 + bytes[2]) / 1000
      a.focus = clamp(z, Math.max(0.09, G.photoLens * 0.002), c.far)
      a.pending = null
      G.showIris()
    }
    u.fixedDepth.value = a.focus || 0
    pass(gather, blur)
    pass(finish, null)
  }
  const dispose = () => {
    for (const x of [rgb, blur, point, tri, gather, focus, finish]) x.dispose()
  }
  return { render, dispose }
}
