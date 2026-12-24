// A small set of curved cards bridges the part and the tips of the side
// locks. Each root sits on the same head as the underlying coarse hair.
// Pitch and azimuth are measured in a skull-relative ellipsoid.
import { clamp, lerp, TAU, random } from './kit.js'
import { bytes, color } from './rig.js'
import field from './art/perimeter.json'

const { cols, rows, minPitch } = field
const decoded = {}
function profile(key) {
  return (decoded[key] ??= new Uint8Array(bytes(field.profiles[key])))
}
function distance(data, az, el) {
  const x = ((az / TAU + 3) * cols) % cols
  const y = clamp(((el - minPitch) * (rows - 1)) / (Math.PI * 0.5 - minPitch), 0, rows - 1.001)
  const x0 = x | 0,
    x1 = (x0 + 1) % cols,
    y0 = (y | 0) * cols
  const u = lerp(data[y0 + x0], data[y0 + x1], x - x0)
  const v = lerp(data[y0 + cols + x0], data[y0 + cols + x1], x - x0)
  return lerp(u, v, y - (y | 0)) / 1.92
}
export function wisps(m, a, top, key, cut, params, tips) {
  const data = profile(key)
  const rand = random(a.features.seed + 6452)
  const short = cut === 3
  const bob = cut === 5 || cut === 6
  const bound = cut === 4 || cut === 0 || cut === 8
  const side = a.id === 'su' ? -1 : 1
  const count = short ? 68 : bob ? 87 : 96
  function lock(u, v, du, dv, arch, thickness, lift, shade, edge = false) {
    const seed = rand()
    const intervals = edge ? 9 : 6
    const points = []
    for (let j = 0; j <= intervals; j++) {
      const t = j / intervals,
        arc = Math.sin(t * Math.PI)
      const angle = u + du * t + arch * arc + 0.017 * arc * Math.sin(4.6 * t + seed * 7)
      const pitch = v + dv * t + arc * (0.028 * Math.cos(t * 4.3 + u * 4.3) + 0.015 * Math.sin(seed * 7))
      let r = distance(data, angle, pitch)
      if (r < 48) {
        if (!edge || !j) return
        r = points[j - 1][2] - 0.8
      }
      if (r < 76 && edge) r = lerp(r, 83, 0.9)
      points.push([angle, pitch, r])
    }
    const scale = color(a.hair, shade)
    const across = Math.max(0.009, Math.hypot(du, dv))
    // A small roll makes the fibre visible as it turns over the crown.
    const roll = (rand() - 0.5) * 0.31
    for (let j = 0; j <= intervals; j++) {
      const [az, el, r] = points[j]
      const t = j / intervals,
        arc = Math.sin(t * Math.PI)
      const span = thickness * (0.08 + 0.92 * Math.pow(arc, 0.58)) * (1.1 - 0.51 * t)
      const smooth = j > 0 && j < intervals ? 0.53 * r + 0.235 * (points[j - 1][2] + points[j + 1][2]) : r
      const radius = smooth + (edge ? 0.9 : -1.57) + arc * lift
      const c = color(scale, 0.716 + 0.333 * arc + 0.138 * seed)
      for (const k of [-1, 1]) {
        const a0 = az + (k * span * dv) / (across * r * Math.max(0.26, Math.cos(el)))
        const e0 = el - (k * span * du) / (across * r)
        const d = radius + k * span * roll
        const z = d * Math.cos(e0)
        const ptr = m.n
        m.vert(z * Math.sin(a0), top + (d * Math.sin(e0)) / 0.768, -5 + (z * Math.cos(a0)) / 0.789, c)
        if (j && k > 0) m.i.push(ptr - 3, ptr - 2, ptr - 1, ptr - 1, ptr - 2, ptr)
        params.push(k > 0 ? 65535 : 0, Math.round(t * 65535), Math.round((0.064 + 0.921 * seed) * 65535))
        tips.push(0)
      }
    }
  }
  for (let i = 0; i < count; i++) {
    const u = TAU * ((i + rand()) / count - 0.5)
    const s = Math.sign(u)
    const path = rand()
    const v = 0.557 + rand() * 0.996
    const front = Math.abs(u) < 1
    const extent = Math.min(
      (0.23 + 0.448 * rand()) * (short ? 0.63 : 1),
      v - (front ? (bound ? 0.55 : 0.405) : 0.123),
    )
    const du = bound ? 0.22 * s : front ? (bob ? -0.342 : -side * 0.286) : s * 0.149
    const amount = path > 0.806 ? 0.31 : 0.81
    const len = 0.36 + rand() * 0.59
    const higher = path > 0.806 ? 4.5 : 1.7
    lock(
      u,
      v,
      du * len,
      -extent,
      0.084 * s,
      0.22 + amount * (0.38 + rand()),
      2.38 + higher * rand() * 0.714,
      0.67 + rand() * 0.91,
    )
  }
  // Carry the forelock past the hard edge of a flat bang and over the ear.
  for (const s of [-1, 1]) {
    const fringe = bob && s < 0
    const n = fringe ? 45 : short ? 6 : 12
    for (let j = 0; j < n; j++) {
      const k = (j + rand()) / n
      const u = s * ((fringe ? 0.327 : 1.109) + k * (fringe ? 0.786 : 0.418))
      const start = (fringe ? 0.854 : 0.536) + 0.122 * rand() + 0.059 * Math.sin(k * 17)
      const end = fringe
        ? -0.224 - 0.547 * k - 0.151 * rand()
        : bob
          ? -0.276 - 0.194 * rand()
          : 0.181 - 0.12 * rand() - 0.116 * k
      const drift = s * ((fringe ? 0.598 - 0.306 * k : 0.061) + 0.068 * rand())
      const width = fringe ? 3.32 + rand() * 3.4 : 0.39 + 0.726 * rand()
      const bend = fringe ? 0.079 : 0.036
      lock(u, start, drift, end - start, s * bend, width, 1 + rand() * 1.512, 0.742 + rand() * 0.411, true)
    }
  }
}
