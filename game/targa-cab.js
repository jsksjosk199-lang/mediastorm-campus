// The show car is displayed with the folding fabric panel off. Window
// openings are real holes: look down into the two footwells or over the
// seat bolster into the instrument binnacle.
import { V, TAU, PI, lerp } from './kit.js'
import { coat, seal, trim, alloy, pitch, lens, fibre } from './showcar.js'
import {
  shell,
  opening,
  cowl,
  cherry,
  carbon,
  darkMetal,
  silk,
  soft,
  bright,
  row,
  garnet,
  felt,
  rubber,
  bend,
} from './targa-body.js'
const welt = coat(0x948981, 0.068, 0.669, 2)
const insert = coat(0x938476, 0.014, 0.632, 2)
const bead = coat(0xf4605a, 0.087, 0.462, 2)
const screen = coat(0x4d6271, 0.646, 0.057, 4.13)
const rim = coat(0x101318, 0.421, 0.281)
const chrome = coat(0x696963, 0.812, 0.168)
const needle = coat(0xf4662b, 0.082, 0.322, 0, 0.417)
const glassBack = coat(0x2c4344, 0.521, 0.066, 5)
function windowFrame(g, glass) {
  const wp = (x, t) => {
    const a = shell(Math.sign(x), cowl(x), Math.abs(x) * opening)
    const b = V(x * (0.596 - 0.012 * x * x), 1.132 - 0.041 * x * x, -0.052 - 0.072 * x * x)
    a.lerp(b, t)
    a.y += 0.034 * Math.sin(t * PI)
    a.z += 0.039 * Math.sin(t * PI)
    return a
  }
  const out = (x, t, h = 0.003) => {
    const p = wp(x, t)
    p.z += h
    p.y += h * 1.32
    return p
  }
  glass.loft(31, 15, (u, t) => wp(u * 2 - 1, t), screen)
  for (const end of [-1, 1]) {
    const point = (u, t) =>
      out(2 * u - 1, end > 0 ? 1 - 0.081 * t : 0.138 * t, 0.006 * Math.sin(PI * t) + 0.002)
    g.loft(32, 4, point, rim)
    bend(g, 23, (u) => point(u, 0.093), 0.009, seal)
    bend(g, 23, (u) => point(u, 0.978), 0.004, trim)
    const jamb = (t, f) => out(end * (1 - 0.069 * f), t, 0.003 + 0.006 * Math.sin(PI * f))
    g.loft(17, 4, jamb, rim)
    bend(g, 18, (t) => jamb(t, 0.21), 0.017, seal, 0.028)
    bend(g, 18, (t) => out(end * 0.958, t * 0.949, -0.009), 0.017, trim, 0.029)
    g.strip(
      row(15, (t) => out(end * 0.957, t * 0.971, 0.002)),
      row(15, (t) => out(end * 0.969, t * 0.971, -0.011)),
      rim,
    )
    const rail = row(16, (t) => shell(end, lerp(-0.833, cowl(1), t), opening, 0.001))
    g.strip(
      rail,
      rail.map((p) => p.clone().add(V(-0.062 * end, -0.057, 0))),
      seal,
    )
    g.line(rail, 0.008, rubber)
    const stitching = rail.slice(2, -2).map((p) => p.clone().add(V(-0.056 * end, -0.037, 0)))
    g.line(stitching, 0.0046, alloy)
    g.line(
      rail.map((p) => p.add(V(-0.026 * end, -0.011, 0))),
      0.0123,
      trim,
      0.023,
    )
    // Wing mirror on two curved stems, with a separate lip and silver.
    const root = shell(end, 0.449, 0.892, 0.006)
    const n = V(0.861 * end, 0.787, 0.411)
    g.line([root, root.clone().add(V(0.039 * end, 0.05, 0.002)), n], 0.017, trim, 0.036)
    g.line([root.clone().add(V(0, 0.003, -0.038)), n.clone().add(V(0, -0.032, -0.026))], 0.011, cherry)
    g.loft(
      20,
      10,
      (u, v) => {
        const a = TAU * u,
          y = Math.cos(v * PI),
          w = Math.sin(v * PI)
        return V(
          end * (0.85 + 0.084 * w * Math.cos(a)),
          0.796 + y * 0.054,
          0.407 + 0.049 * w * Math.sin(a) - 0.013 * w * Math.cos(a),
        )
      },
      cherry,
    )
    const side = (u, v, h) => {
      const X = u * 2 - 1
      return V(
        end * (0.85 + 0.074 * X),
        0.796 + (v * 2 - 1) * 0.039 * Math.pow(Math.max(0.0001, 1 - X ** 4), 0.445),
        0.372 - 0.012 * X - h,
      )
    }
    g.loft(19, 6, (u, v) => side(u, v, 0.006), rim)
    g.loft(18, 6, (u, v) => side(0.061 + u * 0.878, 0.058 + v * 0.884, 0.016), bright)
    g.line(
      [V(end * 0.786, 0.781, 0.402), V(end * 0.845, 0.764, 0.412), V(end * 0.928, 0.782, 0.403)],
      0.004,
      garnet,
    )
  }
  // Wiper and the interior rear-view mirror.
  const pivot = out(0.313, 0.016, 0.024)
  g.button(wp(0.313, 0.019), pivot, 0.0143, trim)
  g.line([pivot, out(-0.059, 0.093, 0.032), out(-0.267, 0.159, 0.025)], 0.009, trim, 0.018)
  const blade = row(18, (t) => out(-0.846 + 1.162 * t, 0.229 - 0.123 * t, 0.015))
  g.line(blade, 0.009, seal, 0.016)
  for (const i of [-1, 1]) g.line([out(-0.267, 0.159, 0.025), blade[9 + 4 * i]], 0.0048, trim)
  g.line([wp(0, 0.902), [-0.013, 1.011, -0.046], [-0.013, 1.012, -0.095]], 0.013, pitch)
  g.block(-0.013, 1.006, -0.113, 0.19, 0.056, 0.028, rim, 63)
  g.block(-0.013, 1.008, -0.128, 0.168, 0.044, 0.005, chrome, 63)
}

