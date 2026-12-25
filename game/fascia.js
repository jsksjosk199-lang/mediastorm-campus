import { V, lerp, TAU } from './kit.js'
import { up, ahead } from './stagecraft.js'
import {
  sides,
  black,
  rubber,
  seam,
  metal,
  chrome,
  steel,
  alloy,
  lacquer,
  carbon,
  graphite,
  glass,
  tint,
  light,
  sign,
  lens,
  ease,
  mid,
  add,
  spline,
} from './coach.js'
import { front, rear, top, width, sill } from './coachwork.js'

const rearward = V(0, 0, 1)
const wRear = width(rear),
  wFront = width(front)
const red = light(0xff1504, 2.391, 1),
  optic = light(0xff2c0b, 6.663, 1)
const headlamp = light(0xe2f3ff, 8.5, 2),
  daylight = light(0xc5e6ff, 2.86, 3)
const orange = light(0xff7c09, 1.381, 4)
const plate = sign(0),
  brand = sign(1)
function recess(b, where, x0, x1, y0, y1, depth, hint, material, radius = 0.037) {
  const pts = []
  for (let k = 0; k < 4; k++) {
    const cx = k === 0 || k === 3 ? x1 - radius : x0 + radius
    const cy = k < 2 ? y1 - radius : y0 + radius
    for (let j = 0; j <= 5; j++) {
      const a = TAU * 0.25 * (k + j / 5)
      pts.push(where(cx + radius * Math.cos(a), cy + radius * Math.sin(a), depth))
    }
  }
  const midPoint = where((x0 + x1) * 0.5, (y0 + y1) * 0.5, depth)
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i],
      c = pts[(i + 1) % pts.length]
    b.tri(midPoint, a, c, material, hint)
  }
  return pts
}
function rim(b, points, skin, r = 0.008) {
  for (let j = 0; j < points.length; j++) b.rod(points[j], points[(j + 1) % points.length], r, skin, 6)
}

