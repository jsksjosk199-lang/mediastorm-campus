// The closed road is a fictional camera-car set beside the walkable campus.
// One metre in the survey, vehicle solver, markings and lights is one world unit.
import * as T from 'three'
const { clamp, lerp } = T.MathUtils
const V = (...args) => new T.Vector3(...args)

// Distances along the straight stretch facing the courtyard. Paint, curb
// marks and the openings in the rail all use the same protected width.
export const walks = [
  { centre: -2.238, half: 2.015, mouth: 2.14 },
  { centre: 34.44, half: 2.34, mouth: 3.31 },
]
export const GATE_Z = 75.264
export const EDGE = 9.194
export const BANK_A = 224,
  BANK_B = 503
const survey = [
  [0, 0, GATE_Z],
  [94, 0, GATE_Z],
  [173, 0, GATE_Z],
  [236, 1.43, GATE_Z],
  [302, 5.45, 87],
  [356, 9.93, 121],
  [395.6, 14.17, 177],
  [405, 18.41, 230],
  [405, 21.36, 282],
  [405, 23.8, 367],
  [405, 21.68, 448],
  [405, 18.63, 503],
  [395, 15.99, 554],
  [361, 13.2, 602],
  [307.6, 11.54, 630],
  [230, 10.56, 636],
  [162, 9.46, 626],
  [88, 8.8, 602],
  [23, 6.65, 597],
  [-41.5, 3.8, 613],
  [-129, 0.4, 670],
  [-203, 0, 696],
  [-287, 0, 700],
  [-360, 0, 687],
  [-423, 0.77, 649],
  [-469, 3.64, 593],
  [-481, 6.74, 525],
  [-458, 9.91, 445],
  [-408, 11.79, 363],
  [-382, 12.19, 287],
  [-372, 10.75, 210],
  [-356, 6.99, 154],
  [-318, 3.34, 103],
  [-260, 0.98, 79],
  [-188, 0, GATE_Z],
  [-96, 0, GATE_Z],
]

export function frame() {
  return { p: V(), f: V(), r: V(), up: V(), k: 0, s: 0, bank: 0 }
}
export const offset = (a, x = 0, y = 0, z = 0, out = V()) =>
  out.copy(a.p).addScaledVector(a.r, x).addScaledVector(a.up, y).addScaledVector(a.f, z)

export function traceway() {
  const curve = new T.CatmullRomCurve3(
    survey.map((p) => V(...p)),
    true,
    'centripetal',
  )
  curve.arcLengthDivisions = 16384
  const length = curve.getLength(),
    n = Math.ceil(length * 2),
    step = length / n
  const wrap = (s) => s - length * Math.floor(s / length)
  const signed = (s, base = 0) => wrap(s - base + 0.5 * length) - 0.5 * length
  const points = Array.from({ length: n }, (_, i) => curve.getPointAt(i / n))
  const at = (i) => points[(i + n) % n]
  const raw = (i) =>
    V()
      .subVectors(at(i + 1), at(i - 1))
      .normalize()
  const tangent = points.map((_, i) => raw(i))
  const bend = points.map((_, i) => {
    const a = tangent[(i + n - 4) % n],
      b = tangent[(i + 4) % n]
    return (a.x * b.z - a.z * b.x) / (8 * step)
  })
  const camber = bend.map((_, i) => {
    let sum = 0
    for (let a = -35; a <= 35; a++) sum += bend[(i + n + a) % n] * (36 - Math.abs(a))
    return clamp(sum * (3.81 / 1296), -0.0535, 0.0535)
  })
  function sample(s, a = frame()) {
    s = wrap(s)
    const t = s / step,
      i = Math.floor(t) % n,
      j = (i + 1) % n,
      q = t - Math.floor(t)
    a.p.lerpVectors(points[i], points[j], q)
    a.f.lerpVectors(tangent[i], tangent[j], q).normalize()
    a.k = lerp(bend[i], bend[j], q)
    a.s = s
    a.bank = lerp(camber[i], camber[j], q)
    a.r.set(-a.f.z, 0, a.f.x).normalize()
    a.up.crossVectors(a.r, a.f).normalize()
    // Rotate about the travel direction, down towards the centre of the turn.
    a.r.addScaledVector(a.up, -a.bank).normalize()
    a.up.crossVectors(a.r, a.f)
    return a
  }
  function nearest(x, z) {
    let i = 0,
      best = Infinity
    for (let j = 0; j < n; j += 6) {
      const p = points[j],
        d = (p.x - x) ** 2 + (p.z - z) ** 2
      if (d < best) {
        i = j
        best = d
      }
    }
    let s = step * i
    const w = frame(),
      d = V()
    for (let j = 0; j < 3; j++) {
      sample(s, w)
      d.set(x - w.p.x, 0, z - w.p.z)
      s += d.dot(w.f) / (1 - w.f.y * w.f.y)
    }
    sample(s, w)
    d.set(x - w.p.x, 0, z - w.p.z)
    return { s: wrap(s), edge: d.dot(w.r), distance: d.length(), roadY: w.p.y }
  }
  const marker = (x, z) => nearest(x, z).s
  const marks = {
    gate: 0,
    ramp: marker(275, 78),
    eastStart: marker(405, BANK_A),
    pylonA: marker(405, 286),
    pylonB: marker(405, 446),
    eastEnd: marker(405, BANK_B),
    finance: marker(331, 621),
    ferry: marker(92, 604),
    tunnelIn: marker(-144, 678),
    tunnelOut: marker(-361, 687),
    bay: marker(-476, 555),
    westStart: marker(-478, BANK_B),
    westEnd: marker(-373, BANK_A),
    home: marker(-294, 89),
  }
  function tunnel(s, width = 13) {
    const t = wrap(s)
    return clamp(Math.min(t - marks.tunnelIn, marks.tunnelOut - t) / width, 0, 1)
  }
  return { sample, length, step, wrap, signed, nearest, marks, tunnel }
}
