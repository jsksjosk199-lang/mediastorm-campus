import { T } from './kit.js'

// Project the program display back through the curved left lens. This uses
// the same world points, inverse LCD transform and normals as the fragment
// shader. Coverage tests stay in panel UV space even as the head turns.
// Top bevel, both sides of the barrel, and foot. These three full
// lenses are in the live cut on frames 96–143. The sliver of the
// neighbouring lens at the extreme right never forms a fourth target.
export const lensTargets = [
  [
    [0.19, 0.292],
    [0.137, 0.46],
    [0.245, 0.46],
    [0.19, 0.65],
  ],
  [
    [0.49, 0.269],
    [0.437, 0.437],
    [0.542, 0.437],
    [0.49, 0.607],
  ],
  [
    [0.758, 0.26],
    [0.71, 0.412],
    [0.805, 0.412],
    [0.758, 0.569],
  ],
]
const edge = (a, b, x, y) => (b.u - a.u) * (y - a.v) - (b.v - a.v) * (x - a.u)
function covers(a, b, c, x, y) {
  const ab = edge(a, b, x, y),
    bc = edge(b, c, x, y),
    ca = edge(c, a, x, y)
  if ((ab < 0 || bc < 0 || ca < 0) && (ab > 0 || bc > 0 || ca > 0)) return false
  const sum = ab + bc + ca
  if (Math.abs(sum) < 1e-9) return false
  // The recorded image and live view can have different aspect ratios.
  const sx = (bc * a.px + ca * b.px + ab * c.px) / sum
  const sy = (bc * a.py + ca * b.py + ab * c.py) / sum
  return Math.abs(sx) < 0.963 && Math.abs(sy) < 0.928
}
export class GlassMeter {
  constructor(surface, inverse, pins = lensTargets) {
    this.surface = surface
    this.inverse = inverse
    this.linear = new T.Matrix3().setFromMatrix4(inverse)
    this.normal = new T.Matrix3()
    this.clip = new T.Matrix4()
    this.points = []
    this.tri = []
    this.marks = pins
    this.ray = new T.Vector3()
    this.origin = new T.Vector3()
    this.unit = new T.Vector3()
    const { position, normal } = surface.geometry.attributes
    const indices = surface.geometry.index.array
    for (let i = 0; i < position.count; i++) {
      if (position.getX(i) >= 0) continue
      this.points[i] = {
        a: new T.Vector3().fromBufferAttribute(position, i),
        n: new T.Vector3().fromBufferAttribute(normal, i),
        u: 0,
        v: 0,
        px: 0,
        py: 0,
        visible: false,
      }
    }
    for (let k = 0; k < indices.length; k += 3) {
      const a = this.points[indices[k]],
        b = this.points[indices[k + 1]],
        c = this.points[indices[k + 2]]
      if (a && b && c) this.tri.push([a, b, c])
    }
  }
  inFrame(samples) {
    for (let k = 0; k < samples.length; k++) {
      const [x, y] = samples[k]
      let found = false
      for (let j = 0; j < this.tri.length; j++) {
        const [a, b, c] = this.tri[j]
        if (a.visible && b.visible && c.visible && covers(a, b, c, x, y)) {
          found = true
          break
        }
      }
      if (!found) return false
    }
    return true
  }
  read(camera) {
    const { surface, normal, linear, inverse, ray, origin, unit, clip } = this
    surface.updateWorldMatrix(true, false)
    normal.getNormalMatrix(surface.matrixWorld)
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    let inside = 0
    for (let k = 0; k < this.points.length; k++) {
      const p = this.points[k]
      if (!p) continue
      p.visible = false
      origin.copy(p.a).applyMatrix4(surface.matrixWorld)
      unit.copy(p.n).applyNormalMatrix(normal)
      ray.subVectors(origin, camera.position).normalize()
      if (ray.dot(unit) > -0.016) continue
      ray.reflect(unit).applyMatrix3(linear)
      if (ray.z > -0.001) continue
      unit.copy(origin).applyMatrix4(clip)
      if (unit.z > 1 || unit.z < -1) continue
      origin.applyMatrix4(inverse)
      if (origin.z <= 0.001) continue
      const t = -origin.z / ray.z
      p.u = 0.5 + origin.x + ray.x * t
      p.v = 0.5 + origin.y + ray.y * t
      p.px = unit.x * Math.max(1, camera.aspect / (16 / 9))
      p.py = unit.y * Math.max(1, 16 / 9 / camera.aspect)
      p.visible = true
      if (p.u > 0 && p.u < 1 && p.v > 0 && p.v < 1) inside++
    }
    this.samples = inside
    let mask = 0
    for (let i = 0; i < this.marks.length; i++) {
      if (this.inFrame(this.marks[i])) mask |= 1 << i
    }
    this.mask = mask
    return mask
  }
}
