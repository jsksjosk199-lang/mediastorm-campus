// The channel curves behind the outlying hills. Stations run in metres
// along the centreline, independent of animation frame cadence.
import { BANK_A, BANK_B } from './traceway.js'
const limit = 1528,
  span = 3056,
  step = 2
export const waterY = -4.2
export function bend(x) {
  const u = Math.max(0, Math.min(1, (Math.abs(x) - 832) / 728))
  return u * u * (3 - 2 * u) * (x < 0 ? -464 : 362)
}
const lengths = new Float64Array(span / step + 1)
for (let i = 1; i < lengths.length; i++) {
  const x = i * step - limit
  lengths[i] = lengths[i - 1] + Math.hypot(step, bend(x) - bend(x - step))
}
export const length = lengths[lengths.length - 1]
const station = lengths[limit / step]
export const craft = [
  {
    type: 'ferry',
    length: 32.4,
    width: 8.04,
    height: 10.7,
    lane: 368,
    speed: 7.41,
    begins: [-182, 906, -1276],
  },
  {
    type: 'freight',
    length: 44,
    width: 9.11,
    height: 10.11,
    lane: 340,
    speed: -4.73,
    begins: [129, -792, 1252],
  },
  {
    type: 'tender',
    length: 10.37,
    width: 3.26,
    height: 3.53,
    lane: 393,
    speed: 16.09,
    begins: [-516, 238, 1181, -1471],
  },
  {
    type: 'launch',
    length: 12.76,
    width: 3.83,
    height: 4.38,
    lane: 312,
    speed: -13.26,
    begins: [-304, 393, 1209, -1345],
  },
]
export const fleets = craft.flatMap((config, model) =>
  config.begins.map((origin, i) => ({ config, model, origin, seed: 3.736 * i + 28.713 * model })),
)
export function sailing({ config, origin, seed }, time, out = {}) {
  const course = station + origin + config.speed * time
  const s = course - length * Math.floor(course / length)
  let lo = 0,
    hi = lengths.length - 1
  while (hi > lo + 1) {
    const i = (lo + hi) >> 1
    if (lengths[i] < s) lo = i
    else hi = i
  }
  const u = (s - lengths[lo]) / (lengths[hi] - lengths[lo])
  const x = (lo + u) * step - limit
  const slope = (bend(x + 1) - bend(x - 1)) * 0.5
  const wave = Math.sin(1.118 * time + seed) + 0.383 * Math.sin(2.12 * time + seed * 3.1)
  const hull = config.width > 5
  out.x = x
  out.z = config.lane + bend(x)
  out.y = waterY + wave * (hull ? 0.062 : 0.121)
  out.heading = -Math.atan(slope) + (config.speed < 0 ? Math.PI : 0)
  out.roll = (0.882 * Math.cos(time * 0.872 + seed) + 0.116 * wave) * (hull ? 0.018 : 0.056)
  out.pitch =
    (wave * 0.81 + Math.cos(time * 1.43 + seed)) * (hull ? 0.0055 : 0.016) + (hull ? 0.002 : 0.028)
  out.scale = Math.max(0, Math.min(1, (limit - 10 - Math.abs(x)) * 0.01))
  return out
}
export const clearWidth = (p) => Math.min(p.z - bend(p.x) - BANK_A, BANK_B + bend(p.x) - p.z)