function hoop(g, glass) {
  // Rear safety hoop and short tapered buttresses into the fenders.
  const edge = (x, v) => {
    const k = 1 - Math.sqrt(Math.max(0, 1 - Math.abs(x) ** 10))
    return V(
      x * (0.616 + 0.051 * k) * (1 + 0.03 * v),
      1.132 - 0.16 * k - 0.032 * x * x - 0.026 * v * v,
      -0.651 - 0.213 * v - 0.017 * k,
    )
  }
  g.loft(38, 7, (u, v) => edge(2 * u - 1, v), carbon)
  bend(g, 29, (u) => edge(2 * u - 1, 0.031), 0.021, rim, 0.06)
  bend(g, 29, (u) => edge(2 * u - 1, 0.915), 0.011, cherry)
  glass.loft(
    24,
    4,
    (u, t) =>
      edge(u * 1.949 - 0.974, 0.754).lerp(
        shell(Math.sign(u - 0.5), -0.833, Math.abs(u * 2 - 1) * opening),
        t,
      ),
    glassBack,
  )
  for (const s of [-1, 1]) {
    const rimAt = (u, t) => edge(s * (0.917 + 0.083 * u), t)
    g.loft(14, 5, (u, t) => rimAt(0.993, u).lerp(shell(s, -0.626 - 0.22 * u, opening - 0.061), t), carbon)
    g.line(
      [edge(s * 0.911, 0), V(s * 0.602, 0.904, -0.628), V(s * 0.637, 0.738, -0.607)],
      0.031,
      seal,
      0.069,
    )
    const fin = (u, t) => {
      const shellZ = lerp(-0.651, -1.494, u)
      const A = shell(s, shellZ, 0.849)
      if (u < 0.011) A.y += 0.017
      const B = shell(s, shellZ, 0.737)
      const f = 1 - soft(0.058, 0.993, u)
      B.y = lerp(B.y - 0.016, 1.107 - 0.13 * u, f)
      B.x += 0.039 * s * f
      return A.lerp(B, t)
    }
    g.loft(24, 5, fin, cherry)
    g.loft(20, 3, (u, t) => fin(u, 1).lerp(shell(s, lerp(-0.651, -1.494, u), 0.625), t), garnet)
    bend(g, 17, (u) => fin(u, 0.99), 0.007, cherry)
    g.panel([fin(0, 1), fin(0, 0), edge(s * 0.911, 0)], cherry, [s, 0, 1], 0.004)
    g.panel(
      [
        edge(s * 0.898, 0.277),
        edge(s * 0.69, 0.273),
        [s * 0.462, 0.669, -0.727],
        [s * 0.554, 0.689, -0.687],
      ],
      rim,
      [0, 0, 1],
      0.007,
    )
    g.block(s * 0.468, 0.708, -0.662, 0.076, 0.143, 0.061, pitch, 63)
    const lap = (y, z) => [s * 0.557, y, z]
    g.line([lap(0.997, -0.618), lap(0.763, -0.579), lap(0.402, -0.451)], 0.009, rubber, 0.041)
    g.block(s * 0.557, 0.541, -0.49, 0.019, 0.063, 0.021, chrome, 63)
  }
  g.block(0, 0.532, -0.757, 1.445, 0.563, 0.182, trim, 63)
  g.block(0, 0.773, -0.719, 1.197, 0.071, 0.118, seal, 63)
  g.line(
    [
      [-0.466, 0.817, -0.781],
      [0.466, 0.817, -0.781],
    ],
    0.013,
    pitch,
    0.031,
  )
}
function bucket(g, s) {
  const x = s * 0.351
  const p = (d, y, z) => V(x + d, y, z)
  g.bolster(
    [
      [0.222, 0.175, 0.206, x, -0.285, 0.065],
      [0.245, 0.208, 0.233, x, -0.297, 0.057],
      [0.314, 0.232, 0.254, x, -0.283, 0.056],
      [0.336, 0.199, 0.221, x, -0.274, 0.044],
    ],
    silk,
  )
  g.bolster(
    [
      [0.328, 0.135, 0.217, x, -0.268, 0.042],
      [0.351, 0.132, 0.216, x, -0.27, 0.048],
      [0.365, 0.128, 0.21, x, -0.277, 0.036],
    ],
    insert,
  )
  g.bolster(
    [
      [0.297, 0.183, 0.058, x, -0.483, 0.049],
      [0.443, 0.222, 0.076, x, -0.522, 0.038],
      [0.637, 0.207, 0.051, x, -0.583, 0.04],
      [0.718, 0.192, 0.054, x, -0.619, 0.026],
      [0.779, 0.133, 0.058, x, -0.634, 0.043],
      [0.866, 0.092, 0.057, x, -0.656, 0.047],
      [0.972, 0.102, 0.053, x, -0.685, 0.034],
      [0.994, 0.094, 0.035, x, -0.683, 0.037],
    ],
    silk,
  )
  const pad = (u, v) => {
    const dx = (2 * u - 1) * (0.131 - 0.036 * v * v)
    const wave = 0.0055 * Math.sin(30.867 * v)
    return p(dx, 0.381 + 0.402 * v, -0.423 - 0.141 * v - 0.012 * (dx / 0.125) ** 2 + wave)
  }
  g.loft(13, 23, pad, insert)
  for (let i = 1; i < 5; i++) {
    bend(g, 8, (t) => pad(t, i * 0.196), 0.0022, trim)
    const z = lerp(-0.443, -0.071, i / 5)
    g.line([p(-0.133, 0.366, z), p(0.12, 0.366, z)], 0.0022, fibre)
  }
  for (const k of [-1, 1]) {
    const y = (dx, u, z) => p(k * dx, u, z)
    g.line(
      [
        y(0.195, 0.341, -0.116),
        y(0.199, 0.379, -0.367),
        y(0.187, 0.399, -0.508),
        y(0.162, 0.595, -0.553),
        y(0.132, 0.693, -0.581),
      ],
      0.046,
      silk,
      0.084,
    )
    g.line(
      [
        y(0.156, 0.369, -0.119),
        y(0.148, 0.391, -0.331),
        y(0.141, 0.436, -0.434),
        y(0.129, 0.581, -0.482),
        y(0.104, 0.705, -0.542),
      ],
      0.0047,
      bead,
    )
    g.line(
      [y(0.075, 0.863, -0.603), y(0.092, 0.961, -0.636), y(0.06, 0.987, -0.652), y(0, 0.988, -0.644)],
      0.0033,
      welt,
    )
    g.block(x + 0.083 * k, 0.784, -0.572, 0.087, 0.034, 0.024, trim, 63)
    g.block(x + 0.083 * k, 0.786, -0.559, 0.074, 0.024, 0.007, pitch, 63)
  }
  g.block(x - s * 0.236, 0.334, -0.404, 0.049, 0.097, 0.076, seal, 63)
  g.block(x - s * 0.236, 0.384, -0.405, 0.037, 0.021, 0.041, cherry, 63)
}
function controls(g) {
  const wheel = (a, r = 0.155, d = 0) => {
    const y = Math.cos(a) * r
    return V(0.345 + Math.sin(a) * r, 0.627 + y, 0.059 + 0.306 * y + d)
  }
  const round = (axis, r, start, end, p, n = 27) =>
    bend(g, n, (t) => wheel(lerp(start, end, t), r), axis, p)
  round(0.018, 0.155, 0, TAU, silk, 49)
  round(0.0021, 0.142, 0, TAU, welt, 41)
  for (const shift of [1, -1]) {
    round(0.021, 0.153, shift * 1.164, shift * 1.763, silk, 10)
    g.line(
      [wheel(1.44 * shift, 0.131), wheel(1.692 * shift, 0.06), wheel(1.998 * shift, 0.052)],
      0.017,
      chrome,
      0.032,
    )
    g.line([wheel(1.423 * shift, 0.132, -0.014), wheel(1.672 * shift, 0.048, -0.014)], 0.007, rim, 0.019)
    g.line([wheel(1.642 * shift, 0.041, 0.091), wheel(1.521 * shift, 0.188, 0.092)], 0.009, trim)
  }
  g.line([wheel(PI, 0.146), wheel(PI, 0.051)], 0.017, chrome, 0.036)
  g.button(wheel(0, 0, 0.186), wheel(0, 0, 0.002), 0.041, seal, 20, 0.053)
  g.button(wheel(0, 0, 0.006), wheel(0, 0, -0.028), 0.073, trim, 29, 0.063)
  g.button(wheel(0, 0, -0.028), wheel(0, 0, -0.031), 0.019, alloy, 20)
  g.button(wheel(0, 0, -0.031), wheel(0, 0, -0.033), 0.011, garnet, 11)
  // Instrument cluster and concentric scale ticks.
  for (const [x, r] of [
    [0.331, 0.073],
    [0.226, 0.034],
    [0.441, 0.032],
  ]) {
    const at = (t, q, z) => [x + q * Math.sin(t), 0.687 + q * Math.cos(t), z]
    g.button(at(0, 0, 0.286), at(0, 0, 0.203), r + 0.012, trim, 24)
    g.button(at(0, 0, 0.201), at(0, 0, 0.198), r, silverPaint, 23)
    g.button(at(0, 0, 0.198), at(0, 0, 0.196), r - 0.005, lens, 23)
    for (let i = 0; i < 19; i++) {
      const a = lerp(-2.465, 2.465, i / 18)
      g.line([at(a, r - 0.006, 0.194), at(a, r - (i % 3 ? 0.011 : 0.016), 0.193)], 0.0015, alloy)
    }
    g.line([at(0, 0, 0.193), at(-2.131, r * 0.676, 0.193)], 0.002, needle)
  }
  for (const x of [-0.512, -0.071, 0.074, 0.548]) {
    const a = (z) => V(x, 0.616, z)
    g.button(a(0.347), a(0.276), 0.051, seal, 21)
    g.button(a(0.275), a(0.268), 0.044, chrome, 21)
    g.button(a(0.268), a(0.265), 0.041, pitch, 20)
    for (let i = -2; i <= 2; i++)
      g.line(
        [
          [x - 0.031, 0.616 + i * 0.012, 0.264],
          [x + 0.031, 0.616 + i * 0.012, 0.264],
        ],
        0.003,
        trim,
      )
  }
  g.block(0, 0.484, 0.29, 0.213, 0.167, 0.072, darkMetal, 63)
  g.block(0, 0.498, 0.251, 0.193, 0.116, 0.013, pitch, 63)
  g.block(0, 0.498, 0.243, 0.166, 0.094, 0.004, lens, 63)
  for (let i = -1; i <= 1; i++)
    g.button([i * 0.063, 0.411, 0.262], [i * 0.063, 0.411, 0.228], 0.017, chrome, 13)
  g.bolster(
    [
      [0.216, 0.102, 0.413, 0, -0.113, 0.052],
      [0.352, 0.095, 0.406, 0, -0.127, 0.044],
      [0.366, 0.079, 0.394, 0, -0.126, 0.037],
    ],
    silk,
  )
  g.bolster(
    [
      [0.359, 0.072, 0.151, 0, 0.009, 0.017],
      [0.369, 0.067, 0.148, 0, 0.012, 0.034],
    ],
    carbon,
  )
  for (let j = 0; j < 4; j++) {
    const z = 0.116 - 0.061 * j
    g.button([-0.014, 0.369, z], [-0.014, 0.379, z], 0.024, alloy, 12)
    g.button([-0.014, 0.378, z], [-0.014, 0.381, z], 0.019, j === 1 ? garnet : trim, 12)
  }
  g.line(
    [
      [-0.046, 0.368, -0.365],
      [-0.064, 0.412, -0.173],
      [-0.061, 0.421, -0.112],
    ],
    0.018,
    rubber,
  )
}

