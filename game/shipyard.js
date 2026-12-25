// Original vessels. Local +X is the bow and +Z is starboard. The scenery
// is built in two batches per type so deck hardware can drop out at range.
import { V, lerp } from './kit.js'
import { Faces, ink } from './stagecraft.js'

const ivory = ink(0xf5eee1),
  pearl = ink(0xeeeae1),
  rail = ink(0x959faa, 4),
  steel = ink(0x59616a, 4)
const black = ink(0x192126),
  navy = ink(0x17304a),
  deck = ink(0x545758)
const warning = ink(0xd5752c),
  red = ink(0xb7442b),
  brass = ink(0xcc9048, 4)
const lamp = (hue, power) => ink(hue, 2, power)
const warm = lamp(0xffae5c, 1.79),
  sea = lamp(0x80caff, 1.576)
const window = ink(0x162b3b, 1, 1.037),
  screen = ink(0x202f3d, 1, 0.198)
const sides = [-1, 1]

function hull(b, small, config, profile) {
  const l = config.length,
    w = config.width * 0.499
  const point = (p, q, r) => {
    const [position, beam, free] = p
    const [level, offset, narrow] = q
    return V(position * l + offset, level + free * Math.max(0.0, level), beam * w * narrow * r)
  }
  const top = profile.at(-1)
  for (let i = 1; i < small.length; i++) {
    const a = small[i - 1],
      c = small[i]
    for (const k of sides) {
      for (let j = 1; j < profile.length; j++) {
        const low = profile[j - 1],
          hi = profile[j]
        b.face(point(a, low, k), point(c, low, k), point(c, hi, k), point(a, hi, k), hi[3])
      }
    }
    b.face(point(a, top, 1), point(c, top, 1), point(c, top, -1), point(a, top, -1), deck)
  }
  for (const end of [small[0], small.at(-1)]) {
    for (let j = 1; j < profile.length; j++) {
      const low = profile[j - 1],
        hi = profile[j]
      b.face(point(end, low, 1), point(end, low, -1), point(end, hi, -1), point(end, hi, 1), hi[3])
    }
  }
}

