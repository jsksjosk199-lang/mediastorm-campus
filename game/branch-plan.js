import { T, random, TAU } from './kit.js'

// Exclude the detached river set, low hedges and the road's ground cover.
// The empty space around the three playable rooftops is intentional.
const palette = [
  0x3b582d, 0x314528, 0x435a36, 0x405527, 0x59692d, 0x3f5423, 0x334b2d, 0x555d3b, 0x253a20, 0x45572b,
]
export function crownPlan(sites) {
  const pieces = [],
    trees = []
  for (const site of sites) {
    const { x, z, h, w, y, type, near } = site
    if (
      ![x, y, z, h, w, type, near].every(Number.isFinite) ||
      near <= 0 ||
      type < 0 ||
      !Number.isInteger(type) ||
      Math.abs(x) > 92 ||
      z < -97 ||
      z > 94 ||
      type > 3 ||
      h < 3.5 ||
      w <= 0
    )
      continue
    const r = random((Math.round(x * 5787) ^ Math.round(z * 93137) ^ Math.round(h * 143)) >>> 0)
    const outer = near < 35
    const canal = x < -37 && x > -73 && z < 49
    const road = z > 51 && z < 61 && x < -9
    const entry = z > 43 && z < 63 && x > 21 && x < 46 && h > 4.11
    const walled = Math.min(1, Math.max(0.07, w / 0.852))
    const base = canal ? 0.674 : entry ? 0.628 : road ? 0.594 : outer ? 0.526 : 0.485
    const radius = h * base * (0.865 + 0.214 * r()) * Math.pow(walled, 0.91)
    const height = h * (canal ? 1.231 : entry ? 1.225 : road ? 1.202 : 1)
    if (radius < 0.57) continue
    const hue1 = Math.floor(r() * palette.length)
    const hue = type === 1 && hue1 === 0 ? 4 : hue1
    const paint = new T.Color(palette[hue])
    const color = paint.multiplyScalar(0.68 + r() * 0.38)
    const turn = TAU * r(),
      shape = 0.78 + 0.216 * r(),
      spread = radius * shape
    const coreY = y + height * (0.699 + r() * 0.052),
      rh = height * (0.263 + 0.033 * r())
    const phase = r() * 54
    const first = pieces.length
    const patch = (dx, dy, dz, width, depth, tall, energy) => {
      pieces.push([
        x + dx,
        coreY + dy,
        z + dz,
        width,
        tall,
        depth,
        color.r * (0.931 + 0.145 * r()) * energy,
        color.g * energy,
        color.b * (0.76 + 0.31 * r()) * energy,
        phase + r() * 0.27,
      ])
    }
    patch(0, 0.042 * height, 0, 0.756 * radius, 0.728 * spread, rh * 0.977, 1.07)
    const branches = outer ? 4 : 7
    for (let i = 0; i < branches; i++) {
      const a = turn + (i * TAU) / branches + 0.22 * r(),
        q = 0.454 + 0.162 * r(),
        k = 0.42 + r() * 0.201
      const side = (r() - 0.582) * rh * 0.754
      patch(
        Math.cos(a) * radius * q,
        side,
        Math.sin(a) * spread * q,
        radius * k,
        spread * (k * 0.68 + 0.167),
        rh * (0.585 + 0.24 * r()),
        0.67 + r() * 0.31,
      )
    }
    for (let i = 0; i < (outer ? 1 : 3); i++) {
      const a = turn + i * 2.3999 + 0.74 * r()
      patch(
        Math.cos(a) * radius * 0.35,
        rh * (0.388 + 0.371 * r()),
        Math.sin(a) * spread * 0.367,
        radius * 0.365,
        spread * 0.383,
        rh * (0.41 + 0.25 * r()),
        0.929 + 0.223 * r(),
      )
    }
    trees.push({ x, z, y, h: height, radius, spread, first, count: pieces.length - first })
  }
  return { pieces, trees }
}
