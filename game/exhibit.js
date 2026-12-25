// Full-size silver electric pickup for the sample-room entrance.
// The wheelbase, end clearances and tyre profile anchor the silhouette.
// Folded sheet edges, cabin and detailing are a hand-built approximation.
import { V, PI, lerp, clamp } from './kit.js'
import { Sheet, coat, trim, pitch, seal, lens, showroomMaterial } from './showcar.js'
import { truckWheel } from './show-wheel.js'
import { truckCab } from './exhibit-cab.js'

export const measure = { length: 5.6829, width: 2.0316, track: 1.772, wheelbase: 3.635, front: 0.8783 }
const front = measure.length * 0.5 - measure.front,
  rear = front - measure.wheelbase
const stainless = coat(0xc7c6bf, 0.77, 0.132, 1)
const cold = coat(0xbfbdb7, 0.799, 0.188, 1)
const highlight = coat(0xcdccca, 0.819, 0.164, 1)
const lip = coat(0x4a4a48, 0.151, 0.47)
const bumper = coat(0x3a3b39, 0.083, 0.54, 2)
const skirt = coat(0x292b29, 0.056, 0.65)
const surround = coat(0x101315, 0.365, 0.328)
const bar = coat(0x73757a, 0.614, 0.193)
const off = coat(0xc3c3c7, 0.586, 0.183)
const stop = coat(0x781313, 0.184, 0.317, 0, 0.247)
const visor = coat(0x25282b, 0.718, 0.102)
const tip = 2.675
const nose = 0.874
const edgeX = (z) =>
  0.983 - 0.097 * clamp((z - 1.816) / 0.859, 0, 1) - 0.054 * clamp((-z - 2.11) / 0.712, 0, 1)