// Tapered saloon. Each row interpolates the full cross section, allowing
// tilted pilothouse windows and an actual overhang between the decks.
function deckhouse(b, x, rows) {
  function contour(row) {
    const [y, start, end, z] = row
    const tip = Math.min(z * 0.492, (end - start) * 0.158)
    return [
      V(x + start, y, z * 0.831),
      V(x + start + 0.54 * tip, y, z),
      V(x + end - tip, y, z),
      V(x + end, y, z * 0.684),
      V(x + end, y, -z * 0.684),
      V(x + end - tip, y, -z),
      V(x + start + 0.54 * tip, y, -z),
      V(x + start, y, -z * 0.831),
    ]
  }
  let lo = contour(rows[0])
  for (let j = 1; j < rows.length; j++) {
    const hi = contour(rows[j])
    for (let i = 0; i < 8; i++) b.face(lo[i], lo[(i + 1) % 8], hi[(i + 1) % 8], hi[i], rows[j][4])
    lo = hi
  }
  for (let j = 1; j < 7; j++) b.tri(lo[0], lo[j], lo[j + 1], rows.at(-1)[4])
}
function rails(b, x0, x1, y, z, rise = 1) {
  const n = Math.ceil(Math.abs(x1 - x0) / 1.83)
  for (let i = 0; i <= n; i++) {
    const x = lerp(x0, x1, i / n)
    b.block(x, y + 0.49 * rise, z, 0.052, rise, 0.052, rail)
  }
  for (let i of [0.31, 0.64, 1])
    b.block((x0 + x1) * 0.5, y + i * rise, z, Math.abs(x1 - x0), 0.041, 0.043, i === 1 ? ivory : rail)
}
function mast(b, detail, lampList, x, y, h, beam) {
  b.rod(V(x, y, 0), V(x - 0.37, y + h, 0), 0.095, pearl, 7, 0.046)
  b.rod(V(x - 1.128, y, 0), V(x - 0.193, y + h * 0.689, 0), 0.055, rail, 5)
  b.block(x - 0.27, y + h * 0.54, 0, 0.116, 0.074, beam * 1.83, steel)
  detail.block(x - 0.28, y + h * 0.844, 0, 0.108, 0.079, beam * 0.71, ivory)
  b.block(x - 0.37, y + h, 0, 0.169, 0.174, 0.173, lamp(0xffefe1, 3.13))
  lampList.push([x - 0.37, y + h, 0, 0xfff1d8, 0.816, 0.24])
  for (const k of sides) {
    const col = k > 0 ? 0x37ff9f : 0xff2820
    b.block(x - 0.27, y + h * 0.574, k * beam * 0.885, 0.117, 0.142, 0.149, lamp(col, 3.67))
    lampList.push([x - 0.27, y + h * 0.582, k * beam * 0.885, col, 0.762, 0.187])
  }
}
// Foredeck fittings are only drawn within walking/filming range.
function bow(d, line, base) {
  let prior = null
  for (const [x, z, y] of line) {
    const foot = V(x, y, z),
      head = V(x, y + base, z)
    d.rod(foot, head, 0.031, rail, 5)
    if (prior) {
      for (const h of [0.33, 0.67, 1])
        d.rod(
          V(prior.x, prior.y + base * h, prior.z),
          V(x, y + base * h, z),
          h === 1 ? 0.035 : 0.021,
          h === 1 ? pearl : rail,
          5,
        )
    }
    prior = foot
  }
}
function buoy(d, x, y, z) {
  const n = 24,
    r = 0.29,
    b = 0.067
  for (let j = 0; j < n; j++) {
    const p = (j) => V(x + Math.sin((j * Math.PI * 2) / n) * r, y + Math.cos((j * Math.PI * 2) / n) * r, z)
    d.rod(p(j), p(j + 1), b, (j + 1) % 6 < 2 ? pearl : red, 6)
  }
}
function bollard(d, x, y, z) {
  d.block(x, y + 0.042, z, 0.561, 0.089, 0.433, steel)
  for (const u of [-0.164, 0.164]) {
    d.rod(V(x + u, y + 0.067, z), V(x + u, y + 0.431, z), 0.088, black, 7, 0.077)
    d.block(x + u, y + 0.408, z, 0.264, 0.072, 0.194, black)
  }
}
function names(d, x, y, z, w, h, k, id) {
  const mark = ink(0xffffff, 5, id)
  d.face(
    V(x - 0.5 * w * k, y - h / 2, z),
    V(x + 0.5 * w * k, y - h / 2, z),
    V(x + 0.5 * w * k, y + h / 2, z),
    V(x - 0.5 * w * k, y + h / 2, z),
    mark,
    1,
    1,
  )
}

