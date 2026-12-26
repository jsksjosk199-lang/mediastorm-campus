// Red two-seater, hand drawn cross sections. Lengths in metres in the
// vehicle frame. The curved cowl is also the edge of the glass and the dash.
import { V, lerp, clamp, PI, TAU } from './kit.js'
import { coat, seal, pitch, trim } from './showcar.js'
export const cherry = coat(0xc40e1c, 0.172, 0.279, 3)
export const rimRed = coat(0xcd1924, 0.313, 0.215, 3)
export const garnet = coat(0x790d19, 0.192, 0.298, 3)
export const carbon = coat(0x2b2a2a, 0.394, 0.314, 6)
export const rubber = coat(0x212224, 0.054, 0.692, 2)
export const felt = coat(0x514f52, 0.035, 0.762, 2)
export const silk = coat(0x645955, 0.036, 0.513, 2)
export const bright = coat(0xc4c2bc, 0.847, 0.136)
export const darkMetal = coat(0x4a4949, 0.771, 0.284)
export const shadow = coat(0x121417, 0.26, 0.438)
export const soft = (a, b, t) => {
  const u = clamp((t - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}
export const front = 1.102,
  back = -1.249
export const nose = 1.924,
  rear = -1.93
export const opening = 0.812
const sections = [
  // station, half-beam, centre, shoulder crest and roll, arch edge
  [-1.93, 0.754, 0.772, 0.754, 0.619, -1.735],
  [-1.854, 0.833, 0.798, 0.801, 0.681, -1.647],
  [-1.666, 0.868, 0.803, 0.836, 0.708, -1.604],
  [-1.521, 0.872, 0.802, 0.841, 0.717, -1.512],
  [-1.316, 0.875, 0.806, 0.856, 0.736, -1.316],
  [-1.115, 0.868, 0.799, 0.851, 0.729, -1.115],
  [-0.858, 0.845, 0.782, 0.827, 0.689, -0.858],
  [-0.605, 0.823, 0.76, 0.791, 0.645, -0.605],
  [-0.106, 0.792, 0.721, 0.724, 0.612, -0.106],
  [0.318, 0.783, 0.687, 0.693, 0.609, 0.318],
  [0.528, 0.794, 0.645, 0.697, 0.612, 0.528],
  [0.714, 0.814, 0.604, 0.707, 0.632, 0.714],
  [0.939, 0.831, 0.615, 0.718, 0.656, 0.939],
  [1.164, 0.837, 0.596, 0.713, 0.66, 1.164],
  [1.349, 0.835, 0.582, 0.698, 0.629, 1.349],
  [1.494, 0.832, 0.558, 0.673, 0.595, 1.466],
  [1.625, 0.825, 0.543, 0.631, 0.545, 1.527],
  [1.754, 0.814, 0.526, 0.571, 0.49, 1.574],
  [1.859, 0.794, 0.494, 0.509, 0.439, 1.619],
  [1.924, 0.761, 0.438, 0.433, 0.36, 1.654],
]
const delta = (a, b, key) => (b[key] - a[key]) / (b[0] - a[0])
const tangents = sections.map((p, i) =>
  p.map((q, key) => {
    const last = sections[i - 1],
      next = sections[i + 1]
    if (!last) return delta(p, next, key)
    if (!next) return delta(last, p, key)
    const a = delta(last, p, key),
      b = delta(p, next, key)
    return a * b > 0 ? (2 * a * b) / (a + b) : 0
  }),
)
const section = (z) => {
  z = clamp(z, rear, nose)
  let i = 0
  while (i + 2 < sections.length && sections[i + 1][0] < z) i++
  const a = sections[i],
    b = sections[i + 1],
    d = b[0] - a[0],
    u = (z - a[0]) / d
  const g = u * u * (3 - 2 * u),
    t = d * u * (1 - u)
  const value = (k) => lerp(a[k], b[k], g) + t * ((1 - u) * tangents[i][k] - u * tangents[i + 1][k])
  return { z, w: value(1), spine: value(2), swell: value(3), belt: value(4), edge: value(5) }
}
// The continuous tangents let a reflected skylight follow the double
// curvature from the shoulder to the nose, including over each wheel.
export function shell(s, z, u, raise = 0) {
  const { w, spine, swell, belt, edge } = section(z)
  const k = clamp((u - 0.787) / 0.213, 0, 1)
  const U = u + 0.213 * k * k * (1 - k)
  const arch = soft(0.198, 0.795, u)
  const scoop = soft(0.68, 1.173, z) * soft(1.912, 1.516, z)
  const y =
    lerp(spine, swell, arch) -
    (swell - belt) * k * k * (2 - k) -
    0.006 * scoop * Math.sin(PI * clamp(u / 0.587, 0, 1)) ** 2 -
    0.003 * U * U * (1 - arch)
  return V(s * (w * U + raise * k), y + raise, lerp(z, edge, U ** 2.717))
}

export function cowl(d) {
  return 0.657 - 0.182 * d * d
}
export const row = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
export const bend = (g, n, get, r, material, width = 0) => g.line(row(n, get), r, material, width)
const foot = (z) => 0.146 + 0.061 * soft(-1.606, -1.865, z) + 0.006 * soft(1.5, nose, z)
function cut(t) {
  const lead = t > 0,
    c = lead ? front : back,
    H = lead ? 0.294 : 0.309
  const r = lead ? 0.346 : 0.365,
    d = Math.abs(t - c)
  if (d >= r + 0.013) return foot(t)
  if (d >= r) return lerp(H, foot(t), (d - r) / 0.013)
  return H + Math.sqrt(Math.max(0, r * r - d * d))
}
export function outer(s, z, v, out = 0) {
  const { edge, w, belt } = section(z)
  const low = cut(edge),
    y = lerp(belt, low, v)
  const span = clamp((belt - y) / Math.max(belt - foot(z), 0.001), 0, 1)
  const mid = soft(-1.06, -0.844, edge) * soft(1.043, 0.657, edge)
  const recess = 0.032 * mid * Math.sin(span * PI)
  const bow = 0.006 * Math.sin(span * PI * 2.5)
  const taper = 0.054 * span ** 2
  const base = 1 - soft(1.652, nose, z)
  const over = 1 - soft(-1.678, rear, z)
  return V(s * (w + bow - recess - taper * base * over + out), y, edge)
}
// Give the last few degrees of each arch their own vertices. Regular
// spacings would leave a polygonal gap where the arch meets the rocker.
const stations = (() => {
  // These distances lie on the arch edge, before inversion to body
  // stations below. The rear overhang sticks out beyond the arch.
  // Starting at the bumper would collapse several strips to one point.
  const z = [section(rear).edge]
  const step = (to, n) => {
    const start = z.at(-1)
    for (let i = 1; i <= n; i++) z.push(lerp(start, to, i / n))
  }
  for (const [c, r] of [
    [back, 0.365],
    [front, 0.346],
  ]) {
    step(c - r - 0.018, c < 0 ? 7 : 25)
    step(c - r - 0.001, 2)
    for (let i = 0; i <= 30; i++) z.push(c - Math.cos((PI * i) / 30) * r)
    step(c + r + 0.001, 1)
    step(c + r + 0.018, 2)
  }
  step(section(nose).edge, 9)
  return z.map((k) => {
    let a = rear,
      b = nose
    for (let j = 0; j < 20; j++) {
      const t = (a + b) * 0.5
      if (section(t).edge < k) a = t
      else b = t
    }
    return (a + b) * 0.5
  })
})()
const lineStation = (v) => {
  const i = clamp(v * (stations.length - 1), 0, stations.length - 1)
  return lerp(stations[Math.floor(i)], stations[Math.ceil(i)], i % 1)
}
function skirt(g, s) {
  const panel = (z, t) => outer(s, z, t, 0.003)
  const cavity = coat(0x1f1c1d, 0.072, 0.69)
  const rolled = coat(0x6f1419, 0.183, 0.367, 3)
  const inside = stations.map((z) => outer(s, z, 1))
  const bead = inside.map((o) => o.clone().add(V(-s * 0.016, -0.005, 0)))
  g.strip(inside, bead, rolled)
  g.strip(
    bead,
    bead.map((o) => V(s * 0.531, o.y - 0.018, o.z)),
    cavity,
  )
  for (const [c, r] of [
    [front, 0.346],
    [back, 0.365],
  ]) {
    const H = c > 0 ? 0.294 : 0.309
    g.button([s * 0.535, H, c], [s * 0.615, H, c], 0.211, pitch, 26)
    const contact = inside.filter((o) => Math.abs(o.z - c) <= r + 0.0185)
    g.strip(
      contact.map((o) => V(s * 0.532, o.y - 0.019, o.z)),
      contact.map((o) => V(s * 0.532, 0.137, o.z)),
      pitch,
    )
    g.line(contact, 0.0024, rolled)
    for (const f of [-1, 1]) {
      const z0 = c + f * (r + 0.006)
      g.panel(
        [
          [0.598 * s, 0.132, z0],
          [0.791 * s, 0.132, z0],
          [0.784 * s, H, z0],
          [0.628 * s, H + 0.038, z0],
        ],
        cavity,
        [0, 0, -f],
        0.004,
      )
    }
  }
  // Sill and intake behind the door.
  const lower = (u, v) => {
    const z = lerp(-0.859, 0.734, u)
    const x = 0.781 + 0.014 * Math.cos((u + 0.236) * TAU) - 0.012 * (v - 0.4) ** 2
    return V(s * x, 0.137 + 0.069 * v + 0.047 * Math.pow(1 - u, 5), z)
  }
  g.loft(23, 4, lower, cherry)
  g.loft(23, 3, (u, v) => lower(u, 0.012).lerp(outer(s, lerp(-0.859, 0.734, u), 1, 0.025), v), garnet)
  g.loft(26, 3, (u, v) => lower(u, 0.98).lerp(outer(s, lerp(-0.859, 0.734, u), 0.849), v), cherry)
  bend(g, 21, (u) => lower(u, 0.039), 0.008, carbon, 0.029)
  const line = row(24, (t) => {
    const z = -0.761 + 0.215 * t
    return panel(z, 0.071 + 0.863 * t)
  })
  const throat = line.map((p, i) =>
    p.clone().add(V(s * (0.012 + 0.047 * Math.sin((i * PI) / 24)), 0, -0.063)),
  )
  g.strip(line, throat, shadow)
  g.strip(
    throat,
    throat.map((p, i) => panel(-0.874 + (0.042 * i) / 24, 0.077 + (0.853 * i) / 24)),
    cherry,
  )
  g.line(throat, 0.005, rimRed)
  for (const t of [0.16, 0.36, 0.56, 0.76])
    g.line([panel(-0.761 + 0.215 * t, 0.071 + 0.863 * t), throat[Math.round(t * 24)]], 0.0036, trim)
  for (const a of [-1, 1]) {
    const edge = row(14, (t) =>
      panel(a < 0 ? -0.598 + 0.113 * t * t : 0.547 - 0.083 * t + 0.053 * t * t, 0.013 + 0.894 * t),
    )
    edge.unshift(shell(s, a < 0 ? -0.598 : 0.547, opening, 0.002))
    g.line(edge, 0.0029, pitch)
  }
  bend(g, 33, (t) => panel(lerp(-0.484, 0.521, t), 0.909), 0.003, pitch)
  const slot = row(12, (t) => panel(-0.543 + 0.171 * t, 0.151 + 0.013 * Math.sin(t * PI)))
  g.line(slot, 0.0138, garnet, 0.017)
  g.line(
    slot.slice(1, -1).map((p) => p.add(V(0.002 * s, 0.006, 0))),
    0.0057,
    trim,
  )
}
export function shellParts(g) {
  for (const s of [-1, 1]) {
    const join = -0.833
    // The centre is cut open for the dashboard and the seats.
    g.loft(19, 96, (a, t) => shell(s, lerp(rear, nose, t), lerp(opening, 1, a)), cherry)
    g.loft(34, 41, (a, t) => shell(s, lerp(cowl(a), nose, t), opening * a), cherry)
    g.loft(32, 28, (a, t) => shell(s, lerp(rear, join, t), opening * a), cherry)
    // The underside is deliberately recessed from the body and follows
    // the four different rolling and cut-out radii.
    g.loft(stations.length - 1, 9, (a, t) => outer(s, lineStation(a), t), cherry)
    skirt(g, s)
  }
  // Flat battery tray below the sill, with the passenger cell recessed
  // between the two axles. The rear bulkhead sits behind the headrests.
  g.block(0, 0.172, -0.016, 1.19, 0.064, 3.502, seal, 63)
  g.block(0, 0.201, -0.038, 1.389, 0.033, 1.408, pitch, 63)
  g.block(0, 0.277, -1.221, 1.065, 0.259, 0.934, seal, 63)
  g.block(0, 0.272, 0.986, 1.02, 0.218, 1.043, seal, 63)
}
