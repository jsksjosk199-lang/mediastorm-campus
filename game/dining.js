import { Batch, PI, random, txt, cn, paint } from './kit.js'
import {
  white,
  porcelain,
  bone,
  plaster,
  aluminium,
  steel,
  graphite,
  dark,
  black,
  glowWarm,
  glowWhite,
  floor,
  wallLights,
} from './materials.js'
import { pot } from './foliage.js'
const HALF = PI / 2,
  ash = 0xe6d0ae,
  maple = 0xd1b389,
  plinth = 0xa48965,
  brandy = 0xa25632,
  cobalt = 0x32388c
export const lunchTable = {
  x: -42.1415 + 2 * 3.359,
  z: 44.351,
  h: 0.792,
  trays: [
    { x: -0.177, z: -0.485, yaw: -HALF + 0.045, seed: 49 },
    { x: 0.165, z: -0.483, yaw: HALF + 0.031, seed: 81 },
  ],
}
function mushroom(b, x, y, z) {
  b.at(x, y, z, 0, () => {
    b.cone(0, 0.103, 0, 0.122, 0.204, 0.122, 0xf5ecdc)
    b.cyl(0, 0.009, 0, 0.124, 0.016, 0.124, 0xdad6c4)
    b.put('ball', 0, 0.214, 0, 0.196, 0.058, 0.196, 0xfff0d6, 0, 0, 0, true)
  })
}
function meal(b, x, y, z, yaw, seed) {
  b.at(x, y, z, yaw, () => {
    // The tray handle, soup container and cutlery should read even in camera mode.
    b.round(0, 0.005, 0, 0.438, 0.009, 0.297, 0x833f34)
    b.round(0, 0.014, 0, 0.425, 0.014, 0.287, 0xf5eee0)
    b.round(-0.046, 0.041, 0.002, 0.293, 0.073, 0.224, 0xfef8ed)
    b.round(-0.046, 0.076, 0.002, 0.308, 0.011, 0.231, porcelain)
    const r = random(seed)
    const colors = [
      [0xfafbdb, 0xe2d5ba, 0xf7eed6],
      [0x7f9945, 0x51933d, 0xbac55b],
      [0xab5a28, 0xd49147, 0xefad51],
    ]
    for (let i = 0; i < 3; i++) {
      const X = i === 0 ? -0.119 : 0.021,
        Z = i === 0 ? 0 : i === 1 ? -0.055 : 0.052
      b.round(X, 0.081, Z, i ? 0.12 : 0.148, 0.012, i ? 0.093 : 0.192, colors[i][1])
      for (let j = 0; j < 15; j++) {
        const u = X + (r() - 0.5) * (i ? 0.082 : 0.113),
          v = Z + (r() - 0.5) * (i ? 0.066 : 0.152),
          a = r() * 0.02
        b.rock(
          u,
          0.09 + a * 0.42,
          v,
          0.031 + a,
          0.019 + a,
          0.022 + a,
          colors[i][Math.floor(3 * r())],
          7 * r(),
          0.19,
          0.15,
        )
      }
    }
    b.cyl(0.154, 0.054, -0.069, 0.097, 0.093, 0.097, 0xfbf5e9)
    b.cyl(0.154, 0.105, -0.069, 0.103, 0.014, 0.103, white)
    b.cyl(0.154, 0.111, -0.069, 0.082, 0.005, 0.082, 0x8f5935)
    b.cyl(0.154, 0.044, -0.069, 0.098, 0.017, 0.098, 0x466859)
    b.box(0.154, 0.024, 0.071, 0.078, 0.019, 0.107, porcelain, -0.058)
    for (let k of [-1, 1]) b.rod(-0.198, 0.028, 0.131, 0.036, 0.024, 0.13 + k * 0.008, 0.0036, maple)
  })
}
function sconce(b, x, y, z, rot) {
  b.at(x, y, z, rot, () => {
    b.box(0, 0, 0, 0.159, 0.531, 0.072, 0xb7ae90)
    for (let s of [-1, 1]) {
      b.box(0, s * 0.117, 0.048, 0.103, 0.26, 0.064, 0x998f77, 0, s * 0.093)
      b.lit(0, s * 0.146, 0.084, 0.108, 0.067, 0.019, glowWarm)
    }
  })
}
function lightChair(b, x, z, rot, back) {
  b.at(x, 0, z, rot, () => {
    b.shade(0, 0, 0.917, 0.91)
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        b.rod(i * 0.204, 0.014, j * 0.183, i * 0.157, 0.427, j * 0.146, 0.018, maple)
        b.rod(i * 0.175, 0.36, 0.137, i * 0.175, 0.36, -0.137, 0.016, maple)
      }
    b.roll(0, 0.435, 0, 0.429, 0.061, 0.391, ash)
    if (!back) return
    for (let i of [-1, 1]) b.rod(i * 0.172, 0.398, -0.151, i * 0.188, 0.825, -0.25, 0.019, ash)
    b.put('chairBack', 0, 0.787, -0.229, 0.451, 0.14, 0.081, ash, 0, -0.205)
  })
}
function banquette(b, S, x, z, rot, n) {
  const w = 1.462,
    span = n * w
  b.at(x, 0, z, rot, () => {
    b.box(0, 1.937, 0, span, 3.901, 0.209, 0xedeae4)
    b.box(0, 0.579, 0.127, span, 1.169, 0.143, maple)
    b.box(0, 0.157, 0.407, span, 0.318, 0.712, ash)
    b.box(0, 0.111, 0.409, span, 0.071, 0.737, 0xb29d80)
    b.lit(0, 0.281, 0.795, span, 0.031, 0.016, 0xffedae)
    b.lit(0, 1.172, 0.147, span, 0.021, 0.089, 0xffefd0)
    for (let j = 0; j < n; j++) {
      const u = w * (j + 0.5 - n * 0.5)
      b.box(u, 2.519, 0.115, w - 0.009, 2.637, 0.095, 0xe2dfd9)
      b.box(u, 0.802, 0.247, w - 0.009, 0.659, 0.059, ash, 0, -0.126)
      b.round(u, 0.388, 0.505, w - 0.016, 0.162, 0.574, 0xbc6d42)
      for (let k = 0; k < 3; k++) {
        const Y = 0.72 + k * 0.094
        b.cyl(u, Y, 0.34 - 0.012 * (k - 1), 0.1, w - 0.122, 0.101, brandy, 0, 0, HALF)
        for (let s of [-1, 1])
          b.ball(u + s * (w / 2 - 0.066), Y, 0.34 - 0.012 * (k - 1), 0.058, 0.099, 0.1, 0xa85b32)
      }
      for (let s of [-1, 1]) {
        b.box(u + s * 0.537, 0.814, 0.401, 0.047, 0.323, 0.019, cobalt, 0, -0.123)
        for (let k of [-1, 1]) {
          b.box(u + s * 0.537, 0.814 + k * 0.157, 0.329 - 0.014 * k, 0.049, 0.018, 0.154, cobalt, 0, 0.129)
          b.box(u + s * 0.537, 0.814 + k * 0.168, 0.281 - 0.018 * k, 0.062, 0.027, 0.017, dark)
        }
      }
      b.shade(u, 1.131, 1.572, 1.628)
      {
        b.cyl(u, 0.032, 1.12, 0.456, 0.043, 0.456, aluminium)
        b.cyl(u, 0.367, 1.12, 0.078, 0.682, 0.078, aluminium)
      }
      b.cyl(u, 0.719, 1.12, 0.894, 0.039, 0.894, aluminium)
      b.cyl(u, 0.749, 1.12, 0.872, 0.018, 0.872, ash)
      lightChair(b, u + 0.031, 1.793, PI + 0.126 * Math.sin(j * 17), true)
      if (j % 3 === 1) mushroom(b, u + 0.334, 0.759, 1.099)
    }
  })
  S.add(x + Math.sin(rot) * 1.029, z, 2.128, span, 0.898)
  S.wall(x, z, 0.216, span, 3.944)
}
function windowTables(b, S) {
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const x = -42.1415 + k * 3.359,
        z = s > 0 ? lunchTable.z : 30.831
      if (k < 3) {
        const xx = x + 1.679
        b.box(xx, 0.429, s > 0 ? 45.49 : 29.541, 1.037, 0.846, 0.097, ash)
        sconce(b, xx, 1.987, s > 0 ? 45.439 : 29.595, s > 0 ? PI : 0)
      }
      if (!k && s === -1) continue
      const h = lunchTable.h
      b.at(x, 0, z, s > 0 ? 0 : PI, () => {
        b.shade(0, 0, 2.561, 2.683)
        b.box(0, h - 0.041, 0, 0.822, 0.082, 1.909, aluminium)
        b.box(0, h - 0.004, 0, 0.762, 0.016, 1.85, 0xeadcc4)
        for (let i of [-1, 1])
          for (let j of [-1, 1]) {
            b.box(0.388 * i, h * 0.5, 0.924 * j, 0.041, h, 0.042, steel)
            b.box(0.388 * i, h * 0.833, 0.924 * j, 0.045, 0.059, 0.045, aluminium)
            lightChair(
              b,
              i * 0.663,
              j * 0.461 + 0.045 * Math.sin(k * 8.39 + i * 3 + j),
              -i * HALF + 0.19 * Math.cos(k * 6 + j * 3),
              false,
            )
          }
        mushroom(b, 0.244, h + 0.005, 0.796)
        if (s > 0 && k === 2) {
          meal(b, -0.185, h + 0.006, 0.429, -HALF + 0.073, 17)
          meal(b, 0.171, h + 0.006, 0.43, HALF - 0.077, 89)
          for (const tray of lunchTable.trays) meal(b, tray.x, h + 0.006, tray.z, tray.yaw, tray.seed)
        }
      })
      S.add(x, z, 1.781, 1.97, 0.83)
      if (k === 1 || k === 2) {
        const x1 = x + 1.679,
          z1 = s === 1 ? 44.559 : 30.523
        b.box(x1, 0.419, z1, 0.53, 0.813, 1.681, 0xe0ceaa)
        b.box(x1, 0.839, z1, 0.467, 0.055, 1.62, 0x42392c)
        for (let i of [-1, 1])
          for (let j of [-1, 1]) b.box(x1 + 0.26 * i, 0.447, z1 + 0.816 * j, 0.029, 0.891, 0.033, aluminium)
        const r = random(275 + k)
        for (let j = 0; j < 109; j++)
          b.put(
            'leaf',
            x1 + (r() - 0.5) * 0.357,
            0.873 + r() * 0.119,
            z1 + (r() - 0.5) * 1.523,
            0.116,
            0.236,
            0.087,
            [0x214b23, 0x2d6124, 0x365d33, 0x557435][j % 4],
            7 * r(),
            r() - 0.5,
            (r() - 0.5) * 2,
          )
        S.add(x1, z1, 0.569, 1.68, 1.031)
      }
    }
  }
}
function microwave(b, x, z, kind = 0) {
  b.at(x, 1.034, z, 0, () => {
    const color = kind ? white : porcelain
    b.round(0, 0.164, 0, 0.562, 0.315, 0.439, color)
    for (let i of [-1, 1]) b.box(0.203 * i, 0.011, 0, 0.048, 0.021, 0.256, steel)
    b.box(-0.059, 0.168, 0.222, 0.421, 0.26, 0.014, kind ? 0x343a39 : bone)
    b.gloss(() => {
      b.round(-0.057, 0.17, 0.238, 0.332, 0.183, 0.014, black)
      b.box(-0.053, 0.177, 0.247, 0.306, 0.161, 0.005, 0x1f2526)
    })
    if (kind) b.box(0.124, 0.176, 0.266, 0.023, 0.234, 0.042, aluminium)
    b.box(0.211, 0.228, 0.231, 0.068, 0.036, 0.009, graphite)
    b.text(0.213, 0.227, 0.237, 0.06, 0.025, 0, '01:30', '#a7d6d8', null, { res: 68 })
    for (let j = 0; j < 2; j++) b.cyl(0.207, 0.083 + j * 0.065, 0.233, 0.047, 0.031, 0.047, steel, 0, HALF)
    for (let i = 0; i < 7; i++) b.box(0.283, 0.161, 0.089 - 0.028 * i, 0.003, 0.124, 0.015, steel)
  })
}
function cooler(b, x, z) {
  b.at(x, 1.03, z, 0, () => {
    b.round(0, 0.491, 0, 0.553, 0.971, 0.561, plaster)
    b.box(0, 0.523, 0.279, 0.551, 0.929, 0.033, white)
    b.box(0, 0.536, 0.305, 0.484, 0.831, 0.044, 0x596060)
    for (let s of [-1, 1]) b.box(s * 0.248, 0.54, 0.357, 0.021, 0.842, 0.133, porcelain)
    for (let j = 0; j < 4; j++) {
      const y = 0.141 + j * 0.207
      b.box(0, y, 0.367, 0.488, 0.021, 0.121, aluminium)
      for (let k = 0; k < 5; k++) {
        const xx = (k - 2) * 0.091,
          col = [0xc86953, 0x768f49, 0x5f8695, 0xe6d7ac][(k * 13 + 3 * j) % 4]
        b.cyl(xx, y + 0.081, 0.369, 0.075, 0.142, 0.075, col)
        b.cyl(xx, y + 0.154, 0.369, 0.074, 0.011, 0.074, aluminium)
        b.cyl(xx, y + 0.101, 0.369, 0.076, 0.027, 0.076, white)
      }
    }
    for (let s of [-1, 1]) b.box(0, 0.539 + s * 0.427, 0.369, 0.537, 0.026, 0.148, white)
    b.box(-0.208, 0.052, 0.292, 0.056, 0.03, 0.025, black)
    b.lit(0.112, 0.056, 0.293, 0.045, 0.019, 0.018, 0xb8f67b)
  })
}
function warmLight(b, x, z) {
  b.at(x, 1.034, z, 0, () => {
    b.cyl(0, 0.012, 0, 0.173, 0.023, 0.173, white)
    b.cyl(0, 0.56, 0, 0.039, 1.12, 0.039, porcelain)
    b.round(0, 1.101, 0.142, 0.493, 0.048, 0.379, white)
    b.lit(0, 1.081, 0.141, 0.433, 0.021, 0.358, glowWarm)
    b.cyl(0, 0.281, 0.029, 0.053, 0.035, 0.053, dark, 0, HALF)
    b.sign(
      0,
      0.631,
      -0.118,
      1.907,
      2.044,
      0,
      (g, w, h) => {
        const a = g.createRadialGradient(w * 0.5, h * 0.265, 0.1, w * 0.5, h * 0.265, w * 0.4)
        a.addColorStop(0, '#fff9e89d')
        a.addColorStop(0.4, '#fff5de49')
        a.addColorStop(1, '#fff0c500')
        g.fillStyle = a
        g.fillRect(0, 0, w, h)
      },
      { key: 'lunch-warmer', res: 172 },
    )
  })
}
function pass(b, width) {
  const n = 5
  b.box(0, 0.475, 0.279, width, 0.94, 0.679, plinth)
  for (let j = 0; j < n; j++) {
    const x = ((j + 0.5 - n * 0.5) * width) / n
    b.box(x, 0.524, 0.632, width / n - 0.018, 0.812, 0.067, maple)
    for (let k = -1; k <= 1; k++) {
      b.box(x + k * 0.412, 0.534, 0.673, 0.404, 0.746, 0.048, white)
      for (let m = -5; m <= 5; m++)
        b.box(x + k * 0.412 + m * 0.038, 0.54, 0.7, 0.009, 0.733, 0.01, 0xd3d4d1)
    }
    b.box(x, 0.964, 0.676, width / n - 0.052, 0.029, 0.093, steel)
  }
  b.box(0, 0.993, 0.34, width + 0.012, 0.062, 0.794, maple)
  b.box(0, 1.022, 0.348, width + 0.027, 0.021, 0.793, steel)
  b.box(0, 2.976, 0.422, width + 0.176, 0.675, 1.053, ash)
  b.box(0, 2.973, 0.949, width + 0.165, 0.567, 0.061, plaster)
  b.box(0, 2.628, 0.546, width + 0.151, 0.017, 0.024, graphite)
  for (let j = 0; j < 8; j++) b.cyl((j - 3.5) * 0.845, 2.602, 0.542, 0.033, 0.079, 0.033, black, 0, 0.286)
  for (let j = 0; j < 159; j++) b.box((j - 79) * 0.041, 2.971, 0.984, 0.021, 0.507, 0.012, 0xd6d4cb)
  for (let i of [-1, 1]) {
    b.lit(0, 2.977 + 0.274 * i, 0.987, width + 0.165, 0.04, 0.029, 0xfffdef)
    for (let j of [-1, 0, 1]) {
      const x = i * 2.032 + j * 0.456
      for (let k = 0; k < 4; k++) {
        const d = [0.348, 0.284, 0.202, 0.128][k]
        b.cyl(x, 2.988, 1.002 + k * 0.014, d, 0.027, d, [white, 0xc9c8be, steel, 0x444848][k], 0, HALF)
      }
    }
  }
  cooler(b, -2.866, 0.252)
  cooler(b, 2.893, 0.266)
  microwave(b, -2.243, 0.328)
  microwave(b, -1.563, 0.327)
  microwave(b, -0.299, 0.319, 1)
  microwave(b, 1.101, 0.342, 1)
  warmLight(b, 0.389, 0.157)
  warmLight(b, 1.801, 0.157)
  b.round(-0.931, 1.181, 0.31, 0.457, 0.296, 0.349, white)
  b.round(-0.931, 1.33, 0.31, 0.458, 0.057, 0.348, aluminium)
  b.round(-0.931, 1.361, 0.31, 0.213, 0.041, 0.072, graphite)
  b.box(-0.931, 1.188, 0.488, 0.091, 0.031, 0.016, steel)
  b.round(2.298, 1.064, 0.217, 0.317, 0.054, 0.246, graphite)
  b.box(2.298, 1.183, 0.231, 0.261, 0.171, 0.062, black, 0, -0.36)
  b.lit(2.297, 1.19, 0.265, 0.218, 0.133, 0.011, 0x344245, 0, -0.36)
  meal(b, 0.423, 1.034, 0.479, 0, 69)
  meal(b, 1.809, 1.034, 0.463, 0.027, 926)
}
function counter(b, S) {
  const x = -36.656,
    z = 38.461
  b.at(x, 0, z, 0, () => {
    const w = 6.359
    b.box(0.733, 1.948, -0.901, 8.104, 3.922, 1.767, 0xbebfbd)
    for (let i = 0; i < 9; i++) b.box(-2.826 + i * 0.898, 1.831, 0.011, 0.889, 3.684, 0.03, 0xd4d4cf)
    b.box(0.754, 3.611, 0.133, 8.107, 0.684, 0.591, plaster)
    for (let i of [-1, 1]) b.box(i * 3.245, 1.941, 0.316, 0.115, 3.906, 1.151, plaster)
    pass(b, w)
    b.round(4.52, 1.144, 0.243, 1.086, 2.273, 0.85, 0xf0ede8)
    b.box(4.516, 0.69, 0.656, 1.047, 0.052, 0.036, dark)
    b.box(4.571, 1.44, 0.669, 0.02, 1.411, 0.029, steel)
    b.box(4.088, 1.884, 0.669, 0.104, 0.045, 0.044, graphite)
    b.round(3.742, 0.531, 0.303, 0.303, 1.06, 0.39, white)
    b.cyl(3.742, 0.812, 0.51, 0.108, 0.039, 0.108, graphite, 0, HALF)
    b.box(0, 3.618, 1.165, 6.619, 0.048, 1.463, white)
    for (let i = -5; i <= 5; i++) {
      b.box(i * 0.647, 3.629, 1.166, 0.024, 0.037, 1.543, steel)
      b.rod(i * 0.647, 3.62, 1.706, i * 0.647, 3.941, 1.706, 0.009, aluminium)
    }
    b.box(0, 3.635, 1.947, 6.653, 0.032, 0.042, steel)
  })
  S.wall(x + 0.733, z - 0.902, 8.105, 1.793, 3.94)
  S.add(x, z + 0.362, 6.594, 0.789, 1.176)
  S.add(x + 4.341, z + 0.332, 1.51, 0.727, 2.286)
  // The side aisle remains open all the way around the pantry.
  b.at(-35.918, 0, 36.65, PI, () => {
    b.box(0, 0.483, 0.338, 7.891, 0.961, 0.676, ash)
    b.box(0, 0.957, 0.339, 7.894, 0.051, 0.711, steel)
    for (let i = -5; i <= 5; i++) {
      b.box(0.709 * i, 0.494, 0.692, 0.689, 0.803, 0.071, plaster)
      b.box(0.709 * i, 0.826, 0.741, 0.311, 0.028, 0.046, aluminium)
    }
    for (let j = 0; j < 3; j++) {
      b.box(0, 1.542 + j * 0.459, 0.143, 7.697, 0.067, 0.351, ash)
      for (let i = 0; i < 5; i++) b.box(-3.618 + i * 1.812, 1.801, 0.048, 0.044, 1.43, 0.057, steel)
      for (let k = -6; k <= 6; k++) {
        if ((k * j + 4) % 5 === 0) continue
        b.round(
          k * 0.576,
          1.716 + j * 0.456,
          0.158,
          0.456,
          0.274,
          0.262,
          (k + j) % 3 === 0 ? 0xc2b49b : 0xf2eee4,
        )
        b.box(k * 0.576, 1.851 + j * 0.455, 0.16, 0.463, 0.038, 0.288, plaster)
        b.box(k * 0.576, 1.728 + j * 0.456, 0.292, 0.144, 0.057, 0.012, white)
      }
    }
    for (let i of [-1, 1]) {
      b.lit(0, 2.897 + 0.087 * i, 0.139, 7.744, 0.032, 0.072, glowWhite)
      for (let j = 0; j < 6; j++) b.cyl(i * 2.89, 0.996 + j * 0.025, 0.318, 0.269, 0.044, 0.269, white)
    }
  })
  S.add(-35.918, 36.309, 7.922, 0.758, 1.041)
}
function ceiling(b) {
  b.box(-36.215, 4.08, 37.48, 14.914, 0.243, 16.105, plaster)
  for (let j = 0; j < 6; j++) {
    const x = -42.487 + 2.566 * j
    b.lit(x, 3.893, 37.48, 0.067, 0.027, 15.838, 0xfffaf4)
    b.box(x - 0.095, 3.915, 37.48, 0.094, 0.09, 15.885, white)
    for (let i = 1; i < 14; i++) b.box(x + i * 0.173, 3.959, 37.47, 0.019, 0.016, 15.78, 0xeeeeed)
  }
  for (let j = 0; j < 5; j++) {
    const z = 30.046 + j * 3.681
    b.box(-36.286, 3.899, z, 14.53, 0.092, 0.086, white)
    wallLights(b, -36.245, 3.856, z + 0.113, 13.482, 6)
  }
}
export function dining(W) {
  const b = new Batch(W.scene, '3号楼 · 员工餐厅'),
    S = W.space
  floor(b, -36.189, 37.485, 14.953, 16.139, 'cement', 0.009, 4.687)
  ceiling(b)
  windowTables(b, S)
  banquette(b, S, -43.497, 38.051, HALF, 7)
  banquette(b, S, -28.957, 38.856, -HALF, 4)
  for (let i of [-1, 1]) {
    const xx = i > 0 ? -28.947 : -43.428
    b.box(xx, 1.909, 32.156, 0.181, 3.844, 5.27, 0xe5e2de)
    b.box(xx, 0.402, 32.156, 0.209, 0.796, 5.27, ash)
    b.box(xx, 0.402, 44.975, 0.209, 0.804, 1.161, ash)
    if (i > 0) b.box(xx, 1.934, 42.783, 0.18, 3.871, 1.929, 0xe5e2de)
    b.box(xx, 1.91, 44.387, 0.181, 3.843, 2.127, 0xe5e2de)
    b.lit(xx - i * 0.178, 3.706, 37.521, 0.035, 0.064, 15.904, 0xfff3d3)
  }
  b.box(-43.543, 1.948, 37.523, 0.167, 3.92, 16.078, 0xedecea)
  counter(b, S)
  b.at(-33.113, 0, 39.624, 0.153, () => {
    b.box(0, 1.369, 0, 1.176, 1.353, 0.081, steel)
    b.sign(
      0,
      1.373,
      0.047,
      1.12,
      1.312,
      0,
      (g, W, H) => {
        paint('#f9f9ef')(g, W, H)
        txt(g, '今日菜单', W * 0.5, H * 0.114, H * 0.087, '#284842')
        const dishes = [
          '香菇滑鸡  /  清炒时蔬',
          '红烧豆腐  /  土豆牛肉',
          '番茄炒蛋  /  凉拌黄瓜',
          '菌菇汤  /  时令水果',
        ]
        for (let i = 0; i < 4; i++)
          txt(g, dishes[i], W * 0.487, H * (0.308 + i * 0.138), H * 0.054, '#415456', 'center', cn, 400)
        txt(g, '11:30  –  13:30', W * 0.524, H * 0.913, H * 0.05, '#ba5936')
      },
      { res: 298, alpha: false, basic: false },
    )
    for (let i of [-1, 1]) {
      b.rod(0.536 * i, 0.047, 0, 0.536 * i, 0.759, 0, 0.022, steel)
      b.rod(0.536 * i, 0.066, -0.296, 0.536 * i, 0.066, 0.296, 0.024, aluminium)
    }
  })
  S.add(-33.113, 39.624, 1.087, 0.838, 2.042)
  pot(b, -42.671, 0.012, 30.617, 1.738, plaster, 792)
  S.add(-42.671, 30.617, 0.618, 0.623, 1.518)
  b.finish()
}