const shoulder = (z) => 1.149 - 0.0721 * z
const hi = -0.064
const frontY = 0.964
const top = 1.788
const lineWidth = (z, y) => edgeX(z) - 0.014 * clamp((1.007 - y) / 0.611, 0, 1)
const hood = (side, z) => [
  side * (0.875 - (0.041 * (tip - z)) / 0.866),
  0.964 + ((tip - z) * 0.26) / 0.866,
  z,
]
function wings(g, s) {
  const out = [s, 0, 0]
  const p = (z, y = shoulder(z), pad = 0) => [s * (lineWidth(z, y) + pad), y, z]
  for (const [a, b] of [
    [1.3, 0.063],
    [0.057, -1.039],
  ]) {
    const points = [p(a, 0.394), p(b, 0.394), p(b), p(a)]
    g.panel(points, a > 1 ? stainless : cold, out, 0.0062)
    g.line([p(b, 0.406, -0.006), p(b, shoulder(b), -0.006)], 0.0065, pitch)
    g.line([p(a, shoulder(a) - 0.006), p(b, shoulder(b) - 0.006)], 0.0019, highlight)
    g.panel([p(a, 0.392), p(b, 0.392), p(b, 0.37, -0.014), p(a, 0.37, -0.014)], seal, out, 0.002)
  }
  g.panel([p(-1.045, 0.408), p(-1.382, 0.944), p(-1.382), p(-1.045)], cold, out, 0.004)
  g.panel([p(-1.389, 0.933), p(-2.157, 0.933), p(-2.157), p(-1.389)], cold, out, 0.004)
  g.panel(
    [p(-2.157, 0.937), p(-2.388, 0.471), p(-2.827, 0.537), p(-2.827), p(-2.157)],
    stainless,
    out,
    0.0045,
  )
  g.panel([p(1.306, 0.402), p(1.58, 0.932), p(1.58), p(1.306)], stainless, out, 0.0037)
  g.panel([p(1.58, 0.923), p(2.366, 0.923), p(2.366), p(1.58)], stainless, out, 0.0027)
  g.panel(
    [p(2.366, 0.915), [nose * s, 0.54, tip], [nose * s, frontY, tip], p(2.366)],
    stainless,
    out,
    0.0028,
  )
  // Turned rocker and a second, narrower sill behind the wide moulding.
  g.panel(
    [p(1.346, 0.407, 0.02), p(-1.11, 0.407, 0.018), p(-1.11, 0.291, 0.038), p(1.326, 0.291, 0.037)],
    bumper,
    out,
    0.011,
  )
  g.panel(
    [p(1.326, 0.298, 0.037), p(-1.11, 0.298, 0.038), p(-1.115, 0.24, -0.054), p(1.337, 0.24, -0.054)],
    skirt,
    out,
    0.007,
  )
  g.line([p(1.311, 0.38, 0.029), p(-1.105, 0.38, 0.029)], 0.008, lip, 0.032)
  g.line([p(1.36, 0.409, 0.023), p(-1.12, 0.409, 0.023)], 0.005, pitch)
  // The folded belt line is a single facet. The dark seal sits slightly
  // above it instead of z-fighting with a second copy of the door.
  const row = [tip, 2.366, 1.812, 1.58, 1.307, 0.063, 0.057, -1.044, -1.379, -2.157, -2.825]
  const left = row.map((z, j) => (j === 0 ? [s * nose, frontY, z] : p(z)))
  const right = row.map((z, i) => [left[i][0] - 0.045 * s, left[i][1] + 0.049, z - 0.021])
  g.strip(left.slice(3), right.slice(3), stainless)
  g.line(right.slice(4, 9), 0.012, pitch, 0.022)
  g.line([p(-1.386, 0.944, -0.004), p(-1.386, shoulder(-1.386), -0.004)], 0.007, pitch)
  const ridge = (z) => [
    s * (0.785 + (0.111 * (hi - z)) / (2.79 + hi)),
    top - (0.454 * (hi - z)) / (2.79 + hi),
    z,
  ]
  // A pillar and rear sail.
  const A = [s * 0.957, 1.099, 1.619]
  const peak = [s * 0.851, 1.706, 0.041]
  const toe = hood(s, 1.809)
  g.panel([p(1.809), p(1.298), A, toe], stainless, out, 0.0025)
  g.panel([A, peak, [0.855 * s, 1.739, -0.087], ridge(hi), toe], stainless, out, 0.003)
  g.panel([p(-1.397), p(-2.826), ridge(-2.736), ridge(-1.299)], stainless, out, 0.005)
  g.line([ridge(hi), ridge(-1.315), ridge(-2.773)], 0.016, highlight, 0.026)
  g.line([ridge(-1.337), p(-1.412)], 0.006, surround)
  // Close the ends of the wings against the front sheet and the glass.
  const rowN = [1.809, 2.115, 2.366, 2.675]
  const frontEdge = rowN.map((z) => (z === tip ? [s * nose, frontY, z] : p(z)))
  g.strip(
    frontEdge,
    rowN.map((z) => hood(s, z)),
    stainless,
  )
  // The hinges and a B-pillar return tuck inside both door cut-lines.
  for (const z of [-1.384, 0.06, 1.302]) {
    g.beam(V(...p(z, z < -1.3 ? 0.942 : 0.399, -0.023)), V(...p(z, shoulder(z), -0.023)), 0.021, 0.04, seal)
  }
}

