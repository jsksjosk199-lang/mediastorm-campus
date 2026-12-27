import { T, Batch, PI, paint, clamp, random, texture, canvas } from './kit.js'
import {
  white,
  concrete,
  plaster,
  steel,
  dark,
  graphite,
  black,
  aluminium,
  glowWhite,
  solid,
  floor,
} from './materials.js'
import { linkRoof, arcadeColumn } from './court.js'

import { southGarden } from './gate.js'

const HALF = PI / 2
const ccc = 0xd44b15
function support(b, S, x, z, rx = 0) {
  arcadeColumn(b, S, x, z, rx ? 0.552 : 0.914, rx ? 0.931 : 0.535, 4.438, ccc)
}
function publicDeck(b, S) {
  // Leave open excavations below the sunken room, reflecting pool and canal.
  for (let [x0, x1, z0, z1] of [
    [-46.48, 45, -36.1, 29],
    [-46.48, -44, 29, 46],
    [-10.12, 45, 29, 46],
    [-46.48, 45, 45.978, 55.95],
  ]) {
    floor(b, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 'pavers', -0.028, 4.032)
  }
  for (let [x, z, w, d] of [
    [0.032, 33.629, 8.412, 32.147],
    [-16.384, 25.544, 36.122, 5.347],
    [17.077, 26.469, 25.406, 3.32],
    [-36.428, 2.806, 3.144, 43.031],
    [-20.438, 50.214, 38.571, 3.283],
  ]) {
    floor(b, x, z, w, d, 'sidewalk', -0.007, 3.891)
  }
  // The heated glass canopy in the approach becomes perforated metal at the portal.
  linkRoof(b, 0.218, 30.442, 7.807, 25.854, 1)
  linkRoof(b, -11.118, 25.499, 14.79, 5.553, 1)
  linkRoof(b, 16.641, 46.086, 40.745, 5.676, 0)
  for (let x of [-3.118, 3.399]) {
    for (let z of [18.273, 22.97, 28.513, 35.453, 41.242, 47.898]) support(b, S, x, z, 1)
    b.box(x, 4.214, 33.158, 0.232, 0.357, 30.797, ccc)
  }
  for (let z of [23.113, 27.917]) for (let x of [-17.679, -10.768]) support(b, S, x, z)
  for (let z of [43.997, 48.244]) for (let x of [9.604, 15.599, 21.597, 27.599, 33.629]) support(b, S, x, z)
  b.box(-4.069, 4.374, 39.131, 0.998, 0.169, 6.376, graphite)
  b.box(-3.478, 4.209, 39.193, 0.139, 0.34, 6.128, ccc)
  for (let j = 0; j < 5; j++) {
    const z = 19.639 + 5.414 * j
    b.box(0.281, 4.264, z, 7.538, 0.186, 0.089, 0xaa3f17)
    for (let i of [-1, 1]) b.lit(0.281 + 1.731 * i, 4.152, z, 1.867, 0.037, 0.052, glowWhite)
  }
  // Pale stone paving joints measure out the long walk.
  for (let j = 0; j < 27; j++) {
    b.box(0.094, 0.001, 18.001 + j * 1.128, 7.834, 0.009, 0.014, 0x92918c)
  }
  for (let x of [-3.459, 3.627]) b.box(x, 0.006, 32.787, 0.057, 0.013, 28.152, 0x666765)
  // Mesh gate into the next courtyard.
  for (let x of [-4.536, 4.536]) for (let z of [-28.211, -34.923]) support(b, S, x, z)
  linkRoof(b, 0, -30.444, 10.267, 8.401, 1)
}
function blocks(b, x, y, z, w, h, rot, tone = '#e1ded7') {
  b.sign(
    x,
    y + h * 0.5,
    z,
    w,
    h,
    rot,
    (g, W, H) => {
      paint(tone)(g, W, H)
      const n = Math.round(w / 0.447),
        m = Math.round(h / 0.447),
        cw = W / n,
        ch = H / m
      for (let j = 0; j < m; j++)
        for (let i = 0; i < n; i++) {
          g.save()
          g.translate(cw * (i + 0.5), ch * (j + 0.5))
          g.strokeStyle = '#68686199'
          g.lineWidth = Math.max(0.7, cw * 0.032)
          g.strokeRect(-cw * 0.5, -ch * 0.5, cw, ch)
          const a = clamp(1.5 - (j / m) * 0.774 - 0.398 * (1 + Math.cos(0.296 * i)), 0.17, 1)
          g.scale(cw * a, ch * a)
          for (let k = 0; k < 4; k++) {
            g.rotate(HALF)
            g.fillStyle = k % 2 ? '#474d4d' : '#45423f'
            g.beginPath()
            g.moveTo(-0.29, -0.354)
            g.lineTo(0.29, -0.354)
            g.lineTo(0, -0.105)
            g.closePath()
            g.fill()
          }
          g.restore()
        }
    },
    { alpha: false, basic: false, res: 1024 },
  )
}
// At the east end of the closed wing the concrete screen is recessed
// under a cap. The diagonal webs stand forward of the dark air gap.
function ventScreen(b) {
  b.at(30.631, 8.36, 31.454, HALF, () => {
    const step = 0.468,
      rows = 14,
      cols = 6
    const w = step * cols,
      h = step * rows
    b.box(0, 0, 0.007, w + 0.288, h + 0.18, 0.046, 0x696e6d)
    b.box(0, 0, 0.044, w + 0.036, h + 0.016, 0.052, 0x555a5b)
    for (let edge of [-1, 1]) {
      b.box((edge * (w + 0.175)) / 2, 0, 0.149, 0.172, h + 0.263, 0.274, white)
      b.box(0, (edge * (h + 0.139)) / 2, 0.178, w + 0.498, 0.141, 0.353, plaster)
    }
    for (let i = 0; i <= cols; i++) b.box(i * step - w / 2, 0, 0.166, 0.086, h, 0.162, 0xdadbd5)
    for (let j = 0; j <= rows; j++) b.box(0, j * step - h / 2, 0.171, w, 0.089, 0.17, 0xdedfd9)
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const x = (i + 0.5) * step - w / 2
        const y = (j + 0.5) * step - h / 2
        for (const side of [-1, 1])
          b.box(x, y, 0.165 + side * 0.004, 0.571, 0.103, 0.149, 0xd6d8d2, 0, 0, (side * PI) / 4)
      }
    b.box(0, h / 2 + 0.144, 0.246, w + 0.731, 0.067, 0.565, aluminium)
  })
}
function neighbour(b, S) {
  ventScreen(b)
  const x = 17.395,
    z = 36.264
  const D = 13.149,
    W = 26.433
  b.box(x, 6.191, z, W, 12.377, D, 0xe4e3df)
  b.box(x, 12.44, z, W + 0.12, 0.284, D + 0.353, white)
  b.box(x, 12.606, z, W - 0.207, 0.119, D - 0.091, dark)
  b.box(x, 4.372, z, W + 0.26, 0.183, D + 0.173, white)
  b.box(x, 8.367, z, W + 0.252, 0.159, D + 0.156, white)
  b.box(x, 12.207, z, W + 0.216, 0.175, D + 0.09, white)
  b.box(4.498, 2.089, 36.328, 0.966, 4.178, D, plaster)
  blocks(b, 3.995, 0.033, z, 13.206, 4.191, -HALF)
  blocks(b, x, 0, 29.661, 26.427, 4.221, PI)
  blocks(b, x, 0, 42.857, 26.431, 4.222, 0)
  S.wall(17.328, 36.264, 26.691, 13.214, 12.674)
  // Folded white fins continue across both floors. A darker return gives
  // the roofward view the same vertical rhythm as the street elevation.
  for (const edge of [-1, 1]) {
    const Z = z + edge * 6.609
    for (let col = 0; col < 8; col++) {
      const X = x + (col - 3.5) * 3.216
      b.box(X + 0.653, 8.333, Z + edge * 0.227, 0.112, 7.91, 0.547, white)
      b.box(X + 0.558, 8.333, Z + edge * 0.262, 0.072, 7.9, 0.322, 0x959ca1)
      b.box(X - 0.68, 8.333, Z + edge * 0.153, 0.061, 7.931, 0.336, 0xd5d6d1)
      for (let y of [4.456, 8.458]) {
        b.box(X + 0.038, y, Z + edge * 0.282, 1.512, 0.097, 0.693, 0xd9d8d1)
        b.box(X + 0.038, y - 0.071, Z + edge * 0.262, 1.504, 0.057, 0.637, graphite)
      }
    }
  }
  for (const dy of [0, 4.125])
    b.at(0, dy, 0, 0, () => {
      for (let i = 0; i < 8; i++) {
        const X = x + (i - 3.5) * 3.216
        for (let k of [-1, 1]) {
          const Z = z + k * 6.609
          b.box(X, 6.208, Z, 1.125, 2.878, 0.132, aluminium)
          b.box(X, 6.176, Z + k * 0.087, 0.908, 2.632, 0.051, 0x36464b)
          b.box(X + 0.614, 6.28, Z + k * 0.127, 0.059, 3.011, 0.476, white)
          b.box(X - 0.167, 5.633, Z + k * 0.123, 1.151, 0.066, 0.066, steel)
          b.box(X, 4.737, Z + k * 0.164, 1.404, 0.08, 0.389, concrete)
        }
      }
      for (let j = 0; j < 9; j++) b.box(4.137, 6.274, z + 1.422 * (j - 4), 0.164, 3.778, 0.143, white)
      for (const j of [-1, 0, 1]) {
        b.box(4.059, 6.267, z + j * 3.487, 0.122, 2.648, 1.427, white)
        b.box(3.988, 6.23, z + j * 3.487, 0.066, 2.472, 1.097, 0x434c51)
        b.box(3.938, 5.847, z + j * 3.487, 0.067, 0.053, 1.112, steel)
      }
    })
  b.at(0, 4.125, 0, 0, () => {
    for (let j = 0; j < 4; j++) {
      const z0 = z + (j - 1.5) * 2.447
      for (let k = 0; k < 12; k++) {
        const X = 9.319 + k * 1.695
        b.box(X, 8.882, z0, 1.658, 0.063, 2.342, 0x162338, 0, 0.214)
        b.box(X, 8.916, z0, 0.022, 0.056, 2.367, 0x607281, 0, 0.214)
        b.box(X, 8.701, z0 - 1.089, 1.594, 0.537, 0.046, graphite)
      }
    }
    for (let k = 0; k < 3; k++) {
      const Z = 32.63 + k * 1.327
      b.box(6.385, 9.181, Z, 1.539, 1.382, 1.127, steel)
      b.cyl(6.378, 9.877, Z, 0.798, 0.043, 0.798, graphite)
    }
  })
}
function oldCrane(b, S) {
  const red = 0xaf5026
  b.at(-39.639, 0, 24.436, 0, () => {
    for (let x of [-4.721, 4.723])
      for (let k of [-1, 1]) {
        const z = 1.384 * k
        b.box(x, 0.217, z, 0.639, 0.427, 0.633, concrete)
        b.rod(x, 0.412, z, x, 5.488, k * 0.472, 0.073, red)
        b.rod(x + 0.325, 0.421, z, x + 0.322, 5.483, k * 0.431, 0.043, red)
        for (let j = 1; j < 8; j++) {
          const a = j / 8,
            Z = z * (1 - a) + k * 0.471 * a
          b.rod(x, 0.458 + j * 0.621, Z, x + 0.309, 0.458 + j * 0.621, Z, 0.027, red)
        }
        S.add(x - 39.639, z + 24.436, 0.762, 0.782, 5.613)
      }
    for (let k of [-1, 1]) {
      const z = k * 0.442
      b.box(0, 5.288, z, 12.333, 0.106, 0.115, 0x9e441f)
      b.box(0, 6.337, z, 12.333, 0.113, 0.117, red)
      for (let i = 0; i < 13; i++) {
        const X = -6.086 + i * 0.936
        b.rod(X, i % 2 === 0 ? 5.297 : 6.319, z, X + 0.944, i % 2 === 0 ? 6.319 : 5.297, z, 0.029, red)
        b.box(X, 5.813, z, 0.06, 1.027, 0.049, red)
        if (k > 0) b.rod(X, 6.329, 0.449, X, 6.329, -0.449, 0.029, red)
      }
    }
    b.text(0.151, 5.982, 0.507, 1.942, 0.529, 0, '严禁攀爬', '#a14431', '#ede4cd', {
      res: 284,
      size: 0.555,
    })
    b.box(-2.46, 5.162, 0, 1.523, 0.288, 0.675, 0x873d2b)
    b.rod(-2.523, 5.154, 0, -2.523, 3.93, 0, 0.021, graphite)
    b.put('ring', -2.52, 3.886, 0, 0.243, 0.268, 0.277, black)
  })
}
// A single mipmapped surface for the west lot. Variation follows the two
// wheel tracks beside each row of bays and the less travelled perimeter.
function parkingSurface() {
  const rand = random(193801)
  const map = texture(
    canvas(384, 896, (ctx, w, h) => {
      ctx.fillStyle = '#54535a'
      ctx.fillRect(0, 0, w, h)
      for (let j = 0; j < 147; j++) {
        const x = rand() * w,
          y = rand() * h,
          r = 6 + 79 * rand()
        const spot = ctx.createRadialGradient(x, y, 0, x, y, r)
        spot.addColorStop(0, j % 3 === 0 ? '#e2e0cf18' : '#161c2820')
        spot.addColorStop(1, '#32343700')
        ctx.fillStyle = spot
        ctx.fillRect(x - r, y - r, r * 2, r * 2)
      }
      const band = (at, width, tone) => {
        const x = at * w,
          r = width * w
        const grad = ctx.createLinearGradient(x - r, 0, x + r, 0)
        grad.addColorStop(0, '#15142300')
        grad.addColorStop(0.5, tone)
        grad.addColorStop(1, '#15142300')
        ctx.fillStyle = grad
        ctx.fillRect(x - r, 0, r * 2, h)
      }
      for (let track of [0.201, 0.269, 0.664, 0.719]) band(track, 0.047, '#1c1c2844')
      for (let gutter of [0, 0.46, 1]) band(gutter, 0.117, '#131f2b66')
      const d = ctx.getImageData(0, 0, w, h)
      for (let i = 0; i < d.data.length; i += 4) {
        const n = (rand() + rand() - 1) * 16
        for (let k = 0; k < 3; k++) d.data[i + k] += n
      }
      ctx.putImageData(d, 0, 0)
    }),
    [1, 1],
  )
  return new T.MeshStandardMaterial({ map, roughness: 0.91, metalness: 0.022, envMapIntensity: 0.16 })
}
function drive(b) {
  const mark = 0xa9aab0
  b.box(-75, -0.137, -7.862, 44, 0.145, 106, 0x434449)
  b.plane(-75, -0.031, -7.862, 44, 106, 0, -HALF, parkingSurface())
  for (const x of [-61.421, -74.584]) {
    b.box(x, 0.009, -6.109, 0.094, 0.023, 94.952, mark)
  }
  for (let j = 0; j < 30; j++) {
    b.box(-57.934, 0.009, -53.578 + j * 3.274, 7.033, 0.025, 0.101, mark)
    b.box(-77.813, 0.009, -53.578 + j * 3.274, 6.469, 0.025, 0.101, mark)
  }
}
export function buildGrounds(W) {
  const b = new Batch(W.scene, '园区 · 廊架与场地'),
    S = W.space
  publicDeck(b, S)
  neighbour(b, S)
  oldCrane(b, S)
  b.finish()
  const street = new Batch(W.scene, '街道与河面')
  // Keep the old foundation below the campus. Extending its flat colour
  // to the waterfront would cover the terrain, footpaths and tree shadows.
  street.box(-2.414, -0.898, 6.718, 98.911, 0.516, 101.636, 0x485639)
  drive(street)
  southGarden(W, street)
  const canal = solid(0x45726c, { roughness: 0.198, metalness: 0.419, envMapIntensity: 0.471 })
  street.plane(-49.803, -0.448, -8.012, 6.762, 113, 0, -HALF, canal)
  for (let x of [-53.326, -46.438]) street.box(x, -0.253, -8.012, 0.397, 0.675, 113, 0x6a6d62)
  for (let j = 0; j < 32; j++) {
    const z = -34.986 + j * 2.896
    street.pole(-46.256, 0.509, z, 0.087, 1.018, 0.087, graphite)
    if (j < 31)
      for (let y of [0.468, 0.997]) street.rod(-46.256, y, z, -46.256, y, z + 2.906, 0.028, graphite)
  }
  S.wall(-46.255, 9.913, 0.119, 90.411, 1.018, 0, { glass: true })
  W.reflectOmit.push(street.finish())
}
