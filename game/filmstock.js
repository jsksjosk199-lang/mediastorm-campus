import { airPass, rimLight } from './particulates.js'
import { contacts, upsample } from './contact.js'
import { T } from './kit.js'

// Lightweight lens diffusion in linear light. The high preset renders to a
// half-float target and samples the brightest areas at two spatial scales.
// A shorter path skips contact shadows and bloom at lower presets.
const vertex = `
 varying vec2 vTex;
 void main(){
  vTex=position.xy*.5+.5;
  gl_Position=vec4(position.xy,0.,1.);
 }
`
const luminous = `
 uniform sampler2D sceneColor;
 uniform vec2 stride;
 varying vec2 vTex;
 vec3 light(vec2 pos){
  vec3 rgb=texture2D(sceneColor,pos).rgb;
  float peak=dot(rgb,vec3(.283,.626,.091));
  float weight=smoothstep(.546,1.241,peak)*.62+.38*smoothstep(.89,3.12,peak);
  return min(rgb,vec3(4.31))*weight;
 }
 void main(){
  vec2 t=stride;
  vec3 c=light(vTex)*.264;
  c+=(light(vTex+t)+light(vTex-t)+light(vTex+vec2(-t.x,t.y))+light(vTex+vec2(t.x,-t.y)))*.184;
  gl_FragColor=vec4(c,1.);
 }
`
const spread = `
 uniform sampler2D source;
 uniform vec2 delta;
 varying vec2 vTex;
 void main(){
  vec3 c=texture2D(source,vTex).rgb*.227027027;
  c+=(texture2D(source,vTex+delta*1.3846154).rgb+texture2D(source,vTex-delta*1.3846154).rgb)*.316216216;
  c+=(texture2D(source,vTex+delta*3.2307692).rgb+texture2D(source,vTex-delta*3.2307692).rgb)*.07027027;
  gl_FragColor=vec4(c,1.);
 }
`
const develop =
  upsample +
  rimLight +
  `
 uniform sampler2D sceneColor;
 uniform sampler2D bloom;
 uniform vec4 grade;
 varying vec2 vTex;
 void main(){
  vec3 base=texture2D(sceneColor,vTex).rgb;
  vec3 haze=texture2D(bloom,vTex).rgb;
  float visible=detailShadow(vTex);
  vec3 c=airVeil(base*grade.x*visible+haze*grade.y,vTex);
  float luma=dot(c,vec3(.2627,.678,.0593));
  c=mix(vec3(luma),c,grade.z);
  c+=vec3(.0017,.0024,.00365)*exp(-luma*4.6);
  vec2 radius=vTex-.5;
  c*=1.-grade.w*dot(radius,radius);
  gl_FragColor=vec4(max(c,vec3(0.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Fine, static sensor dither prevents banding on low-gradient walls.
  float n=fract(52.982*(fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))));
  gl_FragColor.rgb+=(n-.5)*.00375;
 }
`
export function diffusion(renderer) {
  const gl = renderer.getContext()
  if (!renderer.extensions.has('EXT_color_buffer_float')) return null
  const counts = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)
  const samples = Array.from(counts || [])
    .filter((n) => n > 0 && n <= 4)
    .sort((a, b) => b - a)[0]
  if (!samples) return null
  const hdr = new T.WebGLRenderTarget(2, 2, {
    type: T.HalfFloatType,
    samples,
    depthBuffer: true,
    resolveDepthBuffer: true,
  })
  hdr.depthTexture = new T.DepthTexture(2, 2, T.UnsignedIntType)
  const occlusion = new T.WebGLRenderTarget(2, 2, {
    type: T.HalfFloatType,
    format: T.RGFormat,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
    depthBuffer: false,
  })
  const narrow = new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, depthBuffer: false })
  const scratch = narrow.clone(),
    wide = narrow.clone()
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const pass = (fragmentShader, uniforms, final = false) =>
    new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
      toneMapped: final,
      blending: T.NoBlending,
    })
  const sceneColor = { value: hdr.texture },
    stride = { value: new T.Vector2() },
    delta = { value: new T.Vector2() },
    source = { value: null }
  const grade = { value: new T.Vector4(1.102, 0.226, 0.96, 0.141) }
  const print = pass(
    `
   uniform sampler2D sceneColor;
   varying vec2 vTex;
   void main(){
     gl_FragColor=vec4(texture2D(sceneColor,vTex).rgb,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }
  `,
    { sceneColor },
    true,
  )
  const first = pass(luminous, { sceneColor, stride })
  const blur = pass(spread, { source, delta })
  const depth = {
    centreShift: { value: new T.Vector2() },
    sceneDepth: { value: hdr.depthTexture },
    invSize: { value: new T.Vector2() },
    cameraTerms: { value: new T.Vector4() },
  }
  const contactPixel = { value: new T.Vector2() },
    strength = { value: 0.902 }
  const local = pass(contacts, depth)
  const dust = airPass(pass, depth, fullscreen)
  const last = pass(
    develop,
    {
      sceneColor,
      bloom: { value: wide.texture },
      grade,
      ...depth,
      ...dust.mix,
      contactPixel,
      contacts: { value: occlusion.texture },
      strength,
    },
    true,
  )
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const tri = new T.Mesh(shape, first)
  tri.frustumCulled = false
  const size = new T.Vector2()
  function fullscreen(mat, target) {
    tri.material = mat
    renderer.setRenderTarget(target)
    renderer.render(tri, cam)
  }
  function diffuse(input, output, x, y) {
    source.value = input.texture
    delta.value.set(x, y)
    fullscreen(blur, output)
  }
  function render(scene, camera, day, g) {
    const { x: w, y: h } = renderer.getDrawingBufferSize(size)
    if (w < 2 || h < 2 || w * h > 4900000) return renderer.render(scene, camera)
    if (hdr.width !== w || hdr.height !== h) {
      hdr.setSize(w, h)
      const rw = Math.ceil(w / 4),
        rh = Math.ceil(h / 4)
      for (const rt of [narrow, scratch, wide]) rt.setSize(rw, rh)
      stride.value.set(1.197 / w, 1.197 / h)
      occlusion.setSize(Math.ceil(w / 2), Math.ceil(h / 2))
      depth.invSize.value.set(1 / w, 1 / h)
      contactPixel.value.set(1 / occlusion.width, 1 / occlusion.height)
    }
    if (g && g.quality < 2) {
      renderer.setRenderTarget(hdr)
      renderer.render(scene, camera)
      fullscreen(print, null)
      return hdr.depthTexture
    }
    if (day === 1) grade.value.set(1.043, 0.295, 0.951, 0.194)
    else if (day === 2) grade.value.set(1.042, 0.413, 0.974, 0.213)
    else grade.value.set(1.103, 0.207, 0.971, 0.157)
    renderer.setRenderTarget(hdr)
    dust.motes.enable(g, h)
    try {
      renderer.render(scene, camera)
    } finally {
      dust.motes.points.removeFromParent()
    }
    depth.centreShift.value.set(camera.projectionMatrix.elements[8], camera.projectionMatrix.elements[9])
    depth.cameraTerms.value.set(
      1 / camera.near,
      1 / camera.far,
      1 / camera.projectionMatrix.elements[0],
      1 / camera.projectionMatrix.elements[5],
    )
    if (strength.value > 0.001) fullscreen(local, occlusion)
    dust.draw(g, w, h)
    fullscreen(first, narrow)
    const s = Math.max(0.74, h / 1030)
    diffuse(narrow, scratch, (1.36 * s) / narrow.width, 0)
    diffuse(scratch, wide, 0, (1.36 * s) / narrow.height)
    fullscreen(last, null)
    return hdr.depthTexture
  }
  function dispose() {
    dust.motes.dispose()
    for (const res of [
      hdr,
      narrow,
      scratch,
      wide,
      first,
      print,
      blur,
      last,
      shape,
      occlusion,
      local,
      dust.field,
      dust.mat,
    ])
      res.dispose()
  }
  function release() {
    for (const rt of [hdr, narrow, scratch, wide, occlusion, dust.field]) rt.setSize(2, 2)
  }
  function warm(scene, camera) {
    const empty = new T.Scene()
    const old = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(hdr)
      if (scene) renderer.compile(dust.motes.points, camera, scene)
      for (const material of [first, blur, local, dust.mat]) {
        tri.material = material
        renderer.compile(tri, cam, empty)
      }
      renderer.setRenderTarget(null)
      for (const mat of [print, last]) {
        tri.material = mat
        renderer.compile(tri, cam, empty)
      }
    } finally {
      tri.material = first
      renderer.setRenderTarget(old)
    }
  }
  return { render, dispose, release, warm, grade, strength }
}