function well(g, s, z) {
  const out = [s, 0, 0]
  const front = z > 0
  const ring = [
    [-0.698, front ? 0.301 : 0.44],
    [-0.418, 0.991],
    [0.414, 0.991],
    [0.674, front ? 0.496 : 0.302],
  ]
  const inside = [
    [-0.578, front ? 0.286 : 0.413],
    [-0.343, 0.884],
    [0.34, 0.884],
    [0.587, front ? 0.458 : 0.281],
  ]
  const at = (p, b) =>
    p.map(([dz, y]) => [s * (b - 0.058 * Math.max(0, Math.abs(z + dz) - 2.27)), y, z + dz])
  const outer = at(ring, 1.028),
    inner = at(inside, 1.041)
  g.strip(outer, at(ring, 0.932), trim)
  g.strip(inner, at(inside, 0.684), pitch)
  g.strip(outer, inner, bumper)
  for (let j = 0; j < 3; j++) {
    g.panel([outer[j], outer[j + 1], inner[j + 1], inner[j]], lip, out, 0.007)
  }
  g.line(outer, 0.0049, seal)
  g.line(inner, 0.0044, skirt)
  g.polygon([...at(inside, 0.674), [0.674 * s, 0.286, z]], pitch)
  const f = front ? 1 : -1
  for (const d of [-1, 1]) {
    const b = 0.868 * s
    const p = [b, 0.783, z + 0.295 * d],
      q = [s * 0.858, 0.619, z + 0.483 * d]
    g.rod(V(...p), V(...q), 0.052, pitch)
    if (d === f) g.block(0.892 * s, 0.33, z + d * 0.532, 0.231, 0.198, 0.036, skirt, 63)
  }
  g.panel(
    [
      [s * 0.99, 0.486, z - 0.577],
      [s * 0.97, 0.144, z - 0.575],
      [s * 0.787, 0.178, z - 0.59],
      [s * 0.759, 0.45, z - 0.559],
    ],
    skirt,
    [0, 0, -1],
    0.007,
  )
  g.button([s * 0.378, 0.453, z], [s * 0.805, 0.453, z], 0.132, skirt, 16, 0.191)
  truckWheel(g, s, z)
}

function frunk(g, b) {
  // The central nose is lower than its corners. Small changes of slope
  // along its width spread the skylight into the stainless skin.
  const A = (x, y, inset = 0) => [
    x * nose,
    y + 0.013 * Math.abs(x),
    2.841 - 0.166 * Math.pow(Math.abs(x), 1.59) + inset,
  ]
  const U = (x, p) => [
    x * (0.875 - 0.041 * p),
    0.951 + 0.26 * p + 0.013 * x * x,
    lerp(2.841 - 0.166 * Math.pow(Math.abs(x), 1.59), 1.885 - 0.076 * x * x, p),
  ]
  const left = Array.from({ length: 33 }, (_, i) => A(i / 16 - 1, 0.531))
  g.loft(42, 4, (u, v) => A(u * 2 - 1, 0.531 + 0.338 * v), stainless)
  g.loft(32, 1, (u, v) => A(2 * u - 1, 0.869 + 0.077 * v), surround)
  g.loft(36, 2, (u, v) => A(2 * u - 1, 0.887 + 0.059 * v, 0.004 + 0.003 * v), off)
  g.strip(
    left,
    left.map(([x, y, z]) => [x, 0.506, z - 0.027]),
    surround,
  )
  g.loft(42, 6, (u, v) => U(u * 2 - 1, v), stainless)
  g.line([U(-1, 0), U(-1, 1)], 0.0045, surround)
  g.line([U(1, 0), U(1, 1)], 0.0045, surround)
  g.line(
    Array.from({ length: 21 }, (_, i) => U(i / 10 - 1, 1)),
    0.005,
    pitch,
  )
  for (const s of [-1, 1]) {
    const p = (x, y, k) => [x * s, y, k]
    // Step below the shell, one continuous upper rail, a bevelled
    // lower opening and folded end caps. No exposed sheet ends.
    const moulding = coat(0x484a46, 0.066, 0.475)
    const H = [
      p(0, 0.53, 2.829),
      p(0.413, 0.53, 2.786),
      p(0.858, 0.542, 2.667),
      p(0.944, 0.53, 2.604),
      p(0.985, 0.48, 2.532),
    ]
    const K = [
      p(0, 0.474, 2.853),
      p(0.413, 0.474, 2.832),
      p(0.891, 0.479, 2.721),
      p(0.989, 0.473, 2.672),
      p(1.003, 0.467, 2.566),
    ]
    const L = [
      p(0, 0.399, 2.843),
      p(0.413, 0.399, 2.822),
      p(0.887, 0.401, 2.709),
      p(0.983, 0.399, 2.663),
      p(0.996, 0.389, 2.566),
    ]
    g.strip(H, K, skirt)
    g.strip(K, L, moulding)
    const X = p(0.616, 0.273, 2.727),
      Y = p(0.962, 0.279, 2.617),
      Z = p(0.984, 0.279, 2.535)
    g.panel([K[1], K[2], p(0.882, 0.265, 2.697), X], moulding, [0, 0, 1], 0.0065)
    g.panel([K[2], K[3], Y, p(0.882, 0.265, 2.697)], moulding, [0.43 * s, 0, 1], 0.007)
    g.panel([K[3], K[4], Z, Y], moulding, [s, 0, 0.2], 0.007)
    g.panel(
      [p(0.413, 0.399, 2.822), X, p(0.46, 0.258, 2.68), p(0, 0.258, 2.733), p(0, 0.399, 2.843)],
      pitch,
      [0, 0, 1],
      0.005,
    )
    g.panel(
      [X, p(0.882, 0.265, 2.697), Y, Z, p(0.743, 0.226, 2.467), p(0.437, 0.249, 2.512)],
      skirt,
      [0, -1, 0],
      0.006,
    )
    g.line([p(0.516, 0.503, 2.783), p(0.811, 0.508, 2.708), p(0.943, 0.511, 2.656)], 0.009, lens, 0.018)
    for (let j = 0; j < 4; j++)
      g.button(
        p(0.631 + j * 0.041, 0.505, 2.743 - j * 0.01),
        p(0.631 + j * 0.041, 0.505, 2.764 - j * 0.009),
        0.0081,
        bar,
        10,
      )
    // Two little washer covers and a surround camera set into the fascia.
    const t = A(0.745 * s, 0.691)
    g.button(t, V(...t).add(V(s * 0.004, 0, 0.006)), 0.0171, seal, 16)
    g.button(V(...t).add(V(s * 0.004, 0, 0.006)), V(...t).add(V(s * 0.005, 0, 0.007)), 0.0084, lens, 15)
    g.line([A(s, 0.546), A(s, 0.949)], 0.0046, surround)
    for (let j = 0; j < 4; j++) {
      g.line([p(0.219, 0.291 + j * 0.018, 2.78), p(0.577, 0.291 + j * 0.018, 2.725)], 0.0051, pitch, 0.012)
    }
    g.panel(
      [
        p(0.957, 0.402, 2.598),
        p(0.937, 0.116, 2.601),
        p(0.838, 0.139, 2.642),
        p(0.729, 0.297, 2.672),
        p(0.78, 0.404, 2.673),
      ],
      skirt,
      [0, 0, 1],
      0.005,
    )
  }
  g.block(0, 0.347, 2.678, 1.026, 0.149, 0.095, pitch, 63)
  g.block(-0.146, 0.347, 2.846, 0.49, 0.17, 0.046, trim, 63)
  g.block(-0.146, 0.346, 2.871, 0.477, 0.152, 0.014, seal, 63)
  b.text(-0.146, 0.346, 2.881, 0.449, 0.128, 0, 'STORMCREW', '#e1e4de', '#242629', {
    res: 384,
    size: 0.589,
  })
}

