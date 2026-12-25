// Metre-scale lofts and swept trim. +X points to the right of the driver,
// +Y is up, -Z is forward. The origin is on the road, midway between axles.
import { T, V, clamp, lerp, TAU } from './kit.js'
import { Faces, ink, up, right, ahead } from './stagecraft.js'

export const sides = [-1, 1]
export const leather = (rgb = 0x272830, gain = 0.83) => ink(rgb, 12, 0.52, gain, 1)
export const suede = (rgb = 0x393c40, gain = 1.32) => ink(rgb, 12, 0.745, gain, 2)
export const weave = ink(0x272b32, 12, 0.318, 0.41, 3)
export const black = ink(0x17181c, 0, 0.56)
export const rubber = ink(0x17191b, 1, 0.824)
export const seam = ink(0x0a0b0e, 1, 0.742)
export const metal = (hex = 0xc2c9d1, r = 0.264) => ink(hex, 2, r)
export const chrome = metal(0xc5d0d9, 0.129),
  steel = metal(0x828794, 0.311),
  alloy = metal(0x464851, 0.243)
export const lacquer = ink(0xffffff, 3, 0.21)
export const carbon = ink(0x1a1c1e, 4, 0.287),
  graphite = ink(0x212329, 4, 0.154)
export const glass = ink(0x101e28, 5, 0.074),
  lens = ink(0x7e96b8, 5, 0.049),
  tint = ink(0x111a28, 5, 0.085)
export const light = (hex, power = 1, channel = 0) => ink(hex, 6, 0.19, power, channel)
export const sign = (type = 0) => ink(0xffffff, 7, 0.382, type)
export const wheel = ink(0x1e2023, 8, 0.816),
  carbonDisk = ink(0x6b6861, 9, 0.422)
export const stitch = ink(0x524f50, 0, 0.717)
export const ember = ink(0xb91908, 3, 0.301, 0.844, 1)
export const ease = (x, a, b) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
export const mid = (a, b, t) => a.clone().lerp(b, t)
export const add = (p, x = 0, y = 0, z = 0) => V(p.x + x, p.y + y, p.z + z)

// Monotone cubic Hermite through points of uneven spacing. Flat shoulders
// remain flat at a crest and the lip cannot overshoot the wheel cut-out.
export function spline(keys) {
  const s = keys.map((p, i) => {
    const next = keys[i + 1],
      prev = keys[i - 1]
    return p.map((v, j) => {
      if (!j) return 0
      const a = prev ? (v - prev[j]) / (p[0] - prev[0]) : 0
      const b = next ? (next[j] - v) / (next[0] - p[0]) : 0
      if (!prev) return b
      if (!next) return a
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
    })
  })
  return (x, k = 1) => {
    let j = 0
    while (j < keys.length - 2 && x > keys[j + 1][0]) j++
    const a = keys[j],
      b = keys[j + 1],
      h = b[0] - a[0]
    const t = clamp((x - a[0]) / h, 0, 1),
      u = 1 - t
    return (
      (1 + 2 * t) * u * u * a[k] + (1 + 2 * u) * t * t * b[k] + h * t * u * (s[j][k] * u - s[j + 1][k] * t)
    )
  }
}

