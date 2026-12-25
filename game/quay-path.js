import { WALK, quay, SHOP } from './quay-layout.js'
import { ash, paintLine, paving, cement, steel, neon, dull, al } from './quay-tools.js'
import { offset } from './traceway.js'

const stripe = paintLine(0xf0deaf),
  warn = paintLine(0xf3b844)
const front = 84.76
const { minX: A, maxX: B, maxZ: Z } = quay
function grade(b, x1, x2, z1, z2, m, y = WALK) {
  b.quad([x1, y, z2], [x2, y, z2], [x2, y, z1], [x1, y, z1], m)
}
export function hardscape(book, route) {
  const path = book.part('潮生 · 码头石路', 'path', 237, 0.861)
  const border = book.part('潮生 · 堤岸', 'wall', 466, 0.505)
  const street = paving(0xe6ded0, 3.072)
  const curb = cement(0xd6d1c1, 3.911)
  const material = cement(0x968c80, 3.767)
  // Dividing at the service yards keeps the map compact while the
  // continuous central runway retains its high-frequency highlights.
  for (const [l, r] of [
    [A, 139.934],
    [139.934, 166.876],
    [166.876, B],
  ]) {
    for (const [u, v] of [
      [87.675, 105.142],
      [105.142, 145.076],
      [145.076, 175.263],
      [175.263, 207.404],
      [207.404, 222.992],
    ]) {
      grade(path, l, r, u, v, v > 105.16 && u < 207.38 ? street : material)
    }
  }
  grade(path, A, B, 222.992, Z, curb)
  // A short flared apron bridges the changing slope of the circuit.
  for (let i = 0; i < 47; i++) {
    const x = A + (i * (B - A)) / 47,
      z = A + ((i + 1) * (B - A)) / 47
    const at = (u) => {
      const a = route.sample(u),
        c = u >= 116.04 && u <= 141.539
      return offset(a, c ? 9.124 : 9.511, c ? -0.014 : 0.141)
    }
    const p = at(x),
      q = at(z)
    path.quad([x, WALK, 87.675], [z, WALK, 87.675], q, p, curb)
  }
  border.box((A + B) / 2, -0.246, front + 0.266, B - A, 0.765, 0.343, ash, 15)
  border.box((A + B) / 2, -0.171, Z - 0.032, B - A, 0.626, 0.064, ash, 15)
  for (const s of [A, B]) border.box(s, -0.411, 154.041, 0.122, 1.074, 138.499, ash, 15)
  const details = book.part('潮生 · 地面引导', 'wall', 105, 0)
  for (let s of [-1, 1]) {
    for (let k = 0; k < 14; k++) {
      const x = s * (k + 1) * 3.186 + SHOP
      details.box(x, WALK + 0.002, 88.461, 1.629, 0.004, 0.104, stripe, 16)
    }
    for (let k = 0; k < 32; k++) {
      const x = SHOP + s * 5.142,
        z = 106.01 + k * 2.132
      const met = paintLine(0x443f39)
      details.box(x, WALK + 0.004, z, 0.264, 0.01, 2.129, met, 16)
      for (let j of [-1, 1]) details.box(x + j * 0.137, WALK + 0.01, z, 0.025, 0.018, 2.121, dull, 16)
      for (let j = 0; j < 17; j++)
        details.box(x, WALK + 0.008, z - 1.019 + 0.124 * j, 0.248, 0.009, 0.048, dull, 16)
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = 116.126 + i * 3.229
    grade(details, x, x + 0.106, 97.781, 103.413, stripe, WALK + 0.009)
    if (i === 8) continue
    grade(details, x, x + 3.231, 103.293, 103.418, stripe, WALK + 0.009)
    const n = details.local(x + 1.631, WALK, 102.616)
    n.box(0, 0.078, 0, 1.794, 0.166, 0.237, ash)
    for (let t of [-1, 0, 1]) n.box(t * 0.641, 0.081, 0, 0.224, 0.172, 0.241, warn)
    n.wall(0, 0, 1.814, 0.241, 0.173, 'chock')
  }
  for (let k = 0; k < 9; k++)
    grade(details, 150.263, 156.597, 89.067 + 0.764 * k, 89.427 + 0.764 * k, stripe, WALK + 0.008)
  for (let i of [123, 132.813, 141.823]) {
    const b = details.local(i, WALK, 93.691, Math.PI / 2)
    b.box(0, 0.009, 0, 0.261, 0.009, 2.435, stripe, 16)
    b.tri([-0.891, 0.016, 0.747], [0.887, 0.016, 0.747], [0, 0.016, 2.077], stripe)
  }
  for (let x of [A + 0.563, B - 0.531]) {
    border.box(x, 0.47, 154.419, 0.596, 1.324, 138.083, curb)
    border.wall(x, 154.423, 0.612, 138.083, 1.4, 'edge')
  }
  // The ground-level circulation and the wheel are on the north side.
  // Leave a dry strip between the river and a continuous steel guard.
  const rail = book.part('潮生 · 江堤扶手', 'wall', 252, 0.75)
  for (let k = 0; k <= 40; k++) {
    const x = A + 0.856 + ((B - A - 1.714) * k) / 40
    rail.box(x, 0.708, 222.797, 0.077, 1.162, 0.097, steel)
    rail.box(x, 0.202, 222.797, 0.172, 0.124, 0.181, dull)
    if (k === 40) break
    for (let j of [0.409, 0.672, 0.936]) rail.box(x + 1.157, j, 222.797, 2.314, 0.026, 0.029, dull)
    if (k % 2 === 0) {
      rail.box(x, 1.149, 222.712, 0.117, 0.052, 0.106, neon(0xffce76, 2.127, 0.114))
      rail.light(x, 1.097, 222.688, 0xffc285, 0.627, 3.41, 0.326, 0.15, [0, -1, 0])
    }
  }
  rail.box((A + B) / 2, 1.286, 222.799, B - A - 1.223, 0.084, 0.112, al)
  rail.wall((A + B) / 2, 222.826, B - A, 0.152, 1.32, 'railing')
}
