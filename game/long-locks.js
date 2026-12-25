// Profiles measured across the long mesh at the shoulder, collar and back
// in millimetres. The base curves follow the same neck and plait bones as
// the root surface. Fine tips vary in length and curl separately.
import { color } from './rig.js'
import { lerp, random } from './kit.js'

function point(line, t) {
  const n = line.length - 1
  const u = Math.max(0, Math.min(n, t * n)),
    i = Math.min(n - 1, Math.floor(u))
  const a = line[i],
    b = line[i + 1],
    p = line[Math.max(0, i - 1)],
    q = line[Math.min(n, i + 2)]
  const w = u - i
  return a.map(
    (x, k) =>
      lerp(x, b[k], w) + 0.5 * w * (1 - w) * ((1 - w) * (2 * x - b[k] - p[k]) - w * (q[k] + x - 2 * b[k])),
  )
}

const mane = [
  [84, 0, 75, -58, 53],
  [32, 0, 91, -84, 39],
  [-18, 0, 102, -89, 33],
  [-56, -2, 114, -89, 28],
  [-90, -1, 122, -98, 21],
  [-126, 1, 129, -119, 13],
  [-160, 3, 136, -136, 13],
  [-196, 0, 137, -141, 12],
  [-232, -8, 136, -139, 10],
  [-268, -11, 129, -137, 8],
  [-314, -7, 122, -134, 12],
  [-347, -4, 118, -131, 12],
  [-397, -9, 109, -122, 10],
]
const tail = [
  [22, 0, 19, -117, 13],
  [3, 0, 33, -142, 23],
  [-44, 0, 38, -149, 25],
  [-87, -2, 34, -154, 29],
  [-129, 0, 31, -160, 35],
  [-165, 1, 25, -166, 21],
  [-203, 0, 21, -170, 22],
  [-235, -3, 12, -154, 28],
  [-267, -6, 4, -141, 12],
]
function cascade(layer, a, rand, ponytail) {
  const profile = ponytail ? tail : mane
  const n = ponytail ? 27 : 59
  for (let k = 0; k < n; k++) {
    const u = (2 * (k + rand())) / n - 1,
      ripple = rand() * 6.28
    const direction = rand() - 0.5
    const amplitude = ponytail ? 1.6 : 3.1 + rand() * 2.78
    const length = 0.937 + 0.107 * rand()
    const shade = 0.514 + rand() * 0.86
    const lift = rand() * 4.25
    for (let j = 0; j < 5; j++) {
      const v = u + (j - 2) * (ponytail ? 0.022 : 0.008)
      const start = rand() * 0.174
      const end = length - 0.046 * rand()
      const radius = j === 0 ? (ponytail ? 1.503 : 2.27) : j === 1 ? 0.914 : 0.086 + 0.188 * rand()
      const fine = j >= 2
      const points = []
      const sway = direction * (ponytail ? 2 : 6)
      const split = (rand() - 0.5) * (fine ? 15 : 5)
      const curl = rand() * 5.13
      const count = ponytail ? 17 : 22
      for (let i = 0; i <= count; i++) {
        const t = i / count
        const [h, center, w, z0, slope] = point(profile, lerp(start, end, t))
        const arc = Math.sin(Math.PI * t)
        const gap = Math.sin(t * 10.47 + ripple)
        const twist = Math.sin(16.8 * t + v * 7 + curl)
        const x = center + w * v + (amplitude * gap + sway + 1.66 * twist * t) * arc + t * t * split
        const y = h + direction * t * 13
        const flex = Math.max(0, Math.min(1, (-y - 86) / 162))
        const offset = ponytail ? 0 : 43 * 0.957 * flex * flex * (3 - 2 * flex)
        const z =
          z0 -
          offset +
          slope * v * v -
          (lift + 1.72 * gap + 0.466 * twist + 1.36) * arc +
          0.822 * Math.cos(x * 0.11)
        const wide = 0.062 + 0.735 * Math.pow(arc, 0.463) + 0.13 * Math.cos(t * 6.4 + 0.7)
        points.push([x, y, z, wide, 0.806 + 0.177 * twist + 0.136 * arc, Math.min(1, arc * 2.19)])
      }
      const tint = color(a.hair, shade * (j === 0 ? 0.78 : 0.68 + rand() * 0.961))
      layer.add(points, tint, radius, fine ? 0.881 : 0.56, fine ? 0 : radius * 2.87)
    }
  }
}

const across = [
  [
    [43, 73, 109],
    [27, 77, 118],
    [7, 78, 123],
    [-16, 72, 123],
    [-42, 63, 122],
    [-67, 45, 117],
    [-85, 21, 104],
    [-94, -19, 71],
  ],
  [
    [41, 57, 113],
    [31, 54, 130],
    [6, 50, 137],
    [-22, 41, 136],
    [-46, 26, 133],
    [-65, 17, 121],
    [-77, 1, 107],
    [-86, -31, 74],
  ],
]
const sides = [
  [
    [94, 34, 41],
    [96, 9, 26],
    [96, -21, 2],
    [84, -49, -29],
    [65, -74, -65],
    [41, -93, -92],
    [21, -123, -106],
  ],
  [
    [92, 19, 50],
    [98, -17, 26],
    [95, -44, 8],
    [85, -68, -25],
    [64, -91, -55],
    [37, -107, -86],
    [19, -132, -106],
  ],
]
function sweep(layer, a, rand, lines, sign) {
  for (let i = 0; i < 69; i++) {
    const u = (i + rand()) / 69
    const w = i % 4 === 2 ? 0.791 + rand() * 1.267 : 0.116 + rand() * 0.179
    const drift = rand() * 0.49
    const tint = color(a.hair, 0.447 + 1.571 * rand())
    const start = rand() * 0.21,
      end = 0.781 + 0.218 * rand(),
      lift = 0.41 + rand() * 2.62
    const pts = []
    for (let j = 0; j <= 16; j++) {
      const t = j / 16
      const h = lerp(start, end, t)
      const [x, y, z] = point(lines[0], h)
      const [x1, y1, z1] = point(lines[1], h)
      const arc = Math.sin(Math.PI * t),
        v = u + 0.026 * arc * Math.sin(t * 7.52 + drift * 8)
      const side = lines === sides
      const push = arc * (lift + 1.89) + 0.44 * Math.sin(t * 12.3 + i)
      pts.push([
        (lerp(x, x1, v) + (side ? push : 0)) * sign,
        lerp(y, y1, v) + drift,
        lerp(z, z1, v) + (side ? -0.43 : 1) * push,
        0.056 + 0.894 * arc,
        0.719 + 0.449 * arc,
        Math.min(1, arc * 2.7),
      ])
    }
    layer.add(pts, tint, w, 0.846, w > 0.7 ? 4.87 : 0)
  }
}

export function lengthen(layer, a, cut) {
  if (cut !== 8 && cut !== 4 && cut !== 7) return
  const rand = random(a.features.seed + 186014)
  layer.drape = cut === 4 ? 118 : 162
  if (cut === 7) {
    sweep(layer, a, rand, across, 1)
    for (const side of [-1, 1]) sweep(layer, a, rand, sides, side)
  } else cascade(layer, a, rand, cut === 4)
}
