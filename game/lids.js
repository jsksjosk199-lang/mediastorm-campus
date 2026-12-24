import { clamp, TAU } from './kit.js'
import { color, mix } from './rig.js'

// Matching edge loops of the eye openings in the two cropped head meshes.
// Each tear line follows the *deformed* face and copies its exact skin weights.
const upper = [11, 12, 17, 19, 7, 0, 1, 6, 5, 4, 3, 2, 25]
const lower = [11, 13, 8, 9, 10, 26, 15, 16, 18, 20, 21, 22, 14, 27, 23, 24, 25]
export function eyelidEdges(m, a, first) {
  for (const s of [-1, 1]) {
    const off = s > 0 ? m.headEnd - 28 : first + (a.f ? 2167 : 2134)
    const cross = (loop) =>
      loop
        .map((j) => {
          const index = off + j
          return [m.v[index * 3] * 1000 * s, m.v[index * 3 + 1] * 1000 - 1642]
        })
        .sort((a, b) => a[0] - b[0])
    let top = cross(upper),
      bottom = cross(lower)
    const at = (path, x) => {
      for (let k = 1; k < path.length; k++) {
        const [u, y1] = path[k - 1],
          [v, y2] = path[k]
        if (v >= x) return y1 + (y2 - y1) * clamp((x - u) / Math.max(0.001, v - u), 0, 1)
      }
      return path[path.length - 1][1]
    }
    // From the tear duct to the outer corner the lower lid is a soft arc.
    // Move the surrounding cheek with the edge, so it never detaches.
    const inner = bottom[0][0],
      outer = bottom.at(-1)[0],
      span = outer - inner
    for (let i = first; i < m.headEnd; i++) {
      const k = 3 * i,
        x = m.v[k] * s * 1000,
        y = m.v[k + 1] * 1000 - 1642,
        z = m.v[k + 2] * 1000 - 77
      const t = (x - inner) / span
      if (t < -0.09 || t > 1.09 || y < -20 || y > 11 || z < 3) continue
      const curve =
        -0.916 * Math.exp(-(((t - 0.534) / 0.223) ** 2)) +
        1.045 * Math.exp(-(((t - 0.165) / 0.135) ** 2)) +
        0.488 * Math.exp(-(((t - 0.802) / 0.134) ** 2))
      const low = at(bottom, x),
        high = at(top, x)
      const amount = clamp((high - y) / Math.max(0.54, high - low), 0, 1) * clamp(1 - (low - y) / 13, 0, 1)
      const shape = clamp(Math.min(t, 1 - t) * 13, 0, 1) * clamp((z - 3) / 5, 0, 1)
      m.v[k + 1] += curve * amount * shape * 0.001
      m.v[k + 2] += 0.000226 * shape * clamp(1 - Math.abs(y - low) / 3.47, 0, 1)
      // Warm, recessed medial corner.
      const pink =
        clamp((0.205 - t) * 6, 0, 1) *
        clamp((t + 0.09) * 10, 0, 1) *
        clamp(1 - Math.abs(y - low - 0.41) / 3.3, 0, 1)
      m.c[k + 1] *= 1 - 0.206 * pink
      m.c[k + 2] *= 1 - 0.203 * pink
    }
    top = cross(upper)
    bottom = cross(lower)
    const channel = m.cornea.find((q) => q.side === s)
    // The temporal corner recedes behind the cheek. Tuck the outer quadrant
    // inside the socket even on the narrowest facial profile.
    const cx = s * m.v[3 * channel.first] * 1000
    for (let i = channel.first; i < channel.last; i++) {
      const x = s * m.v[3 * i] * 1000 - cx
      const f = clamp((x / (outer - cx) - 0.319) / 0.681, 0, 1.35)
      m.v[3 * i + 2] -= (a.f ? 0.00317 : 0.00474) * f * f
    }
    channel.upper = (x) => at(top, x)
    channel.lower = (x) => at(bottom, x)
    const apply = (index, upperFlag) => {
      const x = m.v[index * 3] * s * 1e3,
        y = m.v[index * 3 + 1] * 1e3 - 1642,
        z = m.v[index * 3 + 2] * 1e3 - 77
      if (x < 16 || x > 53 || z < 6 || y < -11 || y > 17) return
      const high = at(top, x),
        low = at(bottom, x)
      const contact = Math.max(0, high - low)
      const lid = upperFlag ?? y > (high + low) * 0.5
      const spread = clamp(contact / 5, 0, 1)
      const w = lid
        ? clamp((contact + 0.48) / 12.4, 0, 1) * clamp((16 - y) / (16 - high), 0, 1)
        : spread * clamp((y + 11) / (low + 11), 0, 1)
      const k = index * 4
      if (m.skin[k + 2] === m.b.squint.userData.index && lid === false) m.weights[k + 2] = 0
      const free = 1 - m.weights[k + 2] - m.weights[k + 3]
      m.skin[k] = m.b.head.userData.index
      m.skin[k + 1] = m.b[lid ? 'lid' : 'squint'].userData.index
      m.weights[k] = free * (1 - w)
      m.weights[k + 1] = free * w
    }
    for (let i = first; i < m.headEnd; i++) apply(i)
    for (const j of lower) apply(off + j, false)
    for (const j of upper) apply(off + j, true)
  }
  const start = m.n
  for (const s of [-1, 1])
    for (const top of [true, false]) {
      const loop = top ? upper : lower
      const offset = s > 0 ? m.headEnd - 28 : first + (a.f ? 2167 : 2134)
      const n = 6,
        base = m.n
      for (let j = 0; j < loop.length; j++) {
        const v = offset + loop[j],
          q = v * 3
        const x = m.v[q] * 1000,
          y = m.v[q + 1] * 1000,
          z = m.v[q + 2] * 1000
        const t = j / (loop.length - 1)
        const thickness = Math.min(1, Math.sin(t * Math.PI) * 2.15)
        const width = 0.015 + (top ? (a.f ? 0.507 : 0.453) : 0.307) * thickness
        const tint = top ? mix(0x59332e, a.hair, 0.55) : mix(a.skin, 0x8d433c, 0.4)
        const wet = mix(tint, 0xf9dfc6, 0.334)
        for (let k = 0; k < n; k++) {
          const radius = (k * TAU) / n,
            dy = Math.sin(radius),
            dz = Math.cos(radius)
          const c = top ? color(tint, 0.67 + 0.3 * dy) : k === 1 ? wet : color(tint, 0.88 + 0.105 * dz)
          const u = m.n
          m.vert(x, y + (top ? 0.04 : -0.22) + dy * width, z + 0.49 + dz * width, c)
          for (let l = 0; l < 4; l++) {
            m.skin[4 * u + l] = m.skin[4 * v + l]
            m.weights[4 * u + l] = m.weights[4 * v + l]
          }
          if (j) {
            const p = base + (j - 1) * n + k,
              r = base + (j - 1) * n + ((k + 1) % n)
            if (s > 0) m.i.push(p, p + n, r, p + n, r + n, r)
            else m.i.push(p, r, p + n, p + n, r, r + n)
          }
        }
      }
    }
  m.surfaces.push([start, m.n, 4])
  // Tiny lash fans are rooted in the upper rim. The base, tip and two
  // intermediate sections use the same eyelid weights, even in a full blink.
  const lashes = m.n
  for (const s of [-1, 1]) {
    const offset = s > 0 ? m.headEnd - 28 : first + (a.f ? 2167 : 2134)
    for (let i = 2; i < upper.length - 2; i++) {
      const v = offset + upper[i]
      const x = 1e3 * m.v[v * 3],
        y = 1e3 * m.v[v * 3 + 1],
        z = 1e3 * m.v[v * 3 + 2]
      for (let j = 0; j < 3; j++) {
        const length = (a.f ? 4.05 : 2.98) * (0.76 + 0.22 * Math.sin(i * 5.61 + j))
        const p = m.n,
          c = mix(a.hair, 0x533429, 0.29)
        const u = length * (j - 1) * 0.304 + (i - 4) * 0.307
        for (const t of [0, 0.54, 1]) {
          for (const side of [-1, 1]) {
            const k = m.n
            m.vert(
              x + s * (u * t + (j - 1) * 0.536) + side * (0.208 - 0.19 * t),
              y + 0.036 + length * t * t * 0.545,
              z + 0.76 + length * t,
              c,
            )
            for (let d = 0; d < 4; d++) {
              m.skin[k * 4 + d] = m.skin[v * 4 + d]
              m.weights[k * 4 + d] = m.weights[v * 4 + d]
            }
          }
        }
        m.i.push(p, p + 1, p + 2, p + 2, p + 1, p + 3, p + 2, p + 3, p + 4, p + 4, p + 3, p + 5)
      }
    }
  }
  m.surfaces.push([lashes, m.n, 2])
}

