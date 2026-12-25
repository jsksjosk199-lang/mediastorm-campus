import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { boughs } from './boughs.js'

function make(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingQuality = 'high'
  return { c, ctx }
}
function release(root) {
  const active = new Set()
  root.traverse((o) => {
    if (!o.isMesh) return
    o.geometry.dispose()
    for (const k of Object.values(o.material)) if (k?.isTexture) active.add(k)
    o.material.dispose()
  })
  for (const m of active) {
    m.image?.close?.()
    m.dispose()
  }
}
const V = (x, y, z) => new T.Vector3(x, y, z),
  D = Math.PI * 2
window.nursery = async (names) => {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setClearColor(0, 0)
  renderer.setSize(896, 896)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    c = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 100)
  const hemi = new T.HemisphereLight(0xfff9dc, 0x8e997d, 1.867)
  const sun = new T.DirectionalLight(0xfffacc, 3.187)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(2048)
  sun.shadow.normalBias = 0.006
  sun.shadow.bias = -0.000183
  sun.shadow.radius = 2.155
  scene.add(hemi, sun, sun.target)
  const loading = new GLTFLoader(),
    sheet = make(2048, Math.ceil(names.length / 2) * 512)
  const bases = [],
    models = [],
    fronds = make(1536, 768)
  for (let j = 0; j < names.length; j++) {
    const key = names[j]
    const { scene: root } = await loading.loadAsync(key + '/' + key + '_1k.gltf')
    scene.add(root)
    root.updateMatrixWorld(true)
    let count = 0
    root.traverse((o) => {
      if (!o.isMesh) return
      count += o.geometry.index.count / 3
      o.castShadow = true
      o.receiveShadow = true
      o.material.side = T.DoubleSide
      o.material.alphaTest = 0.392
      o.material.depthWrite = true
      o.material.transparent = false
      o.material.roughness = 0.795
      o.material.metalness = 0
    })
    const bounds = new T.Box3().setFromObject(root, true)
    const box = bounds.getSize(V()),
      mid = bounds.getCenter(V())
    console.log('source', key, count, ...box.toArray().map((x) => x.toFixed(3)))
    const dist = box.length() + 0.03
    sun.position.copy(mid).addScaledVector(V(-0.257, 0.887, 0.388), dist * 1.97)
    sun.target.position.copy(mid)
    Object.assign(sun.shadow.camera, {
      left: -dist * 0.58,
      right: dist * 0.58,
      top: dist * 0.58,
      bottom: -dist * 0.58,
      near: dist * 0.3,
      far: dist * 3,
    })
    sun.shadow.camera.updateProjectionMatrix()
    for (let k = 0; k < 2; k++) {
      const angle = (k ? 0.269 : 0.044) * D
      const f = V(Math.sin(angle), 0, Math.cos(angle)),
        right = V(f.z, 0, -f.x)
      let low = Infinity,
        high = -Infinity
      const v = V()
      root.traverse((o) => {
        if (!o.isMesh) return
        const p = o.geometry.attributes.position
        for (let i = 0; i < p.count; i++) {
          const a = right.dot(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld))
          if (a < low) low = a
          if (a > high) high = a
        }
      })
      const w = (high - low) * 1.044,
        h = box.y * 1.044
      const center = V(0, mid.y, 0).addScaledVector(right, (high + low) * 0.5)
      c.position.copy(center).addScaledVector(f, dist * 1.812)
      c.lookAt(center)
      Object.assign(c, { left: -w * 0.5, right: w * 0.5, top: h * 0.5, bottom: -h * 0.5, far: dist * 4 })
      c.updateProjectionMatrix()
      renderer.render(scene, c)
      const i = j * 2 + k,
        dx = (i % 4) * 512,
        dy = Math.floor(i / 4) * 512
      sheet.ctx.drawImage(renderer.domElement, dx, dy, 512, 512)
      bases.push([
        w / box.y,
        h / box.y,
        0.5 - ((high + low) * 0.5) / w,
        (0 - bounds.min.y + 0.022 * box.y) / h,
      ])
    }
    if (j < 4) {
      const model = await boughs(root, box, bounds)
      models.push(model)
      const front = V(0, 0, 1)
      const selection = V(),
        radii = V()
      root.traverse((o) => {
        if (!o.isMesh) return
        if (!/(branch|leaves)/.test(o.material.name)) {
          o.visible = false
          return
        }
        o.material.onBeforeCompile = (s) => {
          s.uniforms.branch = { value: selection }
          s.uniforms.ellipsoid = { value: radii }
          s.vertexShader =
            'varying vec3 botanical;\n' +
            s.vertexShader.replace(
              '#include <project_vertex>',
              'botanical=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>',
            )
          s.fragmentShader =
            'varying vec3 botanical; uniform vec3 branch; uniform vec3 ellipsoid;\n' +
            s.fragmentShader.replace(
              '#include <clipping_planes_fragment>',
              'vec3 t=(botanical-branch)/ellipsoid;if(dot(t,t)>1.0+.12*sin(7.*t.y+4.*t.x)+.15*cos(8.4*t.x-4.*t.z)) discard;',
            )
        }
        o.material.needsUpdate = true
      })
      for (let k = 0; k < 2; k++) {
        const [x, y, z, r, h] = model.mass[k === 1 ? 6 : 1]
        const size = Math.max(r * 1.49, h * 1.73) * box.y
        selection.set(x * box.y, y * box.y + bounds.min.y, z * box.y)
        radii.set(size, size * 0.852, size)
        front.set(Math.sin(j + k * 3), 0.044 + 0.141 * k, Math.cos(j + k * 3)).normalize()
        c.position.copy(selection).addScaledVector(front, dist)
        c.lookAt(selection)
        const crop = size * 1.176
        Object.assign(c, { left: -crop, right: crop, top: crop * 0.868, bottom: -crop * 0.868 })
        c.updateProjectionMatrix()
        renderer.render(scene, c)
        const id = j * 2 + k
        fronds.ctx.drawImage(renderer.domElement, (id % 4) * 384, Math.floor(id / 4) * 384, 384, 384)
      }
    }
    scene.remove(root)
    release(root)
  }
  renderer.dispose()
  return {
    maps: { full: sheet.c.toDataURL('image/webp', 0.87), detail: fronds.c.toDataURL('image/webp', 0.915) },
    bases,
    models,
  }
}
