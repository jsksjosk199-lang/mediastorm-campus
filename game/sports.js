import { T, Batch, PI, blob } from './kit.js'
import { satinTable } from './court-light.js'
import { radius } from './rally.js'
import { restPaddles } from './paddle-pose.js'
import { mats } from './stretch-set.js'
import { quietCorner } from './quiet-corner.js'
import { FLOOR } from './data.js'
import {
  white,
  porcelain,
  plaster,
  aluminium,
  steel,
  graphite,
  dark,
  black,
  glowWhite,
  glass,
  solid,
  floor,
} from './materials.js'
import { partition, signage } from './interior.js'
import { snooker } from './pool-table.js'
import { installPool, poolSpot } from './pool-model.js'
import { matchRoom } from './esports.js'
import { surgicalLight } from './building-kit.js'
const HALF = PI / 2,
  amethyst = 0x937fac
export const ping = { x: -16.382, z: 35.025, y: FLOOR + 0.778 }
// The cast clamp grips the narrow apron from underneath. The cord,
// tensioner and winding screw stay outside the ball's playable span.
function netClamp(b, side) {
  const edge = 0.824 * side
  b.box(0, 0.841, edge, 0.026, 0.276, 0.031, black)
  b.box(0, 0.764, 0.785 * side, 0.053, 0.014, 0.106, 0x272c2d)
  b.box(0, 0.648, 0.82 * side, 0.036, 0.138, 0.032, black)
  b.box(0, 0.584, 0.762 * side, 0.043, 0.019, 0.147, 0x32383a)
  b.cyl(0, 0.808, edge, 0.045, 0.081, 0.045, 0x232729)
  b.cyl(0, 0.976, edge, 0.036, 0.013, 0.036, black)
  b.cyl(0, 0.503, 0.706 * side, 0.029, 0.057, 0.029, graphite)
  b.metal(() => {
    b.cyl(0, 0.58, 0.706 * side, 0.012, 0.118, 0.012, aluminium)
    b.cyl(0, 0.633, 0.706 * side, 0.042, 0.012, 0.042, steel)
    b.cyl(0, 0.849, edge, 0.046, 0.008, 0.046, steel)
    b.cyl(0, 0.95, edge, 0.036, 0.018, 0.036, aluminium)
    b.rod(0, 0.939, edge, 0, 0.854, 0.864 * side, 0.003, steel)
    b.rod(0, 0.854, 0.864 * side, 0, 0.813, edge, 0.003, steel)
    b.rod(-0.039, 0.491, 0.706 * side, 0.039, 0.491, 0.706 * side, 0.006, steel)
    for (const direction of [-1, 1]) {
      b.cyl(0.018 * direction, 0.738, edge, 0.011, 0.013, 0.011, aluminium, 0, 0, HALF)
      b.cyl(0.018 * direction, 0.604, edge, 0.01, 0.009, 0.01, steel, 0, 0, HALF)
    }
  })
}
function pingTable(b, W) {
  const { x, y, z } = ping
  // The net runs from the aisle to the sliding partition.
  b.at(x, FLOOR, z, HALF, () => {
    b.shade(0, 0, 4.214, 2.386)
    b.box(0, 0.735, 0, 2.74, 0.044, 1.525, 0x505658)
    b.box(0, 0.759, 0, 0.003, 0.012, 1.524, 0x2c3438)
    b.box(0, 0.761, 0, 2.739, 0.006, 0.011, porcelain)
    for (let s of [-1, 1]) {
      b.box(0, 0.763, 0.752 * s, 2.741, 0.004, 0.021, porcelain)
      b.box(1.362 * s, 0.762, 0, 0.018, 0.005, 1.523, porcelain)
      b.box(0, 0.675, 0.717 * s, 2.708, 0.072, 0.039, 0xc0c4c5)
      b.box(0, 0.714, 0.728 * s, 2.714, 0.006, 0.049, 0x30383c)
      b.box(0, 0.642, 0.73 * s, 2.707, 0.007, 0.016, 0x889092)
      b.box(1.32 * s, 0.674, 0, 0.042, 0.072, 1.409, 0xb4b9ba)
      b.metal(() => {
        for (const dx of [-1.3, -0.66, -0.28, 0.28, 0.66, 1.3]) {
          b.cyl(dx, 0.68, 0.737 * s, 0.012, 0.005, 0.012, steel, 0, HALF)
        }
      })
      netClamp(b, s)
      archLeg(b, s)
      b.box(0, 0.658, 0.546 * s, 1.364, 0.082, 0.042, 0x9ca4a6)
      b.box(-0.949 * s, 0.682, 0.741 * s, 0.308, 0.071, 0.025, 0xb14236)
      for (let j = 0; j < 4; j++)
        b.box((-0.861 - j * 0.047) * s, 0.682, 0.756 * s, 0.021, 0.032, 0.011, white, 0, 0, 0.337)
    }
    b.box(0, 0.934, 0, 0.009, 0.013, 1.651, porcelain)
    b.box(0, 0.773, 0, 0.007, 0.011, 1.651, 0x2a302f)
    b.sign(
      0,
      0.848,
      0,
      1.65,
      0.172,
      HALF,
      (g, w, h) => {
        g.fillStyle = '#171e236e'
        g.fillRect(0, 0, w, h)
        g.fillStyle = '#162126'
        for (let x = 2; x < w; x += 4) g.fillRect(x, 0, 1, h)
        for (let y = 2; y < h; y += 4) g.fillRect(0, y, w, 1)
      },
      { alpha: true, double: true, res: 478 },
    )
  })
  const ball = new T.Mesh(new T.SphereGeometry(radius, 24, 16), solid(0xffb44d))
  ball.name = '训练球'
  W.scene.add(ball)
  const shade = blob(0.081, 0.068)
  shade.material = shade.material.clone()
  W.scene.add(shade)
  const pads = []
  for (let i of [-1, 1]) {
    const p = new Batch(W.scene, '球拍', true)
    // The origin is the blade centre. Local +Z runs from the handle
    // towards the tip and -Y points through the forehand rubber.
    const red = 0xb62522
    p.cyl(0, 0, 0, 0.157, 0.0069, 0.169, 0xe6b87d)
    p.cyl(0, 0.00515, 0, 0.1564, 0.0034, 0.1683, i < 0 ? red : graphite)
    p.cyl(0, -0.00515, 0, 0.1564, 0.0034, 0.1683, i > 0 ? red : graphite)
    p.cyl(0, 0, -0.1315, 0.033, 0.139, 0.0276, 0xae8057, 0, HALF)
    p.cyl(0, 0, -0.199, 0.0333, 0.004, 0.0279, 0x19222a, 0, HALF)
    for (const side of [-1, 1]) {
      p.round(0, side * 0.01365, -0.1315, 0.009, 0.0011, 0.13, 0x354451)
      p.round(0, side * 0.01432, -0.1315, 0.00215, 0.00045, 0.125, 0xe1c386)
      p.round(0, side * 0.01463, -0.18, 0.012, 0.00043, 0.016, 0xd1ad86)
    }
    pads.push(p.finish())
  }
  b.at(x, FLOOR, z, HALF, () => satinTable(b, W, ball, pads, z))
  W.ping = { pads, ball, shade, ...ping }
  restPaddles(W.ping)
  W.space.add(x, z, 1.608, 2.754, 0.893, FLOOR)
}
function treadmill(b, x, z, rot) {
  b.at(x, 0, z, rot, () => {
    b.shade(0, 0, 1.717, 3.146)
    b.round(0, 0.092, 0, 0.894, 0.184, 1.866, 0x272d31)
    b.box(0, 0.186, 0.098, 0.672, 0.014, 1.531, 0x1e2224)
    for (let i of [-1, 1]) {
      b.box(0.388 * i, 0.198, 0.041, 0.104, 0.033, 1.761, steel)
      b.rod(0.365 * i, 0.22, -0.81, 0.346 * i, 1.194, -0.581, 0.041, graphite)
      b.rod(0.351 * i, 1.172, -0.571, 0.332 * i, 0.965, -0.087, 0.039, 0x151c20)
      b.rod(0.392 * i, 0.205, -0.738, 0.36 * i, 0.683, -0.614, 0.066, 0x343a3d)
    }
    b.round(0, 0.219, -0.743, 0.892, 0.126, 0.327, 0x303236)
    for (const side of [-1, 1]) {
      b.rod(0.362 * side, 1.079, -0.408, 0.348 * side, 0.967, -0.087, 0.044, 0x23292c)
      b.cyl(0.388 * side, 0.124, 0.81, 0.068, 0.131, 0.068, dark, 0, 0, HALF)
      for (let n = 0; n < 9; n++)
        b.box(0.386 * side, 0.216, -0.25 + 0.126 * n, 0.077, 0.007, 0.009, 0x7c8588)
      b.box(0.28 * side, 1.206, -0.488, 0.075, 0.058, 0.018, side < 0 ? 0x367c5a : 0xaa3930, 0, -0.414)
    }
    b.box(0, 1.106, -0.496, 0.891, 0.085, 0.42, 0x15191b)
    b.box(0, 1.24, -0.71, 0.561, 0.276, 0.029, 0x293439, 0, -0.404)
    b.box(0, 1.255, -0.731, 0.426, 0.165, 0.018, 0x484f52, 0, -0.412)
    for (let i of [-1, 1]) {
      b.rod(i * 0.244, 1.093, -0.451, i * 0.249, 1.28, -0.641, 0.023, 0x222527)
      b.box(i * 0.322, 1.145, -0.425, 0.188, 0.019, 0.168, black)
    }
    b.round(0, 1.234, -0.615, 0.863, 0.348, 0.188, graphite, 0, -0.416)
    b.box(0, 1.284, -0.501, 0.456, 0.242, 0.023, black, 0, -0.416)
    b.lit(0, 1.289, -0.485, 0.39, 0.191, 0.009, 0x344d55, 0, -0.418)
    b.text(0, 1.288, -0.474, 0.291, 0.105, 0, '00   0.0', '#9edbbf', null, { res: 144, rx: -0.417 })
  })
}
function cycle(b, x, z, rot) {
  b.at(x, 0, z, rot, () => {
    b.shade(0, 0, 1.814, 2.215)
    for (let i of [-1, 1]) b.box(0, 0.044, 0.449 * i, 0.593, 0.087, 0.091, black)
    b.box(0, 0.138, 0, 0.149, 0.119, 1.013, graphite)
    for (let i of [-1, 1]) {
      b.rod(0, 0.161, -0.412 * i, 0, 0.737, 0.362 * i, 0.041, graphite)
      b.rod(0, 0.211, 0.254 * i, 0, 1.124, -0.279 * i, 0.033, dark)
    }
    b.cyl(0, 0.327, -0.277, 0.588, 0.101, 0.588, 0x22282b, 0, 0, HALF)
    b.cyl(0, 0.327, -0.277, 0.512, 0.118, 0.512, 0x48575a, 0, 0, HALF)
    b.cyl(0, 0.327, -0.277, 0.364, 0.121, 0.364, 0x292f30, 0, 0, HALF)
    b.rod(0, 1.085, -0.304, 0, 1.179, -0.485, 0.037, graphite)
    b.rod(-0.256, 1.178, -0.485, 0.256, 1.178, -0.485, 0.033, black)
    b.rod(0, 1.119, -0.261, 0, 1.304, -0.467, 0.022, graphite)
    b.round(0, 1.365, -0.443, 0.309, 0.207, 0.068, graphite, 0, -0.543)
    b.lit(0, 1.377, -0.413, 0.242, 0.159, 0.008, 0x3d525b, 0, -0.543)
    b.box(0, 1.331, -0.379, 0.183, 0.013, 0.007, 0x869790, 0, -0.543)
    for (const s of [-1, 1]) {
      b.rod(0.244 * s, 1.172, -0.481, 0.171 * s, 1.423, -0.491, 0.018, black)
      b.rod(0.171 * s, 1.423, -0.491, 0.171 * s, 1.471, -0.417, 0.021, dark)
      b.rod(0.231 * s, 0.065, 0.396 * s, 0.231 * s, 0.025, 0.396 * s, 0.024, steel)
    }
    b.roll(0, 1.122, 0.277, 0.256, 0.074, 0.324, 0x1d2123)
    b.cyl(0, 0.451, 0.229, 0.201, 0.193, 0.201, dark, 0, 0, HALF)
    for (let i of [-1, 1]) {
      b.rod(i * 0.121, 0.451, 0.21, i * 0.121, 0.458 + i * 0.108, 0.212 - i * 0.1, 0.017, aluminium)
      b.box(i * 0.179, 0.458 + i * 0.109, 0.214 - i * 0.104, 0.131, 0.03, 0.137, black)
    }
  })
}
function benchPress(b, x, z) {
  b.at(x, 0, z, PI, () => {
    b.shade(0, 0, 3.469, 3.041)
    b.round(0, 0.489, 0.356, 0.395, 0.131, 1.439, graphite)
    b.box(0, 0.259, 0.341, 0.119, 0.419, 1.26, 0x444b50)
    for (let i of [-1, 1]) {
      b.box(i * 0.686, 0.068, 0.015, 0.084, 0.137, 1.813, dark)
      for (let j of [-1, 1]) b.box(i * 0.685, 1.071, j * 0.823, 0.106, 2.118, 0.103, dark)
      b.rod(i * 0.683, 2.079, -0.842, i * 0.683, 2.079, 0.836, 0.067, graphite)
      for (let j = 0; j < 14; j++) b.box(i * 0.686, 0.616 + j * 0.098, -0.756, 0.038, 0.035, 0.021, steel)
    }
    b.rod(-0.693, 2.073, -0.805, 0.693, 2.073, -0.805, 0.053, dark)
    b.rod(-1.266, 1.299, -0.691, 1.266, 1.299, -0.691, 0.022, steel)
    for (let j of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const d = 0.445 - 0.041 * i
        b.cyl(j * (0.883 + i * 0.089), 1.299, -0.69, d, 0.081, d, i === 1 ? 0x212b41 : 0x232427, 0, 0, HALF)
        b.cyl(j * 1.166, 1.299, -0.689, 0.097, 0.059, 0.097, steel, 0, 0, HALF)
      }
  })
}
function gym(W, b, S) {
  const Y = FLOOR
  b.at(0, Y, 0, 0, () => {
    for (let j = 0; j < 3; j++) {
      const x = -34.239 - j * 1.921
      treadmill(b, x, 43.084, 0)
      S.add(x, 43.084, 0.91, 1.866, 1.442, Y)
      const bikeX = j === 2 ? -36.865 : x,
        bikeZ = j === 2 ? 34.374 : 32.294
      cycle(b, bikeX, bikeZ, PI)
      S.add(bikeX, bikeZ, 0.701, 1.269, 1.498, Y)
    }
    b.at(-34.233, 0, 41.652, 0.144, () => {
      b.box(0, 0.035, 0, 0.468, 0.055, 0.407, dark)
      b.rod(0, 1.33, -0.238, 0, 1.443, -0.358, 0.036, black)
      b.rod(0, 0.05, -0.045, 0, 1.361, -0.237, 0.038, steel)
      b.cyl(0, 1.381, -0.24, 0.072, 0.094, 0.072, dark)
      for (let i = 0; i < 2; i++) {
        const h = 0.273 + 0.674 * i,
          r = 0.374 - 0.112 * i
        b.rod(-0.101, h, -0.085 - 0.092 * i, 0.102, h, -0.085 - 0.092 * i, 0.023, aluminium)
        b.cyl(-0.056, h, -0.083 - 0.094 * i, r, 0.082, r, black, 0, 0, HALF)
        b.cyl(-0.098, h, -0.083 - 0.094 * i, r * 0.68, 0.011, r * 0.68, 0x434446, 0, 0, HALF)
      }
      b.shade(0, 0, 0.868, 0.932, 0.017)
    })
    S.add(-34.233, 41.652, 0.477, 0.592, 1.455, Y)
    b.at(-35.003, 0, 33.898, 0, () => {
      for (let j of [-1, 1]) {
        b.box(j * 1.081, 0.448, 0, 0.083, 0.986, 0.109, graphite, 0, -0.147)
        b.box(j * 1.081, 0.042, 0, 0.108, 0.084, 0.711, dark)
      }
      for (let k = 0; k < 3; k++) {
        b.box(0, 0.247 + k * 0.3, -0.056 * k, 2.427, 0.044, 0.224, dark)
        for (let j = 0; j < 9; j++) {
          const x = 0.266 * (j - 4)
          b.rod(
            x,
            0.367 + k * 0.3,
            -0.198 - k * 0.056,
            x,
            0.367 + k * 0.3,
            0.173 - k * 0.056,
            0.017,
            aluminium,
          )
          for (let i of [-1, 1]) {
            const z = 0.156 * i - k * 0.056,
              y = 0.367 + k * 0.3
            b.pole(x, y, z, 0.209, 0.107, 0.209, black, 0, HALF)
            b.cyl(x, y, z + 0.054 * i, 0.167, 0.007, 0.167, 0x282827, 0, HALF)
            b.cyl(x, y, z + 0.058 * i, 0.061, 0.006, 0.061, 0x151515, 0, HALF)
            if (i > 0) {
              const kg = String((3 - k) * 5 + 2 * Math.floor(j / 3))
              b.text(x, y, z + 0.063, 0.081, 0.056, 0, kg, '#d5cc59', null, { res: 72, key: 'weight' + kg })
            }
            for (let m of [-1, 1]) b.box(x, y + 0.058 * m, z + 0.06 * i, 0.069, 0.009, 0.004, 0xd6cb56)
          }
        }
      }
    })
    S.add(-35.003, 33.898, 2.451, 0.669, 1.113, Y)
    benchPress(b, -41.181, 37.658)
    S.add(-41.181, 37.658, 2.588, 2.418, 2.146, Y)
    mats(W, b)
    b.ball(-40.372, 0.397, 43.863, 0.787, 0.773, 0.787, amethyst)
    b.shade(-40.372, 43.863, 1.228, 1.194, 0.027)
    S.add(-40.372, 43.863, 0.72, 0.72, 0.781, Y)
  })
  partition(b, S, -32.676, Y, 33.276, 7.549, 3.336, HALF, 4, glass, aluminium)
  partition(b, S, -32.676, Y, 43.298, 4.314, 3.407, HALF, 3, glass, aluminium)
  signage(b, -32.601, Y + 1.507, 36.034, HALF, '3', '健身区', 'GYM', 1.153)
}
// Each leaf travels along a separate track. Its outer half retracts before
// the player reaches it, keeping both entrances to the match rooms usable.
function acousticPanels(W, b) {
  const y = FLOOR,
    x = -20.926,
    center = 36.701
  // The leaves slide towards the solid pier between the two doors.
  const park = 37.53
  W.space.add(x, park, 0.689, 2.704, 3.459, y)
  // Short return on the end of the acoustic enclosure.
  b.box(-21.159, 1.726, 41.66, 1.215, 3.423, 0.109, white)
  b.box(-20.596, 1.73, 41.604, 0.093, 3.442, 0.123, aluminium)
  b.box(-21.159, 0.106, 41.722, 1.219, 0.209, 0.032, 0xc6c9c9)
  W.space.add(-21.159, 41.66, 1.215, 0.139, 3.468, y)
  b.box(x + 0.295, 3.612, center, 0.414, 0.147, 0.326, 0xabb2b5)
  b.box(x + 0.282, 3.567, center, 0.516, 0.033, 0.493, aluminium)
  for (const sign of [-1, 1]) {
    b.box(x + 0.228, 3.562, center + sign * 0.337, 0.093, 0.084, 0.451, white, 0, sign * 0.505)
  }
  W.space.add(x + 0.324, center, 0.351, 0.411, 3.48, y)
  const rail = 37.117
  b.box(x, 3.669, rail, 0.261, 0.162, 9.113, white)
  b.box(x, 3.544, rail, 0.143, 0.058, 9.061, steel)
  b.box(x - 0.17, 1.767, center, 0.147, 3.487, 0.458, 0x545658)
  b.cyl(x + 0.288, 1.78, center, 0.383, 3.42, 0.383, aluminium)
  b.metal(() => {
    for (const h of [0.18, 3.439]) {
      b.cyl(x + 0.288, h, center, 0.436, 0.032, 0.436, steel)
      b.cyl(x + 0.288, h + 0.024, center, 0.439, 0.015, 0.439, aluminium)
    }
  })
  for (const side of [-1, 1]) {
    const length = side > 0 ? 4.941 : 4.074
    const width = (length - 0.164) * 0.5
    const panels = []
    for (let j = 0; j < 2; j++) {
      const p = new Batch(W.scene, '运动区 · 吸音移门')
      p.box(0, 1.775, 0, 0.112, 2.987, 2.193, 0xdee1df)
      for (let s of [-1, 1]) {
        p.box(0, 1.777, 1.117 * s, 0.161, 2.996, 0.044, aluminium)
        p.box(0, 1.781 + 1.531 * s, 0, 0.183, 0.123, 2.229, white)
        p.box(0.063, 1.759 + 1.267 * s, 0, 0.017, 0.007, 2.192, 0xc3c9c9)
        p.box(0.059, 1.755, 0.494 * s, 0.011, 2.963, 0.007, 0xc1c4c4)
        for (let k of [-1, 1]) {
          p.box(0.084, 1.757 + k * 1.422, 1.113 * s, 0.018, 0.031, 0.023, steel)
          p.rod(0, 1.766 + 1.656 * k, 0.908 * s, 0, 1.766 + 1.389 * k, 1.169 * s, 0.052, aluminium)
        }
        p.cyl(0, 3.409, 0.824 * s, 0.062, 0.189, 0.062, steel)
      }
      if (!j) p.box(0.059, 1.37, -0.764 * side, 0.011, 0.068, 0.218, porcelain)
      if (j === 0) {
        p.box(0.028, 1.717, -1.118 * side, 0.145, 2.987, 0.059, 0x858a8a)
        p.box(0.097, 1.41, -1.119 * side, 0.012, 0.171, 0.034, white)
      }
      const g = p.finish()
      g.scale.z = (width + 0.025) / 2.278
      g.scale.y = 1.032
      g.userData.noBake = true
      W.reflectOmit.push(g)
      panels.push(g)
    }
    let open = 0
    const d = {
      x,
      z: center + 2.456 * side,
      children: panels,
      sync(px, pz, py, dt, cut) {
        const signed = (pz - center) * side
        const target = py > 3.15 && Math.abs(px - x) < 2.544 && signed > -0.922 && signed < 6.816
        open = cut
          ? Number(target)
          : open + (Number(target) - open) * (1 - Math.exp(-dt * (target ? 9 : 3)))
        for (let j = 0; j < 2; j++) {
          const shift = 0.164 + width * (j + 0.5)
          const X = x + (j ? -0.084 : 0.084) + side * 0.166
          panels[j].position.set(X, y - 0.063, (center + side * shift) * (1 - open) + park * open)
        }
      },
    }
    d.sync(0, 0, 0, 0, true)
    W.doors.push(d)
  }
}
function archLeg(b, sign) {
  // Brushed sheet with an arched lower edge and a flared base.
  const shape = new T.Shape()
  shape.moveTo(-1.236, 0.023)
  shape.bezierCurveTo(-1.118, 0.378, -0.914, 0.616, -0.628, 0.697)
  shape.lineTo(0.628, 0.697)
  shape.bezierCurveTo(0.914, 0.616, 1.118, 0.378, 1.236, 0.023)
  shape.lineTo(1.166, 0.023)
  shape.bezierCurveTo(0.638, 0.509, -0.638, 0.509, -1.166, 0.023)
  shape.closePath()
  const frame = new T.ExtrudeGeometry(shape, {
    steps: 1,
    depth: 0.05,
    bevelEnabled: true,
    bevelSize: 0.007,
    bevelThickness: 0.006,
    bevelSegments: 3,
    curveSegments: 18,
  })
  const coords = frame.getAttribute('position')
  for (let k = 0; k < coords.count; k++) {
    const x = coords.getX(k),
      y = coords.getY(k)
    coords.setZ(k, coords.getZ(k) + sign * (0.443 + 0.224 * y + 0.064 * x * x))
  }
  frame.computeVertexNormals()
  b.mesh(
    frame,
    new T.MeshStandardMaterial({
      color: 0xe4e8e9,
      roughness: 0.4,
      metalness: 0.264,
      envMapIntensity: 0.82,
      side: T.DoubleSide,
    }),
  )
  for (let i of [-1, 1]) b.box(i * 1.202, 0.021, sign * 0.539 + 0.019, 0.095, 0.026, 0.103, 0x464f51)
}
// Conceal the stair until the viewer approaches. The panel parks on the
// corridor side of the balustrade, never across the tread or lift landing.
function landingScreen(W, b, paint) {
  const x = -10.081,
    z = 30.373,
    span = 1.762
  b.box(x, 3.171, z, 0.107, 0.941, span, paint)
  b.box(x, 2.697, z, 0.119, 0.021, span, 0xbdbeb9)
  b.box(x, 1.354, 29.526, 0.111, 2.684, 0.066, paint)
  b.shade(x, z, 0.462, span * 1.475, 0.017)
  const p = new Batch(W.scene, '运动区 · 楼梯口移门')
  p.box(0, 1.364, 0, 0.081, 2.643, span - 0.026, paint)
  p.box(0, 0.061, 0, 0.087, 0.032, span - 0.029, 0x575e61)
  for (const sign of [-1, 1]) {
    p.box(sign * 0.042, 0.938, 0.667, 0.01, 0.063, 0.151, 0xbcbdb9)
    p.box(sign * 0.048, 0.948, 0.666, 0.01, 0.027, 0.121, 0x6f7774)
    p.box(sign * 0.077, 0.938, 0.667, 0.08, 0.013, 0.122, aluminium)
  }
  const leaf = p.finish()
  leaf.userData.noBake = true
  W.reflectOmit.push(leaf)
  let progress = 0
  const d = {
    x,
    z,
    children: [leaf],
    sync(px, pz, py, dt, cut) {
      const open = py > FLOOR - 1.51 && Math.abs(px - x) < 2.88 && pz < 33.435
      const next = Number(open)
      progress = cut ? next : progress + (next - progress) * (1 - Math.exp(-dt * (open ? 9 : 3.6)))
      leaf.position.set(x, FLOOR, z + progress * (span - 0.071))
    },
  }
  d.sync(0, 0, 0, 0, true)
  W.doors.push(d)
}