// A light Catmull-Clark smoothing step on original quads. Only affect the
// outer ear, cheek silhouette and jaw. Preserve the eye and lip boundaries.
const lookup = new Map()
function neighbours(m, first, begin) {
  const size = m.headEnd - first
  if (lookup.has(size)) return lookup.get(size)
  const links = new Map()
  for (let k = begin; k < m.i.length; k += 6) {
    const corners = [m.i[k] - first, m.i[k + 1] - first, m.i[k + 2] - first, m.i[k + 5] - first]
    for (let j = 0; j < 4; j++) {
      const h = corners[j],
        q = h + first
      const x = Math.abs(m.v[3 * q] * 1e3),
        z = m.v[3 * q + 2] * 1e3 - 77,
        y = m.v[3 * q + 1] * 1e3 - 1642
      if (y < -134) continue
      const ear = clamp((x - 69) / 12, 0, 1) * clamp((-z - 17) / 33, 0, 1)
      const jaw = clamp((-y - 73) / 28, 0, 1) * clamp((133 + y) / 12, 0, 1) * clamp((39 - z) / 30, 0, 1)
      const flank = clamp((x - 52) / 15, 0, 1) * clamp((y + 109) / 19, 0, 1)
      if (Math.max(ear, jaw, flank) < 0.001) continue
      const v = links.get(h) ?? {
        point: h,
        weight: Math.max(0.879 * ear, 0.644 * jaw, 0.527 * flank),
        faces: [],
      }
      v.faces.push([corners[(j + 1) % 4], corners[(j + 2) % 4], corners[(j + 3) % 4]])
      links.set(h, v)
    }
  }
  const rows = [...links.values()].filter((r) => r.faces.length > 2)
  lookup.set(size, rows)
  return rows
}
export function finishContours(m, a, first, begin) {
  const rows = neighbours(m, first, begin)
  const start = first * 3
  const from = m.v.slice(start, m.headEnd * 3)
  for (const { point, weight, faces } of rows) {
    const degree = faces.length
    for (let d = 0; d < 3; d++) {
      const c = 3 * point + d,
        here = from[c]
      let mean = 0
      for (const [u, v, w] of faces)
        mean += 0.75 * (from[3 * u + d] + from[3 * w + d]) + 0.25 * from[3 * v + d] - 1.75 * here
      m.v[start + c] += (weight * mean) / (degree * degree)
    }
    const i = start + 3 * point
    // Round off the attachment of the ear lobe, keeping the concha recessed.
    const x = Math.abs(from[3 * point]) * 1e3,
      y = from[3 * point + 1] * 1e3 - 1642
    const z = from[3 * point + 2] * 1e3 - 77
    const shadow = clamp((x - 68) / 9, 0, 1) * clamp((-z - 33) / 25, 0, 1)
    if (shadow > 0) {
      const round = shadow * clamp((-y - 22) / 24, 0, 1)
      const cavity = Math.exp(-(((y + 17) / 16) ** 2 + ((z + 73) / 15) ** 2))
      m.v[i] -= Math.sign(m.v[i]) * 0.0045 * round
      m.v[i + 1] += round * 0.00216
      m.c[i] *= 1 - 0.245 * shadow * cavity
      m.c[i + 1] *= 1 - 0.342 * shadow * cavity
      m.c[i + 2] *= 1 - 0.379 * shadow * cavity
    }
  }
}