function tailgate(g, b) {
  const p = (x, y, z = -2.828) => [x, y, z]
  const out = [0, 0, -1]
  g.panel([p(-0.913, 0.556), p(0.913, 0.556), p(0.913, 1.281), p(-0.913, 1.281)], stainless, out, 0.012)
  g.block(0, 1.236, -2.826, 1.828, 0.098, 0.016, pitch, 63)
  g.block(0, 1.243, -2.836, 1.816, 0.044, 0.009, stop, 63)
  g.block(0, 1.277, -2.84, 1.815, 0.009, 0.003, bar, 63)
  g.block(0, 1.186, -2.832, 1.636, 0.012, 0.009, trim, 63)
  g.block(0, 1.305, -2.788, 1.86, 0.061, 0.086, skirt, 63)
  for (const s of [-1, 1]) {
    const q = (x, y, z) => p(x * s, y, z)
    g.panel([q(0.928, 1.326, -2.796), q(0.914, 0.541), q(0.77, 0.547), q(0.783, 1.332)], cold, out, 0.008)
    g.line([q(0.812, 0.596, -2.842), q(0.818, 1.194, -2.842)], 0.004, pitch)
    g.line([q(0.839, 1.204, -2.84), q(0.911, 1.212, -2.834), q(0.973, 1.234, -2.521)], 0.029, stop, 0.032)
    g.panel(
      [q(0.745, 0.316, -2.81), q(0.938, 0.333, -2.63), q(0.984, 0.568, -2.699), q(0.943, 0.552, -2.829)],
      bumper,
      [s, 0, 0],
      0.01,
    )
    g.panel(
      [
        q(0.541, 0.239, -2.732),
        q(0.806, 0.321, -2.805),
        q(0.934, 0.331, -2.789),
        q(0.961, 0.581, -2.664),
        q(0.237, 0.578, -2.815),
      ],
      lip,
      out,
      0.016,
    )
    g.line([q(0.872, 0.531, -2.799), q(0.682, 0.531, -2.815)], 0.016, stop, 0.029)
    g.line([q(0.391, 0.423, -2.817), q(0.561, 0.423, -2.816)], 0.054, seal, 0.055)
  }
  g.block(0, 0.43, -2.637, 1.541, 0.265, 0.325, bumper, 63)
  g.block(0, 0.488, -2.808, 0.65, 0.202, 0.036, pitch, 63)
  b.text(0, 0.48, -2.833, 0.449, 0.128, PI, 'STORMCREW', '#e1e4de', '#242629', { res: 384, size: 0.589 })
  g.block(0, 0.263, -2.703, 0.116, 0.106, 0.204, trim, 63)
  g.block(0, 0.263, -2.808, 0.084, 0.075, 0.015, pitch, 63)
  // Recessed tonneau, tracks and the sloping stainless sail panels.
  const deck = (z) => 1.304 + (z + 2.81) * 0.112
  const row = (x, z) => [x, deck(z), z]
  g.panel(
    [row(-0.743, -2.805), row(0.743, -2.805), row(0.708, -1.229), row(-0.708, -1.229)],
    trim,
    [0, 1, 0],
    0.006,
  )
  for (let i = 0; i < 32; i++) {
    const z = -2.777 + 0.049 * i
    const a = 0.741 - 0.001 * i
    g.beam(V(...row(-a, z)), V(...row(a, z)), 0.044, 0.007, lip)
  }
  for (let s of [-1, 1]) {
    const e = s * 0.871,
      q = [0.799 * s, 1.548, -1.253]
    g.panel(
      [[0.931 * s, 1.315, -2.825], [e, 1.328, -2.825], q, [0.902 * s, 1.514, -1.253]],
      highlight,
      [0, 1, 0],
      0.007,
    )
    g.panel(
      [[e, 1.328, -2.825], row(s * 0.743, -2.806), row(s * 0.704, -1.212), q],
      pitch,
      [0, 1, 0],
      0.004,
    )
    g.line([row(s * 0.748, -2.802), row(s * 0.715, -1.238)], 0.013, seal, 0.021)
  }
}

