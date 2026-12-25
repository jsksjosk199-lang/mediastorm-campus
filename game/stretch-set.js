import { Batch, PI } from './kit.js'
import { FLOOR } from './data.js'
import { porcelain, aluminium, steel, dark, plaster, glowWhite } from './materials.js'

// A pair of shared mats. Camera, feet and contact patches use the same
// measured marks, including the small offset between the two rows.
const rows = [
  [-36.459, 36.601, 0.511, 1.118],
  [-35.226, 38.934, 0.533, 1.173],
]
export const soles = 0.034
export const marks = rows.flatMap(([x, z, d]) => [-1, 1].map((s) => ({ x, z: z + s * d })))

export function mats(W, b) {
  for (const [x, z, half, len] of rows) {
    b.shade(x, z, 1.201, len * 2.47, 0.016)
    // Bottom layer of rubber, foam border and pressed alignment creases.
    b.round(x, 0.017, z, 0.941, 0.012, 2 * len + 0.003, 0x533467)
    b.round(x, 0.028, z, 0.934, 0.012, 2 * len, 0xb797cc)
    b.box(x, 0.0343, z, 0.906, 0.001, 2 * len - 0.026, 0xb598c9)
    for (let i of [-1, 1]) {
      b.box(x + i * 0.443, 0.0349, z, 0.006, 0.0005, 2 * len - 0.038, 0xa88abb)
      b.box(x, 0.0349, z + i * (len - 0.031), 0.891, 0.0005, 0.004, 0xa78ab8)
      for (let end of [-1, 1]) b.box(x + end * 0.407, 0.035, z + i * half, 0.061, 0.0005, 0.012, 0xd2badb)
    }
  }
  // Shallow channel of the movable divider with a suspended runner.
  const center = 37.542
  b.box(-37.847, 3.847, center, 10.706, 0.232, 0.612, porcelain)
  b.box(-37.847, 3.715, center, 10.708, 0.035, 0.539, plaster)
  for (let side of [-1, 1]) {
    // A row of milky diffusion panels hangs inside the gym roof monitor.
    // The dark outer mullions are still visible from outside the building.
    for (let k = 0; k < 8; k++) {
      const x = -38.416 + 1.336 * k
      b.lit(x, 5.769, 37.493 + side * 3.207, 1.334, 1.218, 0.028, 0xe3e6e6)
      b.box(x - 0.661, 5.766, 37.493 + side * 3.179, 0.027, 1.269, 0.036, porcelain)
    }
    b.box(-33.737, 5.152, 37.493 + side * 3.223, 10.691, 0.067, 0.121, porcelain)
    b.lit(-33.737, 5.067, 37.493 + side * 3.181, 10.68, 0.041, 0.027, 0xd9dfe3)
    b.box(-33.737, 5.023, 37.493 + side * 3.222, 10.701, 0.616, 0.107, 0xd5dada)
    for (let k = 0; k < 3; k++) {
      const x = -38.094 + 2.576 * k
      b.box(x, 4.555, center + side * 1.677, 0.141, 0.147, 3.381, porcelain)
      b.rod(x, 4.526, center + side * 0.464, x, 3.697, center + side * 0.464, 0.012, steel)
      b.box(x, 3.697, center + side * 0.452, 0.056, 0.044, 0.149, aluminium)
      b.rod(x, 4.524, center + side * 1.563, x, 3.777, center + side * 1.563, 0.01, aluminium)
      b.rod(x, 4.55, center + side * 2.695, x, 4.135, center + side * 3.393, 0.064, porcelain)
    }
    b.box(-37.847, 3.689, center + side * 0.221, 10.722, 0.032, 0.027, steel)
    b.box(-37.847, 3.61, center + side * 0.267, 10.719, 0.158, 0.036, aluminium)
    b.box(-37.847, 3.529, center + side * 0.233, 10.719, 0.021, 0.113, porcelain)
    b.lit(-37.89, 3.71, center + side * 1.553, 10.24, 0.039, 0.176, glowWhite)
    b.box(-37.89, 3.77, center + side * 1.553, 10.32, 0.101, 0.214, plaster)
  }
  b.box(-37.847, 3.684, center, 10.712, 0.033, 0.049, 0x62627a)

  // The textile blind is only down while the room is in use. It cannot
  // obstruct the corridor, lock the entrance or cast a permanent shadow.
  const p = new Batch(W.scene, '运动区 · 健身区分隔帘')
  const half = 4.335
  for (let s of [-1, 1]) {
    p.box(0, 1.935, half * 0.5 * s, 0.062, 3.246, half - 0.009, 0xc8d3cf)
    p.box(-0.041, 1.944, half * s, 0.087, 3.311, 0.052, aluminium)
    p.box(-0.083, 1.934, (half - 0.06) * s, 0.02, 3.243, 0.02, steel)
    p.box(-0.036, 1.954, 0.009 * s, 0.011, 3.257, 0.012, 0xa9b7b4)
    p.box(-0.031, 1.928 + s * 1.652, 0, 0.129, 0.112, half * 2 + 0.114, porcelain)
    p.box(-0.085, 1.93 + s * 1.575, 0, 0.033, 0.019, half * 2 - 0.113, aluminium)
    p.box(0, 0.168, s * (half - 0.106), 0.099, 0.236, 0.055, steel)
    p.rod(0, 0.035, s * (half - 0.162), 0, 0.393, s * (half + 0.049), 0.022, aluminium)
    p.rod(-0.02, 3.425, s * (half - 0.12), -0.02, 3.734, s * (half + 0.191), 0.019, steel)
    for (let k = 0; k < 2; k++) {
      const z = s * (k ? half - 0.129 : 0.143)
      p.box(0, 0.165, z, 0.034, 0.215, 0.021, steel)
      p.box(0, 0.086, z, 0.131, 0.095, 0.054, aluminium)
      p.cyl(-0.016, 0.05, z, 0.078, 0.074, 0.078, dark, 0, 0, PI / 2)
      p.cyl(-0.049, 0.05, z, 0.036, 0.025, 0.036, aluminium, 0, 0, PI / 2)
      p.box(-0.029, 0.155, z, 0.092, 0.026, 0.052, dark)
      for (let y of [0.265, 0.303, 3.537, 3.573]) p.ball(-0.101, y, z, 0.014, 0.018, 0.018, steel)
      p.shade(0, z, 0.383, 0.373, 0.016)
    }
  }
  const curtain = p.finish()
  curtain.position.set(-33.088, FLOOR, center)
  curtain.userData.noBake = true
  curtain.visible = false
  W.reflectOmit.push(curtain)
  W.gymScreen = curtain
}
