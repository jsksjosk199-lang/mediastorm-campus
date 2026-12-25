import { T, V, TAU, lerp } from './kit.js'
import { Coach, alloy, black, weave, leather, suede, metal, light, add, sides, spline } from './coach.js'
import { up } from './stagecraft.js'
export const spindle = V(0, 0.226, 1).normalize()
export const wrist = (k) => V(0.174 * k, -0.004, 0.099)

const leatherBack = leather(0x343740, 0.637)
const glove = suede(0x171a1c)
const seam = leather(0xcbcac4, 0.124)
const cord = leather(0xd65522, 0.114)
const stripe = leather(0xe14729)
const lace = leather(0x131719, 0.13)
const alloySatin = metal(0x747779, 0.351)
const amber = light(0xff7723, 0.736)
const white = light(0xe2fbff, 0.541)
const graphite = metal(0x25262a, 0.493)
function grip(b, k) {
  // Palm and metacarpals follow a nonuniform forearm-to-knuckle loft.
  const section = spline([
    [0, 0.174, -0.004, 0.121, 0.032, 0.034],
    [0.21, 0.171, 0.004, 0.096, 0.036, 0.038],
    [0.49, 0.168, 0.014, 0.058, 0.0371, 0.0463],
    [0.81, 0.174, 0.018, 0.033, 0.029, 0.049],
    [1, 0.177, 0.021, 0.008, 0.019, 0.0417],
  ])
  const palm = (s, t, raised = 0) => {
    const theta = t * TAU
    const xx = Math.cos(theta),
      yy = Math.sin(theta)
    return V(
      k * (section(s, 1) + (section(s, 4) + raised) * xx),
      section(s, 2) + (section(s, 5) + raised) * yy,
      section(s, 3) + 0.006 * Math.sin(theta - 0.53),
    )
  }
  b.patch(
    18,
    22,
    (s, t) => palm(s, t),
    leatherBack,
    (p, s, t) => V(k * Math.cos(t * TAU), Math.sin(t * TAU), 0.1),
    false,
    true,
  )
  const knuckles = (s, t) => palm(0.44 + 0.366 * s, 0.023 + 0.376 * t, 0.00165)
  b.patch(8, 8, knuckles, glove, up)
  for (const t of [0.033, 0.354, 0.597, 0.906]) {
    b.hose(11, (s) => palm(0.309 + s * 0.512, t, 0.0014), 0.00109, t < 0.1 ? cord : lace, 5)
  }
  for (let t = 0; t < 2; t++) {
    b.hose(11, (s) => palm(0.371 + t * 0.051, 0.067 + s * 0.319, 0.0026), 0.00131, t ? cord : seam, 5)
  }
  // Four differently sized, closed fingers. Tips curl under the rim.
  for (let i = 0; i < 4; i++) {
    const y = 0.0565 - i * 0.0222
    const radius = [0.0112, 0.0115, 0.0108, 0.0092][i]
    const x = 0.17 + (i === 0 ? -0.008 : i === 3 ? -0.002 : 0)
    const path = [
      V(k * (x + 0.008), y - 0.003, 0.041),
      V(k * (x + 0.023), y + 0.0007, 0.022),
      V(k * (x + 0.022), y + 0.002, -0.007),
      V(k * (x + 0.012), y + 0.001, -0.025),
      V(k * (x - 0.012), y - 0.002, -0.028),
      V(k * (x - 0.021), y - 0.006, -0.011),
    ]
    const flex = new T.CatmullRomCurve3(path)
    b.hose(
      15,
      (s) => flex.getPoint(s),
      (s) => radius * (1.03 - 0.22 * s - 0.118 * Math.cos(s * 19.75)),
      glove,
      9,
    )
    const end = path[path.length - 1]
    b.squash(end, radius * 0.79, radius * 0.8, radius * 0.78, glove, 8, 6)
    b.hose(5, (s) => add(flex.getPoint(0.193 + s * 0.26), k * radius * 0.893, 0.001), 0.00123, cord, 5)
    const pad = V(k * (x + 0.0231), y, 0.029)
    b.squash(pad, 0.0073, 0.0081, 0.0161, leatherBack, 10, 7)
    b.hose(
      6,
      (s) => add(pad, k * (0.006 + 0.0011 * Math.sin(Math.PI * s)), 0.0016 + 0.002 * s, 0.009 - 0.018 * s),
      0.0013,
      lace,
      5,
    )
    if (i < 3)
      b.hose(6, (s) => add(flex.getPoint(0.116 + s * 0.191), k * 0.005, 0.0095, 0.001), 0.0015, lace, 5)
  }
  const thumb = new T.CatmullRomCurve3([
    V(k * 0.162, 0.012, 0.077),
    V(k * 0.143, 0.025, 0.049),
    V(k * 0.132, 0.046, 0.018),
    V(k * 0.135, 0.071, -0.003),
    V(k * 0.147, 0.0787, -0.0144),
  ])
  b.hose(
    15,
    (s) => thumb.getPoint(s),
    (s) => 0.02 - 0.008 * s,
    leatherBack,
    11,
  )
  b.squash(thumb.getPoint(1), 0.0113, 0.0128, 0.013, glove)
  for (let i = 0; i < 3; i++) {
    const p = thumb.getPoint(0.54 + i * 0.092)
    b.hose(
      6,
      (s) =>
        add(
          p,
          -k * 0.011 * Math.cos(s * Math.PI),
          0.003 + 0.003 * Math.sin(s * Math.PI),
          0.012 + 0.003 * Math.sin(s * Math.PI),
        ),
      0.0014,
      i === 0 ? cord : lace,
    )
  }
  const band = (t) => palm(0.169, t, 0.003)
  b.patch(5, 18, (s, t) => palm(0.039 + 0.193 * s, t, 0.0037), weave, up, false, true)
  b.hose(18, band, 0.0022, cord, 6, up, true)
}
export function wheelGeometry() {
  const b = new Coach(),
    axis = spindle
  const point = (t) => V(0.164 * Math.cos(t * TAU), 0.157 * Math.sin(t * TAU), -0.035 * Math.sin(t * TAU))
  b.hose(
    83,
    point,
    (s) => 0.0169 + 0.0021 * Math.abs(Math.cos(s * TAU)) ** 9,
    suede(0x23292d),
    14,
    axis,
    true,
  )
  b.hose(8, (t) => point(0.241 + t * 0.018), 0.0184, stripe, 14, axis)
  for (let j = 0; j < 103; j++) {
    const a = j / 103
    const stitch = (s, h) =>
      add(point(s), -Math.cos(TAU * s) * (0.0089 + h), -Math.sin(TAU * s) * (0.0089 + h), 0.0144)
    b.beam(stitch(a, -0.001), stitch(a + 0.006, 0.001), 0.00132, 0.0018, cord)
  }
  const hub = V(0, -0.011, 0.002)
  b.squash(hub, 0.064, 0.044, 0.029, glove, 18, 9)
  for (let k of sides) {
    b.beam(add(hub, 0.012 * k), V(0.165 * k, -0.017, 0), 0.039, 0.029, weave)
    b.beam(V(0.049 * k, -0.027, 0.014), V(0.127 * k, -0.031, 0.015), 0.005, 0.006, alloySatin)
    b.beam(V(0.052 * k, 0.001, 0.013), V(0.138 * k, 0.009, 0.009), 0.004, 0.004, alloy)
    const paddle = V(k * 0.119, 0.014, -0.034)
    b.squash(paddle, 0.021, 0.067, 0.007, alloySatin, 14, 7)
    b.hose(5, (s) => add(paddle, -0.008 + 0.016 * s, 0.038, 0.006), 0.0019, black, 4)
    if (k > 0) b.hose(5, (s) => add(paddle, 0, 0.03 + s * 0.016, 0.006), 0.0019, black, 4)
    for (let i = 0; i < 3; i++) {
      const pos = V(k * (0.072 + i * 0.017), -0.011, 0.019)
      b.rod(pos, add(pos, 0, 0, 0.006), 0.0075, graphite, 12)
      b.disk(add(pos, 0, 0, 0.006), axis, 0.0061, glove, 11)
      b.disk(add(pos, 0, 0, 0.0066), axis, 0.0036, !i ? amber : white, 11)
    }
    grip(b, k)
  }
  b.beam(hub, V(0, -0.146, 0.031), 0.034, 0.027, alloy)
  b.beam(add(hub, 0, 0, 0.017), V(0, -0.146, 0.05), 0.021, 0.004, weave)
  const z = hub.clone().addScaledVector(axis, 0.033)
  b.rod(hub, z, 0.0437, weave, 34)
  b.disk(z, axis, 0.0441, alloySatin, 31, 0.0413)
  b.disk(z, axis, 0.0414, weave, 33)
  b.disk(z.clone().addScaledVector(axis, 0.0013), axis, 0.026, graphite, 29, 0.0234)
  const tip = add(z, -0.008, 0.012, 0.001)
  const heel = add(z, -0.008, -0.011, 0.006)
  b.beam(tip, heel, 0.0046, 0.0046, amber)
  b.beam(heel, add(heel, 0.019), 0.0046, 0.0046, amber)
  return b.geometry()
}

