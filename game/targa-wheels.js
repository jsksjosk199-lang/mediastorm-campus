import { V, TAU } from './kit.js'
import { coat, pitch, trim, alloy } from './showcar.js'
import { front, back, row, garnet, cherry, darkMetal, shadow, rubber } from './targa-body.js'
const spoke = coat(0x878783, 0.714, 0.257)
const brushed = coat(0xbebebc, 0.792, 0.286)
const disc = coat(0x999892, 0.674, 0.414)
const chrome = coat(0xbfc1c0, 0.96, 0.079)
const well = coat(0x19191a, 0.016, 0.861)
const sidewall = coat(0x434143, 0.014, 0.791, 2)
const raised = coat(0x575659, 0.017, 0.716, 2)

// Front 175/55 R16. Rear 225/45 R17. The tread is a set of circumferential
// channels with staggered shoulder blocks, flattened onto the tiled floor.
function wheel(g, b, s, isFront) {
  const z = isFront ? front : back
  const x = isFront ? 0.7278 : 0.74225
  const radius = isFront ? 0.29945 : 0.31715,
    H = radius - 0.0055
  const W = (isFront ? 0.175 : 0.225) * 0.5
  const bead = isFront ? 0.2032 : 0.2159
  const mat = (a, r, u) => V(s * (x + a), Math.max(0.00857, H + r * Math.cos(u)), z + r * Math.sin(u))
  const axis = [s, 0, 0]
  const lip = W * 0.927
  const face = (d, r, u) => mat(lip + d, r, u)
  const hub = (d) => face(d, 0, 0)
  const ring = (u, r, d, k, paint, n = 52) => {
    const a = row(n, (f) => face(u, r, f * TAU)),
      q = row(n, (f) => face(d, k, f * TAU))
    g.strip(a, q, paint)
  }
  const layer = (shape, m, n = 55) => {
    let prev
    for (let [v, r] of shape) {
      const c = row(n, (t) => mat(v * W, r, TAU * t))
      if (prev) g.strip(prev, c, m)
      prev = c
    }
  }
  layer(
    [
      [-0.849, bead],
      [-0.998, bead + 0.035],
      [-0.991, radius - 0.037],
      [-0.918, radius - 0.017],
      [-0.751, radius - 0.004],
      [0.688, radius - 0.004],
      [0.879, radius - 0.013],
      [0.96, radius - 0.026],
      [1, radius - 0.044],
      [0.994, bead + 0.014],
      [0.89, bead - 0.003],
    ],
    sidewall,
    58,
  )
  for (let r of [bead + 0.022, bead + 0.026, radius - 0.049, radius - 0.023]) {
    const a = r > radius - 0.03 ? 0.971 : 1.002
    layer(
      [
        [a - 0.006, r - 0.002],
        [a + 0.007, r],
        [a, r + 0.003],
      ],
      raised,
    )
  }
  layer(
    [
      [-0.84, bead],
      [-0.87, bead - 0.018],
      [0.91, bead - 0.018],
      [0.96, bead],
    ],
    well,
  )
  layer(
    [
      [0.918, bead + 0.006],
      [0.966, bead + 0.004],
      [0.988, bead - 0.006],
      [0.791, bead - 0.009],
    ],
    spoke,
  )
  layer(
    [
      [0.98, bead + 0.001],
      [0.979, bead - 0.002],
    ],
    brushed,
  )
  // Four dark longitudinal grooves between the raised shoulders.
  for (let i = 0; i < 5; i++) {
    const t = i * 0.319 - 0.792
    layer(
      [
        [t, radius - 0.0035],
        [t + 0.034, radius],
        [t + 0.274, radius],
        [t + 0.283, radius - 0.0035],
      ],
      rubber,
      45,
    )
  }
  for (let i = 0; i < 44; i++) {
    const a = (i * TAU) / 44
    for (let s of [-1, 1]) {
      const groove = (t) => [
        mat(s * W * 0.562, radius + 0.0008, a + t - 0.05),
        mat(s * W * 0.809, radius - 0.002, a + t - 0.011),
        mat(s * W * 0.898, radius - 0.011, a + t),
        mat(s * W * 0.956, radius - 0.022, a + t - 0.016),
      ]
      g.strip(groove(-0.01), groove(0.016), well)
    }
    if (i % 11 < 7) {
      const r = bead + 0.039,
        h = 0.0096
      const ink = (t, d) => mat(W * (1.003 + d), r + t * h, a + d)
      g.strip(
        [ink(-1, 0), ink(1, 0)],
        [mat(W * 1.003, r - h, a + 0.017), mat(W * 1.003, r + h, a + 0.035)],
        raised,
      )
    }
  }
  const D = isFront ? 0.144 : 0.146
  g.button(hub(-0.073), hub(-0.049), D, disc, 40)
  for (const scale of [0.767, 0.873, 0.933]) {
    ring(-0.0489, D * scale, -0.0489, D * scale + 0.002, brushed, 41)
  }
  g.button(hub(-0.049), hub(-0.044), D * 0.53, darkMetal, 30, 0.061)
  g.button(hub(-0.044), hub(-0.019), 0.047, spoke, 16)
  // Perforation and bridge through the painted caliper.
  for (let i = 0; i < 25; i++) {
    const a = (i * TAU) / 25
    for (let j = 0; j < 2; j++) {
      const r = 0.11 + 0.017 * j,
        v = a + 0.046 * j
      const arc = row(5, (t) => face(-0.0483, r + 0.003 * Math.sin(TAU * t), v + 0.023 * Math.cos(TAU * t)))
      g.polygon(arc.slice(0, -1), shadow, V(...axis))
    }
  }
  const clampPoint = (d, r, t) => face(d, r, t + (isFront ? -1.47 : 1.43))
  const strap = (d, r) => row(8, (t) => clampPoint(d, r, 0.876 * (t - 0.5)))
  g.strip(strap(-0.043, D - 0.046), strap(-0.028, D + 0.012), cherry)
  g.strip(strap(-0.029, D + 0.013), strap(-0.083, D + 0.013), garnet)
  g.line(strap(-0.031, D + 0.004).slice(2, 7), 0.0042, alloy, 0.029)
  // Deep, split graphite spokes with a polished edge on the outer rim.
  const beams = 7
  for (let i = 0; i < beams; i++) {
    const a = (i * TAU) / beams + 0.139 + z * 0.23
    for (const k of [-1, 1]) {
      const edge = (r, t, d) => face(d, r, a + k * t)
      const r = bead - 0.005
      const outline = [
        edge(0.031, 0.003, 0.004),
        edge(0.057, 0.017, 0.004),
        edge(0.11, 0.12, -0.003),
        edge(r, 0.151, -0.009),
        edge(r, 0.222, -0.009),
        edge(0.119, 0.251, -0.004),
        edge(0.062, 0.292, 0.003),
        edge(0.037, 0.396, 0.006),
      ]
      g.panel(outline, spoke, axis, 0.0019)
      const deep = outline.map((p) => p.clone().add(V(-0.02 * s, 0, 0)))
      g.strip([...outline, outline[0]], [...deep, deep[0]], shadow)
      g.line(
        [edge(0.072, 0.142, 0.005), edge(0.125, 0.199, 0.0006), edge(r, 0.192, -0.0069)],
        0.0018,
        brushed,
      )
    }
  }
  g.button(hub(-0.014), hub(0.004), 0.056, spoke, 23, 0.051)
  g.button(hub(0.004), hub(0.007), 0.026, brushed, 17)
  g.button(hub(0.007), hub(0.009), 0.023, pitch, 16)
  g.button(hub(0.009), hub(0.011), 0.009, garnet, 5)
  for (let j = 0; j < 5; j++) {
    const a = (j * TAU) / 5 + 0.24
    g.button(face(0.004, 0.038, a), face(0.006, 0.038, a), 0.008, well, 10)
    g.button(face(0.006, 0.038, a), face(0.011, 0.038, a), 0.0053, brushed, 6)
  }
  g.button(face(-0.013, bead - 0.008, 2.523), face(0.005, bead - 0.018, 2.533), 0.0037, trim, 8)
  // Rubber contact patches, separate from the broader floor occlusion.
  b.shade(s * x, z, 0.771, 0.845, 0.0195)
  b.shade(s * x, z, 0.494, 0.434, 0.021)
}
export function targaWheels(g, b) {
  for (const s of [-1, 1]) {
    wheel(g, b, s, true)
    wheel(g, b, s, false)
  }
}
