// Tailor headwear on the same head joint. All profiles in millimetres.
import { TAU, PI, clamp } from './kit.js'
import { color, mix } from './rig.js'
import { casing, fixture } from './gearbox.js'

const paper = 0xeddfbe,
  iron = 0x686c71,
  dark = 0x1e2124,
  rubber = 0x2a2b2e
function patch(m, x, y, z, w, h, base, stitch) {
  m.box(x, y, z, w, h, 2, base)
  for (const s of [-1, 1]) m.box(x, y + s * (h - 3) * 0.5, z + 1.11, w - 3, 0.76, 1, color(base, 0.58))
  for (let k = 0; k < 3; k++)
    m.box(x - 5.7 + k * 5.88, y, z + 1.39, 3.71, 13.7 - 2.4 * k, 1, stitch, 0, 0, -0.131)
}

export function knit(m, a, top, mid) {
  const c = a.beanie,
    start = m.n
  const seats = (x, y, z, u) => {
    const cap = clamp((y - top - 58) / 96, 0, 1)
    const fold = 1 + 0.0051 * Math.cos(u * 7 + 0.036 * y) + 0.0126 * cap * Math.sin(5 * u + 0.025 * y)
    return [
      x * fold + 2.7 * Math.sin(1.6 * u + 0.013 * y),
      y + 0.052 * (z - mid) + 0.047 * x - cap * 11 + 2.97 * cap * Math.cos(3 * u),
      mid + (z - mid) * fold,
    ]
  }
  const rows = [
    [21, 92, 120],
    [39, 94, 122],
    [54, 96, 123],
    [71, 95, 121],
    [94, 89, 114],
    [112, 82, 103],
    [125, 72, 89],
    [139, 57, 74],
    [150, 42, 52],
    [156, 24, 31],
    [158, 8, 14],
    [157, 2, 4],
  ].map(([y, w, h]) => [top + y, w, h, -clamp((y - 63) / 7, 0, 14), mid - (y - 21) * 0.139])
  m.loft(rows, c, {
    n: 96,
    flute: 0.014,
    warp: seats,
    shade: (col, u, r) =>
      color(
        col,
        0.94 +
          0.081 * Math.sin(u * 42) +
          0.113 * Math.cos(u * 5) -
          0.103 * Math.cos(u * 9 + r * 0.57) -
          0.239 * (r < 4),
      ),
  })
  // Rolled cuff, welt, narrow cable ribs and an off-centre maker's tag.
  m.loft(
    [
      [top + 11, 95, 126, 0, mid],
      [top + 12, 99, 129, 0, mid],
      [top + 15, 101, 131, 0, mid],
      [top + 29, 102, 131, 0, mid],
      [top + 54, 101, 129, 0, mid],
      [top + 60, 100, 127, 0, mid],
      [top + 62, 98, 126, 0, mid],
      [top + 62, 95, 123, 0, mid],
    ],
    c,
    {
      n: 168,
      flute: 0.006,
      close: false,
      warp: (x, y, z, u, j) => {
        const f = j < 2 || j > 5 ? 1 : 1 + 0.0067 * Math.sin(42 * u - 0.12)
        return seats(x * f, y, mid + (z - mid) * f, u)
      },
      shade: (col, u, j) =>
        color(
          col,
          (j === 0 || j === 7 ? 0.491 : 1) *
            (1 + 0.241 * Math.cos(42 * u) + 0.116 * Math.sin(84 * u + 0.92)) *
            (0.911 - 0.022 * j),
        ),
    },
  )
  m.knit = [start, m.n]
  fixture(m, [25, top + 47, mid + 128], [-0.079, 0.25, 0.05], () =>
    patch(m, 0, 0, 0, 45, 24, paper, 0x57322d),
  )
}
function visor(m, top, mid, c) {
  const n = 34,
    cuts = 6
  const tip = (u, t) => [
    u * (82 + 6.3 * Math.sin(t * PI) - 7 * t * t),
    top + 47 - 19 * u * u - 6.91 * t - 8.62 * t * t + 3.5 * t * Math.cos(1.5 * u),
    mid + 67 + 46 * (1 - u * u) + t * (75 - 34 * u * u),
  ]
  const start = m.n
  for (let j = 0; j <= cuts; j++)
    for (let i = 0; i <= n; i++) {
      const u = (i * 2) / n - 1,
        t = j / cuts
      const [x, y, z] = tip(u, t)
      m.vert(x, y, z, color(c, 0.893 - 0.068 * t))
      m.vert(x, y - 4.57, z, color(c, 0.46))
      const p = m.n - 2,
        back = p - 2 * (n + 1)
      if (j && i) {
        m.i.push(back - 2, p - 2, back, p - 2, p, back, back - 1, back + 1, p - 1, p - 1, back + 1, p + 1)
      }
      if (i && j === cuts) m.i.push(p - 2, p - 1, p, p, p - 1, p + 1)
      if (j && i === 0) m.i.push(back, p + 1, p, back, back + 1, p + 1)
      if (j && i === n) m.i.push(back, p, p + 1, back, p + 1, back + 1)
    }
  const end = start + 2 * cuts * (n + 1)
  for (const t of [0.934, 0.843, 0.75, 0.657]) {
    const path = []
    for (let j = 0; j <= 12; j++) {
      const [x, y, z] = tip(j / 6 - 1, t)
      path.push([x, y + 0.172, z, 0.427])
    }
    m.line(path, color(c, 1.28), 28, 4)
  }
  for (let i = 0; i <= n; i++) m.c[(end + 2 * i) * 3] *= 0.777
}
export function baseball(m, a, top, mid) {
  const c = a.hat ?? (a.style === 2 ? 0x2d3434 : 0x344859)
  const rows = [
    [24, 92, 115],
    [25, 96, 120],
    [34, 97, 121],
    [49, 97, 123],
    [73, 94, 120],
    [95, 89, 112],
    [111, 78, 98],
    [124, 61, 78],
    [136, 43, 56],
    [143, 24, 33],
    [145, 7, 13],
    [145, 2, 4],
  ]
  function shape(u, j, raise = 0) {
    const [y, w, d] = rows[j]
    const delta = 1 + 0.009 * Math.cos(6 * u + 0.09) + 0.014 * Math.sin(j * 1.82 + u * 5.06)
    const f = Math.max(0, Math.cos(u))
    const tilt = clamp((118 - y) / 76, 0, 1)
    return [
      (w * delta + raise) * Math.sin(u),
      top + y + (0.129 * d * Math.cos(u) + 5 * f * f) * tilt + 0.51 * Math.sin(4 * u),
      mid + (d * delta + raise) * Math.cos(u) - 0.056 * y,
    ]
  }
  m.loft(rows, c, {
    n: 60,
    close: false,
    warp: (x, y, z, u, j) => shape(u, j),
    shade: (col, u, j) =>
      color(
        col,
        (0.875 - 0.133 * Math.cos(u * 6) + 0.044 * Math.sin(u * 3 + j * 1.096)) * (j <= 1 ? 0.742 : 1),
      ),
  })
  for (let i = 0; i < 6; i++) {
    const u = (TAU * i) / 6
    m.line(
      rows.map((r, j) => [...shape(u, j, 0.19), 1.083]),
      color(c, 0.72),
      13,
      6,
      0.69,
    )
    for (const d of [-1, 1])
      m.line(
        rows.slice(1, -2).map((r, j) => [...shape(u + 0.024 * d, j + 1, 0.66), 0.51]),
        color(c, 1.24),
        10,
        4,
      )
    const [x, y, z] = shape(u + PI / 6, 6, 1.3)
    m.ball(x, y, z, 7.27, 6.57, 7.27, color(c, 0.595), 0, 0, 0, 8)
    m.ball(x * 1.013, y + 1, z + (z - mid) * 0.016, 4.71, 4.66, 4.71, color(c, 0.179), 0, 0, 0, 7)
  }
  visor(m, top, mid, c)
  m.ball(0, top + 146, mid - 8, 15, 9, 15, c, 0, 0, 0, 14)
  const mark = a.hat ? 0x374747 : 0xe9dfcc
  fixture(m, [1, top + 84, mid + 118.3], [-0.166, 0, 0], () => {
    patch(m, 0, 0, 0, 48, 26, color(c, 0.731), mark)
    m.box(10, -3, 2, 4.1, 5.58, 1.2, 0xe69a4e)
  })
}
export function monitor(m, a, top, mid) {
  const over = a.id === 'su' ? 1.053 : a.id === 'qiu' ? 0.982 : 0.961
  const band = a.en === 'EDITOR' ? 0x463a32 : 0x2a2d31
  const n = 30,
    start = m.n
  for (let i = 0; i <= n; i++) {
    const u = (i / n - 0.5) * 2.93
    const x = Math.sin(u),
      y = Math.cos(u)
    const wide = 16.7 + y * 2.3
    const f = 8
    for (let j = 0; j < f; j++) {
      const t = (TAU * j) / f,
        w = Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.499 * wide
      const h = Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.576
      m.vert(
        x * (107 + h * 5.92),
        top + 30 + y * (101 * over + h * 7.13),
        mid + w - 3 * y,
        color(band, (h > 0 ? 1.04 : 0.677) * (Math.abs(w) < wide * 0.9 ? 1 : 1.25)),
      )
      if (i) {
        const a = start + (i - 1) * f + j,
          b = start + (i - 1) * f + ((j + 1) % f)
        m.i.push(a, b, a + f, a + f, b, b + f)
      }
    }
  }
  for (let d of [-1, 1]) {
    fixture(m, [d * 98, top - 8, mid + 3], [0.019, -d * 0.125, 0.025 * d], () => {
      // Oval leatherette cushion, ABS backs, aluminium rim and a pivot fork.
      fixture(m, [0, 0, 0], [0, 0, (-d * PI) / 2], () => {
        m.loft(
          [
            [-26, 39, 30],
            [-21, 46, 36],
            [-16, 50, 39],
            [-4, 51, 42],
            [1, 48, 41],
            [5, 44, 37],
            [7, 47, 39, 0, 0, 0, iron],
            [10, 47, 39, 0, 0, 0, rubber],
            [17, 45, 38, 0, 0, 0, band],
            [20, 41, 35, 0, 0, 0, 0x3b4043],
            [21, 37, 31, 0, 0, 0, dark],
            [23, 36, 30, 0, 0, 0, band],
            [27, 26, 22, 0, 0, 0, band],
            [28, 9, 7, 0, 0, 0, band],
          ],
          dark,
          {
            n: 26,
            power: 0.898,
            shade: (col, u, j) =>
              color(col, (j < 5 ? 0.786 + 0.11 * Math.cos(9 * u) : 1) + 0.113 * Math.sin(u - 1.1)),
          },
        )
      })
      const arms = [
        [d * 8, 72, 0, 6.4],
        [d * 13, 49, 0, 6],
        [d * 15, 42, 22, 4.42],
        [d * 16, 26, 34, 3.8],
        [d * 15, 7, 37, 3.38],
      ]
      for (const s of [-1, 1]) {
        m.line(
          arms.map(([x, y, z, r]) => [x, y, s * z, r]),
          rubber,
          14,
          6,
          0.623,
        )
        m.rod([d * 15, 9, s * 35], [d * 15, 9, s * 42], 5, iron, 10)
        m.rod([d * 15, 9, s * 41], [d * 15, 9, s * 43], 2.8, dark, 8)
      }
      casing(m, d * 8, 62, 0, 14, 27, 26, 5, mix(iron, band, 0.661), 2)
      m.box(14 * d, 61, 0, 3, 4, 16, iron)
      for (let j = 0; j < 3; j++)
        m.box(28.4 * d, 0, (j - 1) * 5.4, 1.32, 15 - j * 3, 3.4, j === 2 ? 0xc56642 : paper)
    })
  }
}