function ferry(b, d, l, config) {
  hull(
    b,
    [
      [-0.5, 0.851, 0],
      [-0.439, 0.987, 0.007],
      [-0.29, 1, 0],
      [0.204, 1, 0],
      [0.361, 0.83, 0.051],
      [0.465, 0.328, 0.187],
      [0.5, 0.031, 0.268],
    ],
    config,
    [
      [-1.215, -0.874, 0.85],
      [0.121, -0.428, 0.931, red],
      [1.185, -0.165, 0.996, navy],
      [1.33, -0.114, 1, sea],
      [1.872, -0.027, 1, ivory],
      [2.061, 0, 1, navy],
    ],
  )
  deckhouse(b, 0, [
    [2.058, -12.923, 11.181, 3.351],
    [2.712, -12.923, 11.181, 3.351, pearl],
    [4.166, -12.894, 10.13, 3.246, window],
    [4.356, -13.63, 10.821, 3.66, navy],
    [4.48, -13.665, 10.837, 3.671, warm],
    [4.697, -13.665, 10.82, 3.679, pearl],
  ])
  deckhouse(b, 0, [
    [4.695, -3.3, 9.682, 2.71],
    [5.256, -3.31, 9.382, 2.698, ivory],
    [6.68, -3.108, 9.682, 2.476, window],
    [6.807, -3.204, 9.792, 2.571, navy],
    [6.904, -3.551, 9.958, 2.759, warm],
    [7.064, -3.889, 9.979, 2.776, pearl],
  ])
  b.block(-8.319, 6.923, 0, 9.652, 0.247, 5.932, ivory)
  b.block(-8.319, 6.741, 0, 9.336, 0.125, 5.917, warm)
  for (let k of sides) {
    for (let i = 0; i < 6; i++) b.block(-12.839 + 1.792 * i, 5.64, 2.693 * k, 0.132, 2.187, 0.147, navy)
    // Liferaft canisters and covered deck benches.
    for (let j = 0; j < 4; j++) {
      d.block(-11.879 + 2.049 * j, 4.938, 1.537 * k, 0.618, 0.49, 1.864, navy)
      d.block(-12.131 + 2.049 * j, 5.416, 1.537 * k, 0.107, 0.497, 1.831, pearl)
      const p = V(-3.941 - 1.431 * j, 7.312, 1.75 * k)
      d.rod(p, V(p.x, p.y, p.z - k * 1.065), 0.281, pearl, 8)
      d.block(p.x, p.y, p.z - 0.57 * k, 0.189, 0.61, 0.135, black)
    }
    for (let j = 0; j < 10; j++) {
      const x = -12.26 + 2.476 * j
      d.block(x, 3.437, 3.339 * k, 0.137, 1.622, 0.132, ivory)
      d.block(x, 1.262, 4.0 * k, 0.343, 1.605, 0.209, black)
    }
    for (let i = 0; i < 6; i++) d.block(-2.372 + 1.925 * i, 5.942, 2.632 * k, 0.129, 1.501, 0.128, ivory)
    rails(d, -15.8, 8.37, 2.096, k * 3.751, 0.99)
    rails(d, -13.212, 8.46, 4.718, k * 3.508, 0.91)
    buoy(d, -5.69, 5.238, 3.611 * k)
    b.block(-8.35, 6.96, k * 2.971, 9.515, 0.122, 0.041, sea)
    b.block(-2.5, 2.419, k * 3.36, 19.81, 0.172, 0.03, navy)
    const ramp = [
      [8.37, 3.752, 2.097],
      [9.96, 3.321, 2.13],
      [11.39, 3.144, 2.24],
      [12.71, 2.506, 2.33],
      [13.82, 1.784, 2.44],
      [14.89, 1.06, 2.5],
      [15.96, 0.053, 2.592],
    ]
    bow(
      d,
      ramp.map(([x, z, y]) => [x, z * k, y]),
      1.033,
    )
    bow(
      d,
      [
        [8.46, 3.508 * k, 4.719],
        [9.397, 3.186 * k, 4.719],
        [10.356, 2.691 * k, 4.724],
        [10.37, 1.292 * k, 4.724],
        [10.37, 0.0, 4.724],
      ],
      0.91,
    )
    for (let i = 0; i < 3; i++) {
      const x = -12.269 + 8.19 * i
      buoy(d, x, 2.89, k * 3.782)
      d.block(x, 2.298, k * 3.348, 0.524, 0.38, 0.109, navy)
    }
    names(d, -2.9, 1.596, k * 4.026, 4.139, 0.492, k, 0)
    names(d, -7.728, 4.05, k * 3.341, 2.273, 0.604, k, 1)
    bollard(d, 12.273, 2.255, k * 1.69)
    bollard(d, -14.688, 2.092, k * 2.819)
    d.block(-0.927, 7.12, k * 2.423, 6.022, 0.168, 0.313, navy)
    for (let i = 0; i < 5; i++) d.block(-2.69 + 0.951 * i, 7.284, 2.391 * k, 0.737, 0.079, 0.375, steel)
    d.rod(V(-13.547, 4.803, k * 3.273), V(-13.443, 6.75, k * 2.837), 0.061, rail, 6)
    d.block(-9.23, 7.142, 1.641 * k, 6.179, 0.19, 1.568, black)
    for (let j = 0; j < 9; j++)
      d.block(-11.776 + j * 0.654, 7.266, 1.641 * k, 0.575, 0.084, 1.454, ink(0x374967, 4))
    for (let x of [-10, 0, 9]) l.push([x, 4.405, k * 3.64, 0xffc06f, 1.461, 0.056])
  }
  for (let y of [2.154, 4.732]) {
    let x = y < 4 ? -15.807 : -13.282
    bow(
      d,
      Array.from({ length: 6 }, (_, i) => [x, -2.969 + i * 1.188, y]),
      0.93,
    )
  }
  d.block(-14.713, 2.377, 0, 1.931, 0.417, 2.179, black)
  for (let i = 0; i < 6; i++)
    d.block(-14.822 + i * 0.318, 2.672 + i * 0.294, 1.651, 0.372, 0.151, 1.431, rail)
  for (let j = 0; j < 3; j++) d.block(0.85 + j * 1.13, 7.698, 0.02, 0.924, 0.22, 1.904, rail)
  d.rod(V(14.849, 2.46, 0), V(14.849, 4.311, 0), 0.062, rail, 7, 0.031)
  d.block(14.849, 4.346, 0, 0.131, 0.151, 0.131, lamp(0xffffcf, 1.816))
  for (let x of [12.326, 13.171]) d.rod(V(x, 2.165, 0), V(x, 2.771, 0), 0.278, black, 9)
  b.block(1.131, 7.253, 0, 3.683, 0.427, 2.189, navy)
  b.block(1.161, 7.538, 0, 3.893, 0.173, 2.269, ivory)
  mast(b, d, l, 5.298, 7.083, 3.28, 1.891)
  d.rod(V(-6.47, 6.93, 0.0), V(-7.66, 8.579, 0.0), 0.52, navy, 9, 0.424)
  d.block(-7.673, 8.607, 0, 0.994, 0.187, 0.968, black)
  d.block(-15.467, 2.499, 0, 1.372, 0.286, 6.277, steel)
}
function lighter(b, d, l, config) {
  hull(
    b,
    [
      [-0.5, 0.71, 0],
      [-0.443, 0.981, 0],
      [-0.368, 1, 0],
      [0.311, 1, 0],
      [0.464, 0.731, 0.17],
      [0.5, 0.251, 0.238],
    ],
    config,
    [
      [-1.451, -1.15, 0.821],
      [0.341, -0.46, 0.978, red],
      [1.878, -0.121, 1, ink(0x28494b)],
      [2.174, 0, 1, black],
    ],
  )
  deckhouse(b, -15.876, [
    [2.11, -3.053, 3.1, 3.513],
    [3.52, -3.053, 3.1, 3.513, ivory],
    [4.639, -3.053, 3.1, 3.514, window],
    [5.17, -3.053, 3.1, 3.542, pearl],
    [5.214, -3.376, 3.132, 3.616, red],
    [5.474, -3.01, 2.845, 2.953, ivory],
    [6.619, -3.019, 3.196, 3.183, screen],
    [6.891, -3.131, 3.418, 3.273, pearl],
  ])
  mast(b, d, l, -15.224, 6.964, 2.923, 2.121)
  for (let k of sides) {
    b.rod(V(-20.411, 2.07, 2.076 * k), V(-20.76, 6.684, 2.076 * k), 0.394, black, 8, 0.332)
    d.block(-20.73, 5.527, 2.076 * k, 0.773, 0.364, 0.765, warning)
    bow(
      d,
      [
        [14.27, 4.266 * k, 2.19],
        [16.48, 3.92 * k, 2.312],
        [18.729, 3.602 * k, 2.448],
        [20.181, 3.136 * k, 2.607],
        [21.872, 1.211 * k, 2.723],
        [21.872, 0, 2.723],
      ],
      0.844,
    )
    d.block(-15.987, 5.227, k * 3.58, 6.181, 0.063, 0.138, warm)
    for (let x of [-11, 16]) bollard(d, x, 2.264, 2.738 * k)
    for (let x of [-17.15, -9.89, 1.826, 9.771]) {
      d.rod(V(x, 2.11, k * 4.59), V(x, 0.998, k * 4.59), 0.098, rail)
      d.block(x, 2.331, k * 4.266, 0.21, 0.47, 0.21, warning)
    }
    rails(d, -21.41, 14.27, 2.19, 4.266 * k, 0.847)
    for (let i = 0; i < 9; i++) {
      const x = -18 + i * 4.164
      d.rod(V(x, 1.61, k * 4.468), V(x, 1.61, k * 4.586), 0.491, black, 11)
      d.block(x, 1.511, k * 4.583, 0.22, 0.21, 0.025, steel)
    }
  }
  const colors = [0x326480, 0x147776, 0xa64427, 0x43818b, 0xd6c8b9, 0x93322a, 0xaa7033]
  for (let row = 0; row < 4; row++) {
    for (let side = -1; side <= 1; side++) {
      const count = (row + side + 4) % 3 === 0 ? 1 : 2
      for (let h = 0; h < count; h++) {
        const x = -8.278 + 6.129 * row,
          z = side * 2.521,
          y = 3.435 + h * 2.572
        const col = colors[(2 * row + 3 * side + 4 * h + 14) % 7]
        b.block(x, y, z, 6.021, 2.498, 2.421, ink(col, 3))
        for (let k of sides) d.block(x + 2.94 * k, y, z, 0.131, 2.549, 2.476, ink(col))
      }
    }
  }
  b.block(17.167, 2.826, 0, 1.762, 2.12, 1.459, warning)
  b.beam(V(17.167, 3.68, 0), V(11.839, 8.161, 0), 0.483, 0.507, warning)
  b.rod(V(11.839, 8.161, 0), V(11.839, 5.957, 0), 0.051, black, 5)
}
function waterTaxi(b, d, l, config) {
  const yacht = config.type === 'launch'
  const paint = yacht ? pearl : warning
  hull(
    b,
    [
      [-0.5, 0.871, 0],
      [-0.422, 0.986, 0],
      [-0.23, 1, 0],
      [0.139, 1, 0],
      [0.342, 0.784, 0.089],
      [0.451, 0.336, 0.27],
      [0.5, 0.043, 0.379],
    ],
    config,
    [
      [-0.86, -0.811, 0.671],
      [0.136, -0.42, 0.941, navy],
      [0.626, -0.117, 0.997, paint],
      [0.714, -0.092, 1, sea],
      [0.974, 0, 1, paint],
    ],
  )
  deckhouse(b, 0, [
    [0.94, -3.371, 3.281, 1.386],
    [1.29, -3.371, 3.142, 1.396, paint],
    [2.349, -2.582, 1.728, 1.217, screen],
    [2.421, -2.966, 1.919, 1.294, navy],
    [2.591, -3.186, 1.959, 1.327, pearl],
  ])
  for (let k of sides) {
    const y = config.type === 'launch'
    bow(
      d,
      [
        [1.903, (y ? 1.737 : 1.418) * k, 0.988],
        [3.187, (y ? 1.591 : 1.196) * k, 1.103],
        [y ? 4.981 : 4.34, 0.684 * k, 1.179],
        [config.length * 0.495, 0.033 * k, 1.348],
      ],
      0.548,
    )
    d.block(-2.107, 2.693, 0.601 * k, 0.931, 0.26, 0.651, rail)
    d.rod(V(-2.288, 2.759, k * 0.74), V(-2.793, y ? 4.038 : 3.478, k * 0.811), 0.041, steel)
    d.block(-0.51, 1.873, k * 1.311, 0.13, 1.081, 0.121, black)
    b.block(-1, 2.471, 1.306 * k, 3.59, 0.081, 0.058, yacht ? warm : sea)
    d.block(-config.length * 0.476, 1.036, 0.491 * k, 0.475, 0.674, 0.435, black)
    d.rod(
      V(-config.length * 0.476, 0.363, 0.493 * k),
      V(-config.length * 0.476, 1.06, 0.493 * k),
      0.187,
      steel,
    )
  }
  b.block(0, 2.758, 0, 0.52, 0.336, 0.52, black)
  b.block(0, 2.967, 0, 0.346, 0.15, 0.271, lamp(0xff9327, 4.2))
  l.push([0, 3.04, 0, 0xff923b, 0.688, 0.366])
}
export function shipyard(config) {
  const hull = new Faces(),
    rigging = new Faces(),
    lights = []
  const make = config.type === 'ferry' ? ferry : config.type === 'freight' ? lighter : waterTaxi
  make(hull, rigging, lights, config)
  return { body: hull.geometry(), deck: rigging.geometry(), lights }
}
