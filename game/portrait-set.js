// The portrait room borrows a skinned mesh from the set. The skeleton,
// exposure, lights and rendering state are private to the room.
import { T, V, canvas } from './kit.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { expression } from './expression.js'
import { darkroom } from './softbox.js'
import { portraitCaster } from './surface.js'
import { softboxDirection } from './portrait-light.js'
import { nearFace } from './near-face.js'
import { smileSculpt } from './likeness.js'
const degree = Math.PI / 180
const gels = [
  // Paper, key, bounce, strip, power, fill, edge, ambient
  [0x88a2ae, 0xffeee4, 0xd9ebff, 0xffecdd, 2.42, 0.53, 2.12, 0.856],
  [0xb78464, 0xffe3c3, 0xbdd6ff, 0xffb76a, 2.7, 0.31, 2.66, 0.736],
  [0x20283c, 0xf7faff, 0x9abbff, 0xff955d, 2.29, 0.297, 3.91, 0.51],
]
export function castList(g) {
  return [...g.population.staff, ...g.population.seated]
}
function target(w, h, hdr, depth = true) {
  return new T.WebGLRenderTarget(w, h, {
    depthBuffer: depth,
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
  })
}
function mixer() {
  const material = new T.ShaderMaterial({
    uniforms: { source: { value: null } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.ConstantAlphaFactor,
    blendDst: T.OneMinusConstantAlphaFactor,
    blendSrcAlpha: T.ConstantAlphaFactor,
    blendDstAlpha: T.OneMinusConstantAlphaFactor,
    forceSinglePass: true,
    vertexShader: `varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D source;
   varying vec2 vUv;
   void main(){gl_FragColor=texture2D(source,vUv);}`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  const scene = new T.Scene()
  scene.add(mesh)
  return {
    scene,
    material,
    u: material.uniforms,
    dispose() {
      mesh.geometry.dispose()
      material.dispose()
    },
  }
}
export class PortraitSet {
  constructor(game) {
    this.game = game
    this.r = game.renderer
    this.scene = new T.Scene()
    this.eye = new T.PerspectiveCamera((2 * Math.atan(15 / 85)) / degree, 0.8, 0.5, 4)
    this.mix = mixer()
    this.finish = darkroom()
    this.people = castList(game)
    this.cover = portraitCaster()
    const hdr =
      this.r.extensions.has('EXT_color_buffer_float') && this.r.extensions.has('OES_texture_float_linear')
    this.hdr = hdr
    this.film = target(32, 40, hdr)
    this.stack = target(32, 40, hdr, false)
    this.print = target(32, 40, false, false)
    this.print.texture.colorSpace = T.SRGBColorSpace
    this.count = 0
    this.bounce = new T.HemisphereLight(0xd9ecff, 0xffdec8, 1)
    this.soft = new T.DirectionalLight()
    this.rim = new T.DirectionalLight()
    this.fill = new T.DirectionalLight()
    this.scene.add(this.bounce)
    for (const l of [this.soft, this.fill, this.rim]) {
      l.target.position.set(0, 1.6, 0)
      this.scene.add(l, l.target)
    }
    this.soft.castShadow = true
    const shadow = this.soft.shadow
    shadow.mapSize.set(768, 768)
    shadow.bias = -0.00022
    shadow.normalBias = 0.0013
    Object.assign(shadow.camera, {
      left: -0.345,
      right: 0.345,
      top: 0.34,
      bottom: -0.34,
      near: 1.03,
      far: 3.4,
    })
    shadow.camera.updateProjectionMatrix()
  }
  release() {
    if (!this.subject) return
    this.mesh.removeFromParent()
    this.mesh.skeleton.dispose()
    this.mesh.geometry.dispose()
    this.subject = null
    this.mesh = null
  }
  dispose() {
    this.release()
    for (const part of [
      this.film,
      this.stack,
      this.print,
      this.cover,
      this.soft.shadow,
      this.mix,
      this.finish,
    ])
      part.dispose()
  }
  change(id, smile) {
    const person = this.people[id]
    if (person === this.subject && this.smile === smile) return
    this.smile = smile
    this.release()
    this.subject = person
    const orig = person.actor.mesh
    this.mesh = clone(orig)
    const m = this.mesh
    const data = orig.userData
    const prior = orig.setCheeks?.(0)
    m.geometry = nearFace(
      orig.geometry,
      data.packedCounts?.[0] ?? data.ranges?.[0] ?? orig.geometry.index.count,
    )
    orig.setCheeks?.(prior)
    if (smile) smileSculpt(m.geometry, person.actor.look)
    m.scale.setScalar(1)
    m.position.set(0, 0, 0)
    m.rotation.set(0, 0, 0)
    m.castShadow = true
    m.receiveShadow = true
    m.customDepthMaterial = this.cover
    m.frustumCulled = false
    m.visible = true
    const sk = m.skeleton
    sk.pose()
    this.b = Object.fromEntries(sk.bones.map((b) => [b.name, b]))
    this.b.head.scale.copy(orig.skeleton.getBoneByName('head').scale)
    this.scene.add(m)
  }
  pose(v, seed, now = 0) {
    const b = this.b,
      angle = degree * v.turn
    const phase = 1.15 + v.id * 0.413 + now
    const breath = Math.sin(phase * 1.29)
    this.mesh.rotation.y = angle * 1.47
    b.root.position.set(0, 0.909, 0)
    b.root.rotation.set(0.012, 0, 0.003 * breath)
    b.spine.rotation.set(0.006 + 0.004 * breath, 0, -0.012 * Math.sin(seed * 1.9))
    b.head.rotation.set(0.018 + 0.005 * breath, -0.58 * angle, 0)
    const f = this.subject.actor.look.features
    expression(
      b,
      now,
      phase,
      0,
      0,
      0,
      { portrait: { yaw: 0, tilt: 0.038 * Math.sin(seed * 2.13 + v.id * 0.43) } },
      { ...f, liftScale: v.smile ? 0.64 + 0.5 * f.liftScale : 0.087 },
    )
    const lift = v.smile * (0.94 + 0.12 * Math.cos(f.seed * 0.0191))
    const splay = Math.sin(f.seed * 0.7731)
    b.lid.position.y -= 0.00032 + 0.00021 * lift
    b.squint.position.y += 0.00025 * lift
    b.squint.position.z += 0.00024 * lift
    b.head.rotation.x += lift * 0.021
    b.head.rotation.z += lift * (0.014 * splay + 0.003)
    for (const side of [-1, 1]) {
      const half = lift * (1 + 0.177 * side * splay)
      b['brow' + side].position.y += half * (0.00082 + 0.00048 * side)
      for (const key of ['corner', 'bottom']) {
        const m = b[key + side]
        m.position.x += side * 0.000715 * half
        m.position.y += 0.00139 * half
        m.position.z -= 0.00169 * half
      }
    }
    b.vermillion.position.y += 0.00013 * lift
    // Eye contact follows the lens even when the face turns towards the light.
    b.iris.position.x = -Math.sin(angle) * 0.0076
    b.iris.position.y += 0.00018 + 0.00026 * lift
    this.mesh.updateMatrixWorld(true)
    const face = b.head.localToWorld(V(0, 0.056, 0.101))
    const x = face.x * 0.71
    this.eye.position.set(x, face.y + 0.017, face.z + 1.347)
    this.eye.lookAt(x, face.y - 0.064, face.z - 0.015)
    this.eye.updateMatrixWorld(true)
  }
  expose(v, w, phase = 0) {
    this.change(v.id, v.smile)
    this.count = 0
    this.view = { ...v }
    this.pose(v, Math.sin(37 * (1 + v.id)), phase)
    const h = Math.round(w * 1.25)
    this.film.setSize(w, h)
    this.stack.setSize(w, h)
    const u = this.finish.u
    u.paper.value.set(gels[v.gel][0])
    u.recipe.value = v.gel
    u.sweep.value = v.pan / 74
    u.pixelSize.value.set(1 / w, 1 / h)
    const [, key, bounce, strip, main, fill, edge, ambient] = gels[v.gel]
    this.soft.color.set(key)
    this.soft.intensity = main
    this.fill.color.set(bounce)
    this.fill.intensity = fill
    this.rim.color.set(strip)
    this.rim.intensity = edge
    this.bounce.intensity = ambient
    this.rim.position.set(-1.56 * Math.sin(v.pan * degree * 1.5), 2.33, -1.6)
    this.fill.position.set(-1.26 * Math.sin(v.pan * degree), 1.28, 1.62)
    if (this.subject.actor.look.cap || this.subject.actor.look.beanie) this.fill.intensity *= 1.48
  }
  sample() {
    const q = this.view,
      j = this.count
    // Progressive deterministic quadrature over a softbox. Jitter the film
    // by less than half a pixel for spatial anti-aliasing at the same time.
    const k = j === 0 ? 0 : Math.sqrt((j * 0.41421356237) % 1)
    const phi = j * 2.39996323
    const side = k * Math.cos(phi),
      rise = k * Math.sin(phi)
    const pan = q.pan * degree + side * 0.39,
      lift = q.elevation * degree + rise * 0.43
    const hd = 2.04 * Math.cos(lift)
    this.soft.position.set(hd * Math.sin(pan), 1.6 + 2.04 * Math.sin(lift), hd * Math.cos(pan))
    const f = this.film,
      r = this.r
    const sx = j === 0 ? 0 : ((j * 0.75487766) % 1) - 0.5,
      sy = j === 0 ? 0 : ((j * 0.56984029) % 1) - 0.5
    this.eye.setViewOffset(f.width, f.height, sx, sy, f.width, f.height)
    r.setRenderTarget(f)
    r.setClearColor(0, 0)
    r.clear()
    r.render(this.scene, this.eye)
    this.eye.clearViewOffset()
    r.setRenderTarget(this.stack)
    if (j === 0) r.clear()
    this.mix.u.source.value = f.texture
    this.mix.material.blendAlpha = 1 / (j + 1)
    r.render(this.mix.scene, this.finish.eye)
    this.count++
  }
  withRenderer(run) {
    const r = this.r
    const target = r.getRenderTarget(),
      clear = r.autoClear
    const color = r.getClearColor(new T.Color()),
      alpha = r.getClearAlpha()
    const viewport = r.getViewport(new T.Vector4()),
      rect = r.getScissor(new T.Vector4()),
      scissor = r.getScissorTest()
    const enabled = r.shadowMap.enabled,
      auto = r.shadowMap.autoUpdate
    const previous = softboxDirection.value.clone()
    const a = this.view.pan * degree,
      h = this.view.elevation * degree
    try {
      softboxDirection.value.set(Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h), 1)
      r.setScissorTest(false)
      r.autoClear = false
      r.shadowMap.enabled = true
      r.shadowMap.autoUpdate = true
      return run()
    } finally {
      softboxDirection.value.copy(previous)
      r.shadowMap.enabled = enabled
      r.shadowMap.autoUpdate = auto
      r.setClearColor(color, alpha)
      r.autoClear = clear
      r.setViewport(viewport)
      r.setScissor(rect)
      r.setScissorTest(scissor)
      r.setRenderTarget(target)
    }
  }
  develop() {
    this.finish.u.film.value = this.stack.texture
    this.r.render(this.finish.scene, this.finish.eye)
  }
  render(element, more = 1) {
    this.withRenderer(() => {
      for (let i = 0; i < more; i++) this.sample()
      const r = this.r
      r.setRenderTarget(null)
      const box = element.getBoundingClientRect(),
        size = r.getSize(new T.Vector2())
      const x = (box.left * size.x) / innerWidth,
        y = ((innerHeight - box.bottom) * size.y) / innerHeight
      const w = (box.width * size.x) / innerWidth,
        h = (box.height * size.y) / innerHeight
      r.setViewport(x, y, w, h)
      r.setScissor(x, y, w, h)
      r.setScissorTest(true)
      this.develop()
    })
  }
  photo(v, w = 1200, samples = 12) {
    this.expose(v, w)
    return this.withRenderer(() => {
      const r = this.r,
        h = this.film.height
      for (let i = 0; i < samples; i++) this.sample()
      this.print.setSize(w, h)
      r.setRenderTarget(this.print)
      this.develop()
      const cv = canvas(w, h),
        ctx = cv.getContext('2d')
      const image = ctx.createImageData(w, h)
      const buf = new Uint8Array(w * h * 4)
      r.readRenderTargetPixels(this.print, 0, 0, w, h, buf)
      for (let y = 0; y < h; y++)
        image.data.set(buf.subarray(y * w * 4, (y + 1) * w * 4), (h - y - 1) * w * 4)
      ctx.putImageData(image, 0, 0)
      return cv
    })
  }
}
