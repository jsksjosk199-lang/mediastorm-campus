import { walkingBlock } from './footing.js'
import { guests } from './call.js'
import { mainLantern, ties, eastBay, highReturn } from './base-skylight.js'
import { Batch, PI, txt, en, cn, paint } from './kit.js'
import { FLOOR } from './data.js'
import {
  white,
  plaster,
  concrete,
  aluminium,
  porcelain,
  graphite,
  black,
  dark,
  oak,
  steel,
  glowWarm,
  glowWhite,
  glass,
  windowGlass,
  southGlass,
  glazing,
  floor,
  withGlass,
  guardrail,
  windowWall,
  illuminated,
  wallLights,
  blockFloor,
} from './materials.js'
import { staircase, liftCabin, portal, gable, surgicalLight, meetingScreen } from './building-kit.js'
import { shellWindows, monitorRoof, ribbed, cladGable, upperDeck } from './structure.js'
import {
  stool,
  swivel,
  partition,
  structure,
  deskIsland,
  vent,
  table,
  bottle,
  notebook,
  cup,
  couch,
  cabinet,
  extinguisher,
  signage,
  doorPanel,
} from './interior.js'
import { displayVehicle } from './cars.js'
import { gear, soundStage, displayCase, cart } from './gear.js'
import { slide } from './slides.js'
const HALF = PI / 2
function envelope(W) {
  const S = W.space,
    b = new Batch(W.scene, '6号楼 · 主体结构')
  const roof = new Batch(W.scene, '6号楼 · 侧高窗')
  walkingBlock(b, -20.5, -0.129, -2, 23, 0.248, 48, concrete)
  shellWindows(b, -31.954, -2, 47.971, -HALF, 8, 0, 8.244, 0x636965)
  S.wall(-31.865, -2, 0.4, 48, 8.215, 0, { glass: true })
  shellWindows(b, -9.063, -8.855, 34.27, HALF, 6, 0, 8.244, 0x616969)
  shellWindows(b, -9.063, 19.458, 5.085, HALF, 1, 0, 8.244, 0x616969)
  S.wall(-9.157, -8.855, 0.384, 34.27, 8.249, 0, { glass: true })
  S.wall(-9.157, 19.458, 0.384, 5.085, 8.249, 0, { glass: true })
  windowWall(b, -9.084, 4.576, 12.589, 8.703, 3.418, HALF, 6, graphite, windowGlass, 0.649)
  ribbed(b, -9.066, 12.602, 8.674, 0.464, HALF, 0x929699, 4.232)
  b.box(-9.063, 8.087, 12.583, 0.21, 0.418, 8.713, steel)
  S.wall(-9.141, 12.6, 0.274, 8.701, 4.159, 4.234, { glass: true })
  portal(W, b, 8.684, -1)
  // The side facing Building 3 is glazed all the way to the ridge.
  const face = southGlass,
    zFront = 21.961
  windowWall(b, -20.5, 0.088, zFront, 22.917, 8.103, 0, 16, 0x3e4f53, face, 0.536, 0.072, 0.149)
  for (let h of [0.151, 2.948, 4.056, 4.611, 6.735, 7.962]) {
    b.box(-20.5, h, zFront + 0.049, 22.97, 0.068, 0.125, 0x38484a)
    b.box(-20.5, h, zFront - 0.052, 22.95, 0.084, 0.081, aluminium)
  }
  b.box(-20.5, 0.101, zFront, 22.968, 0.202, 0.314, 0x535b5b)
  b.box(-20.5, 4.31, zFront - 0.066, 22.882, 0.535, 0.131, 0x505f61)
  b.box(-20.5, 4.322, zFront - 0.158, 22.901, 0.511, 0.069, white)
  for (let i = 0; i <= 16; i += 4) {
    const X = -31.947 + i * 1.431
    b.box(X, 4.016, zFront + 0.046, 0.122, 8.033, 0.136, 0x415052)
    b.box(X, 4.042, zFront - 0.095, 0.168, 8.083, 0.126, white)
  }
  gable(roof, -20.5, zFront, 8.177, 23.023, 2.611, 0, 0x415052, face)
  S.wall(-20.5, zFront, 23.037, 0.399, 10.941, 0, { glass: true })
  ribbed(b, -20.491, -25.968, 23.072, 8.24, PI, 0x8b9090)
  cladGable(roof, -20.501, -25.968, 23.062, 8.205, 2.598, PI, 0x8b9090)
  // Acoustic panels below the north ridge. Their peaks follow the gable.
  for (let side of [-1, 1]) {
    const n = 14
    for (let j = 0; j < n; j++) {
      const offset = (j + 0.5) * 0.807
      const h = 10.737 - (offset + 0.404) * 0.225 - 4.49
      b.box(-20.5 + side * offset, 4.49 + h * 0.5, -25.736, 0.805, h, 0.068, side < 0 ? 0x858792 : 0x90949b)
    }
  }
  S.wall(-20.493, -25.968, 23.037, 0.399, 10.941)
  monitorRoof(
    roof,
    -20.5,
    -2,
    23.481,
    48.136,
    8.194,
    2.653,
    mainLantern.slot,
    mainLantern.length,
    mainLantern.aperture,
    0,
    0x888987,
    mainLantern,
  )
  // Light strip fitted below the ridge.
  roof.box(-20.519, 9.389, -4.947, 1.586, 0.19, 27.019, white)
  roof.lit(-20.519, 9.279, -4.947, 1.549, 0.031, 26.979, 0xfffffe)
  ties(roof)
  upperDeck(
    b,
    S,
    [-31.944, -9.055, -25.9, 21.929],
    [
      [-24.74, -16.75, -15.13, 5.83],
      [-23.363, -13.124, 9.286, 15.914],
      [-30.021, -27.699, 18.431, 20.707],
    ],
    white,
    0.247,
  )
  blockFloor(b, S, -20.745, -4.823, 7.996, 1.882)
  for (let z of [-14.209, -8.351, -2.072, 4.011, 9.824, 16.485]) {
    for (const x of [z === -2.072 ? -25.218 : -24.968, -16.517]) {
      if (x === -16.517 && (z === 9.824 || z === 4.011)) continue
      b.box(x, 2.131, z, 0.414, 4.262, 0.436, white)
      S.wall(x, z, 0.413, 0.433, 4.265)
      b.box(x, 0.077, z, 0.417, 0.149, 0.441, concrete)
    }
  }
  b.finish()
  const r = roof.finish()
  W.roofs.push(r)
}
function platform(b, S) {
  const cx = -17.55,
    cz = 12.6
  for (let i = 0; i < 3; i++) {
    const w = 7.386 - i * 0.722,
      d = 8.726 - i * 0.716,
      y = 0.122 * (i + 1)
    // A low, stepped oak display podium softened at all four corners.
    b.at(cx, y - 0.055, cz, 0, () => {
      const r = 0.76
      b.box(0, -0.024, 0, w - 0.051, 0.089, d - r * 2 - 0.041, 0x9f764b)
      b.box(0, -0.024, 0, w - 2 * r - 0.041, 0.089, d - 0.049, 0xa98656)
      for (let j of [-1, 1]) {
        b.lit(j * (w * 0.5 - 0.022), -0.023, 0, 0.022, 0.023, d - 2 * r, 0xffda97)
        b.lit(0, -0.023, j * (d * 0.5 - 0.022), w - 2 * r, 0.023, 0.022, 0xffda97)
        for (let k of [-1, 1]) {
          b.cyl(j * (w * 0.5 - r), -0.023, k * (d * 0.5 - r), r * 2 - 0.061, 0.092, r * 2 - 0.061, 0xb88d54)
          b.put(
            'cyl',
            j * (w * 0.5 - r),
            -0.024,
            k * (d * 0.5 - r),
            r * 2 - 0.035,
            0.019,
            r * 2 - 0.035,
            0xffda97,
            0,
            0,
            0,
            true,
          )
          b.cyl(j * (w * 0.5 - r), 0.034, k * (d * 0.5 - r), r * 2, 0.042, r * 2, oak)
        }
      }
      b.box(0, 0.033, 0, w, 0.042, d - r * 2, oak)
      b.box(0, 0.032, 0, w - 2 * r, 0.042, d, oak)
      for (let k = -4; k <= 4; k++) b.box(k * 0.52, 0.055, 0, 0.004, 0.002, d - 0.378, 0x9f825d)
    })
    S.step(cx, cz, w - 0.14, d - 0.041, y)
    S.step(cx, cz, w, d - 1.37, y)
  }
  staircase(b, S, -15.984, 12.592, -23.363, 12.592, 3.416, {
    n: 23,
    h: FLOOR - 0.366,
    y0: 0.366,
    lit: true,
    color: 0xd0a879,
    solidBack: true,
  })
  b.box(-20.901, 0.741, 12.592, 4.1, 1.446, 3.435, plaster)
  b.box(-22.655, 1.58, 12.592, 1.213, 3.132, 3.436, plaster)
  b.shade(-22.276, 12.596, 4.522, 5.622, 0.024)
  for (let side of [-1, 1]) {
    const z = 12.592 + side * 1.739
    b.box(-20.768, 0.648, z, 4.992, 1.27, 0.044, plaster)
  }
  for (let z of [9.289, 15.91]) guardrail(b, S, -18.229, FLOOR, z, 10.227)
  guardrail(b, S, -13.11, FLOOR, 12.595, 6.597, HALF)
  for (let z of [10.086, 15.082]) guardrail(b, S, -23.363, FLOOR, z, 1.554, HALF)
  for (let z of [9.31, 15.871]) b.box(-18.239, 4.191, z, 10.22, 0.204, 0.186, white)
}
function atrium(W) {
  const b = new Batch(W.scene, '6号楼 · 共享中庭'),
    S = W.space
  floor(b, -20.686, -5.48, 8.57, 18.256, 'planks', 0.011, 4.312)
  floor(b, -28.376, -5.397, 6.789, 18.331, 'carpet', 0.012, 3.561)
  structure(b, -28.372, 0, -5.234, 6.81, 18.654, 2, 4)
  // The booth floor cantilevers into the atrium beside the curved chute.
  blockFloor(b, S, -23.205, -13.648, 3.071, 2.972, FLOOR, 0.249)
  for (let z of [-15.126, 5.83]) {
    if (z < 0) guardrail(b, S, -19.225, FLOOR, z, 4.937)
    else guardrail(b, S, -22.173, FLOOR, z, 5.134)
    b.box(-20.742, 4.321, z, 7.973, 0.203, 0.164, aluminium)
    b.box(-20.742, 4.357, z, 7.999, 0.025, 0.172, dark)
  }
  blockFloor(b, S, -18.174, 4.68, 2.852, 2.31, FLOOR, 0.247)
  guardrail(b, S, -19.601, FLOOR, 4.68, 2.303, HALF)
  guardrail(b, S, -19.259, FLOOR, 3.523, 0.686)
  guardrail(b, S, -17.25, FLOOR, 3.523, 0.995)
  // The white hood over the slide entry is visible through both galleries.
  b.at(-18.177, FLOOR, 4.685, 0, () => {
    b.box(0, 2.924, 0, 2.965, 0.831, 2.494, porcelain)
    b.box(0, 2.504, 0, 2.962, 0.046, 2.491, graphite)
    b.lit(0, 2.47, 0, 2.668, 0.039, 2.154, 0xfbffff)
    vent(b, 0, 2.997, 1.243, 2.061, 0.167)
    for (let i of [-1, 1]) {
      b.box(-1.421, 1.236, i * 1.151, 0.038, 2.477, 0.034, graphite)
      b.box(1.422, 1.236, i * 1.151, 0.038, 2.477, 0.034, graphite)
    }
    withGlass(b, -1.421, 1.764, 0, 2.293, 1.367, HALF, glass)
    withGlass(b, -1.081, 1.764, -1.151, 0.681, 1.367, 0, glass)
    withGlass(b, 0.925, 1.764, -1.151, 0.981, 1.367, 0, glass)
    b.box(-0.736, 1.23, -1.151, 0.025, 2.475, 0.028, steel)
    b.box(0.435, 1.23, -1.151, 0.025, 2.475, 0.028, steel)
  })
  // Cantilevered return beside the short ride. Keep the centre open
  // between the lip at the top and the track below.
  const sill = -17.205
  b.box(sill, 4.235, 2.438, 1.026, 0.286, 2.206, 0xcfd1cd)
  b.box(sill, 4.369, 2.439, 1.037, 0.053, 2.215, 0x2f3332)
  b.box(sill, 4.119, 2.431, 1.061, 0.057, 2.197, 0xc5c7c5)
  for (const x of [-17.707, -16.729]) {
    b.box(x, 3.965, 2.442, 0.064, 0.255, 2.212, 0xc3c6c8)
    b.box(x, 3.841, 2.446, 0.082, 0.044, 2.193, 0xf1f3f4)
  }
  for (let j = 0; j < 3; j++) {
    const z = 1.395 + j * 1.027
    b.box(sill, 3.933, z, 1.026, 0.209, 0.078, 0xced1d0)
    b.box(sill, 3.839, z, 1.035, 0.035, 0.106, 0xf5f7f5)
  }
  for (let i = 0; i < 6; i++) b.box(-17.574 + i * 0.151, 4.069, 2.447, 0.023, 0.047, 2.129, 0xe4e7e2)
  b.box(-17.209, 3.763, 3.521, 1.071, 0.121, 0.117, 0x2c312e)
  // Pale return under the office. A cased vent replaces the exposed duct.
  b.at(-24.599, 4.196, -0.891, 0, () => {
    b.box(0, -0.14, 0, 0.303, 0.328, 3.787, 0xdfe1db)
    b.box(0.154, -0.086, 0, 0.014, 0.051, 3.791, 0x353d3b)
    b.box(0.002, -0.339, 0, 0.337, 0.071, 3.784, 0xd3d5d4)
    b.box(-0.804, -0.329, -0.011, 1.39, 0.083, 3.731, 0xd9dad8)
    for (let j = 0; j < 5; j++) b.box(-0.844 - j * 0.051, -0.373, -0.169, 0.029, 0.016, 2.611, 0x858c8c)
    for (let j = -1; j <= 1; j++) b.cyl(-0.393, -0.374, j * 1.364, 0.135, 0.031, 0.135, 0xc2c7c7)
  })
  for (let y of [4.267, 4.376]) {
    b.box(-18.179, y, 3.522, 2.866, 0.083, 0.115, y > 4.3 ? graphite : aluminium)
    b.box(-19.596, y, 4.67, 0.113, 0.083, 2.336, y > 4.3 ? dark : aluminium)
  }
  for (let z of [-5.743, -3.907]) {
    guardrail(b, S, -20.742, FLOOR, z, 7.934, 0, 0.911)
    b.box(-20.742, 4.371, z, 7.991, 0.025, 0.133, 0xb6b9b9)
    b.box(-20.742, 4.173, z, 7.974, 0.182, 0.155, 0xa3a9a7)
  }
  for (let x of [-24.751, -16.744]) {
    const side = x < -20
    const sections = side
      ? [
          [-10.794, -5.764],
          [-3.887, -2.563],
          [1.105, 5.822],
        ]
      : [eastBay.railing, [-3.901, 3.523]]
    for (let [start, end] of sections) {
      guardrail(b, S, x, FLOOR, (start + end) * 0.5, end - start, HALF)
      b.box(x, 4.325, (start + end) * 0.5, 0.079, 0.182, end - start, aluminium)
      b.box(x, 4.371, (start + end) * 0.5, 0.093, 0.028, end - start, dark)
    }
  }
  b.box(-23.228, 4.281, -12.151, 3.079, 0.184, 0.145, aluminium)
  b.box(-21.695, 4.281, -13.638, 0.097, 0.184, 3.096, aluminium)
  b.box(-23.228, 4.394, -12.144, 3.079, 0.034, 0.144, graphite)
  b.box(-21.689, 4.394, -13.638, 0.098, 0.034, 3.068, graphite)
  // A folded fascia surrounds the suspended bridge. The midspan skin
  // stays above both riders, with a flush access hatch at either end.
  const cover = glazing(0xd1dedc, 0.225, 0.589)
  for (const end of [-1, 1]) {
    const z = -4.825 + end * 0.944
    b.box(-20.75, 4.023, z, 7.988, 0.885, 0.239, 0xb9bcb9)
    b.box(-20.75, 4.148, z + end * 0.124, 7.991, 0.639, 0.03, 0xc9ccc9)
    withGlass(b, -20.75, 4.22, z + end * 0.153, 7.986, 0.754, 0, cover)
    b.metal(() => {
      b.box(-20.75, 3.752, z + end * 0.138, 7.991, 0.227, 0.052, 0xd4d4d0)
      b.box(-20.75, 3.599, z + end * 0.151, 7.991, 0.052, 0.053, 0x272a2a)
    })
    b.box(-20.75, 3.481, z + end * 0.029, 7.989, 0.154, 0.227, 0xd7d5d2)
    b.box(-20.75, 3.388, z + end * 0.098, 7.982, 0.024, 0.047, 0x5a5956)
    for (let j = 0; j <= 5; j++) {
      b.box(-24.72 + 1.588 * j, 4.107, z + end * 0.177, 0.007, 0.974, 0.007, 0x848985)
      b.pole(-24.29 + 1.417 * j, 3.406, z - end * 0.061, 0.065, 0.019, 0.065, white)
    }
  }
  for (let j = 0; j < 4; j++) {
    const x = -23.698 + 1.97 * j
    b.box(x, 3.493, -4.825, 1.965, 0.187, 1.841, 0xcdcfcc)
    for (const d of [-1, 1]) {
      b.box(x, 3.382, -4.82 + 0.556 * d, 1.228, 0.038, 0.115, 0xabafaf)
      for (const k of [-1, 0, 1])
        b.box(x, 3.358, -4.82 + 0.556 * d + k * 0.031, 1.186, 0.014, 0.015, 0xc6cacb)
    }
  }
  for (const z of [-4.229, -5.426]) wallLights(b, -20.692, 3.375, z, 7.98, 6)
  b.cyl(-20.964, 3.365, -3.813, 0.187, 0.108, 0.189, white)
  b.put('ball', -20.964, 3.309, -3.813, 0.115, 0.125, 0.115, 0x252a2b)
  b.box(-20.964, 3.826, -3.674, 0.217, 0.097, 0.031, plaster)
  b.lit(-20.964, 3.826, -3.649, 0.155, 0.056, 0.009, glowWhite)
  for (const [x, z] of [
    [-25.218, -2.071],
    [-24.98, -8.351],
    [-16.529, -8.351],
  ]) {
    for (const s of [-1, 1]) {
      b.box(x + s * 0.202, 2.133, z, 0.047, 4.134, 0.466, 0xeaeae7)
      b.box(x + s * 0.226, 2.084, z + 0.106, 0.008, 4.093, 0.007, 0xb7babb)
    }
    b.box(x, 1.686, z + 0.226, 0.088, 0.119, 0.013, 0x858e90)
    b.box(x, 1.693, z + 0.235, 0.084, 0.109, 0.008, white)
  }
  // Roller shades break the daylight above the north desk run. The last
  // pane in each bay stays open, preserving a view down the side passage.
  const scrim = glazing(0xf3f5f5, 0.561, 0.313)
  W.glass.push((hour) => {
    scrim.emissive.setHex([0xe5f0f7, 0xffba7a, 0x5d75a4][hour]).multiplyScalar([1.661, 0.832, 0.139][hour])
  })
  for (let j = 2; j <= 4; j++) {
    const mid = -2 + (j - 3.5) * (47.971 / 8)
    b.at(-31.596, 0, mid, -HALF, () => {
      b.box(0, 3.813, 0, 5.649, 0.159, 0.18, 0xe6e4df)
      b.box(0, 3.711, 0, 5.474, 0.076, 0.177, aluminium)
      for (let k = 0; k < 4; k++) {
        const dx = (k - 1.5) * 1.374,
          h = k === 3 ? 0.625 : 1.749 + 0.619 * Math.sin(j * 4.21 + k) + 0.48
        withGlass(b, dx, 3.671 - h / 2, -0.079, 1.342, h, 0, scrim)
        b.box(dx, 3.671 - h, -0.08, 1.347, 0.026, 0.041, 0xb9bcb8)
        b.box(dx - 0.686, 2.082, -0.023, 0.038, 3.361, 0.033, 0xd6d8d6)
      }
      b.box(-1.337, 3.559, -0.136, 2.399, 0.274, 0.391, porcelain)
      for (let k = -2; k <= 2; k++) b.box(-1.337, 3.565 + k * 0.031, -0.335, 2.354, 0.014, 0.019, 0x646763)
    })
  }
  // Suspended strip lights and short service drops run across the desk bays.
  for (let i = 0; i < 4; i++) {
    const z = 1.677 - i * 4.67
    for (const x of [-26.574, -29.731]) {
      b.box(x, 3.989, z, 2.749, 0.057, 0.081, 0xb9bebb)
      b.lit(x, 3.957, z, 2.699, 0.013, 0.051, 0xfeffff)
      for (const edge of [-1, 1]) b.pole(x + 1.004 * edge, 4.091, z, 0.009, 0.161, 0.009, steel)
    }
    const x = -25.344
    b.box(x, 4.027, z - 0.528, 0.553, 0.104, 0.416, porcelain)
    b.box(x + 0.276, 4.01, z - 0.528, 0.011, 0.065, 0.375, 0x747b7c)
    for (let k = 0; k < 6; k++) b.box(x + 0.284, 4.01, z - 0.671 + k * 0.055, 0.004, 0.062, 0.01, white)
    b.cyl(-28.33, 3.981, z - 0.577, 0.157, 0.046, 0.157, white)
    b.cyl(-28.33, 3.952, z - 0.577, 0.089, 0.011, 0.089, 0x7e8783)
  }
  slide(b, W, 0)
  slide(b, W, 1)
  for (let i = 0; i < 3; i++) deskIsland(b, S, -28.675, 0, -10.48 + i * 5.37, 0, 3, 1.62, true, i * 6)
  extinguisher(b, -24.971, 4.178, 2.806)
  extinguisher(b, -16.053, -6.887, 1.038)
  // Flat packs and the folded returns of two corrugated cartons by
  // the stage entrance, leaving the path between the doors untouched.
  for (let i = 0; i < 3; i++) {
    const x = -16.985 + [-0.04, 0.034, -0.055][i],
      z = -10.384 + [0.038, -0.038, 0.028][i]
    const h = [0.302, 0.187, 0.13][i],
      y = [0.019, 0.323, 0.513][i]
    const w = [0.48, 0.526, 0.37][i],
      d = [0.59, 0.62, 0.458][i]
    b.at(x, y, z, [0.042, -0.048, 0.113][i], () => {
      b.box(0, h * 0.5, 0, w, h, d, [0xb89772, 0xe3ded1, 0xc2a381][i])
      b.box(0.024, h + 0.002, 0, 0.057, 0.005, d, 0xdfcfb2)
      b.box(0.024, h * 0.838, d * 0.5 + 0.003, 0.057, h * 0.327, 0.007, 0xd8c6a7)
      b.box(-0.078, h * 0.5, d * 0.5 + 0.004, 0.119, 0.071, 0.009, 0xecece8)
      for (let k = 0; k < 3; k++)
        b.box(
          -0.082,
          h * 0.51 + 0.013 * (k - 1),
          d * 0.5 + 0.009,
          0.078 - k * 0.014,
          0.004,
          0.004,
          0x777570,
        )
    })
  }
  S.add(-17.004, -10.377, 0.635, 0.729, 0.698)
  b.shade(-17.021, -10.362, 1.023, 1.129, 0.031)
  // Kitchenette at the north end of the open room.
  cabinet(b, -27.826, -14.121, 5.767, 0.857, 0, 0xa4a399, 0.733, 10)
  b.box(-27.806, 1.822, -14.491, 5.824, 2.316, 0.098, 0x898d8c)
  for (let i = 0; i < 11; i++) b.box(-30.666 + i * 0.571, 2.363, -14.287, 0.036, 0.638, 0.408, 0x9d9d95)
  for (let i of [0, 1]) b.box(-27.809, 2.026 + i * 0.669, -14.279, 5.778, 0.037, 0.43, oak)
  b.lit(-27.787, 1.991, -14.175, 5.639, 0.027, 0.032, glowWarm)
  for (let i = 0; i < 8; i++)
    bottle(b, -29.616 + i * 0.338, 0.864, -14.05, [0x5a382b, 0x94805d, 0x537077][i % 3], true, 0.29)
  S.add(-27.833, -14.18, 5.807, 0.823, 2.786)
  // The café table visible from the bridge.
  table(b, -27.695, -13.156, 2.999, 0.699, 0.912, 0, porcelain, white)
  for (let i of [-1, 0, 1]) stool(b, -27.696 + i * 0.806, -12.56, PI)
  b.finish()
}
function lobby(W) {
  const b = new Batch(W.scene, '6号楼 · 发布展厅'),
    S = W.space
  floor(b, -20.53, 12.856, 22.633, 18.38, 'tile', 0.009, 5.038, 0, 0xe0ddd8)
  floor(b, -8.081, 12.57, 2.135, 5.843, 'tile', 0.009, 5.038)
  platform(b, S)
  displayVehicle(W, false, -16.943, 5.932, 1.327)
  for (let i = -2; i <= 2; i++) S.add(-16.943 + 0.648 * i, 5.932 + 0.161 * i, 1.403, 1.728, 1.128)
  // The prints sit flush against the wall. Fill the slit behind the bases
  // so that the walking camera can never slip inside the relief.
  for (const p of guests) S.add(p.x, 3.984, 0.858, 0.738, p.tall + 0.094)
  // Double portrait wall behind the display car.
  b.box(-12.808, 2.139, 3.527, 7.528, 4.278, 0.167, 0xd4d4d0)
  S.wall(-12.808, 3.527, 7.533, 0.168, 4.267)
  illuminated(b, -12.166, 3.016, 3.647, 2.566, 1.171, 0, 'base')
  // A shallow brass wall label beneath the original lobby lettering.
  b.at(-12.166, 1.245, 3.632, 0, () => {
    b.at(
      0,
      0,
      0,
      0,
      () => {
        b.round(0, 0, 0, 1.117, 0.281, 0.029, 0xa39985)
        b.box(0, 0, 0.015, 1.103, 0.268, 0.01, 0x353d3c)
        b.sign(
          0,
          0,
          0.021,
          1.08,
          0.25,
          0,
          (g, w, h) => {
            paint('#303839')(g, w, h)
            txt(g, '创作者手记', w * 0.046, h * 0.365, h * 0.283, '#fff9eb', 'left')
            txt(g, 'FRAMES  /  01–02', w * 0.047, h * 0.756, h * 0.142, '#c2b8a3', 'left', en)
            g.fillStyle = '#d8c18c'
            g.fillRect(0.469 * w, 0.194 * h, w * 0.002, h * 0.612)
            txt(g, 'Tim   ·   李四维', w * 0.531, h * 0.37, h * 0.218, '#e8e4d7', 'left', cn, 600)
            txt(g, '公开作品与摄影练习', w * 0.531, h * 0.746, h * 0.152, '#d8c18c', 'left', cn, 500)
          },
          { res: 640 },
        )
        for (const side of [-1, 1])
          for (const j of [-1, 1]) b.ball(side * 0.524, j * 0.096, 0.021, 0.006, 0.006, 0.003, aluminium)
      },
      0.757,
    )
  })
  b.lit(-13.103, 4.02, 3.757, 6.833, 0.035, 0.378, glowWhite)
  b.box(-12.881, 3.968, 6.087, 7.641, 0.227, 4.842, white)
  b.lit(-12.881, 3.837, 6.087, 7.585, 0.041, 4.812, 0xfafaf9)
  for (let j of [-1, 1]) b.box(-12.849 + 1.459 * j, 3.803, 6.088, 0.036, 0.037, 4.81, steel)
  for (let i of [-1, 1]) wallLights(b, -11.096, 4.235, 12.617 + 2.284 * i, 3.841, 4)
  for (let j = 0; j < 4; j++) wallLights(b, -19.61, 4.207, 16.517 + j * 1.561, 14.52, 9)
  for (let j = 0; j < 3; j++) wallLights(b, -27.622, 4.214, 6.429 + j * 3.351, 7.471, 4)
  // An open concourse to the central room and a glass partition by the stairs.
  partition(b, S, -28.409, 0, 3.631, 6.654, 4.217, 0, 4, glass)
  b.box(-24.856, 2.109, 3.632, 0.309, 4.218, 0.324, white)
  b.at(-10.173, 0, 17.859, -HALF, () =>
    b.at(11.616, 0, -8.749, 0, () => {
      b.box(-11.616, 1.386, 8.749, 0.074, 2.761, 0.075, aluminium)
      b.round(-11.622, 1.345, 8.749, 0.723, 0.856, 0.071, 0x3c4245, 0, -0.148)
      b.sign(
        -11.622,
        1.356,
        8.798,
        0.674,
        0.782,
        0,
        (g, w, h) => {
          paint('#282f31')(g, w, h)
          txt(g, 'CALL SHEET', w * 0.085, h * 0.124, h * 0.072, '#fcf4de', 'left', en)
          txt(g, '开机通告', w * 0.083, h * 0.277, h * 0.104, '#f2f1ec', 'left')
          const list = ['主楼  ·  日外', '发布厅  ·  日内', '三号楼  ·  傍晚']
          for (let i = 0; i < 3; i++) {
            txt(g, '0' + (i + 1), w * 0.083, h * (0.46 + i * 0.119), h * 0.049, '#e9a664', 'left')
            txt(g, list[i], w * 0.212, h * (0.46 + i * 0.119), h * 0.052, '#eeefed', 'left', cn, 400)
          }
          txt(g, 'STORM  BASE', w * 0.079, h * 0.92, h * 0.04, '#9eafb1', 'left')
        },
        { rx: -0.148, res: 240, alpha: false },
      )
      b.box(-11.615, 0.034, 8.757, 0.584, 0.067, 0.424, dark)
    }),
  )
  S.add(-10.173, 17.859, 0.403, 0.648, 1.793)
  liftCabin(b, S, -28.86, 19.565, PI, 'light')
  b.box(-28.831, 4.47, 20.859, 5.74, 8.871, 0.248, plaster)
  S.wall(-28.831, 20.854, 5.713, 0.278, 8.92)
  for (let i of [-1, 1]) {
    b.box(-28.86 + i * 2.074, 4.452, 19.991, 1.701, 8.94, 3.014, white)
    S.wall(-28.86 + i * 2.074, 19.991, 1.701, 3.014, 8.97)
    for (let y of [0, FLOOR]) doorPanel(b, -28.826 + i * 2.039, 18.471, y, PI, 0.853, plaster)
  }
  for (let y of [0, FLOOR])
    signage(
      b,
      -27.039,
      1.536 + y,
      18.371,
      PI,
      '6',
      y ? '创意办公' : '主楼展厅',
      y ? 'CREATIVE' : 'LOBBY',
      1.239,
    )
  cart(b, -29.061, 6.106, 0.33, false)
  S.add(-29.061, 6.106, 1.563, 0.881, 1.443)
  b.at(-31.386, 0, 9.683, HALF, () => couch(b, 0, 0, 0, 3, 0xe0e1dc, false))
  S.add(-31.386, 9.683, 0.947, 3.113, 0.741)
  b.box(-29.884, 0.196, 9.682, 0.652, 0.393, 1.322, oak)
  S.add(-29.884, 9.682, 0.652, 1.322, 0.394)
  cup(b, -29.953, 0.399, 9.322, 0xd7e2db)
  notebook(b, -29.721, 0.399, 9.798, 0.205)
  extinguisher(b, -9.617, 9.288, -1.014)
  b.finish()
}
// The first small meeting space overlooks the curved chute. Glass meets
// glass on the corner. The white return conceals the desks in the background.
function slidePod(b, S, x, z, W) {
  const w = 3.608,
    d = 3.914,
    h = 2.493,
    Y = FLOOR,
    X = w / 2,
    Z = d / 2
  const pane = glazing(0xb1c0c7, 0.227, 0.864)
  const frame = 0x1c2024,
    rubber = 0x37393b
  b.at(x, Y, z, 0, () => {
    // Transom glazing and the shallow cantilever over the curved slide.
    const brow = 0.897
    b.box(0, 3.273, brow / 2, w + 0.091, 1.053, d + 0.094 + brow, 0x979aa5)
    b.box(0, 2.727, brow / 2, w + 0.083, 0.053, d + 0.088 + brow, frame)
    b.box(0, 2.697, Z + brow / 2, w + 0.041, 0.018, brow + 0.033, 0x6c7176)
    b.box(0, 2.615, 0, w + 0.025, 0.19, d + 0.021, 0x33404a)
    for (const k of [-1, 1]) b.box(k * X, 2.612, Z + 0.02, 0.035, 0.208, 0.052, frame)
    b.box(0, 2.514, 0, w + 0.088, 0.058, d + 0.088, frame)
    b.box(0, 2.479, 0, w - 0.059, 0.017, d - 0.056, white)
    b.lit(0, 2.466, 0, 0.034, 0.011, d - 0.32, glowWhite)
    vent(b, X + 0.058, 3.412, 0.045, 2.764, 0.243, HALF)
    b.box(0, 0.012, 0, w + 0.017, 0.021, d + 0.018, 0xc8cacf)
    // Fitted white wall panels, with a narrow glazed strip by the railing.
    b.box(0.52, 1.264, -Z + 0.012, w - 1.017, h, 0.116, porcelain)
    for (const u of [-0.783, 0.091, 1.065]) b.box(u, 1.266, -Z + 0.074, 0.004, 2.423, 0.003, 0xb3b6b8)
    b.box(0.5, 0.056, -Z + 0.079, w - 1.043, 0.071, 0.013, 0xd8dbdc)
    b.box(-X, 1.267, -0.271, 0.098, h - 0.011, 3.346, 0xe9ebe8)
    b.box(-X + 0.051, 1.16, 0.612, 0.01, 0.157, 0.129, 0xd2d4d6)
    b.box(-X + 0.06, 1.17, 0.603, 0.01, 0.112, 0.086, white)
    // The opening at the back is passable.
    withGlass(b, -X, 1.272, 1.673, 0.562, h - 0.012, HALF, pane)
    withGlass(b, 0, h / 2 + 0.019, Z, w - 0.025, h - 0.039, 0, pane)
    withGlass(b, X, h / 2 + 0.019, 0, d - 0.016, h - 0.039, HALF, pane)
    for (const y of [0.042, h - 0.012]) {
      b.box(0, y, Z, w + 0.027, 0.033, 0.041, frame)
      b.box(X, y, 0, 0.042, 0.033, d + 0.04, frame)
    }
    for (const q of [X, -X, 0.445, -0.478]) b.box(q, 1.254, Z, 0.009, h - 0.025, 0.012, steel)
    for (const q of [-Z, -0.862, 0.432]) b.box(X, 1.254, q, 0.009, h - 0.02, 0.008, steel)
    b.box(X, 1.249, -0.738, 0.052, h + 0.035, 0.112, porcelain)
    b.box(X, 1.249, -0.671, 0.056, h - 0.028, 0.019, frame)
    for (const q of [-X, -0.814]) b.box(q, 1.26, Z, 0.049, h, 0.05, frame)
    for (const y of [0.458, 2.052]) {
      b.box(-X + 0.034, y, Z + 0.022, 0.073, 0.087, 0.021, rubber)
      b.cyl(-X + 0.024, y, Z + 0.034, 0.018, 0.099, 0.018, steel)
    }
    b.box(-0.894, 1.072, Z + 0.024, 0.059, 0.142, 0.039, frame)
    for (const k of [-1, 1]) {
      b.rod(-0.891, 1.108, Z + 0.032 * k, -0.891, 1.108, Z + 0.084 * k, 0.012, black)
      b.rod(-0.891, 1.108, Z + 0.084 * k, -1.032, 1.108, Z + 0.084 * k, 0.012, black)
    }
    // Two-stage lift columns, slim worktop, controller and foot pads.
    b.at(-0.201, 0.025, 0.048, 0, () => {
      b.box(0, 0.732, 0, 1.714, 0.029, 0.742, 0xf9f8f5)
      b.box(0, 0.713, 0, 1.703, 0.009, 0.728, 0xd0d5d5)
      b.box(0, 0.664, 0, 1.299, 0.09, 0.083, porcelain)
      for (const k of [-1, 1]) {
        const a = k * 0.622
        b.box(a, 0.641, 0, 0.144, 0.082, 0.532, 0xe1e4e6)
        b.box(a, 0.246, 0, 0.093, 0.387, 0.132, 0xf6f7f7)
        b.box(a, 0.438, 0, 0.096, 0.009, 0.137, aluminium)
        b.box(a, 0.527, 0, 0.083, 0.172, 0.117, white)
        b.box(a, 0.039, 0, 0.093, 0.034, 0.668, porcelain)
        for (const q of [-1, 1]) b.pole(a, 0.012, 0.29 * q, 0.046, 0.021, 0.046, rubber)
        b.shade(a, 0, 0.344, 1.015, 0.003)
      }
      b.box(0.52, 0.679, 0.312, 0.157, 0.037, 0.084, rubber)
      b.lit(0.482, 0.676, 0.356, 0.042, 0.009, 0.003, 0x9de4f3)
    })
  })
  S.wall(x + 0.52, z - Z + 0.012, w - 1.017, 0.119, h, Y)
  S.wall(x - X, z, 0.104, d + 0.004, h, Y)
  S.wall(x + X, z, 0.048, d + 0.004, h, Y, { glass: true })
  S.wall(x, z + Z, w + 0.016, 0.043, h, Y, { glass: true })
  S.add(x - 0.201, z + 0.048, 1.706, 0.746, 0.781, Y)
  const leaf = new Batch(W.scene, '会议间 · 侧滑门')
  leaf.box(0, 1.25, 0, 1.014, 2.475, 0.063, 0xe8e9e7)
  leaf.box(-0.504, 1.253, 0, 0.012, 2.457, 0.071, aluminium)
  for (const s of [-1, 1]) leaf.box(-0.403, 1.085, s * 0.033, 0.024, 0.178, 0.008, steel)
  const panel = leaf.finish()
  let open = 0
  const gate = {
    x: x - X + 0.535,
    z: z - Z - 0.087,
    children: [panel],
    sync(px, pz, y, dt = 0.016, cut = false) {
      const target =
        y >= FLOOR - 0.32 && Math.abs(px - gate.x) < 1.124 && Math.abs(pz - gate.z) < 1.879 ? 1 : 0
      open = cut ? target : open + (target - open) * (1 - Math.exp(-dt * (target ? 9.862 : 4.257)))
      panel.position.set(gate.x + open * 1.004, Y, gate.z)
    },
  }
  gate.sync(0, 0, 0, 0.01, true)
  W.doors.push(gate)
}
function meetingPod(b, S, x, z, rot = 0) {
  const Y = FLOOR
  b.at(x, Y, z, rot, () => {
    b.box(0, 3.182, 0, 3.708, 1.333, 4.027, 0x92959b)
    b.box(0, 2.504, 0, 3.712, 0.063, 4.022, graphite)
    b.lit(0, 2.46, 0, 2.977, 0.032, 3.424, glowWhite)
    b.box(0, 1.276, -1.968, 3.617, 2.551, 0.123, white)
    vent(b, -1.857, 3.411, 0.083, 2.521, 0.177, -HALF)
    table(b, 0, -0.08, 1.854, 0.931, 0.742, 0)
    swivel(b, 0, -0.863)
    swivel(b, -0.31, 0.745, PI - 0.27)
    notebook(b, 0.387, 0.749, -0.229, 0.131)
    meetingScreen(b, 0, 1.463, -1.862, 0, 1.48, 1)
    for (let j of [-1, 1])
      windowWall(b, 1.793 * j, 0, 0, 3.937, 2.548, HALF, 2, dark, glass, 0, 0.032, 0.056)
    windowWall(b, -0.631, 0, 1.959, 2.322, 2.548, 0, 1, dark, glass, 0, 0.038, 0.054)
  })
  const p = rot ? -1 : 1
  S.wall(x, z - 1.935 * p, 3.67, 0.147, 2.541, Y)
  for (let j of [-1, 1]) S.wall(x + j * 1.797, z, 0.061, 3.957, 2.559, Y, { glass: true })
  S.wall(x - 0.608 * p, z + 1.955 * p, 2.301, 0.061, 2.54, Y, { glass: true })
  S.add(x, z, 1.821, 1.994, 1.046, Y)
}
function galleryPod(b, S, east = false) {
  // Compact meeting rooms face the strip of natural light.
  const side = east ? -1 : 1,
    X = east ? -16.661 : -25.637,
    Z = east ? eastBay.z : -0.794,
    Y = FLOOR,
    w = east ? eastBay.width : 2.079,
    d = east ? eastBay.depth : 3.667
  blockFloor(b, S, X + (east ? 0.589 : 0.958) * side, Z, east ? 1.015 : 0.292, d + 0.064, Y, 0.232)
  b.at(X, Y, Z, east ? PI : 0, () => {
    b.box(0, -0.164, 0, w + 0.138, 0.283, d + 0.147, 0xa2aaa9)
    b.box(0, -0.041, 0, w + 0.114, 0.031, d + 0.135, graphite)
    // Shadow gap, satin surround and perforated return below the glass room.
    for (const s of [-1, 1]) {
      b.box(0, -0.318, s * (d * 0.5 + 0.023), w + 0.148, 0.038, 0.156, 0xc2c2ba)
      b.box(0, -0.307, s * (d * 0.5 + 0.077), w + 0.152, 0.031, 0.016, 0x2d3335)
      b.box(s * (w * 0.5 + 0.041), -0.331, 0, 0.139, 0.053, d + 0.201, 0xc6c9c4)
      b.box(s * (w * 0.5 + 0.066), -0.291, 0, 0.023, 0.033, d + 0.184, 0x222625)
      b.box(s * (w * 0.5 - 0.418), -0.314, -0.044, 0.472, 0.037, d - 0.454, 0x979d9b)
      for (let j = 0; j < 6; j++) {
        const a = s * (w * 0.5 - 0.581 + j * 0.067)
        b.box(a, -0.339, -0.036, 0.029, 0.017, d - 0.542, 0xc1c6c3)
      }
      for (let j = 0; j < 5; j++)
        b.cyl(s * (w * 0.5 - 0.111), -0.34, -0.009 + (j - 2) * 0.724, 0.043, 0.029, 0.041, 0x828782)
    }
    for (const j of [-1, 0, 1]) {
      const p = d * 0.25 * j
      b.box(0, -0.322, p, w - 0.265, 0.05, 0.038, 0xd6d8d5)
      b.cyl(0.118, -0.35, p + 0.266, 0.105, 0.024, 0.105, plaster)
    }
    b.box(0, 0.009, 0, w, 0.024, d, 0xc3c8ca)
    if (east) {
      b.box(0, 3.258, 0, w + 0.171, 1.025, d + 0.164, 0x909399)
      b.box(0, 2.718, 0, w + 0.154, 0.055, d + 0.154, 0x1a2024)
      b.box(0, 2.568, 0, w + 0.054, 0.259, d + 0.045, 0x303a40)
      for (const s of [-1, 1])
        b.box((w * 0.5 - 0.017) * s, 2.572, -d * 0.5 - 0.024, 0.031, 0.258, 0.022, 0x1a2024)
    } else b.box(0, 3.114, 0, w + 0.171, 1.313, d + 0.164, 0xc3c6cb)
    b.box(0, 2.449, 0, w + 0.093, 0.053, d + 0.099, dark)
    b.lit(0.071, 2.405, 0.2, 1.536, 0.036, 1.73, 0xffffff)
    b.box(0, 2.433, 0, w - 0.026, 0.013, d - 0.036, 0xaaaead)
    if (east) vent(b, -0.039, 3.365, d * 0.5 + 0.088, 1.684, 0.163, 0)
    else vent(b, w * 0.5 + 0.084, 3.255, 0, 2.554, 0.209, HALF)
    // South-facing access on both, looking onto either the atrium or bridge.
    windowWall(b, 0, 0.012, -d * 0.5 * side, w, 2.438, 0, 1, dark, glass, 0, 0.031, 0.03)
    windowWall(
      b,
      0.518,
      0.012,
      d * 0.5 * side,
      1.14,
      2.442,
      0,
      1,
      dark,
      glazing(0x8a999d, 0.197, 0.617),
      0,
      0.041,
      0.033,
    )
    b.box(-0.065, 1.127, d * 0.5 * side, 0.029, 0.239, 0.067, black)
    b.box(-1.064, 1.213, d * 0.5 * side, 0.05, 2.433, 0.034, dark)
    for (let j of [-1, 1]) b.box(-0.062, 1.127 + j * 0.104, d * 0.5 * side, 0.042, 0.014, 0.086, steel)
    windowWall(b, w * 0.5, 0.012, 0, d, 2.438, HALF, 2, dark, glass, 0, 0.031, 0.034)
    b.box(-w * 0.5, 1.211, 0, 0.107, 2.451, d, porcelain)
    b.at(0.326, 0.025, -0.346 * side, HALF, () => {
      table(b, 0, 0, 1.528, 0.693, 0.779, 0, porcelain)
      notebook(b, 0.204, 0.814, 0.012, 0.072)
    })
    swivel(b, -0.428, -0.55 * side, -HALF)
  })
  S.wall(X + side * w * 0.5, Z, 0.057, d + 0.054, 2.485, Y, { glass: true })
  S.wall(X - side * w * 0.5, Z, 0.116, d + 0.03, 2.48, Y)
  S.wall(X, Z - d * 0.5, w + 0.035, 0.048, 2.48, Y, { glass: true })
  S.wall(X + side * 0.517, Z + d * 0.5, 1.165, 0.048, 2.48, Y, { glass: true })
  S.add(X - 0.038 * side, Z - 0.26, 1.42, 1.626, 1.132, Y)
}
function offices(W) {
  const b = new Batch(W.scene, '6号楼 · 创意工区'),
    S = W.space
  for (let [x, z, w, d] of [
    [-28.303, -5.107, 6.844, 40.962],
    [-12.973, -8.36, 7.427, 35.12],
    [-11.11, 12.558, 3.849, 6.707],
    [-20.515, 18.788, 22.482, 5.661],
    [-20.642, -20.552, 8.168, 10.781],
  ])
    floor(b, x, z, w, d, 'carpet', FLOOR + 0.009, 3.46, 0, 0xc8d4db)
  // Do not bridge the stair opening with the carpet.
  for (let [x, z] of [
    [-28.441, -21.376],
    [-29.329, -11.554],
    [-29.329, -5.704],
    [-29.453, 0.971],
    [-12.594, -19.688],
    [-12.637, -9.365],
    [-12.647, -2.729],
    [-12.658, 4.534],
  ]) {
    deskIsland(b, S, x, FLOOR, z, 0, z === 0.971 ? 2 : 3, 1.493, true, Math.round(Math.abs(z * 8)))
  }
  deskIsland(b, S, -20.216, FLOOR, -21.778, 0, 4, 1.59, true, 3)
  deskIsland(b, S, -20.319, FLOOR, 18.912, 0, 4, 1.601, true, 7)
  galleryPod(b, S)
  galleryPod(b, S, true)
  highReturn(b, vent)
  slidePod(b, S, -23.541, -14.17, W)
  meetingPod(b, S, -27.152, 6.192, PI)
  meetingPod(b, S, -13.618, -14.525)
  for (let i = 0; i < 10; i++) {
    const z = -23.6 + i * 4.931
    const y = 8.026
    for (let x of [-27.812, -13.371]) {
      surgicalLight(b, x, y, z, 3.543, false)
      if (i % 3 === 1) {
        b.box(x, y + 0.057, z + 1.216, 3.01, 0.529, 0.901, white)
        vent(b, x, y + 0.05, z + 1.692, 2.692)
      }
    }
  }
  b.at(-31.646, FLOOR, 13.646, HALF, () => displayCase(b, 0, 0, 0, 9))
  S.add(-31.49, 13.646, 0.657, 5.237, 2.677, FLOOR)
  b.finish()
}
export function buildBase(W) {
  envelope(W)
  lobby(W)
  atrium(W)
  offices(W)
  gear(W)
  soundStage(W)
}