export function taillights(b, detail = true) {
  const edge = (u) => top(rear, Math.abs(u) / wRear, Math.sign(u) || 1)
  const at = (x, y, d = 0) => {
    const side = sill(rear, y, 1),
      p = edge(x),
      u = x / wRear
    return V(side.x * u, y, p.z + side.z - edge(wRear).z + d)
  }
  const profile = spline([
    [0.103, -0.007],
    [0.243, 0.009],
    [0.428, 0.006],
    [0.487, 0.014],
    [0.57, -0.002],
    [0.688, -0.012],
    [0.799, -0.001],
    [0.835, 0],
  ])
  const surface = (x, y, d = 0) => at(x, y, profile(y) * (1 - (x / wRear) ** 4) + d)
  // The tail is a separate return under the spoiler. The flanks meet its
  // projected edge at the same depth as the longitudinal loft.
  const shell = (x, y, d = 0) => surface(x, y, d)
  b.patch(
    47,
    15,
    (s, t) => {
      const x = (s * 2 - 1) * wRear
      const y = lerp(0.137, edge(x).y, t)
      return surface(x, y)
    },
    lacquer,
    rearward,
  )
  // Dark blade recess and its stamped aluminium surround.
  const strip = (s, t) => {
    const u = s * 2 - 1
    const x = 0.874 * u
    const y = lerp(0.568 + 0.046 * u * u, 0.741 + 0.022 * u * u, t)
    return shell(x, y, 0.022)
  }
  b.patch(42, 4, strip, graphite, rearward)
  b.hose(34, (s) => add(strip(s, 0), 0, 0.001, 0.005), 0.0081, metal(0x393941))
  b.hose(34, (s) => add(strip(s, 1), 0, 0.004, 0.002), 0.0071, black)
  // A bent ribbon on the outer edge, lower return and inner reverse optics.
  for (let k of sides) {
    const ribbon = (s, t) => {
      const x = k * (0.017 + 0.819 * s)
      return shell(x, 0.692 + 0.039 * s * s + 0.024 * t, 0.035)
    }
    b.patch(26, 2, ribbon, red, rearward)
    b.hose(29, (s) => add(ribbon(s, 0.759), 0, 0, 0.0037), 0.0067, optic, 6)
    b.hose(23, (s) => add(ribbon(s, 0.158), 0, 0, 0.0026), 0.0045, red)
    const arm = (s, t) => shell(k * (0.844 - 0.073 * s + 0.021 * t), 0.74 - 0.098 * s, 0.041)
    b.patch(7, 2, arm, red, rearward)
    b.hose(10, (s) => arm(s, 0.426), 0.0064, optic, 6)
    const underline = (s, t) => shell(k * (0.781 - 0.237 * s), 0.637 - 0.021 * s + 0.014 * t, 0.034)
    b.patch(10, 2, underline, red, rearward)
    const blink = (s, t) => shell(k * (0.56 + 0.199 * s), 0.674 + 0.023 * s + 0.012 * t, 0.039)
    b.patch(17, 1, blink, orange, rearward)
    for (let j = 0; j < 3; j++) {
      const slash = (s, t) =>
        shell(k * (0.546 - 0.057 * j - 0.044 * s + 0.019 * t), 0.682 - 0.063 * s, 0.038)
      b.patch(3, 1, slash, red, rearward)
    }
    b.hose(15, (s) => shell(k * (0.397 - 0.127 * s), 0.629 - 0.005 * s, 0.032), 0.0062, metal(0xb5bdc4), 6)
    b.hose(15, (s) => shell(k * (0.397 - 0.131 * s), 0.649 - 0.005 * s, 0.034), 0.0044, black)
    // Side marker lenses and wing supports.
    b.hose(8, (s) => V(k * lerp(0.875, 0.938, s), 0.692 + 0.027 * s, lerp(2.121, 1.988, s)), 0.0121, red, 6)
    b.hose(10, (s) => add(top(2.014 + 0.184 * s, 0.728, k), 0, 0.006), 0.0094, seam)
  }
  // Lettering and rear panel.
  b.patch(14, 1, (s, t) => shell(lerp(-0.184, 0.184, s), 0.592 + t * 0.078, 0.036), brand, rearward)
  b.patch(
    23,
    3,
    (s, t) => {
      const x = lerp(-0.791, 0.791, s)
      return shell(x, 0.36 - 0.053 * (1 - (x / 0.791) ** 2) + t * 0.208, 0.024)
    },
    lacquer,
    rearward,
  )
  b.hose(
    32,
    (s) => {
      const x = lerp(-0.84, 0.84, s)
      return shell(x, 0.328 - 0.069 * (x / 0.84) ** 2, 0.034)
    },
    0.0162,
    black,
    7,
  )
  const plateBack = (x, y, d) => shell(x, y, d + 0.021)
  const frame = recess(b, plateBack, -0.332, 0.332, 0.331, 0.524, 0.018, rearward, black, 0.043)
  rim(b, frame, graphite, 0.0075)
  b.block(0, 0.429, 2.397, 0.553, 0.153, 0.043, graphite, 63)
  b.patch(7, 1, (s, t) => V(lerp(-0.265, 0.265, s), 0.365 + 0.131 * t, 2.421), plate, rearward)
  for (let k of sides) {
    b.rod(V(k * 0.244, 0.442, 2.421), V(k * 0.244, 0.442, 2.427), 0.0064, steel, 6)
    b.block(k * 0.175, 0.521, 2.405, 0.087, 0.011, 0.023, daylight)
  }
  // Diffuser, undertray, fins and dual tail pipes. The exposed leading edges
  // get a separate material so they catch light at grazing angles.
  const lower = (s, t) => {
    const v = 2 * s - 1,
      x = v * 0.865
    const base = 0.087 + 0.047 * Math.abs(v)
    const y = lerp(base, 0.331 + 0.05 * v * v, t)
    return shell(x, y, 0.035 + 0.047 * (1 - t) - 0.03 * v * v)
  }
  b.patch(49, 8, lower, carbon, rearward)
  b.hose(34, (s) => add(lower(s, 0.963), 0, 0.004, 0.005), 0.015, graphite, 6)
  for (let j = -3; j <= 3; j++) {
    const p = V(j * 0.139, 0.189, 2.357 - 0.039 * Math.abs(j / 3))
    b.beam(add(p, 0, -0.003, -0.217), add(p, 0, -0.047, 0.089), 0.019, 0.114, graphite)
    if (detail) b.beam(add(p, 0, 0.009, 0.088), add(p, 0, -0.067, 0.094), 0.024, 0.016, steel)
  }
  for (let k of sides) {
    const vent = (x, y, d) => shell(x * k, y, d + 0.032)
    const diffuser = recess(b, vent, 0.574, 0.84, 0.194, 0.351, 0.073, rearward, seam, 0.048)
    rim(b, diffuser, graphite, 0.013)
    for (let j = 0; j < 2; j++) {
      const p = vent(0.644 + j * 0.126, 0.258, 0.089)
      const axis = V(k * 0.332, 0.042, 1).normalize()
      const tube1 = p.clone().addScaledVector(axis, -0.099)
      b.rod(tube1, p, 0.054, metal(0x5a5b5e), 18, 0.053)
      b.disk(p, axis, 0.053, chrome, 24, 0.044)
      b.disk(p.clone().addScaledVector(axis, -0.008), axis, 0.046, seam, 20)
      b.rod(p, p.clone().addScaledVector(axis, -0.011), 0.044, seam, 18)
    }
    b.hose(10, (s) => shell(k * (0.652 + 0.165 * s), 0.396 + 0.027 * s, 0.045), 0.0098, red, 7)
    b.hose(7, (s) => shell(k * 0.807, 0.424 + 0.117 * s, 0.034), 0.0068, seam)
    for (let j = 0; j < 3; j++)
      b.hose(
        7,
        (s) => shell(k * (0.756 - 0.155 * s), 0.443 + 0.034 * j + 0.023 * (1 - s), 0.041),
        0.0121,
        graphite,
        6,
      )
  }
  // A slim ducktail with a recessed centre brake light.
  const wing = (s, t) => {
    const u = s * 2 - 1,
      x = u * 0.883
    const p = top(2.175 + 0.131 * t, Math.abs(u) * 0.953, Math.sign(u) || 1)
    return V(x, p.y + 0.049 + 0.053 * t + 0.021 * u * u, p.z + 0.119 * t)
  }
  b.patch(30, 4, wing, carbon, up)
  b.band(
    30,
    (s) => wing(s, 1),
    (s) => add(wing(s, 1), 0, -0.029, 0.002),
    graphite,
    rearward,
  )
  b.band(
    32,
    (s) => wing(s, 0),
    (s) => add(wing(s, 0), 0, -0.051),
    lacquer,
    ahead,
  )
  b.hose(14, (s) => add(wing(lerp(0.373, 0.627, s), 1), 0, -0.017, 0.006), 0.0058, optic, 6)
  for (let k of sides) {
    const lock = add(wing(0.5 + 0.298 * k, 0.531), 0, -0.048)
    b.beam(add(lock, 0, -0.052, -0.065), add(lock, 0, 0.047, 0.025), 0.065, 0.059, graphite)
    b.band(
      4,
      (s) => wing(k === 1 ? 1 : 0, s),
      (s) => add(wing(k === 1 ? 1 : 0, s), 0, -0.038),
      graphite,
      V(k, 0, 0),
    )
  }
}

