import { clamp, random } from './kit.js'
import { weightsAt, anchored } from './anchors.js'
import { color, mix } from './rig.js'

// Project each strand to the individual's brow ridge, then copy the skin
// influences of its supporting triangle. This keeps even the taper anchored
// as the forehead rises or the upper lid closes. All measurements are mm.
function sampler(m, first, begin, top, side) {
  const points = new Map()
  const point = (i) => {
    if (points.has(i)) return points.get(i)
    const k = 3 * i,
      x = m.v[k] * 1000 * side,
      y = 1000 * m.v[k + 1] - top,
      z = m.v[k + 2] * 1000
    const p = { x, y, z, i }
    points.set(i, p)
    return p
  }
  const bins = Array.from({ length: 18 * 10 }, () => [])
  const bin = (x) => Math.max(0, Math.floor(x / 4))
  for (let j = begin; j < m.i.length; j += 3) {
    const ai = m.i[j],
      bi = m.i[j + 1],
      ci = m.i[j + 2]
    if (ai >= m.headEnd || bi >= m.headEnd || ci >= m.headEnd || ai < first || bi < first || ci < first)
      continue
    const h = m.v[3 * ai + 1] - top * 0.001
    if (h < -0.016 || h > 0.058 || m.v[3 * ai] * side < -0.014 || m.v[3 * ai + 2] < 0.048) continue
    const a = point(ai),
      b = point(bi),
      c = point(ci)
    const left = Math.min(a.x, b.x, c.x),
      right = Math.max(a.x, b.x, c.x),
      low = Math.min(a.y, b.y, c.y),
      high = Math.max(a.y, b.y, c.y)
    if (right < 6 || left > 66 || high < 3 || low > 37) continue
    const u = b.x - a.x,
      v = b.y - a.y,
      s = c.x - a.x,
      t = c.y - a.y,
      det = u * t - v * s
    if (Math.abs(det) < 0.0001) continue
    const tri = { a, b, c, ux: t / det, uy: -s / det, vx: -v / det, vy: u / det }
    for (let y = bin(low); y <= Math.min(9, bin(high)); y++)
      for (let x = bin(left); x <= Math.min(17, bin(right)); x++) bins[18 * y + x].push(tri)
  }
  return (x, y) => {
    let best = -Infinity,
      contact = null
    const bucket = bins[18 * bin(y) + bin(x)] || []
    for (const k of bucket) {
      const dx = x - k.a.x,
        dy = y - k.a.y
      const b = k.ux * dx + k.uy * dy,
        c = k.vx * dx + k.vy * dy,
        a = 1 - b - c
      if (Math.min(a, b, c) < -0.001) continue
      const z = k.a.z * a + k.b.z * b + k.c.z * c
      if (z > best) {
        best = z
        contact = [k.a.i, a, k.b.i, b, k.c.i, c]
      }
    }
    if (!contact) return null
    return { z: best, skin: weightsAt(m, contact) }
  }
}

export function brows(m, a, first, begin, top) {
  m.use('head')
  const start = m.n,
    f = a.features,
    rng = random(f.seed * 19 + 9773)
  const tone = mix(a.hair, a.skin, a.id === 'gao' ? 0.093 : 0.049)
  const family = rng()
  const body = (a.f ? 4.75 : 5.86) + 0.56 * (rng() - 0.5)
  const arch = (a.f ? 3.29 : 2.71) + 2.16 * (family - 0.5)
  const base = 14.98 + f.brow * 0.67 + (a.f ? 0.62 : 0.23)
  const number = a.f ? 169 : 194
  for (const s of [-1, 1]) {
    const skin = sampler(m, first, begin, top, s)
    const left = 11.81 + f.distance + s * f.asym + 0.51 * rng()
    const span = 39.83 + 1.14 * rng()
    const centre = (t) =>
      base +
      s * f.asym +
      arch * Math.sin(t * 2.69 - 0.05) -
      0.76 * t ** 3 -
      1.89 * Math.max(0, (t - 0.72) * 2.61) ** 1.48
    // The vellus bed stays when a distant LOD drops individual hairs.
    for (let i = first; i < m.headEnd; i++) {
      const j = i * 3,
        x = m.v[j] * 1000 * s,
        y = m.v[j + 1] * 1000 - top
      if (x < 6 || x > 63 || y < 5 || y > 34 || m.v[j + 2] < 0.045) continue
      const t = (x - left) / span
      const distance = (y - centre(t) - 0.62) / (body * (0.85 - 0.37 * t * t))
      const amount =
        0.286 * clamp(t * 8 + 0.34, 0, 1) * clamp((1.16 - t) * 5, 0, 1) * Math.exp(-distance * distance)
      for (let c = j; c < j + 3; c++) m.c[c] *= 1 - amount
    }
    for (let i = 0; i < number; i++) {
      const u = clamp((i + rng()) / number + (rng() - 0.5) * 0.027, 0, 1)
      const scatter = (rng() + rng() - 1) * 1.08
      const density = (0.884 + 0.079 * Math.sin(u * 5.37)) * (1 - 0.38 * u * u)
      const length = 2.82 + rng() * 4.02
      const slope = clamp(u * 3.09, 0, 1)
      const dx = length * (0.42 + 0.54 * slope) + 0.81 * rng()
      const bend = (0.21 + 0.384 * rng()) * (1 - 0.41 * u)
      const rise = (1 - slope) * length * 0.574 + (0.086 + 0.94 * rng()) - scatter * (0.88 + 1.87 * rng())
      const y0 = body * scatter * density - (1 - slope) * 1.33 + 0.31 * (rng() - 0.5)
      const shade = 0.48 + rng() * 0.993 + (1 - slope) * 0.58
      const width = (0.052 + 0.066 * rng()) * (a.f ? 0.923 : 1)
      const samples = []
      for (let j = 0; j < 4; j++) {
        const t = j / 3,
          q = u + (dx * t) / span
        const x = left + q * span,
          y = centre(q) + y0 + rise * t + bend * 4 * t * (1 - t)
        const hit = skin(x, y)
        if (!hit) break
        samples.push({ x, y, t, ...hit })
      }
      if (samples.length !== 4) continue
      const beginHair = m.n
      for (let j = 0; j < 4; j++) {
        const { x, y, z, skin: binding, t } = samples[j]
        const p = samples[Math.max(0, j - 1)],
          q = samples[Math.min(3, j + 1)]
        const dx = q.x - p.x,
          dy = q.y - p.y
        const r = (width * (0.97 - 0.86 * t * t)) / Math.max(0.01, Math.hypot(dx, dy))
        const c = color(tone, shade * (0.61 + 0.74 * t))
        for (const w of [-1, 1]) {
          anchored(
            m,
            s * (x + dy * r * w),
            top + y - dx * r * w,
            z + 0.118 + 0.267 * Math.sin(t * 2.8),
            c,
            binding,
          )
        }
        if (j) {
          const k = beginHair + (j - 1) * 2
          if (s < 0) m.i.push(k, k + 2, k + 1, k + 2, k + 3, k + 1)
          else m.i.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
        }
      }
    }
  }
  m.brow = [start, m.n]
  m.surfaces.push([start, m.n, 2])
}
