import { T, PI, TAU, V } from './spatial.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export { T, PI, TAU, V }
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x))
export function random(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export const rng = random(4208),
  pick = (a) => a[Math.floor(rng() * a.length)]
export function canvas(w, h, fn, readback = !!fn) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  // Most art is drawn once into an atlas and uploaded. Avoid a GPU readback
  // for every individual sheet during the first frame.
  const g = el.getContext('2d', readback ? { willReadFrequently: true } : undefined)
  fn?.(g, w, h)
  return el
}
export function texture(c, repeat) {
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  if (repeat) {
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.repeat.set(...repeat)
  }
  return tex
}
export const cn = '"Microsoft YaHei","PingFang SC",sans-serif',
  en = 'Bahnschrift,"Arial Black",Arial,' + cn
export function txt(g, s, x, y, sz, col, align = 'center', font = cn, weight = 800, max) {
  g.font = weight + ' ' + sz + 'px ' + font
  g.fillStyle = col
  g.textAlign = align
  g.textBaseline = 'middle'
  if (max) g.fillText(s, x, y, max)
  else g.fillText(s, x, y)
}
export function mark(g, x, y, size, col = '#fff') {
  g.save()
  g.translate(x, y)
  g.scale(size / 100, size / 100)
  g.fillStyle = col
  for (let i = 0; i < 6; i++) {
    g.beginPath()
    g.moveTo(-22, -43)
    g.lineTo(22.5, -43)
    g.lineTo(35.5, -20)
    g.lineTo(-8.5, -20)
    g.closePath()
    g.fill()
    g.rotate(PI / 3)
  }
  g.restore()
}
export function paint(color) {
  return (g, w, h) => {
    g.fillStyle = color
    g.fillRect(0, 0, w, h)
  }
}
const smooth = new T.SphereGeometry(0.5, 12, 8)
// An ergonomic back has a soft lumbar bulge, a flared top and a shallow
// return along either edge. All office colours reuse this small index buffer.
function chairBack() {
  const g = new T.BufferGeometry(),
    v = [],
    idx = []
  const ring = [
    [-0.5, 0.064, 0.09, 0.61],
    [-0.486, 0.327, 0.29, 0.566],
    [-0.429, 0.417, 0.485, 0.54],
    [-0.221, 0.434, 0.462, 0.628],
    [0.006, 0.416, 0.324, 0.098],
    [0.241, 0.446, 0.348, -0.355],
    [0.413, 0.496, 0.44, -0.555],
    [0.475, 0.437, 0.405, -0.615],
    [0.495, 0.271, 0.339, -0.627],
    [0.5, 0.027, 0.066, -0.637],
  ]
  const curve = (t) => Math.sign(t) * Math.abs(t) ** 0.51,
    n = 12
  for (let k = 0; k < ring.length; k++) {
    const [y, r, d, t] = ring[k]
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n,
        x = curve(Math.sin(a))
      v.push(x * r, y, t + d * curve(Math.cos(a)) + 0.591 * x * x)
      if (k) {
        const p = (k - 1) * n + i,
          q = (k - 1) * n + ((i + 1) % n)
        idx.push(p, q, p + n, p + n, q, q + n)
      }
    }
  }
  for (let i = 1; i < n - 1; i++) {
    const j = (ring.length - 1) * n
    idx.push(0, i + 1, i, j, i + j, i + j + 1)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
// The repaint has a narrow return at each corner. A 12-edge prism catches
// the moving highlight while leaving the cap and long flat faces planar.
function postProfile() {
  const outline = new T.Shape()
  const radius = 0.014,
    half = 0.5 - radius
  for (let i = 0; i < 4; i++) {
    const cx = i === 0 || i === 3 ? half : -half
    const cy = i < 2 ? half : -half
    for (let j = 0; j <= 2; j++) {
      const a = ((i + j / 2) * PI) / 2
      const x = cx + radius * Math.cos(a),
        y = cy + radius * Math.sin(a)
      if (i === 0 && j === 0) outline.moveTo(x, y)
      else outline.lineTo(x, y)
    }
  }
  outline.closePath()
  return new T.ExtrudeGeometry(outline, { depth: 1, bevelEnabled: false })
    .translate(0, 0, -0.5)
    .rotateX(-PI / 2)
}
const shapes = {
  panelPost: postProfile(),
  chairBack: chairBack(),
  box: new T.BoxGeometry(),
  round: new RoundedBoxGeometry(1, 1, 1, 1, 0.115),
  roll: new RoundedBoxGeometry(1, 1, 1, 2, 0.235),
  ball: smooth,
  rock: new T.DodecahedronGeometry(0.5, 0),
  leaf: new T.IcosahedronGeometry(0.5, 0),
  pole: new T.CylinderGeometry(0.5, 0.5, 1, 10),
  cyl: new T.CylinderGeometry(0.5, 0.5, 1, 24),
  cone: new T.CylinderGeometry(0.24, 0.5, 1, 10),
  spike: new T.ConeGeometry(0.5, 1, 8),
  ring: new T.TorusGeometry(0.43, 0.07, 8, 28),
  hoop: new T.TorusGeometry(0.475, 0.025, 6, 32),
  quad: new T.PlaneGeometry(),
}
const up = V(0, 1, 0)
export const matL = new T.MeshStandardMaterial({ roughness: 0.77, metalness: 0.024, envMapIntensity: 0.13 })
export const matMetal = new T.MeshStandardMaterial({
  roughness: 0.322,
  metalness: 0.68,
  envMapIntensity: 0.65,
})
export const matGloss = new T.MeshStandardMaterial({
  roughness: 0.253,
  metalness: 0.063,
  envMapIntensity: 0.37,
})
export const matLit = new T.MeshBasicMaterial({ toneMapped: false })
// Geometry workers have no document and never draw the contact sprite.
const shadowTex =
  typeof document === 'undefined'
    ? null
    : texture(
        canvas(128, 128, (g) => {
          const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
          grad.addColorStop(0, 'rgba(19,24,32,.92)')
          grad.addColorStop(0.38, 'rgba(22,30,47,.67)')
          grad.addColorStop(0.74, 'rgba(23,32,48,.22)')
          grad.addColorStop(1, 'rgba(27,32,44,0)')
          g.fillStyle = grad
          g.fillRect(0, 0, 128, 128)
        }),
      )
export const shadeMat = new T.MeshBasicMaterial({
  map: shadowTex,
  transparent: true,
  depthWrite: false,
  opacity: 0.48,
})
export function blob(w, d) {
  const mesh = new T.Mesh(shapes.quad, shadeMat)
  mesh.scale.set(w, d, 1)
  mesh.rotation.x = -PI / 2
  mesh.renderOrder = 1
  return mesh
}
const planeMat = new Map()
export function flatMat(tex, basic = false, transparent = false, double = false, opacity = 1) {
  const key = tex.uuid + '-' + basic + '-' + transparent + '-' + double + '-' + opacity
  if (!planeMat.has(key)) {
    const C = basic ? T.MeshBasicMaterial : T.MeshStandardMaterial
    const m = new C({
      map: tex,
      transparent,
      opacity,
      side: double ? T.DoubleSide : T.FrontSide,
      depthWrite: !transparent,
      alphaTest: transparent ? 0.003 : 0,
    })
    if (basic) m.toneMapped = false
    else {
      m.roughness = 0.68
      m.metalness = 0.013
      m.envMapIntensity = 0.14
    }
    planeMat.set(key, m)
  }
  return planeMat.get(key)
}
const attrib = new T.Object3D()
const atlasses = []
function tile(w, h, draw, res) {
  let W = Math.min(1536, Math.max(36, Math.round(res || w * 130))),
    H = Math.round((W * h) / w)
  if (H > 1024) {
    W = Math.round((W * 1024) / H)
    H = 1024
  }
  H = Math.max(H, 12)
  let a = atlasses[atlasses.length - 1]
  if (a && a.x + W + 4 > 2048) {
    a.y += a.r + 6
    a.x = 3
    a.r = 0
  }
  if (!a || a.y + H + 4 > 2048) {
    const cv = canvas(2048, 2048, null, true)
    const map = texture(cv)
    map.anisotropy = 4
    a = { cv, g: cv.getContext('2d'), x: 3, y: 3, r: 0, map }
    atlasses.push(a)
  }
  const { g, x, y, map } = a
  g.save()
  g.translate(x, y)
  g.beginPath()
  g.rect(0, 0, W, H)
  g.clip()
  draw(g, W, H)
  g.restore()
  a.r = Math.max(a.r, H)
  a.x += W + 6
  map.needsUpdate = true
  return { map, x, y, W, H }
}
const memoTiles = new Map()
// Batched, code-drawn architecture. Local axes for facades face +Z.
export class Batch {
  constructor(parent, name, actor = false) {
    this.group = new T.Group()
    this.group.name = name
    parent?.add(this.group)
    this.mx = new T.Matrix4()
    this.geo = new Map()
    this.decals = new Map()
    this.actor = actor
    this.shadow = true
    this.surface = matL
  }
  at(x, y, z, yaw, fn, s = 1, rx = 0, rz = 0) {
    const prev = this.mx
    attrib.position.set(x, y, z)
    attrib.rotation.set(rx, yaw, rz, 'YXZ')
    attrib.scale.setScalar(s)
    attrib.updateMatrix()
    this.mx = prev.clone().multiply(attrib.matrix)
    fn(this)
    this.mx = prev
  }
  finishAs(m, fn) {
    const last = this.surface
    this.surface = this.actor ? matL : m
    fn(this)
    this.surface = last
  }
  metal(fn) {
    this.finishAs(matMetal, fn)
  }
  gloss(fn) {
    this.finishAs(matGloss, fn)
  }
  add(mesh) {
    mesh.updateMatrix()
    mesh.applyMatrix4(this.mx)
    this.group.add(mesh)
    return mesh
  }
  mesh(geo, mat, casts = true) {
    const mesh = new T.Mesh(geo, mat)
    mesh.castShadow = casts && this.shadow
    mesh.receiveShadow = true
    return this.add(mesh)
  }
  put(type, x, y, z, w, h, d, color, ry = 0, rx = 0, rz = 0, lit = false, q) {
    const key = type + (lit ? '-lit' : this.surface.id + (this.shadow ? '' : '-off'))
    let arr = this.geo.get(key)
    if (!arr) {
      arr = []
      arr.shape = shapes[type]
      arr.mat = lit ? matLit : this.surface
      arr.casts = !lit && this.shadow && type !== 'quad'
      this.geo.set(key, arr)
    }
    attrib.position.set(x, y, z)
    attrib.scale.set(w, h, d)
    if (q) attrib.quaternion.copy(q)
    else attrib.rotation.set(rx, ry, rz, 'YXZ')
    attrib.updateMatrix()
    arr.push([new T.Matrix4().multiplyMatrices(this.mx, attrib.matrix), new T.Color(color)])
  }
  box(...a) {
    this.put('box', ...a)
  }
  round(...a) {
    this.put('round', ...a)
  }
  roll(...a) {
    this.put('roll', ...a)
  }
  ball(...a) {
    this.put('ball', ...a)
  }
  rock(...a) {
    this.put('rock', ...a)
  }
  pole(...a) {
    this.put('pole', ...a)
  }
  cyl(...a) {
    this.put('cyl', ...a)
  }
  cone(...a) {
    this.put('cone', ...a)
  }
  lit(x, y, z, w, h, d, c, ry = 0, rx = 0, rz = 0) {
    this.put('box', x, y, z, w, h, d, c, ry, rx, rz, true)
  }
  rod(x, y, z, xe, ye, ze, r, c, type = 'pole', lit = false) {
    const v = V(xe - x, ye - y, ze - z),
      l = v.length()
    if (!l) return
    this.put(
      type,
      (x + xe) / 2,
      (y + ye) / 2,
      (z + ze) / 2,
      r * 2,
      l,
      r * 2,
      c,
      0,
      0,
      0,
      lit,
      new T.Quaternion().setFromUnitVectors(up, v.normalize()),
    )
  }
  plane(x, y, z, w, h, ry, rx, mat, uv, rz = 0) {
    const p = shapes.quad.clone()
    if (uv) {
      const { x: u, y: v, W, H } = uv,
        attr = p.attributes.uv
      for (let i = 0; i < attr.count; i++)
        attr.setXY(
          i,
          (u + 0.5 + attr.getX(i) * (W - 1)) / 2048,
          1 - (v + 0.5 + (1 - attr.getY(i)) * (H - 1)) / 2048,
        )
    }
    attrib.position.set(x, y, z)
    attrib.rotation.set(rx, ry, rz, 'YXZ')
    attrib.scale.set(w, h, 1)
    attrib.updateMatrix()
    p.applyMatrix4(new T.Matrix4().multiplyMatrices(this.mx, attrib.matrix))
    if (!this.decals.has(mat)) this.decals.set(mat, [])
    this.decals.get(mat).push(p)
  }
  sign(x, y, z, w, h, ry, draw, opt = {}) {
    const { key, res, rx = 0, rz = 0, basic = true, alpha = true, double = false } = opt
    const t = (key && memoTiles.get(key)) || tile(w, h, draw, res)
    if (key) memoTiles.set(key, t)
    this.plane(x, y, z, w, h, ry, rx, flatMat(t.map, basic, alpha, double), t, rz)
  }
  text(x, y, z, w, h, ry, str, col = '#fff', bg, params = {}) {
    const { size = 0.79, font = en, weight = 800 } = params
    this.sign(
      x,
      y,
      z,
      w,
      h,
      ry,
      (g, W, H) => {
        if (bg) paint(bg)(g, W, H)
        txt(g, str, W / 2, H * 0.535, H * size, col, 'center', font, weight, W * 0.965)
      },
      { key: str + '-' + col + bg + w + '/' + h + '-' + size, ...params },
    )
  }
  floorText(x, z, w, h, ry, str, col = '#fff', y = 0.028, params = {}) {
    this.text(x, y, z, w, h, ry, str, col, null, { rx: -PI / 2, basic: false, ...params })
  }
  shade(x, z, w, d, y = 0.022, ry = 0) {
    this.plane(x, y, z, w, d, ry, -PI / 2, shadeMat)
  }
  finish() {
    if (this.actor) {
      for (const material of [matL, matLit]) {
        const all = []
        for (const arr of this.geo.values()) {
          if (arr.mat !== material) continue
          for (const [m, col] of arr) {
            const g = arr.shape.index ? arr.shape.toNonIndexed() : arr.shape.clone()
            g.applyMatrix4(m)
            const n = g.attributes.position.count,
              c = new Float32Array(n * 3)
            for (let i = 0; i < n; i++) col.toArray(c, i * 3)
            g.setAttribute('color', new T.BufferAttribute(c, 3))
            all.push(g)
          }
        }
        if (all.length) {
          const geo = mergeGeometries(all)
          const mesh = new T.Mesh(geo, material === matLit ? actorLit : actorMat)
          mesh.castShadow = material === matL
          mesh.receiveShadow = mesh.castShadow
          this.group.add(mesh)
        }
      }
    } else
      for (const arr of this.geo.values()) {
        const mesh = new T.InstancedMesh(arr.shape, arr.mat, arr.length)
        let i = 0
        for (const [m, c] of arr) {
          mesh.setMatrixAt(i, m)
          mesh.setColorAt(i++, c)
        }
        mesh.castShadow = arr.casts
        mesh.receiveShadow = arr.mat !== matLit
        mesh.computeBoundingSphere()
        this.group.add(mesh)
      }
    for (const [mat, planes] of this.decals) {
      const mesh = new T.Mesh(mergeGeometries(planes), mat)
      mesh.receiveShadow = !mat.isMeshBasicMaterial
      if (mat.alphaTest > 0.2) mesh.castShadow = this.shadow
      mesh.renderOrder = mat === shadeMat ? 1 : mat.transparent ? 2 : 0
      this.group.add(mesh)
    }
    this.geo.clear()
    this.decals.clear()
    return this.group
  }
}
const actorMat = new T.MeshStandardMaterial({ roughness: 0.69, envMapIntensity: 0.17, vertexColors: true }),
  actorLit = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
export const buildingAt = (buildings, x, z, p = 0) =>
  buildings.find((h) => h.x0 - p < x && x < h.x1 + p && h.z0 - p < z && z < h.z1 + p)
export function disposeTree(g) {
  g.traverse((o) => {
    if (o.isMesh) {
      o.geometry.dispose()
      o.dispose?.()
    }
  })
  g.removeFromParent()
}