export function nose(b, detail = true) {
  const edge = (x) => top(front, Math.abs(x) / wFront, Math.sign(x) || 1)
  const profile = spline([
    [0.091, 0.013],
    [0.184, -0.027],
    [0.352, -0.004],
    [0.468, -0.021],
    [0.579, 0],
    [0.616, 0],
  ])
  const at = (x, y, depth = 0) => {
    const side = sill(front, y, 1),
      u = x / wFront
    return V(side.x * u, y, edge(x).z + side.z - edge(wFront).z + profile(y) * (1 - u ** 4) - depth)
  }
  b.patch(
    44,
    17,
    (s, t) => {
      const x = (s * 2 - 1) * wFront
      return at(x, lerp(0.122, edge(x).y, t))
    },
    lacquer,
    ahead,
  )
  const grille = (s, t) => {
    const x = (2 * s - 1) * (0.548 - 0.097 * t)
    return at(x, 0.14 + 0.258 * t - 0.026 * Math.cos((s - 0.5) * 3.1416), 0.036)
  }
  b.patch(31, 5, grille, seam, ahead)
  b.hose(24, (s) => grille(s, 1), 0.0245, graphite, 7)
  b.hose(24, (s) => grille(s, 0), 0.0181, metal(0x454747), 6)
  for (let k of sides) {
    b.hose(4, (t) => grille(k > 0 ? 1 : 0, t), 0.0221, graphite)
    const vent = (s, t) => at(k * (0.599 + 0.218 * s - 0.034 * t), 0.176 + 0.193 * t + 0.036 * s, 0.045)
    b.patch(8, 4, vent, graphite, ahead)
    for (let j = 0; j < 3; j++) {
      const trim = (s) => add(vent(s, 0.156 + 0.296 * j), 0, 0, -0.021)
      b.hose(7, trim, 0.0161, metal(0x1e2226))
    }
    b.hose(6, (s) => add(vent(s, 1), 0, 0.008, -0.009), 0.0196, carbon)
    b.hose(7, (s) => add(vent(1, s), 0, 0, -0.009), 0.0136, graphite)
    const pocket = (s, t) => {
      const x = 0.351 + 0.467 * s
      return at(k * x, 0.42 + 0.027 * s + 0.096 * t - 0.021 * t * s, 0.031)
    }
    b.patch(16, 5, pocket, graphite, ahead)
    b.hose(17, (s) => add(pocket(s, 0), 0, 0, -0.011), 0.0111, metal(0x222325), 6)
    b.hose(17, (s) => add(pocket(s, 1), 0, 0, -0.011), 0.0091, chrome, 6)
    b.hose(17, (s) => add(pocket(s, 0.928), 0, 0, -0.021), 0.0065, daylight, 7)
    b.hose(7, (s) => add(pocket(0.982 - 0.083 * s, 0.927 - 0.8 * s), 0, 0, -0.017), 0.0079, daylight, 7)
    b.hose(8, (s) => add(pocket(0.871 - 0.446 * s, 0.123), 0, 0, -0.019), 0.0051, daylight, 5)
    for (let j = 0; j < 4; j++) {
      const x = 0.478 + 0.078 * j
      const p = at(k * x, 0.472 + 0.011 * j, 0.046)
      const axis = V(k * (0.09 + j * 0.144), 0.121, -1).normalize()
      b.rod(add(p, 0, 0, 0.015), p, 0.0351, black, 14)
      b.disk(p, axis, 0.033, chrome, 18, 0.026)
      b.disk(p.clone().addScaledVector(axis, 0.0049), axis, 0.026, headlamp, 18)
      b.squash(p.clone().addScaledVector(axis, 0.006), 0.024, 0.022, 0.012, headlamp, 8, 5)
    }
    b.hose(
      8,
      (s) => V(k * lerp(0.822, 0.919, s), 0.502 + 0.064 * s, lerp(-2.192, -2.043, s)),
      0.0081,
      orange,
      6,
    )
    // Small front splitters rising into the leading edge of the arch.
    b.patch(
      10,
      2,
      (s, t) =>
        V(
          k * (lerp(0.753, 0.931, s) + 0.027 * t),
          0.141 + 0.119 * s + 0.046 * t,
          lerp(-2.196, -1.959, s) - 0.009 * t,
        ),
      carbon,
      V(k, 0.26, 0),
    )
  }
  for (let i = 0; i < (detail ? 7 : 3); i++)
    b.hose(18, (t) => add(grille(t, 0.089 + 0.13 * i), 0, 0, -0.004), 0.0054, alloy, 4)
  if (detail)
    for (let i = 0; i <= 17; i++)
      b.hose(4, (t) => add(grille(0.021 + 0.056 * i, t), 0, 0, -0.009), 0.005, black, 4)
  const split = (s, t) => {
    const x = (2 * s - 1) * 0.878
    const p = at(x * 0.949, 0.108, 0.118)
    return add(p, 0, 0.033 * t + 0.024 * x * x, 0.189 * t)
  }
  b.patch(32, 3, split, carbon, up)
  b.band(
    32,
    (s) => split(s, 0),
    (s) => add(split(s, 0), 0, -0.031, 0),
    graphite,
    ahead,
  )
  b.band(
    32,
    (s) => split(s, 1),
    (s) => add(split(s, 1), 0, -0.063),
    graphite,
    ahead,
  )
  b.patch(14, 2, (s, t) => at(lerp(0.151, -0.151, s), 0.454 + t * 0.065, 0.034), brand, ahead)
  b.patch(12, 2, (s, t) => at(lerp(0.205, -0.205, s), 0.178 + t * 0.114, 0.061), plate, ahead)
}
