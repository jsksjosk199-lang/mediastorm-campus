import { clamp, lerp, random, TAU } from './kit.js'
import { bytes, color, mix } from './rig.js'
import { lengthen } from './long-locks.js'
import { brush } from './brush.js'
import { Silks, hairLayer } from './silk.js'
import lines from './art/hairline.json'

const { levels, count } = lines
const stride = levels.length + 2
const shapes = new Map()
const cache = new Map()
const fraction = (v) => clamp(v, 0, 1)
const smooth = (v) => {
  v = fraction(v)
  return v * v * (3 - 2 * v)
}

function contour(key) {
  if (shapes.has(key)) return shapes.get(key)
  const src = new Uint8Array(bytes(lines.store[key]))
  function sample(a, i) {
    const x = (count * (a / TAU + 2.5)) % count,
      k = Math.floor(x)
    return lerp(src[k * stride + i], src[((k + 1) % count) * stride + i], x - k)
  }
  const hem = (a) => sample(a, 0) - 145
  const skin = (a) => sample(a, 1) / 1.5
  const radius = (a, height) => {
    const h = height - hem(a)
    let i = 1
    while (i < levels.length - 1 && h > levels[i]) i++
    return (
      lerp(
        sample(a, 1 + i),
        sample(a, 2 + i),
        fraction((h - levels[i - 1]) / (levels[i] - levels[i - 1])),
      ) / 1.5
    )
  }
  const result = { hem, skin, radius }
  shapes.set(key, result)
  return result
}

export function hairBoundary(a, cut) {
  return contour(a.id === 'su' ? 'su' : cut === 3 && (a.cap || a.beanie) ? 'cover' : cut)
}