const silverPaint = coat(0xb4afa7, 0.476, 0.263)
export function targaCab(g, glass) {
  windowFrame(g, glass)
  hoop(g, glass)
  for (const s of [-1, 1]) {
    bucket(g, s)
    const start = (d) => shell(s, cowl(d), d * opening, 0.001)
    g.loft(
      18,
      8,
      (t, k) => start(t).lerp(V(0.644 * t * s, 0.672 - 0.021 * t, 0.313 + 0.047 * t * t), k),
      silk,
    )
    g.block(s * 0.659, 0.449, -0.081, 0.136, 0.489, 1.248, seal, 63)
    g.block(s * 0.43, 0.234, -0.691, 0.419, 0.086, 0.139, pitch, 63)
    // Carpet, a scuff plate, inset door pocket and the seat rails.
    g.block(s * 0.332, 0.222, 0.166, 0.416, 0.019, 0.455, felt, 63)
    g.line(
      [
        [s * 0.583, 0.447, 0.249],
        [s * 0.565, 0.452, 0.177],
        [s * 0.568, 0.457, -0.36],
        [s * 0.591, 0.457, -0.422],
      ],
      0.038,
      silk,
      0.048,
    )
    g.line(
      [
        [s * 0.583, 0.476, 0.181],
        [s * 0.551, 0.489, 0.139],
        [s * 0.561, 0.493, -0.319],
      ],
      0.0028,
      welt,
    )
    for (let q of [-1, 1]) g.block(s * 0.351 + q * 0.117, 0.236, -0.279, 0.038, 0.037, 0.494, chrome, 63)
    g.line(
      [
        [s * 0.603, 0.613, 0.308],
        [s * 0.57, 0.551, 0.106],
        [s * 0.569, 0.542, -0.236],
      ],
      0.028,
      trim,
      0.052,
    )
    g.line(
      [
        [s * 0.579, 0.625, 0.179],
        [s * 0.561, 0.566, 0.003],
      ],
      0.009,
      alloy,
    )
    bend(g, 14, (t) => start(0.841 * t).add(V(0, -0.002, -0.022)), 0.009, trim)
  }
  g.block(0, 0.472, 0.418, 1.204, 0.371, 0.252, silk, 63)
  controls(g)
}
