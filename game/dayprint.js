// A cached, sun-aligned depth plate. Lighting is stationary in a given
// weather preset, so only redraw when the camera leaves a central guard band.
import { T, V } from './spatial.js'

export const occlusion = `
 uniform sampler2DShadow keyDepth;
 uniform mat4 keyProject;
 uniform float keyStep;
 uniform float keyEnable;
 float keyVisibility(vec3 world,vec3 n){
    if(keyEnable<.5)return 1.;
    vec3 p=(keyProject*vec4(world+n*.096,1.)).xyz*.5+.5;
    float edge=max(abs(p.x-.5),abs(p.y-.5));
    if(edge>=.5||p.z<.001||p.z>.998)return 1.;
    p.z-=.000086;
    vec3 d=vec3(keyStep,0.,0.);
    float k=texture(keyDepth,p+d)+texture(keyDepth,p-d)
      +texture(keyDepth,p+d.yxz)+texture(keyDepth,p-d.yxz);
    return mix(1.,.25*k,smoothstep(0.,.139,.5-edge));
 }
`

export function dayprint(g) {
  const { renderer: r, world: W } = g
  const U = W.air.uniforms
  function makePlate(size) {
    const z = new T.DepthTexture(size, size, T.UnsignedIntType)
    z.compareFunction = T.LessEqualCompare
    z.magFilter = z.minFilter = T.LinearFilter
    return new T.WebGLRenderTarget(size, size, { depthTexture: z, depthBuffer: true, format: T.RedFormat })
  }
  // An inactive sampler2DShadow must still have a comparison texture bound,
  // especially on the first night frame before the sun has ever been drawn.
  let target = makePlate(4)
  r.initRenderTarget(target)
  const lens = new T.OrthographicCamera(-121, 121, 121, -121, 1.1, 565)
  const flat = new T.MeshDepthMaterial({ side: T.DoubleSide, colorWrite: false })
  const casters = new T.Scene(),
    plants = new T.Scene()
  casters.overrideMaterial = flat
  const control = {
    keyDepth: { value: target.depthTexture },
    keyProject: { value: new T.Matrix4() },
    keyEnable: { value: 0 },
    keyStep: { value: 0 },
  }
  Object.assign(U, control)
  const last = V(1e6, 1e6, 1e6),
    at = V()
  let prior = -1,
    oldSize = 0,
    topShadow = null,
    high = false
  function sync(parent, forest, campus = []) {
    if (forest.crowns) {
      topShadow = forest.crowns.shadow
      topShadow.visible = false
      plants.add(topShadow)
    }
    const tall = forest.forest
    // Build a silhouette of each tree facing the sun, irrespective of the
    // viewer's current LOD. Avoid touching the material of the playable tree.
    const mat = new T.ShaderMaterial({
      uniforms: { foliage: tall.material.uniforms.foliage, source: U.weatherSun },
      colorWrite: false,
      side: T.DoubleSide,
      vertexShader: `
       attribute vec3 root;
       attribute vec4 profile;
       attribute vec4 sprite;
       attribute vec4 bounds;
       varying vec2 vLeaf;
       uniform vec3 source;
       void main(){
         vec3 right=normalize(vec3(source.z,0.,-source.x));
         vec2 q=(uv-bounds.zw)*bounds.xy;
         vec3 p=root+right*(q.x*profile.x*profile.y)+vec3(0.,1.,0.)*(q.y*profile.x);
         float tilt=smoothstep(.414,.831,source.y);
         vec3 lift=cross(source,right);
         p+=(lift-vec3(0.,1.,0.))*(q.y-.6)*profile.x*tilt;
         vLeaf=(sprite.xy+clamp(uv,.004,.996))*sprite.zw;
         gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
       }`,
      fragmentShader: `
       varying vec2 vLeaf;
       uniform sampler2D foliage;
       void main(){
         if(texture2D(foliage,vLeaf).a<.348)discard;
         gl_FragColor=vec4(1.);
       }`,
    })
    const proxy = new T.Mesh(tall.geometry, mat)
    proxy.frustumCulled = false
    plants.add(proxy)
    const print = mat.clone()
    print.uniforms = mat.uniforms
    print.colorWrite = true
    print.fragmentShader =
      '#include <packing>\n' +
      mat.fragmentShader.replace('gl_FragColor=vec4(1.);', 'gl_FragColor=packDepthToRGBA(gl_FragCoord.z);')
    tall.customDepthMaterial = print
    tall.castShadow = true
    parent.traverse((o) => {
      if (
        o.isMesh &&
        !o.isInstancedMesh &&
        !o.geometry.isInstancedBufferGeometry &&
        !o.material.transparent &&
        o.name !== '四层远山'
      )
        casters.children.push(o)
    })
    for (let o of campus) {
      if (!o.isGroup || !/^([356]号楼 · |外部|厂区|街道|门灯)/.test(o.name)) continue
      o.traverse((q) => {
        if (!q.isMesh || q.isSkinnedMesh || q.material.transparent || q.geometry.isInstancedBufferGeometry)
          return
        if (q.castShadow === true) casters.children.push(q)
      })
    }
  }
  function update(g, visible) {
    const day = g.state.day
    const c = g.camera
    const size = Math.min(
      g.quality === 2 ? 3072 : g.quality === 1 ? 2048 : 1024,
      r.capabilities.maxTextureSize,
    )
    if (!visible || day === 2) {
      control.keyEnable.value = 0
      return
    }
    control.keyEnable.value = 1
    // Pin the sun projection to the site during an orbit. Following the
    // camera high above the trees would throw away the west bank shadows.
    if (g.rooftops) at.set(-6, 0.38, 10)
    else at.set(c.position.x, Math.max(0.048, c.position.y - 1.716), c.position.z)
    const overhead = c.position.y > 23
    if (at.distanceToSquared(last) < 24 * 24 && prior === day && oldSize === size && high === overhead)
      return
    high = overhead
    if (topShadow) topShadow.visible = high
    last.copy(at)
    prior = day
    oldSize = size
    lens.position.copy(at).addScaledVector(U.weatherSun.value, 351)
    lens.lookAt(at)
    lens.updateMatrixWorld()
    // Keep the projected grid fixed as the focus of the next plate moves.
    // Without this, narrow cable shadows flicker when the guard band rolls.
    const p = lens.projectionMatrix.elements,
      view = lens.matrixWorldInverse.elements
    const px = 242 / size
    p[12] = (Math.round(view[12] / px) * px - view[12]) / 121
    p[13] = (Math.round(view[13] / px) * px - view[13]) / 121
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert()
    control.keyProject.value.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse)
    control.keyStep.value = 0.693 / size
    if (!target || target.width !== size) {
      target?.dispose()
      target = makePlate(size)
      control.keyDepth.value = target.depthTexture
    }
    const old = r.getRenderTarget(),
      sh = r.shadowMap.enabled,
      auto = r.autoClear
    try {
      r.shadowMap.enabled = false
      r.setRenderTarget(target)
      r.render(casters, lens)
      r.autoClear = false
      r.render(plants, lens)
    } finally {
      r.autoClear = auto
      r.setRenderTarget(old)
      r.shadowMap.enabled = sh
    }
  }
  return { sync, update, control }
}
