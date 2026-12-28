import { Batch, PI, T } from './kit.js'
import { FLOOR } from './data.js'
import {
  white,
  porcelain,
  plaster,
  aluminium,
  black,
  dark,
  steel,
  graphite,
  upstairsGlass,
  ventGlass,
  ventSash,
  glass,
  windowGlass,
  loungeGlass,
  windowWall,
  guardrail,
  illuminated,
  floor,
  strip,
} from './materials.js'
import { monitorRoof, upperDeck, cladGable, ribbed } from './structure.js'
import { slidingDoor, staircase, liftCabin } from './building-kit.js'

import { lounge, serviceBar } from './lounge.js'
import { dining } from './dining.js'
import { sports } from './sports.js'
const HALF = PI / 2,
  darkSkin = 0x343b3e

// The north corridor in the tour has small, top-hinged vents, a deep
// reveal and asymmetrical openings around the seat on the middle pier.
// The floor below retains the warehouse's full-height glazing.
function corridorWindows(b, z) {
  const plaster = 0xb4b4ae
  const sill = 1.367
  const head = 3.581
  const height = head - sill
  const hinge = sill + 0.932
  const right = -10.231
  let prev = -27.026
  const bay = [
    [-26.431, -25.22],
    [-24.871, -22.852],
    [-21.811, -20.638],
    [-19.315, -18.696],
    [-17.761, -15.936],
    [-14.447, -12.661],
    [-12.14, -10.86],
  ]
  b.at(0, FLOOR, z, 0, () => {
    const wall = (x, y, w, h) => {
      b.box(x, y, -0.123, w, h, 0.449, darkSkin)
      b.box(x, y, 0.2, w, h, 0.311, plaster)
    }
    for (const [i, [a, e]] of bay.entries()) {
      const x = (a + e) / 2,
        w = e - a
      wall((prev + a) / 2, 2.018, a - prev, 4.036)
      wall(x, sill * 0.5, w, sill)
      wall(x, (4.036 + head) * 0.5, w, 4.036 - head)
      prev = e
      // Upper fixed lite and the hinged sash below it.
      windowWall(b, x, hinge, 0.116, w - 0.032, head - hinge, PI, 1, 0xd3d4d1, ventGlass, 0, 0.052, 0.103)
      const open = i === 1 || i === 2 || i === 4
      b.at(
        x,
        hinge - 0.016,
        0.118,
        0,
        () => {
          const wh = hinge - sill - 0.044
          windowWall(b, 0, -wh, 0, w - 0.078, wh, PI, 1, 0x9d9f9f, ventSash, 0, 0.024, 0.037)
          b.box(0, -wh + 0.016, 0.045, 0.146, 0.021, 0.041, 0xb6bbb9)
        },
        1,
        open ? 0.466 : 0,
      )
      b.box(x, sill, 0.21, w + 0.018, 0.04, 0.318, porcelain)
      b.box(x, head - 0.008, 0.216, w + 0.016, 0.048, 0.276, white)
      b.box(x, hinge + 0.011, 0.169, w, 0.052, 0.025, 0xc6cac8)
      for (const side of [-1, 1]) {
        const sx = x + side * (w / 2 - 0.038)
        b.box(sx, (sill + head) / 2, 0.231, 0.059, height, 0.251, 0xd8d9d4)
        b.box(sx - side * 0.018, (sill + head) / 2, 0.122, 0.026, height, 0.06, 0xbfc2bd)
        b.box(sx + side * 0.037, (sill + head) / 2, -0.118, 0.024, height, 0.447, 0xdbddd9)
        b.box(sx + side * 0.039, (sill + head) / 2, 0.066, 0.053, height, 0.084, 0xd1d5d1)
        if (open) {
          const j = sx - side * 0.051
          // The dark reveal is a rubber gasket. The two-piece scissor
          // stay connects the open bottom corner to the fixed reveal.
          const foot = sill + 0.151
          b.rod(j, hinge - 0.021, 0.136, j, foot, -0.264, 0.011, 0x343538)
          b.rod(j, foot, -0.264, j, foot + 0.137, -0.057, 0.011, aluminium)
          b.rod(j, foot + 0.137, -0.057, j, sill + 0.042, 0.083, 0.011, steel)
          b.ball(j, foot + 0.137, -0.057, 0.02, 0.021, 0.021, graphite)
        }
      }
    }
    wall((prev + right) / 2, 2.018, right - prev, 4.036)
    for (let i = 0; i <= 5; i++) b.box(-27.026 + i * 3.359, 2.016, -0.352, 0.019, 4.032, 0.018, 0x444d54)
    b.box(-18.627, 0, -0.356, 16.79, 0.061, 0.032, graphite)
  })
}

