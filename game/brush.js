// Lift fine guard hairs off the closed silhouette. The curves follow the
// measured surface, then arch back into it so both ends hide in the groom.
import { TAU, random, clamp } from './kit.js'
import { profile, distance } from './crown-strands.js'
import { color } from './rig.js'

const keys = ['yan', 'lin', 'zhi', 'gao', 'he', 'qiu', 'EDITOR', 'li', 'ran']

export function brush(layer, a, cut, shift) {
  const rand = random(a.features.seed * 51 + 467019)
  const key = a.id === 'su' ? 'su' : keys[cut]
  const map = profile(key)
  const tinted = color(a.hair, 1)
  const bob = cut === 5 || cut === 6
  const tied = cut === 4
  const side = a.id === 'su' ? -1 : 1
  const swept = cut === 7 || cut === 1 || cut === 2 || bob
  const short = cut === 3
  const silky = cut === 8 || cut === 7
  const count = short ? 177 : tied || silky ? 238 : 203
  for (let i = 0; i < count; i++) {
    const az = (rand() - 0.5) * (i % 5 === 1 ? TAU : 3.917)
    const front = Math.max(0, Math.cos(az))
    const begin = clamp(0.27 + 0.336 * front - 0.46 * (1 - front) + 0.75 * rand(), -0.211, 1.34)
    const direction = Math.sign(az)
    const reach = short
      ? 0.181 + 0.264 * rand()
      : tied
        ? 0.594 + 0.65 * rand()
        : silky
          ? 0.368 + 0.891 * rand()
          : 0.24 + 0.533 * rand()
    const phi0 = cut === 7 ? 0.733 : cut === 2 ? 0.698 : cut === 1 ? 0.487 : bob ? 0.431 : 0.009
    const drift =
      front * (swept ? -side * phi0 : 0.168 * direction) + direction * (tied ? 0.687 : 0.118) * (1 - front)
    const curve = (rand() - 0.5) * 0.147 + 0.066 * Math.sin(4.62 * az)
    const fan = (rand() - 0.5) * 0.16
    const light = rand()
    const sky = i % 9 === 7
    const length = reach * (0.62 + 0.61 * rand())
    const width = (sky ? 0.066 : 0.137) * (0.68 + rand() * 0.967)
    const lift = sky ? 2.85 + 4.16 * rand() : 0.631 + 1.857 * rand()
    const steps = short ? 7 : 11
    const radius = []
    const path = []
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        sine = Math.sin(t * Math.PI)
      // From tip to root for draped cuts. For tied hair continue past the
      // pole along a smooth spherical arc toward the back of the head.
      const u = az + (tied ? 1 : -1) * t * (drift + fan) + curve * sine
      const v = begin + t * length + 0.026 * sine * Math.sin(4.26 * t + i)
      const theta = v > Math.PI * 0.5 ? u + Math.PI : u
      const pitch = v > Math.PI * 0.5 ? Math.PI - v : v
      const r = distance(map, theta, pitch)
      if (r < 71 || pitch < -0.49 || (j > 0 && Math.abs(radius.at(-1) - r) > 11.36)) break
      radius.push(r)
      path.push([
        Math.sin(theta) * Math.cos(pitch),
        Math.sin(pitch) / 0.768,
        (Math.cos(theta) * Math.cos(pitch)) / 0.789,
      ])
    }
    if (path.length < steps + 1) continue
    for (let f = 0; f < (sky ? 1 : 3); f++) {
      const pad = (f - 1) * (0.231 + rand() * 0.782)
      const level = lift + 0.68 * (rand() - 0.5)
      const pts = []
      for (let j = 0; j <= steps; j++) {
        const t = j / steps,
          arc = Math.sin(t * Math.PI)
        const f0 = radius[j],
          smooth = j > 0 && j < steps ? 0.22 * (radius[j - 1] + radius[j + 1]) + 0.56 * f0 : f0
        const r = smooth - 1.831 + arc * (1.91 + level) + 0.32 * Math.sin(6.72 * t + az * 4)
        const [x, y, z] = path[j]
        const offset = pad * (0.19 + 0.92 * arc)
        const w = 0.049 + 0.971 * Math.pow(arc, 0.66)
        pts.push([
          x * r + Math.cos(az) * offset,
          y * r,
          shift + z * r - Math.sin(az) * offset,
          w,
          0.783 + 0.46 * arc,
          0.187 + 0.784 * arc,
        ])
      }
      layer.add(
        pts,
        color(tinted, 0.548 + light * 1.64 + 0.478 * rand()),
        width * (0.674 + rand() * 0.736),
        sky ? 0.829 : 0.611 + 0.357 * rand(),
      )
    }
  }
}
