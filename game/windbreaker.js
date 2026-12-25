import { T, lerp } from './kit.js'
import { color } from './rig.js'

const smooth = T.MathUtils.smoothstep
// For a walking jacket let the outer seam fall away from the neck.
// Most of the upper yoke follows the chest rather than the swinging arm.
export function relaxSleeve(m, start, sign, broad) {
  const spine = m.b.spine.userData.index
  for (let j = start; j < m.n; j++) {
    const i = j * 3,
      y = m.v[i + 1]
    if (y < 1.274) continue
    const far = smooth((m.v[i] * sign) / broad, 0.118, 0.25)
    const blend = smooth(y, 1.274, 1.45) * (1 - 0.817 * far * (1 - smooth(y, 1.393, 1.506)))
    m.skin[4 * j + 1] = spine
    m.weights[4 * j] = 1 - blend
    m.weights[4 * j + 1] = blend
  }
}

// The three fabric panels have one shared edge. Split triangles on the bias
// instead of interpolating the blue and red colours across an entire sleeve.
export function panels(m, body, base) {
  const cyan = new T.Color(base),
    navy = new T.Color(0x255192),
    red = new T.Color(0xb22a44)
  const hues = [cyan, navy, red],
    planes = [0.014, 0.282]
  const n = m.n
  const value = new Float32Array(n),
    tone = new Float32Array(n)
  const dst = []
  const cache = new Map()
  const band = (d) => (d < planes[0] ? 0 : d < planes[1] ? 1 : 2)
  function paint(j, rgb, f) {
    m.c[j * 3] = rgb.r * f
    m.c[j * 3 + 1] = rgb.g * f
    m.c[j * 3 + 2] = rgb.b * f
  }
  for (let j = 0; j < n; j++) {
    const i = j * 3,
      x = m.v[i],
      y = m.v[i + 1]
    tone[j] = m.c[i + 1] / cyan.g
    const side = j < body ? x : x + 0.026 * Math.sign(x) * (1 - smooth(y, 1.2, 1.41))
    value[j] = side - 0.693 * (y - 1.253)
    paint(j, hues[band(value[j])], tone[j])
  }
  function cut(a, b, k, side) {
    if (a > b) return cut(b, a, k, side)
    const id = (a * n + b) * 6 + 2 * side + k
    if (cache.has(id)) return cache.get(id)
    const j = m.n
    const t = (planes[k] - value[a]) / (value[b] - value[a])
    for (let i = 0; i < 3; i++) m.v.push(lerp(m.v[3 * a + i], m.v[3 * b + i], t))
    // Coincident seam vertices share the same bone indices and can never
    // drift apart when the elbow turns.
    const mix = new Map()
    for (const [o, w] of [
      [a, 1 - t],
      [b, t],
    ])
      for (let i = 0; i < 4; i++) {
        const v = m.weights[4 * o + i] * w
        if (v <= 0) continue
        const bone = m.skin[4 * o + i]
        mix.set(bone, (mix.get(bone) || 0) + v)
      }
    for (const [bone, w] of mix) {
      m.skin.push(bone)
      m.weights.push(w)
    }
    for (let i = mix.size; i < 4; i++) {
      m.skin.push(0)
      m.weights.push(0)
    }
    paint(j, hues[side], lerp(tone[a], tone[b], t) * 0.928)
    cache.set(id, j)
    return j
  }
  for (let i = 0; i < m.i.length; i += 3) {
    const a = m.i[i],
      b = m.i[i + 1],
      c = m.i[i + 2]
    const low = band(Math.min(value[a], value[b], value[c]))
    const high = band(Math.max(value[a], value[b], value[c]))
    if (low === high) {
      dst.push(a, b, c)
      continue
    }
    for (let side = low; side <= high; side++) {
      const ring = []
      for (const [j, l] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        const p = band(value[j]),
          q = band(value[l])
        if (p === side) ring.push(j)
        if (p < q) {
          if (p < side && q >= side) ring.push(cut(j, l, side - 1, side))
          if (p <= side && q > side) ring.push(cut(j, l, side, side))
        } else if (p > q) {
          if (p > side && q <= side) ring.push(cut(j, l, side, side))
          if (p >= side && q < side) ring.push(cut(j, l, side - 1, side))
        }
      }
      for (let k = 2; k < ring.length; k++) dst.push(ring[0], ring[k - 1], ring[k])
    }
  }
  m.i = dst
}