// Smoothing is local to each patch. Intentional panel breaks and shut lines
// split the normals; edges of consecutive samples share the same vertices.
export class Coach extends Faces {
  patch(n, m, fn, skin, hint = up, wrapU = false, wrapV = false, uv = null) {
    const pts = [],
      base = this.size,
      inc = n + 1
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) pts.push(fn(i / n, j / m, i, j))
    let flip = null
    const vec = V(),
      a = V(),
      b = V()
    for (let j = 0; j <= m; j++) {
      for (let i = 0; i <= n; i++) {
        const k = j * inc + i
        const prev = i ? k - 1 : wrapU ? k + n - 1 : k
        const next = i < n ? k + 1 : wrapU ? k - n + 1 : k
        const below = j ? k - inc : wrapV ? k + inc * (m - 1) : k
        const above = j < m ? k + inc : wrapV ? k - inc * (m - 1) : k
        a.subVectors(pts[next], pts[prev])
        b.subVectors(pts[above], pts[below])
        const p = pts[k]
        const desired = typeof hint === 'function' ? hint(p, i / n, j / m) : hint
        vec.crossVectors(a, b).normalize()
        if (vec.lengthSq() < 0.26) vec.copy(desired).normalize()
        if (flip === null && Math.abs(vec.dot(desired)) > 0.024) flip = vec.dot(desired) < 0
        if (flip) vec.negate()
        const code = typeof skin === 'function' ? skin(i / n, j / m, p) : skin
        const [s, t] = uv ? uv(i / n, j / m, p) : [i / n, j / m]
        this.vertex(p, vec, s, t, code)
        if (i && j) {
          const h = base + k
          if (flip) this.index.push(h - inc - 1, h - 1, h - inc, h - 1, h, h - inc)
          else this.index.push(h - inc - 1, h - inc, h - 1, h - 1, h - inc, h)
        }
      }
    }
  }
  band(n, from, to, skin, hint = up, steps = 1) {
    this.patch(n, steps, (s, t) => mid(from(s), to(s), t), skin, hint)
  }
  // Smooth, round cross section. A transported frame avoids an arbitrary
  // change of orientation at a vertical tangent.
  hose(count, fn, radius, skin, sides = 5, axis = up, closed = false) {
    const knots = [],
      normals = [],
      binormals = []
    for (let i = 0; i <= count; i++) knots.push(fn(i / count))
    for (let i = 0; i <= count; i++) {
      const a = knots[i ? i - 1 : closed ? count - 1 : i],
        b = knots[i < count ? i + 1 : closed ? 1 : i]
      const t = b.clone().sub(a).normalize()
      let old = i ? normals[i - 1] : axis
      if (Math.abs(old.dot(t)) > 0.992) old = Math.abs(t.x) < 0.83 ? right : ahead
      binormals.push(V().crossVectors(t, old).normalize())
      normals.push(V().crossVectors(binormals[i], t).normalize())
    }
    const normal = (i, m) =>
      V()
        .addScaledVector(normals[i], Math.cos(m * TAU))
        .addScaledVector(binormals[i], Math.sin(m * TAU))
    this.patch(
      count,
      sides,
      (s, t, i) =>
        knots[i].clone().addScaledVector(normal(i, t), typeof radius === 'function' ? radius(s) : radius),
      skin,
      (p, s, t) => normal(Math.round(s * count), t),
      closed,
      true,
    )
  }
  hosePath(path, radius, skin, sides = 5) {
    const c = new T.CatmullRomCurve3(path)
    this.hose(Math.max(4, (path.length - 1) * 4), (s) => c.getPoint(s), radius, skin, sides)
  }
  disk(p, axis, radius, skin, n = 24, hole = 0.0001, reference = up) {
    const r = V()
        .crossVectors(axis, Math.abs(axis.y) < 0.99 ? reference : right)
        .normalize(),
      u = V().crossVectors(r, axis)
    this.patch(
      n,
      1,
      (s, t) =>
        p
          .clone()
          .addScaledVector(r, lerp(hole, radius, t) * Math.cos(s * TAU))
          .addScaledVector(u, lerp(hole, radius, t) * Math.sin(s * TAU)),
      skin,
      axis,
      true,
    )
  }
  squash(center, rx, ry, rz, skin, steps = 13, rows = 7) {
    this.patch(
      steps,
      rows,
      (s, t) => {
        const a = TAU * s,
          b = (t - 0.5) * 3.129
        return add(center, rx * Math.cos(a) * Math.cos(b), ry * Math.sin(b), rz * Math.sin(a) * Math.cos(b))
      },
      skin,
      (p) => p.clone().sub(center).normalize(),
      true,
    )
  }
}