// Local Y is normalised elbow-to-wrist distance, scaled by the IK solver.
export function jacket(upper) {
  const b = new Coach()
  const radius = upper ? 0.071 : 0.054,
    cloth = suede(0x2c3036),
    lightCloth = leather(0x55565c)
  const seam = (s, t, add = 0) => {
    const theta = TAU * t
    const crease =
      0.00164 * Math.sin(31.14 * s + 4.32 * Math.sin(theta)) +
      0.00141 * Math.cos(58.15 * s + 3.91 * Math.cos(theta))
    const r = radius * (1 - 0.201 * s) + crease + 0.0033 * Math.sin(s * 4.31) + add
    return V(r * Math.cos(theta), s, r * Math.sin(theta))
  }
  b.patch(
    31,
    16,
    (s, t) => seam(s, t),
    cloth,
    (p, s, t) => V(Math.cos(TAU * t), 0, Math.sin(TAU * t)),
    false,
    true,
  )
  b.squash(V(0, 0.02, 0), radius, 0.225, radius, cloth, 15, 6)
  for (let t of [0.036, 0.51, 0.728]) b.hose(19, (s) => seam(s, t, 0.0013), 0.0018, lace)
  for (const [lo, hi, gain, c] of [
    [0.616, 0.641, 0.0012, cord],
    [0.665, 0.751, 0.0014, lightCloth],
    [0.837, 0.99, 0.002, glove],
    [0.928, 0.966, 0.003, lace],
  ]) {
    b.patch(
      6,
      16,
      (s, t) => seam(lerp(lo, hi, s), t, gain),
      c,
      (p, s, t) => V(Math.cos(TAU * t), 0, Math.sin(TAU * t)),
      false,
      true,
    )
  }
  return b.geometry()
}
