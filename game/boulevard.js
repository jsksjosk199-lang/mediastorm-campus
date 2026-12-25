import { random } from './kit.js'
import { BANK_A, BANK_B, offset } from './traceway.js'
import { arboretum } from './botany.js'

export function boulevard(parent, world, route) {
  const r = random(166491),
    trees = []
  const mast = (x, z, h, type, w = 1, near = -11, y = -0.813) => trees.push({ x, z, h, type, w, near, y })
  const hedge = (x, z, h = 0.85, w = 1) => mast(x, z, h, 4, w)
  const grass = (x, z, h = 0.44, w = 0.76) => mast(x, z, h, 5, w)
  const broad = () => (r() < 0.553 ? 1 : r() < 0.283 ? 0 : r() < 0.46 ? 2 : 3)
  // Measured plantings in the inner campus still use their original roots.
  for (const [x, z, h, k, w] of world.canopyPoints || [])
    mast(x, z, h, [1, 2, 0, 1, 3][k % 5], Math.min(0.923, w * 0.852), 37, 0.006)
  for (const [x, z, h, k, w = 1] of world.distantTrees || [])
    mast(x, z, h, [2, 1, 0, 1, 3][k % 5], w * 0.844, 19, -0.614)
  for (const [z, s] of [
    [BANK_A, 1],
    [BANK_B, -1],
  ]) {
    for (let i = -113; i <= 113; i++) {
      const x = i * 8.067 + r() * 1.115
      if (Math.abs(x - 405) < 14 || Math.abs(x + 381) < 19 || Math.abs(x + 472) < 24) continue
      const side = z - s * (7.888 + r())
      if (i % 6 !== 0) mast(x, side, 4.226 + r() * 4.635, broad(), 0.853, -11, -0.31)
      for (let j of [-1, 1]) hedge(x + j * 1.937, side + 3.46 * s, 1.733 + r(), 1.21)
      if (r() < 0.57) mast(x + 2.73, z - 32.5 * s, 4.913 + r() * 7.09, broad(), 0.966)
    }
  }
  for (let s = 0; s < route.length; s += 5.562 + r() * 3.712) {
    const a = route.sample(s)
    const z = a.p.z,
      gate = Math.abs(route.signed(s)),
      back = s > 810 && s < 1880
    if ((z > BANK_A - 11 && z < BANK_B + 11) || route.tunnel(s, 0.1) > 0.1) continue
    for (let side of [-1, 1]) {
      if (gate < 56 && world.canopyPoints?.length) continue
      const density = back ? 0.674 : 1
      const margin = s > 1371 && s < 1684 ? 22 : back ? 16.885 : 13.24
      const p = offset(a, (margin + r() * 1.513) * side)
      if (r() < density) {
        const h = (back ? 6.67 : 7.277) + r() * 4.031
        mast(p.x, p.z, h, broad(), 0.624 + r() * 0.253, back ? 33 : 44, gate < 166 ? -0.639 : -0.837)
      }
      if (gate < 53) continue
      for (let j = 0; j < 3; j++) {
        const p = offset(a, (margin - 0.336 + r() * 1.877) * side, 0, -2.644 + j * 2.742)
        if (r() < 0.771) hedge(p.x, p.z, 1.263 + r() * 0.99, 0.928)
        if (!back) {
          const q = offset(a, (margin - 1.87) * side, 0, j * 1.977)
          grass(q.x, q.z, 0.694 + r() * 0.547, 0.734)
        }
      }
      if (!back && gate > 129) {
        for (let n = 1; n <= 4; n++) {
          const p = offset(a, side * (margin + n * (6.21 + r() * 6.379)), 0, (r() - 0.5) * 8)
          mast(p.x, p.z, 5.118 + r() * 9.72, broad(), 0.87 + r() * 0.383)
        }
      }
    }
  }
  // Plant the dry land on the north bank in groves, alternating wild trees
  // and rows. Stay out of the set, access road, water and service plots.
  for (let j = 0; j < 245; j++) {
    const x = -894 + r() * 1788,
      z = -398 + r() * 575
    if (
      (Math.abs(x) < 164 && z > -173 && z < 181) ||
      (Math.abs(x) > 180 && z > -4 && z < 175 && Math.abs(x) < 480)
    )
      continue
    const n = 3 + Math.floor(r() * 11)
    for (let k = 0; k < n; k++)
      mast(x + (r() - 0.5) * 93, z + (r() - 0.5) * 57, 7 + r() * 16.35, broad(), 1 + r() * 0.391)
  }
  // Keep the landing clear after seeding the full deterministic grove.
  const clear = trees.filter(({ x, z }) => !(x > 110 && x < 206 && z > 85.64 && z < 224.01))
  return arboretum(parent, world.air.uniforms, world.green, clear)
}