// Vary the pitch, taper and number of hairs in each small fan along the
// outer edge. No part of the guide is sampled in screen coordinates.
function* trimline(a, cut, forelock) {
  const { hem, skin, radius } = hairBoundary(a, cut)
  const layer = new Silks()
  const seed = random(a.features.seed + 291675)
  const short = cut === 3
  const swept = cut === 4 || cut === 3 || cut === 0 || cut === 8
  const bob = cut === 5 || cut === 6
  const worn = !!(a.cap || a.beanie)
  const shift = a.f ? 16 : 20
  const total = worn ? 290 : 467
  const soft = color(a.hair, 1)
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < total; i++) {
      if (i && i % 112 === 0) yield 'temples'
      const az = TAU * ((i + seed()) / total - 0.5)
      const e = hem(az),
        side = Math.sign(az),
        u = Math.abs(az)
      const temple = smooth((u - 0.803) / 0.447) * (1 - smooth((u - 1.55) / 0.365))
      const forehead = 1 - smooth((u - 0.831) / 0.34)
      const pulled = swept && forehead > 0.02
      const nape = smooth((u - 1.763) / 0.52)
      if (e < -129 || e > 95 || (worn && u < 1.02) || (u > 2.59 && (cut === 7 || cut === 4 || cut === 8)))
        continue
      if (e < -109 && cut === 8) continue
      if ((cut === 8 || bob || cut === 7) && e < -45 && u < 0.71) continue
      const small = i % 4 === 2
      const half = seed()
      const curl = seed() - 0.5
      const lean = seed() - 0.5
      const rhythm = Math.sin(16 * az + 2.59 * Math.sin(9.2 * az))
      const up =
        side * (temple * 0.133 + nape * 0.037) + (pulled ? side * 0.156 + (cut === 0 ? 0.12 : -0.135) : 0)
      const down =
        side * (0.023 + 0.071 * temple) + (a.id === 'su' ? 0.296 : cut === 7 ? 0.386 : 0.243) * forehead
      const direction = pulled ? up : down
      const drift = direction + lean * (bob ? 0.116 : 0.097)
      const rootHeight =
        (short ? 21 : 34) * (small ? 0.714 : 1) * (0.554 + 0.97 * seed()) * (0.71 + 0.241 * forehead)
      const free = small ? 0.48 : 1
      const reach =
        (pass ? 1.78 : 1.128) *
        (short ? 0.75 : 1) *
        free *
        (3.51 + seed() * 6.044 + rhythm * 1.83) *
        (1 + 0.53 * temple)
      const fan = pass ? 1 : 2
      for (let f = 0; f < fan; f++) {
        const spread = (f - 0.61) * (0.013 + 0.018 * seed())
        const a0 = az + spread
        const edge = hem(a0)
        const depth = radius(a0, edge + 3)
        const base = skin(a0)
        const shadow = depth - base
        if (depth < 32 || Math.abs(edge - e) > 8 || depth > 143) continue
        const distance = (reach + 1.77 * (seed() - 0.5)) * clamp(1 - temple * 0.211, 0.67, 1)
        const end = edge - distance
        const start = edge + rootHeight
        const w = (pass ? 0.121 : 0.238) * (0.61 + 0.97 * seed())
        const opacity = (pass ? 0.798 : 0.913) * (0.657 + 0.38 * seed())
        const lift = pass ? 2.54 + seed() * 2.63 : 0.43 + seed() * 1.66
        const points = []
        const density = 6
        let previous = depth
        for (let j = 0; j <= density; j++) {
          const t = j / density
          const arc = Math.sin(t * Math.PI)
          const angle =
            a0 + drift * t + curl * 0.047 * arc + spread * t * t + 0.0084 * Math.sin(6 * t + az * 46)
          const y = lerp(end, start, t) + 1.62 * arc * rhythm
          const h = y - hem(angle)
          if (Math.abs(hem(angle) - edge) > 34 || h < -33) break
          const shell = radius(angle, y)
          const plane = clamp(base + 1, depth - 6, depth + 1)
          const desired = h < 0 ? lerp(plane, depth, smooth(1 + h / Math.max(3, distance))) : shell
          const r =
            clamp(desired, previous - 6.3, previous + 6.3) +
            lift * arc -
            0.574 * t * t +
            0.358 * half +
            0.164 * Math.sin(8 * t + az * 55)
          previous = r
          const weight = 0.081 + 0.973 * Math.pow(Math.max(0, arc), 0.546)
          const visibility = (0.116 + 0.884 * smooth(t * 4.38)) * (1 - 0.886 * smooth((t - 0.67) / 0.331))
          const tip = 0.978 + 0.23 * arc - 0.136 * t
          points.push([
            r * Math.sin(angle),
            y,
            shift + (r * Math.cos(angle)) / 0.782,
            weight,
            tip,
            visibility,
          ])
        }
        if (points.length !== density + 1) continue
        const peach = pass && Math.abs(shadow) < 5 ? 0.034 : 0.003
        layer.add(points, color(mix(soft, a.skin, peach), 0.531 + 1.186 * half), w, opacity)
      }
    }
  }
  yield 'temples'
  if (!worn) {
    brush(layer, a, cut, shift)
    yield 'sweep'
    yield* forelock(layer)
  }
  lengthen(layer, a, cut)
  yield 'locks'
  return layer.geometry()
}
export function* groomEnds(m, a, cut, forelock) {
  const key = [a.id || a.en, cut, a.hair, a.cap, a.beanie, a.f].join('/')
  let g = cache.get(key)
  if (!g) {
    g = yield* trimline(a, cut, forelock)
    cache.set(key, g)
  }
  hairLayer(m.b.head, g)
}

// Shortest distance to the irregular neck / temple contour in cylindrical
// millimetres, not only the vertical offset. Protect hanging locks and plaits.
export function feather(a, cut) {
  const { hem, skin, radius } = hairBoundary(a, cut)
  const short = cut <= 4
  const delta = TAU / count
  return (angle, y) => {
    const abs = Math.abs(angle)
    if (y > 88 || y < -164 || abs < 0.678) return 1
    if ((cut === 4 && abs > 2.526) || (cut === 7 && abs > 2.45) || (cut === 8 && abs > 1.97)) return 1
    const edge = hem(angle)
    let d = y - edge
    if (d > 36 || edge <= -128) return 1
    let length = d * d
    const radiusAtEdge = clamp(radius(angle, edge), 51, 94)
    const step = delta * radiusAtEdge
    for (const side of [-1, 1]) {
      let low = edge
      for (let j = 1; j <= 5; j++) {
        const high = hem(angle + delta * j * side)
        const dy = high - low
        const x = (j - 1) * step
        const t = fraction((dy * (y - low) - x * step) / (step * step + dy * dy))
        length = Math.min(length, (x + t * step) ** 2 + (low + t * dy - y) ** 2)
        low = high
      }
    }
    const cover = 0.5 + 0.0225 * Math.sign(d) * Math.sqrt(length)
    const edgeFade = smooth((abs - 0.678) / 0.407)
    const weight = short ? 1 : smooth((radius(angle, edge + 5) - skin(angle) + 5) / 11)
    return lerp(1, fraction(cover), edgeFade * weight)
  }
}