function hood(m, look, c) {
  const w = look.f ? 0.933 : 1
  m.use('spine')
  const layers = [
    [1435, 86, 74, -5, 0.83],
    [1458, 108, 91, -8, 0.68],
    [1476, 112, 97, -9, 0.9],
    [1488, 109, 95, -11, 0.96],
    [1492, 106, 97, -12, 0.83],
    [1501, 111, 98, -13, 0.96],
    [1522, 111, 94, -18, 1.055],
    [1530, 103, 88, -19, 1.099],
    [1528, 99, 84, -18, 0.896],
    [1518, 91, 76, -16, 0.665],
    [1499, 75, 66, -10, 0.535],
    [1482, 49, 49, 0, 0.413],
  ]
  m.loft(
    layers.map(([y, x, d, z, k]) => [y, x * w, d * w, 0, z, 0, color(c, k)]),
    c,
    {
      n: 48,
      close: false,
      power: 0.886,
      warp: (x, y, z, a, j) => {
        const front = Math.max(0, Math.cos(a)),
          back = Math.max(0, -Math.cos(a))
        const edge = smooth(j, 1, 8)
        const fold = Math.sin(a * 4.8 + 0.046 * y) * 2.4 + Math.sin(a * 11 - 0.023 * y) * 1.65
        const lap = (1 - smooth(j, 0, 10)) * back * back
        return [
          x + Math.sin(a) * fold + 3.48 * Math.sin(a) * edge,
          y -
            18 * Math.sin(a) ** 2 +
            fold * 1.46 -
            13 * lap +
            26 * back * edge -
            30 * front ** 4 +
            3 * Math.sin(3 * a),
          z + Math.cos(a) * fold - 29 * lap + front ** 3 * edge * 18,
        ]
      },
    },
  )
}
// Follow the original centre stitches, not a line between collar and hem.
// Reuse the soft body weights at every row, including the uneven bottom edge.
function zipper(m, body, blue, c) {
  const tape = blue ? 0x1c3547 : 0xbbbcb8
  const glint = blue ? 0x567d94 : 0xdddcd9
  const teeth = blue ? 0x0f202e : 0x757a79
  const profile = [
    [-8, 0.74, color(c, 0.784)],
    [-6, 2.7, color(c, 1.11)],
    [-4.6, 2.96, tape],
    [-1.7, 3.61, teeth],
    [0, 4.37, glint],
    [1.7, 3.61, teeth],
    [4.6, 2.96, tape],
    [6, 2.7, color(c, 1.11)],
    [8, 0.74, color(c, 0.784)],
  ]
  const L = profile.length
  m.use('root', 'spine')
  let top
  for (let j = 2; j < body / 48 - 4; j++) {
    const center = 48 * j
    const y = m.v[3 * center + 1] * 1000,
      z = m.v[3 * center + 2] * 1000
    const weight = m.weights[center * 4 + 1]
    top = { y, z }
    for (let i = 0; i < L; i++) {
      const [d, depth, col] = profile[i]
      const side = 3 * (center + (d < 0 ? 47 : 1))
      const f = Math.abs(d / (m.v[side] * 1000))
      m.vert(d, lerp(y, m.v[side + 1] * 1000, f), lerp(z, m.v[side + 2] * 1000, f) + depth, col, weight)
      if (j > 2 && i) {
        const a = m.n - 2 - L
        m.i.push(a, a + 1, a + L, a + L, a + 1, a + 1 + L)
      }
    }
  }
  m.use('spine')
  const { y, z } = top
  m.box(0, y - 5, z + 7.65, 10, 15, 6, teeth, 0.067)
  m.box(0, y - 8, z + 11, 4, 11, 3.5, glint, 0.09)
  m.line(
    [
      [0, y - 10, z + 13, 1.62],
      [2, y - 19, z + 17, 1.84],
      [4, y - 27, z + 19, 1.9],
    ],
    teeth,
    4,
    6,
  )
  m.box(5, y - 31, z + 20, 8, 17, 3, tape, -0.19, 0, 0.16)
}
// Round sports watch flush with the exposed forearm; some roles already
// own a watch, in which case their usual one stays on.
function sportsWatch(m, a) {
  if (a.uniform.cut === 3) return
  m.use('elbow1')
  const x = 197 * a.broad - 0.8,
    z = 0
  const y = 912,
    b = a.f ? 26.5 : 29.9,
    d = b + 2.6
  m.loft(
    [
      [y - 11, b - 1, d - 1, x, z],
      [y - 10, b + 1, d + 1, x, z],
      [y + 10, b + 1, d + 1, x, z],
      [y + 11, b, d, x, z],
    ],
    0x23252c,
    { n: 28, power: 0.866, close: false },
  )
  const side = x + b
  const height = side + 9.5
  m.rod([side - 3, y, z], [height - 1, y, z], 21.2, 0x333944, 32)
  m.rod([height - 1.2, y, z], [height, y, z], 19.73, 0x83939c, 32)
  m.rod([height, y, z], [height + 0.72, y, z], 18.38, 0x101722, 32)
  m.rod([height + 0.88, y - 1, z - 1], [height + 0.88, y + 12, z - 3], 0.972, 0xb0c8d8)
  m.rod([height + 0.99, y - 1, z - 1], [height + 0.99, y + 2, z + 8], 1.18, 0xf1935c)
}

function toggles(m, a, blue) {
  m.use('spine')
  const depth = a.f ? 0.949 : 1
  for (const s of [-1, 1]) {
    const x = s * (blue ? 33 : 43),
      y = 1494
    const shade = blue ? 0x18374e : 0x919597
    m.ball(x, y, 92 * depth, 6, 7, 5, shade)
    if (blue) {
      m.line(
        [
          [x, y, 91 * depth, 1.9],
          [x + s * 4, 1487, 97 * depth, 1.94],
          [x + s * 6, 1472, 99, 1.94],
          [x + s * 3, 1452, 100, 1.7],
        ],
        shade,
      )
      m.box(x + s * 3, 1457, 102, 6, 15, 6, 0x16344c, 0.08, 0, -0.09 * s)
    } else {
      m.line(
        [
          [x, y, 91 * depth, 2.3],
          [x - s * 5, 1474, 98, 2.29],
          [x - s * 4, 1449, 104, 2.55],
          [x - s * 7, 1414, 112, 2.54],
          [x - s * 3, 1378 + s * 12, 122, 2.24],
        ],
        0xa5a5a2,
        14,
      )
      m.rod([x - s * 3, 1378 + s * 12, 122], [x - s * 2, 1363 + s * 12, 124], 2.69, shade)
    }
  }
}
export function windbreaker(m, a, body, c, blue) {
  if (blue) panels(m, body, c)
  hood(m, a, c)
  if (blue) zipper(m, body, blue, c)
  else sportsWatch(m, a)
  toggles(m, a, blue)
}