function windowBays(b, S, z, rot) {
  const n = 10,
    w = 33.59,
    center = -27.026,
    step = w / n
  b.at(center, 0, z, rot, () => {
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * step - w * 0.5
      const upper = rot === PI && i < 5
      const post = (x0, y0, z0, width, height, depth, color) => {
        if (upper) {
          const bottom = y0 - height / 2
          height = FLOOR - bottom
          y0 = bottom + height / 2
        }
        b.box(x0, y0, z0, width, height, depth, color)
      }
      for (let k of [-1, 1]) {
        post(x + k * (step * 0.25 + 0.58), 4.285, 0.121, (step - 2.32) / 2, 8.589, 0.449, darkSkin)
        post(x + k * (step * 0.25 + 0.58), 4.249, -0.202, (step - 2.32) / 2, 8.463, 0.311, white)
        post(x + k * 1.144, 4.265, 0.113, 0.093, 8.578, 0.364, 0x1d2429)
        post(x + k * (step * 0.5 - 0.029), 4.313, 0.349, 0.01, 8.535, 0.019, 0x343c43)
      }
      b.box(x, 0.252, -0.102, 2.342, 0.488, 0.201, darkSkin)
      b.box(x, 4.365, -0.102, 2.366, 1.267, 0.25, graphite)
      if (!upper) b.box(x, 8.206, -0.086, 2.381, 0.507, 0.228, darkSkin)
      for (let y of upper ? [0] : [0, FLOOR]) {
        const height = y ? 3.11 : 3.326
        windowWall(
          b,
          x,
          y + 0.462,
          -0.121,
          2.247,
          height,
          0,
          1,
          0x454b4d,
          y ? upstairsGlass : rot === 0 && center + x >= -29 ? loungeGlass : windowGlass,
          0.742,
          0.078,
          0.129,
        )
        b.box(x, y + 0.426, -0.273, 2.341, 0.062, 0.256, white)
        if (y === 0 && rot === 0 && center + x >= -29) {
          // White reveals, recessed by one handspan behind the structural mullions.
          for (const side of [-1, 1]) {
            b.box(x + side * 1.09, 1.985, -0.243, 0.148, 3.366, 0.198, porcelain)
            b.box(x + side * 1.013, 1.985, -0.327, 0.031, 3.348, 0.068, white)
          }
          b.box(x, 0.189, -0.323, 2.36, 0.376, 0.115, white)
          b.box(x, 0.405, -0.376, 2.357, 0.089, 0.214, porcelain)
          b.box(x, 2.971, -0.262, 2.191, 0.081, 0.116, porcelain)
          b.box(x, 3.662, -0.313, 2.359, 0.177, 0.148, plaster)
        }
        const inClub = y === FLOOR || (rot === 0 ? center + x : center - x) < -29
        if (inClub) {
          for (let s of [-1, 1]) b.box(x + s * 1.108, y + 2.013, -0.243, 0.105, 3.221, 0.143, white)
          b.box(x, y + 1.576, -0.233, 2.286, 0.067, 0.088, white)
          if (y === FLOOR) {
            b.box(x, y + 0.619, -0.291, 2.388, 1.224, 0.146, 0xe2e4e3)
            b.box(x, y + 1.249, -0.262, 2.299, 0.058, 0.202, porcelain)
            if (i % 3 === 0) {
              b.box(x, y + 1.587, -0.309, 2.131, 0.047, 0.072, steel, 0.0, 0.276)
              for (let j of [-1, 1])
                b.box(x + j * 1.047, y + 1.416, -0.324, 0.03, 0.348, 0.063, aluminium, 0, 0.433)
            }
          }
        }
        b.box(x, y + height * 0.742 + 0.469, -0.234, 2.276, 0.062, 0.09, white)
        b.box(x, y + 0.288, -0.252, 2.298, 0.345, 0.231, plaster)
        b.box(x, y + (y ? 3.739 : 3.944), -0.234, 2.323, y ? 0.427 : 0.413, 0.203, white)
      }
      b.box(x, 4.455, 0.041, 2.303, 0.022, 0.103, steel)
      b.box(x, 3.644, 0.231, 2.342, 0.152, 0.421, 0x343a3d)
      if (!upper) b.box(x, 8.081, 0.234, 2.361, 0.143, 0.437, 0x353b40)
    }
    b.box(0, 8.481, -0.112, w, 0.264, 0.318, darkSkin)
  })
  if (rot === PI) corridorWindows(b, z)
  S.wall(center, z, w, 0.768, 8.694, 0, { glass: true })
}
function facade(W) {
  const S = W.space,
    b = new Batch(W.scene, '3号楼 · 金属立面'),
    r = new Batch(W.scene, '3号楼 · 天窗')
  windowBays(b, S, 45.871, 0)
  windowBays(b, S, 29.162, PI)
  ribbed(b, -43.895, 37.473, 16.824, 8.63, -HALF, darkSkin)
  S.wall(-43.852, 37.47, 0.371, 16.949, 8.661)
  ribbed(b, -4.147, 37.47, 16.801, 4.208, HALF, darkSkin, 4.377)
  S.wall(-4.146, 37.473, 0.347, 16.944, 4.329, 4.282)
  for (let i of [-1, 1]) {
    cladGable(r, -23.997 + i * 19.914, 37.49, 16.98, 8.587, 1.612, HALF * i, darkSkin)
    for (let j of [-1, 1]) {
      const x = -23.997 + i * 19.865,
        z = 37.486 + j * 8.173
      b.box(x, 4.269, z, 0.48, 8.563, 0.79, darkSkin)
      S.wall(x, z, 0.464, 0.761, 8.614)
    }
  }
  monitorRoof(r, -24, 37.493, 17.19, 40.14, 8.535, 1.644, 6.7, 30.181, 1.147, HALF, 0x848686)
  // The south clerestory is fitted with an interior opal diffuser. Its
  // outside face still reads as the original strip of dark window glass.
  const diffuser = new T.MeshBasicMaterial({
    color: 0xf9ffff,
    transparent: true,
    opacity: 0.891,
    depthWrite: false,
  })
  r.plane(-24, 10.356, 34.234, 30.016, 1.055, 0, 0, diffuser)
  // Two pale panels break the run of seams on the street-facing slope.
  for (const x of [-13.752, -9.998]) {
    r.at(
      x,
      9.202,
      43.475,
      0,
      () => {
        r.box(0, 0, 0, 1.911, 0.061, 5.239, 0xa7aba9)
        r.box(0, 0.046, 0, 1.8, 0.041, 5.146, 0xe5e6e1)
        for (let i of [-1, 1]) r.box(i * 0.842, 0.072, 0, 0.042, 0.018, 5.092, white)
      },
      1,
      Math.atan(1.644 / 8.595),
    )
  }
  // Metal-faced gateway with a visible 3 on the terminating pier.
  for (let i of [-1, 1]) {
    const z = i === 1 ? 45.864 : 29.142
    const x = -4.975
    b.box(x, 4.248, z, 1.769, 8.501, 0.587, darkSkin)
    S.wall(x, z, 1.817, 0.598, 8.48)
    b.box(-10.111, 4.249, z, 0.93, 8.526, 0.613, darkSkin)
    S.wall(-10.122, z, 0.931, 0.612, 8.513)
    b.box(-7.483, 8.133, z, 6.393, 0.973, 0.62, darkSkin)
    b.box(-7.589, 4.773, z, 4.237, 1.073, 0.611, darkSkin)
    b.box(-7.549, 4.762, z + i * 0.296, 4.313, 0.791, 0.071, 0x6d7274)
    windowWall(b, -7.516, 5.171, z, 4.407, 2.577, i > 0 ? 0 : PI, 3, graphite, upstairsGlass, 0.591, 0.062)
    b.at(x, 6.781, z + i * 0.386, i > 0 ? 0 : PI, () => {
      for (let k of [-1, 0, 1]) {
        b.box(0, k * 0.611, 0, 0.858, 0.221, 0.25, 0x20262a)
        b.box(-0.026, k * 0.611, 0.128, 0.796, 0.183, 0.027, white)
      }
      b.box(0.336, 0, 0, 0.207, 1.349, 0.232, dark)
      b.box(0.281, 0, 0.131, 0.183, 1.327, 0.029, white)
    })
    for (let k = 1; k <= 4; k++) b.box(x, k * 1.806, z + i * 0.31, 1.798, 0.013, 0.017, graphite)
  }
  upperDeck(
    b,
    S,
    [-43.862, -4.093, 29.281, 45.777],
    [
      [-9.788, -8.025, 31.209, 38.016],
      [-7.541, -5.223, 33.194, 35.457],
    ],
  )
  const roof = r.finish()
  W.roofs.push(roof)
  guardrail(b, S, -9.789, FLOOR, 34.615, 6.82, HALF)
  guardrail(b, S, -8.034, FLOOR, 34.615, 6.82, HALF)
  guardrail(b, S, -8.884, FLOOR, 38.011, 1.764)
  // The dark lobby rises three shallow steps from the arcade.
  const sill = 0.417
  const landing = 38.016
  for (let i = 0; i < 3; i++) {
    const z = 39.212 - i * 0.466,
      h = (sill * (i + 1)) / 3
    // Keep the front nosing fixed. Extend the top block back to the foot
    // of the flight so short steps cannot fall into a gap at the join.
    const overlap = i === 2 ? z - 0.234 - landing + 0.008 : 0
    b.box(-7.084, h / 2, z - overlap / 2, 5.782, h, 0.478 + overlap, 0x686c6b)
    b.box(-7.084, h - 0.032, z + 0.237, 5.797, 0.057, 0.032, 0x575b5c)
    b.box(-7.084, h + 0.003, z + 0.171, 5.746, 0.006, 0.021, 0x494d4c)
    S.step(-7.084, z - overlap / 2, 5.784, 0.468 + overlap, h)
  }
  b.box(-6.028, sill / 2, 36.66, 3.864, sill, 2.769, 0x6c706f)
  S.step(-6.023, 36.666, 3.904, 2.819, sill)
  floor(b, -6.028, 36.655, 3.862, 2.766, 'cement', sill + 0.003, 4.22, 0, 0xa1a4a3)
  for (let i = 0; i < 5; i++) {
    const z = 35.636 + i * 1.157,
      top = 1.284
    b.cyl(-4.383, 0.811, z, 0.062, 0.938, 0.062, 0x4b3932)
    b.cyl(-4.383, 0.395, z, 0.127, 0.084, 0.127, steel)
    if (i !== 4) for (let h of [top, 0.943]) b.rod(-4.383, h, z, -4.383, h, z + 1.157, 0.035, 0x674434)
  }
  b.box(-4.355, 0.196, 37.931, 0.494, 0.404, 4.922, 0x656966)
  S.add(-4.359, 37.941, 0.476, 4.938, 1.29)
  staircase(b, S, -8.906, landing, -8.906, 31.209, 1.754, {
    y0: sill,
    h: FLOOR - sill,
    color: 0x424748,
    glass: false,
    n: 24,
    solidBack: true,
  })
  liftCabin(b, S, -6.382, 34.329, 0, 'dark', sill)
  strip(b, S, -4.571, 0, 34.31, 1.361, 2.638, 4.219, dark)
  strip(b, S, -7.711, 0, 33.819, 0.357, 3.42, 4.231, dark)
  strip(b, S, -6.056, 0, 31.314, 3.966, 3.911, 4.287, dark)
  b.box(-6.091, 3.469, 35.478, 4.054, 1.529, 0.219, graphite)
  b.box(-7.748, 2.003, 35.442, 0.522, 4.061, 0.192, graphite)
  illuminated(b, -4.739, 2.758, 35.708, 1.421, 0.742, 0, 'base')
  b.box(-6.076, 4.188, 37.538, 3.879, 0.142, 16.677, 0x33383b)
  b.box(-9.034, 4.17, 41.93, 2.037, 0.159, 7.805, 0x393e41)
  for (let z = 36.156; z < 45.38; z += 1.304) {
    b.box(-6.092, 4.089, z, 3.891, 0.047, 0.041, 0x23272a)
    if (z > 38) b.box(-9.034, 4.076, z, 2.039, 0.043, 0.041, 0x23272a)
  }
  b.box(-7.225, 4.056, 41.818, 0.099, 0.062, 7.619, 0x2f3436)
  for (let z of [38.31, 41.27, 44.22]) {
    b.cyl(-7.226, 4.03, z, 0.115, 0.069, 0.115, graphite)
    b.cyl(-7.226, 3.995, z, 0.092, 0.017, 0.092, 0xe1e0d4, 0, 0, 0, true)
  }
  strip(b, S, -10.104, 0, 32.684, 0.317, 6.983, 4.245, dark)
  strip(b, S, -10.104, 0, 44.153, 0.317, 3.46, 4.245, dark)
  b.box(-10.112, 3.711, 39.295, 0.34, 1.071, 6.363, graphite)
  S.wall(-10.113, 39.309, 0.341, 6.351, 1.073, 3.169)
  // Match the clear width of the split doors. The fixed glass protects the stair edge.
  windowWall(b, -10.129, 0, 37.763, 3.14, 3.158, HALF, 2, dark, glass, 0, 0.024, 0.052)
  S.wall(-10.086, 37.755, 0.172, 3.151, 3.16, 0, { glass: true })
  S.wall(-10.086, 41.827, 0.172, 1.294, 3.16, 0, { glass: true })
  slidingDoor(W, -10.074, 40.248, 4.316, 3.158, HALF, dark, true, true)
  for (let z of [36.177, 42.413]) b.box(-10.099, 1.596, z, 0.216, 3.196, 0.149, black)
  b.box(-9.941, 1.223, 36.062, 0.152, 0.282, 0.134, black)
  b.lit(-9.858, 1.316, 36.062, 0.021, 0.039, 0.068, 0x6fe092)
  floor(b, -7.042, 37.524, 5.947, 16.749, 'sidewalk', 0.017, 4.52, 0, 0x979794)
  b.finish()
}
export function buildClub(W) {
  facade(W)
  lounge(W)
  serviceBar(W)
  dining(W)
  sports(W)
}