function corridorWall(W, b) {
  const outer = -21.817,
    inner = -20.194
  const width = inner - outer,
    x = (outer + inner) * 0.5,
    z = 32.573
  const paint = 0xd6d6d0
  landingScreen(W, b, paint)
  b.box(x, 1.831, z, width, 3.629, 0.116, paint)
  b.box(x, 0.082, z, width, 0.148, 0.143, 0xc8cac5)
  b.box(x, 3.643, z, width, 0.036, 0.141, aluminium)
  b.box(x, 1.834, z - 0.058, width - 0.005, 3.414, 0.014, 0xcfd0ca)
  for (const side of [-1, 1]) {
    b.box(x, 1.667, z + side * 0.066, 0.236, 1.875, 0.033, 0xacafae)
    b.box(x, 1.667, z + side * 0.085, 0.184, 1.833, 0.018, 0x868885)
    b.lit(x - 0.018, 1.667, z + side * 0.094, 0.093, 1.781, 0.015, 0xb3b3ad)
    b.box(x + 0.053, 1.667, z + side * 0.099, 0.018, 1.833, 0.021, white)
  }
  b.box(outer + 0.028, 1.831, z, 0.056, 3.64, 0.235, 0xc8cecf)
  b.box(outer + 0.067, 1.831, z - 0.086, 0.053, 3.64, 0.077, 0xadb3b3)
  for (let k = 0; k < 3; k++) {
    b.box(outer + 0.03, 0.352 + 1.371 * k, z - 0.117, 0.047, 0.051, 0.014, steel)
    b.ball(outer + 0.03, 0.352 + 1.371 * k, z - 0.127, 0.013, 0.014, 0.009, aluminium)
  }
  W.space.add(x, z, width, 0.234, 3.658, FLOOR)
  // Frosted return on the sports side of the landing. Keep the top step open.
  b.box(-9.964, 1.829, 32.049, 0.129, 3.626, 1.592, paint)
  b.box(-9.986, 0.078, 32.049, 0.149, 0.132, 1.594, 0x959a97)
  W.space.add(-9.964, 32.049, 0.138, 1.592, 3.668, FLOOR)
  b.box(-7.886, 1.871, 29.49, 4.741, 3.706, 0.112, white)
  // Light wells run along the corridor rather than across the hall.
  const cx = -20.601,
    cz = 30.745
  for (let k = 0; k < 6; k++) {
    const X = cx + 3.388 * (k - 2.5)
    b.box(X, 3.506, cz, 3.362, 0.246, 0.891, 0xebebe9)
    b.box(X, 3.375, cz, 3.112, 0.038, 0.645, 0xbfc1bb)
    b.lit(X, 3.347, cz, 2.963, 0.024, 0.538, 0xfdfbff)
    for (let i of [-1, 1]) {
      b.box(X, 3.347, cz + i * 0.326, 3.368, 0.082, 0.113, white)
      b.box(X + i * 1.531, 3.34, cz, 0.131, 0.062, 0.652, 0xf2f3ec)
    }
    b.box(X - 1.694, 3.579, cz, 0.063, 0.088, 0.847, aluminium)
  }
}

