import { stool } from './stool-shell.js'
import { railSet } from './sample-room.js'
import { curtainRail } from './curtain.js'
import { curtainZ, fittingRails, topY } from './pleats.js'
import { registerSurface } from './footing.js'
import { Batch, PI, V } from './kit.js'
import { FLOOR } from './data.js'
import {
  white,
  bone,
  plaster,
  porcelain,
  steel,
  aluminium,
  black,
  dark,
  graphite,
  glass,
  glazing,
  glowWhite,
  surface,
  solid,
  strip,
} from './materials.js'
import { signage, partition, cup, deskIsland, cabinet, bottle } from './interior.js'
import { indoorTree, pot } from './foliage.js'

const HALF = PI / 2
function rug(b, x, z, w, d, col = 0xffdf67) {
  registerSurface(b, x, FLOOR + 0.011, z, w, d)
  b.plane(x, FLOOR + 0.011, z, w, d, 0, -HALF, surface('woven', w / 3.021, d / 3.021, col))
}
function productDesk(b, S, x, z, n, k) {
  const w = n * 1.631
  deskIsland(b, S, x, FLOOR, z, 0, n, 1.631, true, k)
  b.at(x, FLOOR, z, 0, () => {
    for (let i of [-1, 1]) {
      b.box(i * (w * 0.5 - 0.202), 0.36, 0, 0.092, 0.716, 1.456, 0xb99c79, 0, 0, -i * 0.299)
      b.box(i * (w * 0.5 - 0.149), 0.354, 0, 0.037, 0.708, 1.444, 0xe1e1db, 0, 0, -i * 0.299)
      b.box(i * (w * 0.5 - 0.055), 0.663, 0, 0.107, 0.071, 1.538, 0xe8d5b3)
      b.box(w * 0.192 * i, 1.676, 0.031, w * 0.354, 0.028, 0.039, aluminium)
      b.lit(w * 0.192 * i, 1.658, 0.029, w * 0.341, 0.008, 0.03, 0xe8e5dc)
    }
    b.box(0, 1.213, -0.017, 0.019, 0.984, 0.045, aluminium)
    b.box(0, 1.696, 0, w * 0.877, 0.024, 0.061, 0xa7a7a0)
    for (const edge of [-1, 1]) {
      b.box(edge * w * 0.328, 1.213, -0.018, 0.017, 0.978, 0.029, 0x9f9d94)
      b.box(edge * w * 0.328, 0.753, -0.018, 0.071, 0.021, 0.079, aluminium)
    }
  })
}
function treeIsland(b, S, W) {
  const x = 19.445,
    z = -1.405,
    Y = FLOOR
  rug(b, x, z - 0.231, 3.998, 7.716, 0xd2b862)
  b.at(x, Y, z, 0, () => {
    b.mx.scale(V(0.933, 1, 1))
    b.shade(0, 0, 4.259, 6.989, 0.023)
    b.shade(0, 0, 3.386, 4.232, 0.024)
    b.box(0, 0.528, 0, 1.726, 1.039, 1.849, 0x9ea09c)
    b.box(0, 1.044, 0, 1.756, 0.033, 1.882, 0xb8b9b4)
    b.box(0, 1.067, 0, 1.537, 0.041, 1.625, 0x51483d)
    for (let j = 0; j < 76; j++) {
      const p = Math.sin(j * 173.371) * 0.72,
        q = Math.sin(j * 169.561 + 0.21) * 0.753
      b.put(
        'pole',
        p,
        1.095,
        q,
        0.077 + 0.034 * Math.sin(5.1 * j),
        0.017,
        0.057,
        [0x706055, 0x87786b, 0x544334, 0xa08f77][j % 4],
        j,
      )
    }
    for (let i of [-1, 1]) {
      b.box(0, 0.25, i * 1.262, 1.756, 0.407, 0.562, 0xb5b5aa)
      b.round(0, 0.512, i * 1.29, 1.47, 0.238, 0.686, 0xc7c7bd)
      b.round(0, 0.376, i * 1.594, 1.41, 0.38, 0.081, 0xcacbc2)
      b.round(0, 0.678, i * 0.921, 1.772, 0.442, 0.213, 0xd7d8d2)
      b.box(i * 1.146, 0.823, 0, 0.555, 0.043, 3.536, porcelain)
      for (let j of [-1, 1]) {
        if (j === 1) {
          // Each wheeled stool slides under a fixed sample drawer.
          // The seating surface clears its underside throughout the pull.
          b.box(i * 1.146, 0.656, 1.527, 0.512, 0.284, 0.411, white)
          b.box(i * 1.146, 0.513, 1.522, 0.506, 0.008, 0.416, 0xb1b1a8)
          b.box(i * 1.146, 0.785, 1.735, 0.496, 0.006, 0.007, 0xa6a59e)
          b.box(i * 1.146, 0.66, 1.743, 0.104, 0.009, 0.019, 0x91918a)
          continue
        }
        b.box(i * 1.146, 0.45, j * 1.527, 0.492, 0.703, 0.405, white)
        b.box(i * 1.146, 0.105, j * 1.527, 0.52, 0.061, 0.439, 0xa69d8f)
        b.box(i * 1.146, 0.482, j * 1.733, 0.166, 0.019, 0.02, graphite)
        b.box(i * 1.146, 0.435, j * 1.734, 0.457, 0.009, 0.014, 0xb6b4aa)
        b.box(i * 1.146, 0.111, j * 1.748, 0.412, 0.026, 0.012, aluminium)
        b.shade(i * 1.146, j * 1.547, 0.921, 0.82, 0.027)
        for (let k of [-1, 1])
          for (let q of [-1, 1]) {
            const xx = i * 1.146 + k * 0.207,
              zz = j * 1.529 + q * 0.152
            b.pole(xx, 0.078, zz, 0.021, 0.042, 0.022, steel)
            b.cyl(xx, 0.045, zz, 0.069, 0.034, 0.069, graphite, 0, 0, HALF)
          }
      }
    }
  })
  // Leave the wheel track and the seated visitor's shoes clear of the socket.
  b.box(x + 1.742, Y + 0.017, z + 1.924, 0.176, 0.009, 0.177, 0x8a7965)
  b.box(x + 1.742, Y + 0.023, z + 1.924, 0.114, 0.011, 0.116, 0xb5b09f)
  b.box(x + 1.742, Y + 0.031, z + 1.975, 0.054, 0.008, 0.013, steel)
  // Hinged project table between the two mobile cabinets.
  const leaf = new Batch(W.scene, '5号楼 · 设计与样衣 · 打样板')
  leaf.box(0, 0, 0.244, 1.728, 0.034, 0.521, 0xeff0e9)
  leaf.box(0, -0.012, 0.505, 1.79, 0.035, 0.007, 0xbdbdb0)
  leaf.box(0, 0.023, 0.235, 1.781, 0.003, 0.449, 0xd9dcd6)
  for (const x0 of [-0.729, 0.729]) {
    leaf.box(x0, -0.086, 0.327, 0.029, 0.172, 0.042, 0x7a7b78)
    leaf.pole(x0, -0.151, 0.326, 0.034, 0.051, 0.035, steel, 0, 0, HALF)
    leaf.rod(x0, -0.151, 0.319, x0, -0.026, 0.093, 0.01, steel)
  }
  for (let j of [-1, 1]) {
    leaf.box(0.662 * j, -0.045, 0.272, 0.03, 0.051, 0.381, aluminium)
    leaf.box(0.696 * j, -0.06, 0.356, 0.018, 0.026, 0.177, steel)
    b.cyl(x + j * 0.865, Y + 0.818, z + 1.636, 0.059, 0.144, 0.059, steel, 0, 0, HALF)
  }
  // Across the front of the bench the painted fascia sits flush with the
  // flanking drawers, while the hinged leaf remains free to rotate.
  for (const j of [-1, 1]) {
    b.box(x, Y + 0.368, z + j * 1.628, 1.414, 0.657, 0.092, 0xabb0aa)
    b.box(x, Y + 0.583, z + j * 1.681, 0.124, 0.014, 0.019, 0x858583)
    b.box(x, Y + 0.115, z + j * 1.618, 1.712, 0.043, 0.119, 0xb5b2a7)
    b.box(x, Y + 0.319, z + j * 0.944, 1.464, 0.177, 0.017, 0xadb2b1)
    b.box(x, Y + 1.083, z + j * 0.906, 1.791, 0.044, 0.16, 0xb8bdb7)
    b.box(x, Y + 1.119, z + j * 0.882, 1.774, 0.026, 0.128, 0xdde2dc)
    b.box(x + j * 0.829, Y + 0.345, z + 1.611, 0.042, 0.632, 0.097, 0x73726c)
  }
  W.patternTable = leaf.finish()
  W.patternTable.position.set(x, Y + 0.828, z + 1.661)
  W.patternTable.scale.x = 0.941
  W.patternTable.userData.noBake = true
  W.patternTable.traverse((mesh) => (mesh.castShadow = false))
  W.islandStools = [-1, 1].map((side) => stool(W.scene, side))
  indoorTree(b, x, Y + 1.054, z)
  S.add(x, z, 2.894, 3.592, 1.238, Y)
  S.add(x, z, 1.846, 1.819, 4.834, Y)
  S.add(x, z + 1.936, 1.91, 0.416, 0.861, Y)
}
function fitting(b, S) {
  const y = FLOOR
  rug(b, 15.247, -20.471, 11.78, 10.327, 0x5a7887)
  // Nearly frameless partitions leave a clear view of the hanging samples.
  const pane = glazing(0xc8d7d4, 0.134, 0.786)
  const a = 13.637,
    split = -15.253
  b.plane(a, y + 1.767, split, 8.492, 3.528, 0, 0, pane)
  for (let i = 0; i <= 5; i++) {
    const x = a + (i - 2.5) * 1.7022
    b.box(x, y + 1.769, split, 0.012, 3.538, 0.022, 0xb2b8b9)
    for (const h of [0.073, 3.432]) b.box(x, y + h, split, 0.131, 0.08, 0.075, aluminium)
  }
  b.box(a, y + 0.044, split, 8.509, 0.081, 0.067, steel)
  b.box(a, y + 3.508, split, 8.509, 0.095, 0.081, aluminium)
  S.wall(a, split, 8.563, 0.052, 3.548, y, { glass: true })
  partition(b, S, 21.357, y, -20.565, 10.679, 3.546, HALF, 6, glass, steel)
  strip(b, S, 15.096, y, -25.571, 11.985, 0.181, 3.639, 0xd1cbc0)
  // Four practical booths for the split entrance. The spacing follows
  // the on-screen row, scaled to fit a standing adult and a camera.
  const join = 0xe3d8ca,
    edge = 0xc7b7a4,
    face = 0xf2eee4,
    z = -23.257
  const pitch = fittingRails[1] - fittingRails[0]
  const post = pitch - 1.148
  b.box(15.404, y + (topY + 0.011 + 3.516) * 0.5, z, 4 * pitch + post, 3.516 - (topY + 0.011), 0.164, join)
  for (let j = 0; j <= 4; j++) {
    const x = fittingRails[0] + (j - 0.5) * pitch
    strip(b, S, x, y, z, post, 0.165, topY + 0.018, join)
    strip(b, S, x, y, z - 1.092, 0.093, 2.24, 3.438, 0xd9cfc5)
    for (const s of [-1, 1]) {
      const px = x + (s * post) / 2
      b.box(px - s * 0.022, y + topY * 0.5, z + 0.091, 0.028, topY, 0.023, face)
      b.box(px - s * 0.004, y + topY * 0.5, z - 0.055, 0.016, topY, 0.123, edge)
      b.box(px - s * 0.014, y + topY * 0.5, z - 0.133, 0.021, topY, 0.022, edge)
    }
    b.box(x, y + 0.038, z + 0.082, post, 0.072, 0.041, edge)
    b.box(x, y + 2.85, z + 0.083, 0.005, 1.311, 0.006, edge)
  }
  // Lit signs, warm soffits, bench, hook and a recessed rail. The LED
  // label sits proud of the wall with a thin shadow under its bezel.
  for (const x of fittingRails) {
    rug(b, x, -24.297, pitch - 0.096, 2.176, 0xe6b05d)
    const label = topY + 0.325
    b.box(x, y + label - 0.026, z + 0.108, 0.922, 0.237, 0.051, edge)
    b.box(x, y + label, z + 0.133, 0.932, 0.238, 0.079, aluminium)
    b.lit(x, y + label, z + 0.181, 0.916, 0.217, 0.027, 0xfff6de)
    b.text(x, y + label, z + 0.203, 0.895, 0.192, 0, 'fitting room', '#688990', '#fffcf1', {
      size: 0.57,
      res: 308,
    })
    b.box(x, y + topY + 0.069, z + 0.091, 1.117, 0.074, 0.014, 0xdfcdb6)
    b.box(x, y + topY + 0.011, z, 0.969, 0.031, 0.178, 0xc4b19c)
    b.box(x, y + topY + 0.077, z - 1.187, pitch - 0.071, 0.077, 2.005, 0xdfd6ca)
    b.cyl(x + 0.394, y + topY + 0.031, z - 1.206, 0.091, 0.037, 0.091, steel)
    b.lit(x + 0.394, y + topY + 0.011, z - 1.206, 0.078, 0.013, 0.078, glowWhite)
    b.rod(x - 0.631, y + topY + 0.021, curtainZ, x + 0.631, y + topY + 0.021, curtainZ, 0.016, aluminium)
    if (x !== fittingRails[0]) {
      b.box(x, y + 0.324, -25.14, pitch - 0.095, 0.064, 0.398, 0xb79976)
      b.box(x, y + 0.154, -25.2, pitch - 0.129, 0.29, 0.254, 0x9d9487)
      S.add(x, -25.137, pitch - 0.091, 0.404, 0.366, y)
    }
    b.box(x - 0.381, y + 1.598, -25.441, 0.166, 0.033, 0.098, aluminium)
    b.cyl(x - 0.381, y + 1.631, -25.404, 0.015, 0.081, 0.015, steel)
  }
  for (const side of [-1, 1]) {
    const x = 15.404 + side * (2 * pitch + post / 2 + 1.037)
    strip(b, S, x, y, z, 2.078, 0.16, 3.516, join)
    for (let j = -4; j <= 4; j++) b.box(x + j * 0.217, y + 1.758, z + 0.082, 0.009, 3.513, 0.016, edge)
    const rackX = 15.404 + side * 4.352
    railSet(b, rackX, -21.004, y, HALF, 15)
    S.add(rackX, -21.004, 0.788, 3.014, 1.992, y)
  }
  b.box(15.197, y + 3.706, -20.446, 12.146, 0.388, 10.522, white)
  b.lit(15.185, y + 3.502, -19.347, 9.115, 0.032, 6.156, glowWhite)
  signage(b, 21.416, y + 1.431, -15.972, HALF, '5', '样衣间', 'FITTING ROOM', 0.863, '#596164')
  strip(b, S, 25.81, y, -20.919, 7.472, 9.725, 3.18, plaster)
  b.at(25.819, y, -16.006, 0, () => {
    cabinet(b, 0, 0, 6.889, 0.939, 0, bone, 0.686, 12)
    for (let j = 0; j < 9; j++) {
      b.box(0.743 * (j - 4), 1.981, -0.359, 0.739, 1.888, 0.142, white)
      b.box(0.743 * (j - 4) + 0.272, 1.721, -0.277, 0.016, 0.316, 0.039, aluminium)
    }
  })
  S.add(25.82, -16.01, 6.89, 0.692, 1.054, y)
}
function deskLight(b, x, z, side) {
  b.at(x, 0, z, 0, () => {
    // Diagonal suspended strips sit just below the ventilation return.
    b.at(
      0,
      9.255,
      0,
      0,
      () => {
        b.box(0, 0, 0, 5.793, 0.36, 5.927, porcelain)
        for (let k = -3; k <= 3; k++) {
          b.box(0, -0.182, k * 0.612, 5.728, 0.006, 0.006, 0xe7e6df)
          for (const d of [-1, 1]) b.pole(d * 2.723, -0.189, k * 0.612, 0.027, 0.009, 0.027, 0x737976)
        }
        for (let j of [-1, 1]) {
          b.box(0, -0.204, j * 2.247, 4.953, 0.053, 0.203, white)
          for (let f of [-1, 0, 1]) b.box(0, -0.241, j * 2.247 + f * 0.058, 3.31, 0.021, 0.024, 0x333632)
          b.box(0, -0.258, j * 2.247, 1.797, 0.033, 0.012, 0x4a4a49)
        }
      },
      1,
      0,
      side * 0.399,
    )
    // Black service conduits follow the pitched lining before turning
    // down to the hanging rail. Fine steel wires carry the other end.
    const first = side * 1.051,
      elbow = side * 1.623,
      end = side * 3.028
    const rise = 8.196
    b.rod(first, 9.526, -0.22, first, 8.708, -0.22, 0.025, graphite)
    b.rod(first, 8.708, -0.22, elbow, rise, -0.22, 0.023, graphite)
    b.rod(elbow, rise, -0.22, end, rise, -0.22, 0.021, graphite)
    for (const k of [first, elbow, end]) {
      const at = k === first ? 8.708 : rise
      b.put('ball', k, at, -0.22, 0.055, 0.055, 0.055, 0x272724)
    }
    b.rod(end, rise, -0.22, end, 10.18, -0.22, 0.005, 0x8a8c86)
    b.rod(-side * 0.308, 7.838, 0, -side * 0.308, 8.934, 0, 0.006, 0x989b95)
    b.rod(side * 4.789, 11.441, 0, side * 4.789, 12.011, 0, 0.007, 0xa6aaa5)
    b.at(
      side * 2.318,
      9.725,
      0,
      0,
      () => {
        b.box(0, 0, 0, 6.741, 0.121, 0.117, dark)
        b.lit(0, -0.048, 0, 6.21, 0.105, 0.143, 0xfffefa)
        for (const d of [-1, 1]) {
          b.box(3.155 * d, -0.017, 0, 0.438, 0.127, 0.127, 0x242624)
          b.box(3.02 * d, -0.041, 0.077, 0.014, 0.11, 0.013, 0x505050)
          b.box(3.151 * d, 0.08, 0, 0.099, 0.06, 0.058, 0x737272)
        }
      },
      1,
      0,
      side * 0.655,
    )
  })
}
function teaIsland(b, S) {
  const x = 19.464,
    z = -6.411
  b.at(x, FLOOR, z, 0, () => {
    b.mx.scale(V(1.246, 1.073, 1))
    b.shade(0, 0, 5.044, 4.682, 0.037)
    b.box(0, 3.561, 0, 4.353, 0.081, 4.195, 0x878983)
    b.box(0, 3.511, 0, 4.283, 0.035, 4.131, steel)
    b.box(0, 3.447, 0, 4.075, 0.096, 4.064, 0xb1b3ad)
    b.box(0, 3.463, 0, 3.863, 0.115, 3.961, 0xd0d0c7)
    b.box(0, 3.543, 0, 3.959, 0.049, 4.021, 0xe4e7e3)
    b.box(0, 3.411, 0, 3.759, 0.048, 3.892, white)
    b.lit(0, 3.374, 0, 3.555, 0.028, 3.755, glowWhite)
    for (const i of [-1, 1]) {
      b.box(i * 1.69, 2.967, 0, 0.161, 0.802, 3.438, porcelain)
      b.box(0, 2.994, i * 1.689, 3.536, 0.754, 0.16, 0xc9ceca)
      b.lit(0, 3.429, i * 1.917, 3.145, 0.038, 0.017, glowWhite)
      b.box(0, 2.59, i * 1.694, 3.567, 0.082, 0.275, 0xbac2bf)
      b.box(0, 2.657, i * 1.788, 3.451, 0.588, 0.039, 0xc6cfc9)
      for (let j of [-1, 1]) {
        b.box(1.603 * i, 1.33, 1.585 * j, 0.183, 2.681, 0.188, 0xdadfdd)
        b.box(1.461 * i, 1.332, 1.591 * j, 0.051, 2.677, 0.167, aluminium)
        b.box(1.579 * i, 1.332, 1.403 * j, 0.161, 2.673, 0.042, steel)
        b.pole(1.639 * i, 3.247, 1.781 * j, 0.061, 0.251, 0.061, graphite)
      }
      b.box(0, 0.545, i * 1.352, 3.419, 1.087, 0.683, 0xe8ebe7)
      b.box(0, 1.084, i * 1.365, 3.453, 0.078, 0.768, white)
      b.box(0, 0.076, i * 1.702, 3.374, 0.087, 0.032, 0xaab2ad)
      b.lit(0, 0.149, i * 1.702, 3.365, 0.02, 0.024, 0xffecbf)
      b.box(i * 1.398, 0.529, -0.056, 0.587, 1.055, 2.043, white)
      b.box(i * 1.407, 1.063, -0.053, 0.657, 0.053, 2.123, bone)
    }
    for (const s of [-1, 1]) {
      for (let n = 0; n < 3; n++) b.box((n - 1) * 0.996, 0.556, s * 1.706, 0.011, 0.986, 0.014, 0xb5bebb)
      b.box(0, 1.128, s * 1.617, 3.447, 0.064, 0.061, 0xced5d4)
    }
    b.round(0.963, 1.422, 0.961, 0.378, 0.587, 0.356, graphite)
    b.box(0.966, 1.508, 1.137, 0.346, 0.124, 0.027, black)
    b.box(0.966, 1.372, 1.163, 0.129, 0.131, 0.047, steel)
    b.box(0.96, 1.175, 1.214, 0.345, 0.049, 0.241, black)
    cup(b, 0.955, 1.197, 1.206, porcelain)
    b.box(-0.935, 1.386, 1.096, 0.485, 0.553, 0.323, 0xb3bbb5)
    b.box(-0.935, 1.434, 1.265, 0.418, 0.332, 0.032, dark)
    for (let k = 0; k < 4; k++) {
      bottle(b, -0.532 + k * 0.114, 1.123, 1.251, [0x697351, 0x633925, 0x9f653d, 0x69837b][k], true, 0.244)
      cup(b, 0.984 - 0.137 * k, 1.123, -1.257, bone)
    }
    b.round(-0.784, 1.341, -1.277, 0.311, 0.423, 0.307, 0x383734)
    b.box(-0.784, 1.47, -1.44, 0.275, 0.096, 0.016, 0x171b1c)
    b.pole(-0.783, 1.315, -1.451, 0.043, 0.153, 0.044, steel)
    b.box(-0.78, 1.148, -1.555, 0.335, 0.046, 0.203, graphite)
    cup(b, -0.783, 1.171, -1.553, bone)
    b.pole(-1.038, 1.33, -1.339, 0.136, 0.412, 0.136, 0x9fa7a4)
    b.pole(-1.038, 1.538, -1.339, 0.128, 0.043, 0.128, 0x2f3231)
    b.pole(0.136, 1.302, -1.326, 0.054, 0.36, 0.054, aluminium)
    b.rod(0.136, 1.477, -1.326, 0.136, 1.446, -1.111, 0.023, steel)
  })
  S.add(x, z, 4.148, 3.541, 3.132, FLOOR)
}
export function productFloor(W) {
  const b = new Batch(W.scene, '5号楼 · 设计与样衣'),
    S = W.space
  // Keep the white flooring between the yellow work mats separate from
  // the structure. The west stair opening remains completely unobstructed.
  const vinyl = solid(plaster, {
    roughness: 0.439,
    metalness: 0.018,
    envMapIntensity: 0.345,
    userData: { surface: 'vinyl' },
  })
  for (const [x0, x1, z0, z1] of [
    [13.487, 29.912, -15.18, 9.204],
    [9.069, 13.487, -15.18, -2.692],
    [9.069, 10.628, -2.692, 4.538],
    [9.069, 13.487, 4.538, 9.204],
  ])
    b.plane((x0 + x1) * 0.5, FLOOR + 0.006, (z0 + z1) * 0.5, x1 - x0, z1 - z0, 0, -HALF, vinyl)
  treeIsland(b, S, W)
  // The first bay frames the view down the long white aisles.
  for (const side of [-1, 1]) {
    const x = 19.477 + 1.825 * side
    b.box(x, 6.277, 5.006, 0.264, 3.545, 0.235, 0xd6d8d2)
    b.box(x - side * 0.133, 6.242, 5.059, 0.028, 3.48, 0.076, aluminium)
    b.box(x, 4.547, 5.009, 0.274, 0.087, 0.244, 0x9a9b96)
    b.box(x, 7.974, 5.012, 0.282, 0.107, 0.251, 0xbabbb4)
    S.wall(x, 5.006, 0.265, 0.247, 3.53, FLOOR)
  }
  b.box(19.477, 8.256, 5.006, 3.944, 0.623, 0.239, 0xd8dad5)
  b.box(19.477, 7.946, 5.005, 3.963, 0.021, 0.251, aluminium)
  // Ribbed gable linings at the two ends of the sample room. The narrow
  // daylight slot runs between them, just above the black supply ducts.
  for (const z of [4.931, -15.201]) {
    const height = 4.231
    for (let j = -34; j <= 34; j++) {
      const dx = j * 0.263,
        h = height - 0.422 * Math.abs(dx)
      const y = 8.296 + h * 0.5
      b.box(19.498 + dx, y, z, 0.261, h, 0.106, j % 5 === 2 ? 0xedece6 : 0xf2f2ee)
      b.box(19.622 + dx, y, z, 0.018, h, 0.143, white)
    }
    b.box(19.497, 8.313, z, 18.241, 0.196, 0.363, 0xcecfc9)
    b.box(19.497, 8.211, z, 18.216, 0.044, 0.355, white)
    for (const side of [-1, 1]) {
      const a = Math.atan(0.422)
      b.box(19.498 + side * 4.472, 10.646, z, 9.74, 0.172, 0.252, 0xf4f4ef, 0, 0, -side * a)
      b.box(19.498 + side * 4.472, 10.697, z, 9.753, 0.104, 0.314, white, 0, 0, -side * a)
    }
  }
  // Yellow strips continue under the separate rows. The west strip stops
  // short of the stair opening and the turn behind the guardrail.
  rug(b, 26.057, -6.031, 6.591, 18.042, 0xd6bd5a)
  rug(b, 26.062, 6.199, 6.589, 5.064, 0xd6bd5a)
  rug(b, 13.007, -8.892, 6.588, 12.349, 0xd6bd5a)
  rug(b, 14.952, 0.138, 2.698, 5.709, 0xd6bd5a)
  productDesk(b, S, 26.62, -12.49, 3, 2)
  productDesk(b, S, 26.611, -7.954, 3, 6)
  productDesk(b, S, 26.612, -3.294, 3, 1)
  productDesk(b, S, 26.538, 1.065, 3, 5)
  productDesk(b, S, 25.767, 6.348, 4, 1)
  productDesk(b, S, 12.262, -12.391, 3, 4)
  productDesk(b, S, 12.407, -8.368, 3, 1)
  // Narrow return by the stair, clear of the top landing.
  productDesk(b, S, 14.606, -3.388, 1, 8)
  fitting(b, S)
  W.curtains = curtainRail(W.scene)
  productDesk(b, S, 14.655, 1.113, 1, 5)
  // Pier covers, the cable trough and two recessed blind motors on each bay.
  for (const s of [-1, 1]) {
    const x = 19.496 + s * 10.093
    b.box(x, 8.075, -5.374, 0.585, 0.434, 20.71, 0xe3e1db)
    b.box(x - s * 0.27, 7.843, -5.375, 0.085, 0.045, 20.706, 0xabaeaa)
    b.box(x - s * 0.1, 7.878, -5.366, 0.078, 0.091, 20.704, 0xd8d6cf)
    for (const z of [-14.881, -6.43, 1.885]) {
      const w = z < -10 ? 1.961 : 0.818
      b.box(x, 6.236, z, 0.387, 3.467, w, 0xd5d4cf)
      b.box(x - s * 0.169, 6.243, z, 0.131, 3.468, w + 0.165, 0xe5e1dc)
      b.box(x - s * 0.182, 4.574, z, 0.152, 0.148, w + 0.228, 0xafb1ab)
      b.box(x, 7.936, z, 0.819, 0.394, w + 0.306, 0xe2e2dc)
      for (const side of [-1, 1]) {
        b.box(x - s * 0.224, 6.285, z + side * (w * 0.5 + 0.091), 0.023, 3.164, 0.022, 0xa2a29c)
        b.box(x - s * 0.122, 7.753, z + side * (w * 0.5 + 0.192), 0.168, 0.184, 0.194, 0xc2c2ba)
      }
      S.wall(x - s * 0.034, z, 0.423, w + 0.165, 3.47, FLOOR)
    }
  }
  teaIsland(b, S)
  for (let i = 0; i < 5; i++) {
    const z = 3.123 - i * 5.93
    if (i < 4) for (let j of [-1, 1]) deskLight(b, 19.51 + j * 7.225, z, -j)
  }
  pot(b, 17.719, FLOOR, 7.597, 1.41, white, 222)
  S.add(17.719, 7.597, 0.689, 0.693, 1.475, FLOOR)
  b.finish()
}
