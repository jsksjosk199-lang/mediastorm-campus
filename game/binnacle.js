// Interior trim, a hooded instrument cluster and a co-driver route monitor.
// Dimensions in metres. All hardpoints are in the sprung frame.
import { V, lerp, TAU } from './kit.js'
import { top, lid } from './coachwork.js'
import { leather, suede, weave, steel, alloy, metal, sides, light, add } from './coach.js'
import { up, ink } from './stagecraft.js'
const driver = -0.391
const skin = leather(0x33353a),
  flock = suede(0x32343b),
  trim = leather(0x20232a),
  tab = leather(0x111317)
const nickel = metal(0x82868b, 0.427)
const blue = light(0x9fd3ff, 0.622)
const orange = light(0xff5319, 0.583)
const thread = ink(0xcd572d, 12, 0.71, 0.111, 2)
const smooth = (n) => n * n * (3 - 2 * n)
const bp = (s, t, k) => {
  const z = lerp(-0.959, 0.809, s)
  const p = top(z, 0.636 + 0.202 * t, k)
  p.y += 0.016 + 0.028 * Math.sin(t * Math.PI) + 0.012 * (1 - t) + 0.011 * (1 - s)
  return p
}
function doors(b, k) {
  const hint = V(-k, 0.27, 0)
  b.patch(26, 8, (s, t) => bp(s, t, k), skin, up)
  const rail = (s) => bp(s, 0, k)
  const lower = (s) => add(rail(s), -k * 0.024, -0.093)
  b.band(21, rail, lower, weave, hint, 3)
  b.band(21, lower, (s) => add(rail(s), k * 0.027, -0.263), flock, hint, 4)
  b.hose(22, (s) => add(rail(s), -0.003 * k, -0.022), 0.0042, nickel)
  b.hose(22, (s) => add(rail(s), -0.006 * k, -0.029), 0.0024, blue)
  b.hose(22, (s) => add(bp(s, 0.974, k), 0, 0.008), 0.0123, tab, 7)
  b.hose(22, (s) => add(bp(s, 0.834, k), 0, 0.002), 0.0024, thread)
  // Rear-facing handle in a recessed door pocket, with a narrow lock.
  const pocket = (s) => add(rail(0.221 + 0.185 * s), -0.026 * k, -0.075)
  b.hose(10, pocket, 0.026, trim, 8)
  b.hose(10, (s) => add(pocket(0.21 + 0.74 * s), -0.031 * k, 0.017 - 0.018 * s), 0.0095, steel, 7)
  b.hose(8, (s) => add(pocket(0.046 + 0.051 * s), -0.022 * k, 0.022), 0.0063, orange)
  const run = (z) => add(lid(z, 0.964, k), -0.009 * k, -0.016, 0.004)
  b.hose(
    28,
    (t) => run(-0.943 + 0.821 * t),
    (t) => 0.024 + 0.018 * (1 - t) ** 3,
    flock,
    10,
  )
  b.hose(27, (t) => add(run(-0.925 + 0.799 * t), -0.018 * k, -0.009, 0.013), 0.0029, tab)
  b.hose(28, (t) => add(run(-0.918 + 0.793 * t), -0.021 * k, -0.006, 0.012), 0.0012, thread)
  // Separate triangular tweeter at the base of the A pillar.
  const hub = V(0.667 * k, 0.858, -0.659)
  const axis = V(-0.46 * k, 0.61, 0.757).normalize()
  b.squash(add(hub, 0, -0.036, -0.019), 0.094, 0.061, 0.097, trim, 16, 8)
  b.rod(hub, hub.clone().addScaledVector(axis, 0.033), 0.058, trim, 22, 0.048)
  b.disk(hub.clone().addScaledVector(axis, 0.034), axis, 0.048, nickel, 24, 0.043)
  b.disk(hub.clone().addScaledVector(axis, 0.034), axis, 0.042, weave, 24)
  for (let r of [0.013, 0.022, 0.031, 0.038])
    b.disk(hub.clone().addScaledVector(axis, 0.035), axis, r, tab, 19, r - 0.0018)
}
function louver(b, x, y, z, w, h, slats) {
  b.block(x, y, z, w, h, 0.035, tab, 63)
  b.block(x, y + 0.5 * h, z + 0.016, w, 0.005, 0.011, nickel, 63)
  b.block(x, y - 0.5 * h, z + 0.016, w, 0.005, 0.011, nickel, 63)
  for (let j = 0; j < slats; j++) {
    const k = (j + 0.5) / slats - 0.5
    b.block(x, y + k * h, z + 0.016, w - 0.008, 0.004, 0.019, alloy, 63)
  }
  b.block(x - 0.14 * w, y, z + 0.032, w * 0.171, 0.016, 0.019, steel, 63)
  b.block(x - 0.14 * w, y, z + 0.042, w * 0.062, 0.003, 0.002, blue, 63)
}
function dial(b, x, y, z, r) {
  const axis = V(0, 0, 1)
  const p = V(x, y, z)
  const band = (lo, hi, w, col) => b.rod(add(p, 0, 0, lo), add(p, 0, 0, hi), w, col, 24)
  band(0, 0.024, r, nickel)
  band(0.002, 0.02, r + 0.001, trim)
  band(0.023, 0.026, r * 0.91, alloy)
  b.disk(add(p, 0, 0, 0.0265), axis, r * 0.89, tab, 24)
  for (let i = 0; i < 22; i++) {
    const a = (TAU * i) / 22
    const centre = add(p, Math.cos(a) * r, Math.sin(a) * r, 0.012)
    b.block(centre.x, centre.y, centre.z, 0.0022, 0.0022, 0.018, alloy, 63)
  }
  b.block(x, y + r * 0.751, z + 0.027, 0.0026, 0.009, 0.0014, blue, 63)
}
export function cabinTrim(b) {
  for (const k of sides) doors(b, k)
  // A stitched leather brow follows the wide windscreen. The raised
  // driver's rim shields the glass instruments, preserving the horizon.
  const cap = (s, t) => {
    const x = lerp(-0.756, 0.756, s),
      u = (x - driver) / 0.214
    const cluster = Math.exp(-Math.pow(u, 4) * 2.56)
    const rise = 0.033 * Math.sin(t * 2.46) + 0.031 * t
    const y = 0.775 + rise + 0.076 * cluster * smooth(t) + 0.029 * Math.abs(x) ** 2
    return V(x, y, -0.984 + t * 0.423 + 0.032 * Math.cos(3.2 * x))
  }
  b.patch(46, 13, cap, flock, up)
  b.band(
    46,
    (s) => cap(s, 1),
    (s) => add(cap(s, 1), 0, -0.231, -0.01),
    weave,
    V(0, 0, 1),
    6,
  )
  b.hose(44, (s) => cap(s, 1), 0.0092, skin, 7)
  for (let d of [0.839, 0.854]) b.hose(45, (s) => add(cap(s, d), 0, 0.0014), 0.00114, thread)
  for (let a of [0.086, 0.293, 0.556, 0.751]) {
    const p = (s, t) => add(cap(a + 0.145 * s, 0.152 + 0.143 * t), 0, 0.0031)
    b.patch(10, 3, p, tab, up)
    for (let j = 1; j < 5; j++) b.hose(10, (s) => add(p(s, j / 5), 0, 0.0018), 0.0014, alloy)
  }
  const brow = (s, t) => {
    const theta = 0.195 + Math.PI * 0.877 * s
    return V(
      driver + 0.171 * Math.cos(theta),
      0.783 + 0.127 * Math.sin(theta),
      -0.728 + 0.211 * t + 0.012 * Math.sin(theta),
    )
  }
  b.patch(28, 8, brow, skin, up)
  b.hose(31, (s) => brow(s, 1), 0.0078, trim, 7)
  b.hose(29, (s) => add(brow(s, 0.843), 0, 0.0015), 0.0014, thread)
  b.block(driver, 0.839, -0.536, 0.282, 0.106, 0.024, tab, 63)
  b.block(driver, 0.846, -0.519, 0.271, 0.109, 0.014, weave, 63)
  // Central route screen, key row, warning triangle and tactile controls.
  b.block(0.016, 0.766, -0.503, 0.356, 0.176, 0.054, alloy, 63)
  b.block(0.016, 0.766, -0.471, 0.349, 0.173, 0.017, tab, 63)
  b.block(0.016, 0.659, -0.486, 0.436, 0.057, 0.051, trim, 63)
  for (let i = -3; i <= 3; i++) {
    const x = 0.016 + i * 0.042
    b.block(x, 0.661, -0.451, 0.038, 0.028, 0.019, weave, 63)
    if (i) b.block(x, 0.665, -0.44, 0.012, 0.0024, 0.001, blue, 63)
    else
      b.hosePath(
        [
          V(x - 0.009, 0.655, -0.439),
          V(x, 0.67, -0.439),
          V(x + 0.009, 0.655, -0.439),
          V(x - 0.009, 0.655, -0.439),
        ],
        0.0017,
        orange,
        4,
      )
  }
  for (const k of sides) dial(b, 0.016 + 0.179 * k, 0.659, -0.459, 0.026)
  louver(b, 0.403, 0.766, -0.536, 0.381, 0.077, 5)
  louver(b, -0.612, 0.761, -0.529, 0.106, 0.083, 5)
  b.hose(
    16,
    (s) => V(0.191 + 0.427 * s, 0.703 + 0.016 * s * s, -0.513 - 0.053 * s * s),
    0.0064,
    metal(0xc5c7ce),
  )
  b.hose(16, (s) => V(0.191 + 0.427 * s, 0.693 + 0.017 * s * s, -0.513 - 0.053 * s * s), 0.0028, blue)
}