export function sports(W) {
  const b = new Batch(W.scene, '3号楼 · 桌球与健身'),
    S = W.space
  const Y = FLOOR
  floor(b, -26.655, 37.506, 33.691, 15.887, 'stoneware', Y + 0.008, 5.145, 0, 0xe0e3e2)
  b.at(0, Y, 0, 0, () => {
    snooker(b, poolSpot.x, poolSpot.z)
    // The table is oblique to the floor joints. Short overlapping slabs
    // keep the four corners solid without blocking the approach to a rail.
    const angle = poolSpot.yaw - HALF,
      co = Math.cos(angle),
      si = Math.sin(angle)
    for (let k = 0; k < 8; k++) {
      const t = (k - 3.5) * 0.39
      S.add(
        poolSpot.x + t * si,
        poolSpot.z + t * co,
        1.774 * co + 0.39 * si,
        0.39 * co + 1.774 * si,
        0.903,
        Y,
      )
    }
    quietCorner(W, b)
    corridorWall(W, b)
    acousticPanels(W, b)
    // Recessed lights along the window side of the sports room.
    for (let bay = 0; bay < 4; bay++) {
      const x = -12.132 - bay * 2.652
      b.at(
        x,
        4.036,
        32.504,
        0,
        () => {
          b.box(0, 0, 0, 2.61, 0.094, 3.488, 0xe4e5e3)
          b.box(0, -0.058, 0, 2.217, 0.033, 0.472, aluminium)
          b.lit(0, -0.077, 0, 2.144, 0.027, 0.401, 0xfffffd)
          b.box(1.324, -0.072, 0, 0.077, 0.33, 3.528, white)
          for (let z of [-1.681, 1.701]) b.box(0, -0.111, z, 2.645, 0.255, 0.139, white)
        },
        1,
        -0.102,
      )
    }
    for (let j = 0; j < 10; j++) {
      const x = -10.673 - j * 3.488
      for (let i of [-1, 1]) {
        if (i < 0 && x > -31) continue
        surgicalLight(b, x, 3.619, 37.534 + i * 5.411, 4.221, true)
        b.box(x, 3.967, 37.535 + i * 5.462, 0.844, 0.105, 4.521, plaster)
        b.lit(x, 3.899, 37.535 + i * 5.462, 0.778, 0.047, 4.419, glowWhite)
      }
    }
  })
  installPool(W)
  pingTable(b, W)
  gym(W, b, S)
  matchRoom(W)
  W.reflectOmit.push(b.finish())
}
