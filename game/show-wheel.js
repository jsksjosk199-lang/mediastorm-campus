import { V, TAU } from './kit.js'
import { coat, pitch, trim } from './showcar.js'

// Local axial distance is positive on the visible face of either wheel.
// The tread is clipped at the loaded rolling radius to keep it on the tile.
const tire = coat(0x393736, 0.021, 0.862, 2)
const base = coat(0x232320, 0.014, 0.911)
const relief = coat(0x484542, 0.057, 0.79, 2)
const cover = coat(0x3b3d39, 0.179, 0.538)
const soft = coat(0x353739, 0.201, 0.636)
const rim = coat(0x525450, 0.298, 0.442)
const inlay = coat(0x090b0c, 0.28, 0.495)
const cap = coat(0x292a29, 0.36, 0.456)

function hoops(b, point, z, profile, mat, count = 56) {
  let old
  for (const [u, r] of profile) {
    const ring = Array.from({ length: count + 1 }, (_, j) => point(u, r, (j * TAU) / count))
    if (old) b.strip(old, ring, mat)
    old = ring
  }
}

export function truckWheel(g, side, z) {
  const x = 0.886,
    h = 0.43
  const point = (u, r, a) => V(side * (x + u), Math.max(0.001, h + r * Math.cos(a)), z + r * Math.sin(a))
  const axis = [side, 0, 0]
  const hub = (u) => [side * (x + u), h, z]
  const spin = (rows, skin, n) => hoops(g, point, z, rows, skin, n)
  spin(
    [
      [-0.084, 0.218],
      [-0.122, 0.26],
      [-0.137, 0.387],
      [-0.131, 0.407],
      [-0.107, 0.431],
      [0.108, 0.431],
      [0.125, 0.42],
    ],
    base,
  )
  spin(
    [
      [0.104, 0.425],
      [0.121, 0.412],
      [0.132, 0.396],
      [0.14, 0.371],
      [0.143, 0.347],
      [0.141, 0.304],
      [0.131, 0.275],
      [0.109, 0.249],
    ],
    tire,
  )
  spin(
    [
      [0.142, 0.316],
      [0.144, 0.318],
      [0.143, 0.322],
    ],
    relief,
  )
  spin(
    [
      [0.141, 0.359],
      [0.145, 0.362],
      [0.143, 0.365],
    ],
    relief,
  )
  spin(
    [
      [0.137, 0.382],
      [0.139, 0.386],
    ],
    base,
  )
  spin(
    [
      [0.122, 0.259],
      [0.139, 0.263],
      [0.139, 0.269],
      [0.128, 0.269],
    ],
    rim,
  )
  const n = 62
  // Three staggered belts and a shoulder block which rolls over the edge.
  const rails = [
    [
      [-0.129, 0.408],
      [-0.108, 0.437],
      [-0.052, 0.439],
    ],
    [
      [-0.047, 0.439],
      [0.034, 0.439],
    ],
    [
      [0.04, 0.439],
      [0.101, 0.437],
      [0.119, 0.429],
      [0.132, 0.404],
    ],
  ]
  for (let j = 0; j < n; j++) {
    const angle = (TAU * j) / n
    for (let k = 0; k < rails.length; k++) {
      const row = rails[k]
      const a = angle + [0.011, 0.038, -0.019][k]
      const l = [],
        r = []
      for (const [u, v] of row) {
        const t = a + u * (j % 2 ? 0.419 : 0.36)
        l.push(point(u, v, t - 0.035))
        r.push(point(u, v, t + 0.037))
      }
      g.strip(l, r, tire)
      const inside = ([u, v], d) => point(u * 0.941, v - 0.012, a + u * 0.38 + d)
      g.strip(
        row.map((p) => inside(p, -0.035)),
        l,
        base,
      )
      g.strip(
        r,
        row.map((p) => inside(p, 0.037)),
        base,
      )
    }
    if (j % 2 === 0) {
      const w = angle + 0.054
      const mark = j % 4 ? 0.373 : 0.367
      g.panel(
        [
          point(0.137, 0.407, w - 0.028),
          point(0.146, 0.387, w - 0.031),
          point(0.147, mark, w + 0.02),
          point(0.144, mark, w + 0.066),
          point(0.139, 0.405, w + 0.042),
        ],
        relief,
        axis,
        0.0019,
      )
    }
  }
  g.button(hub(-0.127), hub(0.108), 0.261, pitch, 32)
  g.button(hub(0.104), hub(0.138), 0.257, inlay, 48)
  g.button(hub(0.139), hub(0.148), 0.297, cap, 28)
  g.button(hub(0.148), hub(0.15), 0.102, cover, 14)
  // Faceted aero panels, with alternating shoulders that overlap the rim.
  for (let j = 0; j < 7; j++) {
    const a = (TAU * j) / 7 + 0.123
    const panel = (row, mat, w = 0.002) =>
      g.panel(
        row.map(([u, r, v]) => point(u, r, v + a)),
        mat,
        axis,
        w,
      )
    const d = TAU / 7
    panel(
      [
        [0.157, 0.118, -0.24],
        [0.151, 0.267, -0.411],
        [0.149, 0.303, -0.246],
        [0.148, 0.313, 0],
        [0.149, 0.303, 0.246],
        [0.151, 0.267, 0.411],
        [0.157, 0.118, 0.24],
        [0.163, 0.095, 0],
      ],
      j % 2 ? soft : cover,
      0.004,
    )
    panel(
      [
        [0.151, 0.27, 0.418],
        [0.153, 0.299, 0.251],
        [0.147, 0.339, 0.31],
        [0.146, 0.354, 0.449],
        [0.147, 0.339, 0.588],
        [0.153, 0.3, 0.648],
        [0.151, 0.27, 0.481],
      ],
      soft,
      0.003,
    )
    panel(
      [
        [0.161, 0.108, 0.293],
        [0.159, 0.147, 0.343],
        [0.15, 0.259, 0.43],
        [0.15, 0.259, 0.468],
        [0.159, 0.147, 0.555],
        [0.161, 0.108, 0.604],
      ],
      rim,
    )
    panel(
      [
        [0.155, 0.073, -0.44],
        [0.162, 0.119, -0.331],
        [0.162, 0.101, 0],
        [0.162, 0.119, 0.331],
        [0.155, 0.073, 0.44],
      ],
      rim,
      0.0016,
    )
    panel(
      [
        [0.151, 0.251, -0.04],
        [0.151, 0.253, -0.029],
        [0.15, 0.298, -0.07],
        [0.15, 0.296, -0.079],
      ],
      cap,
      0,
    )
    g.button(point(0.15, 0.124, a + d * 0.5), point(0.16, 0.124, a + d * 0.5), 0.008, pitch, 6)
  }
  g.button(hub(0.15), hub(0.163), 0.079, cap, 14)
  g.button(hub(0.162), hub(0.166), 0.071, soft, 14)
  // Small valve, offset from the central cover.
  const valve = point(0.153, 0.239, 2.163)
  g.button(valve, valve.clone().add(V(0.013 * side, 0, 0)), 0.005, trim, 9)
}
