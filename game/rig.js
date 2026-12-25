import { T, TAU, V } from './kit.js'

// One indexed draw per articulated person. Tailoring coordinates in millimetres.
const cube = new T.BoxGeometry(1, 1, 1)
const geom = new Map()
const skin = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.74,
  metalness: 0.012,
  envMapIntensity: 0.24,
})
const rgb = new T.Color()
const vec = V()
const up = V(0, 1, 0)
const cache = new Map()
export const color = (c, b) => new T.Color(c).multiplyScalar(b)
export const mix = (a, b, v) => new T.Color(a).lerp(new T.Color(b), v)
function cached(id, fn) {
  if (!geom.has(id)) geom.set(id, fn())
  return geom.get(id)
}
export function bytes(s) {
  if (!cache.has(s)) {
    if (typeof Uint8Array.fromBase64 === 'function') cache.set(s, Uint8Array.fromBase64(s).buffer)
    else {
      const raw = atob(s)
      const data = new Uint8Array(raw.length)
      for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i)
      cache.set(s, data.buffer)
    }
  }
  return cache.get(s)
}
export class Rig {
  constructor() {
    this.bones = []
    this.surfaces = []
    this.patches = []
    this.b = {}
    this.skin = []
    this.weights = []
    this.v = []
    this.c = []
    this.i = []
  }
  bone(id, parent, x, y, z) {
    const b = new T.Bone()
    b.userData.base = V(x, y, z).multiplyScalar(0.001)
    b.userData.index = this.bones.length
    b.name = id
    b.position.copy(b.userData.base)
    if (parent) {
      const p = this.b[parent]
      b.position.sub(p.userData.base)
      p.add(b)
    }
    this.bones.push(b)
    this.b[id] = b
    this.use(id)
    return b
  }
  use(id, other = id) {
    this.a = this.b[id].userData.index
    this.d = this.b[other].userData.index
  }
  get n() {
    return this.v.length / 3
  }
  vert(x, y, z, c, k = 0) {
    const col = rgb.set(c)
    this.c.push(col.r, col.g, col.b)
    this.v.push(x * 0.001, y * 0.001, z * 0.001)
    this.skin.push(this.a, this.d, 0, 0)
    this.weights.push(1 - k, k, 0, 0)
  }
  // Create a tubular surface from adjoining rings in the xz plane.
  loft(rows, c, { n = 14, flute = 0, power = 1, close = true, warp, shade } = {}) {
    const start = this.n,
      step = TAU / n
    const f = (t) => (power === 1 ? t : Math.sign(t) * Math.pow(Math.abs(t), power))
    for (let j = 0; j < rows.length; j++) {
      const [y, w, d, x = 0, z = 0, k = 0, col = c] = rows[j]
      for (let l = 0; l < n; l++) {
        const a = step * l,
          m = 1 + flute * Math.sin(5 * a + y * 0.028) + flute * 0.56 * Math.cos(3 * a - y * 0.066)
        const sx = x + w * m * f(Math.sin(a)),
          sz = z + d * m * f(Math.cos(a))
        const v = warp ? warp(sx, y, sz, a, j) : [sx, y, sz]
        const h = shade ? shade(col, a, j, y) : col
        this.vert(...v, h, k)
        if (j) {
          const a0 = start + (j - 1) * n + l,
            a1 = start + (j - 1) * n + ((l + 1) % n)
          this.i.push(a0, a1, a0 + n, a0 + n, a1, a1 + n)
        }
      }
    }
    if (close) {
      const end = start + (rows.length - 1) * n
      for (let j = 1; j < n - 1; j++) {
        this.i.push(start, start + j + 1, start + j, end, end + j, end + j + 1)
      }
    }
  }
  // Per-vertex palette for fabric, small metal details, glasses and hair.
  primitive(shape, c, x, y, z, w, h, d, q = undefined, k = 0) {
    const { array } = shape.attributes.position
    const start = this.n
    for (let i = 0; i < array.length; i += 3) {
      vec.set(array[i] * w, array[i + 1] * h, array[i + 2] * d)
      if (q) vec.applyQuaternion(q)
      this.vert(vec.x + x, vec.y + y, vec.z + z, c, k)
    }
    for (let j of shape.index.array) this.i.push(start + j)
  }
  box(x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) {
    this.primitive(
      cube,
      c,
      x,
      y,
      z,
      w,
      h,
      d,
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')),
    )
  }
  ball(x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0, n = 10) {
    const shape = cached('b' + n, () => new T.SphereGeometry(0.5, n, Math.ceil(n * 0.61)))
    this.primitive(
      shape,
      c,
      x,
      y,
      z,
      w,
      h,
      d,
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')),
    )
  }
  rod(a, b, r, c, n = 7) {
    const shape = cached('c' + n, () => new T.CylinderGeometry(1, 1, 1, n))
    const v = V(...b).sub(V(...a)),
      l = v.length()
    if (l < 0.00001) return
    this.primitive(
      shape,
      c,
      (a[0] + b[0]) * 0.5,
      (a[1] + b[1]) * 0.5,
      (a[2] + b[2]) * 0.5,
      r,
      l,
      r,
      new T.Quaternion().setFromUnitVectors(up, v.normalize()),
    )
  }
  // Tapered elliptical locks, seams and rails swept along an open curve.
  line(points, c, steps = 8, n = 6, flatten = 1) {
    const g = new T.CatmullRomCurve3(points.map((p) => V(...p)))
    const frames = g.computeFrenetFrames(steps, false)
    const start = this.n
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        point = g.getPointAt(t),
        r = t * (points.length - 1),
        i = Math.min(points.length - 2, Math.floor(r))
      const radius = T.MathUtils.lerp(points[i][3], points[i + 1][3], r - i)
      for (let l = 0; l < n; l++) {
        const s = (TAU * l) / n
        vec
          .copy(point)
          .addScaledVector(frames.normals[j], Math.cos(s) * radius)
          .addScaledVector(frames.binormals[j], Math.sin(s) * radius * flatten)
        this.vert(vec.x, vec.y, vec.z, c)
        if (j) {
          const a = start + (j - 1) * n + l,
            b = start + (j - 1) * n + ((l + 1) % n)
          this.i.push(a, b, a + n, a + n, b, b + n)
        }
      }
    }
  }
  finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.v, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3))
    const joints = this.bones.length <= 256 ? Uint8Array : Uint16Array
    g.setAttribute('skinIndex', new T.BufferAttribute(new joints(this.skin), 4))
    // Keep exactly one unit of total influence after quantization so that
    // translations cannot open cracks between coincident seam vertices.
    const packed = new Uint16Array(this.weights.length)
    for (let i = 0; i < packed.length; i += 4) {
      let total = 0,
        max = i
      for (let k = i; k < i + 4; k++) {
        const w = Math.round(Math.max(0, Math.min(1, this.weights[k])) * 65535)
        total += w
        packed[k] = w
        if (w > packed[max]) max = k
      }
      packed[max] += 65535 - total
    }
    g.setAttribute('skinWeight', new T.BufferAttribute(packed, 4, true))
    g.setIndex(this.i)
    g.computeVertexNormals()
    const mesh = new T.SkinnedMesh(g, skin),
      skel = new T.Skeleton(this.bones)
    mesh.name = 'Crew'
    mesh.add(this.bones[0])
    mesh.bind(skel)
    mesh.receiveShadow = true
    mesh.castShadow = false
    mesh.boundingSphere = new T.Sphere(V(0, 0.96, 0), 1.28)
    return mesh
  }
}
