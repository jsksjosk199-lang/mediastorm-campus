// All positions are in the game's world units (m), except the tabletop in mm.
// A take stores camera controls and scene choices. The same curves drive the
// viewfinder, the cutting room and the exported negative.
import { points, channels, frameRate, sourceFrames, sourceSeconds, hz, treatments } from './episode-spec.js'
import { WHEEL, carrier, roundTrip, seatLocation } from './landing-wheel.js'

export const rails = [
  ['穿过大门', '掠过车灯', '转向天窗'],
  ['推进镜片', '侧面绕入', '贴近叶片'],
  ['正面拉远', '悬停横移', '高空揭晓'],
  ['向右看江', '顺光摇回', '俯看游船'],
]
export const irisMarks = [1.4, 2.8, 5.6, 11]
export const kitLenses = [14, 18, 24, 28, 35, 50, 70, 85]
export const sensor = 20.25
const { sin, cos, atan, PI } = Math
const aspect = 16 / 9
const cut = (v, a, b) => Math.max(a, Math.min(v, b))
const unit = (v) => cut(v, 0, 1)
const ease = (t, a = 0, b = 1) => {
  let v = unit((t - a) / (b - a))
  return v * v * (3 - 2 * v)
}
const mix = (a, b, t) => a + (b - a) * t
const fit = (a, b, t) => a * (b / a) ** t
const rad = (n) => (2 * atan((0.5 * sensor) / n) * 180) / PI
export function negative(shot, style = 0) {
  const t = treatments[style]
  return {
    rig: t.rig[shot],
    day: t.days[shot],
    lens: [2, 5, 3, 1][shot],
    stop: 1,
    rate: 100,
    bias: 0,
    seed: 1373,
    keys: Array(points * channels).fill(0),
  }
}
export const timecode = (frame, hours = false) => {
  frame = Math.floor(frame)
  const z = (n) => String(n).padStart(2, '0')
  return (
    (hours ? '00:' : '') +
    z(Math.floor(frame / 1440)) +
    ':' +
    z(Math.floor(frame / 24) % 60) +
    ':' +
    z(frame % 24)
  )
}
export const timeAt = (t) => Math.min(sourceFrames - 1, Math.max(0, Math.floor(t * frameRate + 1e-5)))
export const keyAt = (t) => Math.min(points - 1, Math.max(0, Math.floor(t * hz + 1e-5)))
export const quantize = (v) => Math.round(cut(v, -1, 1) * 1024) || 0
export function setPoint(m, k, values) {
  for (let c = 0; c < channels; c++) m.keys[k * channels + c] = quantize(values[c])
}
export function interpolated(m, t) {
  const x = unit(t / sourceSeconds) * (points - 1),
    i = Math.floor(x),
    u = x - i
  const K = (i, c) => m.keys[channels * cut(i, 0, points - 1) + c] / 1024
  return [0, 1, 2, 3].map((c) => {
    const a = K(i - 1, c),
      b = K(i, c),
      d = K(i + 1, c),
      e = K(i + 2, c)
    const middle = mix(b, d, ease(u)),
      tangent = (1 - u) * (d - a) + u * (b - e)
    return cut(middle + 0.5 * u * (1 - u) * tangent, -1, 1)
  })
}
// Subdivide at the fixed 12 Hz input sample times even when the GPU stalls.
// A smooth pan looks the same in a preview running at 20 Hz or 120 Hz.
export function fillPath(m, start, end, from, to) {
  let k = keyAt(start) + 1
  for (; k <= keyAt(end); k++) {
    const u = unit((k / hz - start) / Math.max(1e-8, end - start))
    setPoint(
      m,
      k,
      to.map((v, i) => mix(from[i], v, u)),
    )
  }
}
// A monotone cubic with explicitly timed keys. Never let the curve
// overshoot a crest or a constant section.
function spline(table, u) {
  let i = 0
  while (table[i + 2] && u > table[i + 1][0]) i++
  const a = table[i - 1],
    b = table[i],
    c = table[i + 1],
    d = table[i + 2]
  const h = c[0] - b[0],
    x = unit((u - b[0]) / h)
  function tangent(a, b, c, k) {
    const f = (b[k] - a[k]) / (b[0] - a[0]),
      g = (c[k] - b[k]) / (c[0] - b[0])
    return f * g <= 0 ? 0 : (2 * f * g) / (f + g)
  }
  return b.slice(1).map((v, j) => {
    let k = j + 1
    return (
      mix(v, c[k], ease(x)) +
      h * x * (1 - x) * ((a ? (1 - x) * tangent(a, b, c, k) : 0) - (d ? x * tangent(b, c, d, k) : 0))
    )
  })
}
// Eye, yaw, down pitch, focal length, roll. The portal is 5.56 m wide, the
// oak podium starts at x=-13.86. The views remain on the visitor's side.
const lobby = [
  [
    [0, -1.279, 1.901, 15.769, 1.104, -0.239, 28, -0.018],
    [0.218, -2.463, 1.822, 14.101, 1.232, -0.273, 25.1, -0.01],
    [0.37, -4.908, 1.473, 12.998, 1.464, -0.026, 21.48, 0],
    [0.531, -7.81, 1.238, 12.147, 1.463, 0.021, 20.09, 0],
    [0.687, -10.46, 1.174, 11.249, 1.193, 0.049, 21.86, 0.022],
    [0.833, -12.331, 0.932, 9.639, 0.839, 0.068, 25.844, 0.008],
    [1, -13.084, 0.747, 8.874, 0.662, 0.045, 30.173, 0],
  ],
  [
    [0, -14.68, 0.532, 7.399, 0.448, -0.003, 30.73, -0.028],
    [0.19, -14.16, 0.583, 6.895, 0.862, 0.032, 29.153, -0.012],
    [0.427, -13.494, 0.684, 6.152, 1.623, 0.064, 26.443, 0],
    [0.67, -12.94, 0.938, 6.134, 1.671, 0.096, 26.812, 0.008],
    [0.86, -12.221, 1.187, 6.895, 1.38, 0.059, 24.897, 0.012],
    [1, -11.914, 1.34, 7.774, 0.992, -0.008, 21.276, 0],
  ],
  [
    [0, -12.58, 0.466, 8.528, 0.995, -0.053, 34.72, -0.008],
    [0.23, -12.226, 0.607, 8.881, 0.911, -0.049, 30.186, 0],
    [0.46, -11.958, 0.806, 9.491, 0.871, -0.067, 25, 0.019],
    [0.72, -11.366, 1.216, 10.977, 1.35, -0.159, 20.221, 0.021],
    [0.9, -11.042, 1.506, 11.947, 1.493, -0.304, 18.228, 0.005],
    [1, -10.947, 1.523, 12.136, 1.516, -0.362, 17.116, 0],
  ],
]
function toHall(u, m) {
  const [x, y, z, yaw, pitch, mm, roll] = spline(lobby[m.rig], u)
  const door = ease(-x, 4.05, 6.789) * (1 - ease(-x, 10.48, 12.72))
  return { x, y, z, yaw, pitch, roll, mm, door, near: 0.045 }
}
// Project one circle on both sides of the cut. The optical bench and the
// hub have identical screen diameter in the neutral take, in spite of going
// from a 95 millimetre front ring to a 4.728 metre iris housing.
export const matchHeight = 0.855
function tabletop(u, m) {
  const i = m.rig,
    mm = kitLenses[m.lens]
  const pres = [0.52, -0.96, 0.231][i]
  const angle = pres * (1 - ease(u, 0.018, [0.758, 0.834, 0.592][i]))
  const elev = [0.148, 0.219, -0.073][i] * (1 - ease(u, 0.025, 0.812))
  const ringRatio = (mm <= 24 ? 0.779 : 0.736) * 0.924
  const height = fit([2.416, 1.472, 1.126][i], ringRatio / matchHeight, ease(u, 0.026, 0.843))
  const target = irisMarks[m.stop]
  const open = 1.4 / target
  const start = m.stop === 0 ? 0.172 : 1
  const opening = fit(start, open, ease(u, 0.241, 0.711))
  const camShake = 0.0034 * Math.sin(Math.PI * u * 1.32) * (1 - ease(u, 0.415, 0.688))
  return {
    table: true,
    prime: mm,
    heading: angle,
    elev,
    height,
    opening,
    roll: camShake,
    mm,
    ring: ringRatio / height,
    angle: Math.abs(angle) + Math.abs(elev),
    x: 0,
    y: 0,
    z: 0,
    near: 0,
  }
}
function reveal(u, m) {
  const mm = 28,
    i = m.rig
  const dir = i === 2 ? 1 : -1
  const a = ease(u, 0.093, 0.951)
  const arc = [0.18, -0.524, 0.244][i] * ease(u, 0.225, 0.976)
  const lift = [0.119, 0.028, 0.425][i] * ease(u, 0.214, 0.993)
  const near = (2.364 * 2 * mm) / (sensor * matchHeight)
  // First pull away from the axle. Timing and orientation are continuous
  // through the transition from a macro silhouette to a wide skyline.
  const spread = mix(near, [95.52, 86.47, 109.75][i], 0.31 * a + 0.69 * ease(u, 0.235, 1))
  const cx = WHEEL.x,
    cy = WHEEL.y,
    cz = WHEEL.z + dir * 4.221
  const x = cx + Math.sin(arc) * spread
  const y = cy + Math.sin(lift) * spread
  const z = cz + dir * Math.cos(arc) * spread
  const aim = mix(cy, cy - [1.618, -1.911, 2.538][i], a)
  const tz = cz - dir * 4.221 * a
  return {
    x,
    y,
    z,
    yaw: dir === 1 ? Math.atan2(x - cx, z - tz) : Math.PI - Math.atan2(x - cx, tz - z),
    pitch: Math.atan2(y - aim, Math.hypot(x - cx, z - tz)),
    roll: -0.036 * Math.sin(PI * a),
    mm,
    near: 0.232,
    ring: (near * matchHeight) / spread,
    angle: Math.abs(arc) + Math.abs(lift),
  }
}
function inCabin(u, m, t) {
  const i = m.rig
  // Re-evaluate the suspension at the exact shutter time, even while
  // scrubbing backwards. The windshield and seat ride the same linkage.
  const clock = [37.14, 35.155, 39.47][i] + t
  const f = roundTrip(clock)
  const cab = carrier(0, f.turn, f.speed, f.acceleration)
  const swing = ease(u, 0.01, 0.96)
  const x = mix([-0.124, 0.26, -0.318][i], [0.361, -0.228, 0.222][i], swing)
  const v = seatLocation(
    cab,
    x,
    -WHEEL.floor + 1.286 + 0.071 * swing - 0.061 * Math.cos(u * 4.34),
    0.065 + 0.824 * swing,
  )
  const p = 1.312 * m.seed + 1.103
  const yaw = PI + mix([0.958, -1.123, -0.998][i], [-0.514, 0.364, 0.425][i], swing)
  const pitch = mix([0.238, 0.176, 0.231][i], [0.149, 0.148, 0.237][i], ease(u, 0.047, 0.843))
  const mm = mix([18.9, 15.6, 19.22][i], [28.46, 24.252, 24.11][i], swing)
  return {
    ...v,
    yaw: yaw + 0.0016 * cos(8.763 * t + p),
    pitch: pitch + 0.0014 * sin(7.567 * t + p),
    roll: cab.roll + 0.005162 * cos(2.386 * t + p),
    near: 0.0291,
    mm,
    clock,
  }
}
const routines = [toHall, tabletop, reveal, inCabin]
export function framePose(i, m, frame, values) {
  const t = cut(frame, 0, sourceFrames - 1) / frameRate,
    x = t / sourceSeconds,
    ratio = m.rate * 0.01
  const u = (x * ratio) / (1 + (ratio - 1) * x)
  const v = routines[i](u, m, t)
  const [aim, tilt, zoom, bank] = values || interpolated(m, t)
  const lens = kitLenses[m.lens]
  const power = (i === 1 ? 1 : lens / [24, 50, 28, 18][i]) * 2 ** (zoom * 0.749)
  const mm = cut(v.mm * power, 9, 159)
  // A displacement is a fraction of frame, not degrees, so the stick
  // travels the same distance on screen at every focal length.
  const div = i === 0 ? 0.295 : i === 3 ? 0.472 : 0.212
  const dx = aim * div,
    dy = tilt * div
  if (i !== 1) {
    v.yaw -= atan((dx * 36) / mm)
    v.pitch += atan((dy * sensor) / mm)
  }
  const roll = v.roll + bank * 0.129
  const ring = v.ring ? { x: 0.5 - dx, y: 0.5 - dy, h: (v.ring * mm) / v.mm, oblique: v.angle } : null
  return {
    ...v,
    mm,
    fov: rad(mm),
    dx,
    dy,
    roll,
    ring,
    zoom: mm / v.mm,
    shade: 2 ** (m.bias / 10),
    day: m.day,
    time: 13.313 + (m.seed % 256) * 0.236 + t,
    t,
  }
}
export function trimRing(p, [k, x, y]) {
  const scale = k * 0.001
  return {
    x: 0.5 + (p.x - 0.5) * scale + x * 0.001,
    y: 0.5 + (p.y - 0.5) * scale + y * 0.001,
    h: p.h * scale,
    oblique: p.oblique,
  }
}
export function rings(ep, edit) {
  return [1, 2].map((i, k) => {
    const m = ep.rushes[i].find((a) => a.id === edit.ids[i])
    const f = k === 0 ? edit.cuts[i][1] - 1 : edit.cuts[i][0]
    const { ring } = framePose(i, m, f)
    return trimRing(ring, edit.adjust[k])
  })
}
export function matchError(ep, edit) {
  const [a, b] = rings(ep, edit)
  const delta = Math.hypot((a.x - b.x) * aspect, a.y - b.y),
    scale = Math.abs(a.h - b.h) * 0.5
  return { delta, scale, error: delta + scale, oblique: Math.max(a.oblique, b.oblique) }
}
