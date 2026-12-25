import { softChair } from './soft-chair.js'
import { FLOOR } from './data.js'

export const quietSeat = { x: -22.273, z: 30.424, deck: 0.139, angle: 0.824 }
const velvet = 0x604565,
  ash = 0xab8b71,
  dark = 0x241c28,
  wing = 0xc5c7c5

// The middle pier supports three shallow steps. The platform is built from
// short plywood modules, with a continuous reveal underneath the front lip.
export function quietCorner(W, b) {
  const near = 30.94,
    far = 29.642,
    mid = (near + far) / 2
  const lo = -26.818,
    hi = -15.168,
    length = hi - lo
  const stepX = -20.209
  const half = 0.816
  const stepY = 0.133
  const foot = quietSeat.deck
  const edge = 0xbba686,
    cap = 0x876f84
  b.box((lo + hi) / 2, 0.053, mid, length, 0.08, near - far - 0.105, dark)
  for (let i = 0; i < 7; i++) {
    const w = length / 7,
      x = lo + (i + 0.5) * w
    b.box(x, 0.097, mid, w - 0.004, 0.074, near - far, velvet)
    b.box(x, foot - 0.004, mid, w - 0.008, 0.008, near - far, 0x755779)
    b.box(x, foot - 0.014, near, w - 0.005, 0.012, 0.008, edge)
    b.box(x, 0.063, near, w - 0.002, 0.008, 0.011, ash)
    for (let j = 0; j < 6; j++) {
      const p = x + w * ((j + 0.5) / 6 - 0.5)
      b.box(p, 0.124, near + 0.004, 0.092, 0.014, 0.008, 0x805455)
      b.box(p + 0.059, 0.123, near + 0.004, 0.006, 0.007, 0.009, 0xa79587)
    }
  }
  const back = 29.89
  for (let [left, right] of [
    [lo, stepX - half],
    [stepX + half, hi],
  ]) {
    const n = Math.ceil((right - left) / 1.13),
      width = (right - left) / n
    for (let j = 0; j < n; j++) {
      const x = left + (j + 0.5) * width
      b.box(x, 0.337, back - 0.173, width - 0.005, 0.399, 0.346, 0x442e4c)
      b.box(x, 0.542, back - 0.174, width - 0.004, 0.017, 0.364, cap)
      b.box(x, 0.534, back + 0.008, width - 0.003, 0.01, 0.007, ash)
      b.box(x + width * 0.5 - 0.014, 0.34, back + 0.002, 0.019, 0.368, 0.007, 0x877577)
      for (let d of [0.207, 0.351, 0.486])
        b.ball(x + width * 0.5 - 0.014, d, back + 0.009, 0.011, 0.011, 0.006, 0xccc6b6)
      b.box(x, 0.154, back + 0.001, width - 0.003, 0.016, 0.009, dark)
    }
  }
  // Two broad end cheeks. The narrow bands of pale wood are the exposed ply.
  {
    const x = lo + 0.113
    b.box(x, 0.365, mid, 0.219, 0.465, 1.279, 0x58365e)
    b.box(x, 0.601, mid, 0.221, 0.019, 1.283, cap)
    b.box(x, 0.589, near - 0.005, 0.223, 0.016, 0.012, ash)
  }
  const raised = foot + 0.253
  const west = stepX + half + 0.006,
    east = hi - 0.117
  const span = east - west
  for (let j = 0; j < 4; j++) {
    const w = span / 4 - 0.006,
      x = west + (span * (j + 0.5)) / 4
    b.box(x, foot + 0.126, 30.44, w, 0.25, 0.994, velvet)
    b.box(x, raised - 0.005, 30.44, w - 0.001, 0.011, 0.997, cap)
    b.box(x, raised - 0.018, 30.941, w, 0.012, 0.009, edge)
  }
  b.box(east + 0.056, 0.425, 30.355, 0.112, 0.572, 1.136, 0x53305c)
  b.box(east + 0.055, 0.718, 30.358, 0.114, 0.016, 1.14, cap)
  for (let j = 0; j < 3; j++) {
    const depth = 1.116 - j * 0.257,
      y = foot + stepY * (j + 1),
      z = far + depth
    b.box(stepX, y - stepY * 0.5, far + depth * 0.5, half * 2 - 0.004, stepY - 0.004, depth, velvet)
    b.box(stepX, y - 0.009, far + depth * 0.5, half * 2, 0.022, depth + 0.016, cap)
    b.box(stepX, y - 0.017, z + 0.009, half * 2 + 0.002, 0.018, 0.01, edge)
    for (let side of [-1, 1])
      b.box(stepX + half * side, y - stepY * 0.5, z, 0.009, stepY - 0.012, 0.009, edge)
  }
  // Recess the steps into a pier, continuing the splayed window reveal.
  b.box(-20.201, 1.98, 29.668, 0.855, 3.526, 0.409, wing)
  b.box(-20.201, 1.93, 29.881, 0.846, 2.81, 0.047, wing)
  for (let x of [-25.093, -20.705, -16.949, -13.59]) {
    b.box(x, 0.731, 29.518, 0.177, 0.132, 0.031, 0xcac7bc)
    b.box(x, 0.735, 29.54, 0.16, 0.111, 0.01, 0xede8dc)
    for (let a of [-0.041, 0.041])
      for (let j of [-1, 1]) b.box(x + a + j * 0.012, 0.736, 29.547, 0.005, 0.017, 0.003, 0x79766d)
  }
  // Two different cushion sizes, each with its own fabric pattern and lean.
  const { x, z, angle } = quietSeat
  W.windowSeat = softChair(b, x, foot, z, angle, 0, 1.014)
  softChair(b, -18.762, raised, 30.408, 1.608, 1, 0.852)
  softChair(b, -17.657, raised, 30.408, 1.519, 2, 0.844)
  softChair(b, -25.324, foot, 30.42, 0.51, 3, 0.812)
  b.roll(-16.149, raised + 0.075, 30.451, 0.693, 0.145, 0.483, 0xc1b8af, -0.252)
  b.shade(-16.146, 30.446, 0.887, 0.767, raised + 0.003)
  for (let x of [-25.781, -23.667, -20.308, -16.949]) {
    b.shade(x, 29.976, 1.64, 0.44, foot + 0.003)
  }
  W.space.add((lo + hi) / 2, mid, length, near - far, 1.053, FLOOR)
}