export function pickup(b, x, z, yaw) {
  const g = new Sheet(),
    glass = new Sheet()
  b.at(x, 0, z, yaw, () => {
    b.shade(0, 0, 4.259, 7.86, 0.018)
    b.shade(0, 0, 3.718, 6.96, 0.02)
    b.shade(0, 0, 2.801, 6.23, 0.021)
    g.block(0, 0.346, 0.106, 1.661, 0.208, 4.969, skirt, 63)
    g.block(0, 0.613, 0.168, 1.799, 0.463, 2.423, pitch, 63)
    g.block(0, 0.78, -2.043, 1.498, 0.746, 1.414, seal, 63)
    g.block(0, 0.682, 2.135, 1.47, 0.442, 0.959, surround, 63)
    for (const s of [-1, 1]) {
      for (const p of [rear, front]) {
        b.shade(0.886 * s, p, 0.809, 0.988, 0.026)
        b.shade(0.886 * s, p, 0.613, 0.677, 0.027)
        well(g, s, p)
      }
      wings(g, s)
    }
    frunk(g, b)
    tailgate(g, b)
    truckCab(g, glass)
    const center = [x, 1.353, z]
    g.build(b, showroomMaterial(center, true))
    glass.build(b, showroomMaterial(center, true, true), false)
  })
}
