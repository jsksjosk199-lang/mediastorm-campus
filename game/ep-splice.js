// Timeline geometry shared by the monitor, the trim tools and the
// automatic fit. All source ranges are half-open and span at least 1s.
import { sourceFrames, takeById, totalFrames, atFrame } from './episode-spec.js'
import { framePose, rings, matchError } from './ep-move.js'
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
export const lengths = (d) => d.cuts.map(([a, b]) => b - a)
export const startOf = (d, i) =>
  lengths(d)
    .slice(0, i)
    .reduce((a, b) => a + b, 0)
export const shotIn = (ep, d, i) => takeById(ep, i, d.ids[i])
export function trim(d, i, side, frame) {
  const pair = d.cuts[i]
  const j = side ? 1 : 0
  pair[j] = j
    ? clamp(Math.round(frame), pair[0] + 24, sourceFrames)
    : clamp(Math.round(frame), 0, pair[1] - 24)
  return startOf(d, i + (j ? 1 : 0)) - j
}
export const cleanFit = () => [1000, 0, 0]
export function crop(fit, dim, value) {
  const t = fit.slice()
  if (dim === 0) t[0] = clamp(Math.round(value), 1000, 2000)
  else t[dim] = Math.round(value)
  const max = Math.floor((t[0] - 1000) / 2)
  for (let i of [1, 2]) t[i] = clamp(t[i], -max, max) || 0
  return t
}
const framed = (p, k) => {
  const x = (p.x - 0.5) * k,
    y = (p.y - 0.5) * k
  return crop(crop([k, 0, 0], 1, -x), 2, -y)
}
export function diameter(ep, d) {
  const [left, right] = rings(ep, d),
    fit = matchError(ep, d)
  return { left, right, ...fit, close: fit.error < 0.016 && fit.oblique < 0.064 }
}
// Search for front-facing frames close to the user's marks. Only move the
// two inner trims when explicitly requested. Scale and translate the two
// sources without mirroring or inventing pixels outside either frame.
function alignFrames(ep, d) {
  for (let i of [1, 2]) {
    const boundary = d.cuts[i]
    const a = i === 1 ? boundary[0] + 23 : 0
    const b = i === 1 ? sourceFrames - 1 : boundary[1] - 24
    const current = i === 1 ? boundary[1] - 1 : boundary[0]
    let best = Infinity,
      at = current
    const take = shotIn(ep, d, i)
    for (let f = a; f <= b; f++) {
      const { ring: r } = framePose(i, take, f)
      const value =
        (Math.abs(current - f) / 119) * 0.169 +
        r.oblique * 0.98 +
        Math.abs(Math.log2(r.h / 0.855)) +
        0.144 * Math.hypot(r.x - 0.5, r.y - 0.5)
      if (value < best) {
        best = value
        at = f
      }
    }
    trim(d, i, i === 1, at + (i === 1 ? 1 : 0))
  }
}
export function centre(ep, d, adjustCuts = true) {
  if (adjustCuts) alignFrames(ep, d)
  d.adjust = [cleanFit(), cleanFit()]
  const [a, b] = rings(ep, d)
  let best = null,
    minimum = Infinity
  const h = Math.max(a.h, b.h)
  // In displaced frames the best correspondence may be off centre. Each
  // scale admits a bounded interval of reachable positions in x and y.
  const position = (p, q, k1, k2) => {
    const f = framed(p, k1),
      g = framed(q, k2)
    for (let n = 1; n < 3; n++) {
      const key = n === 1 ? 'x' : 'y'
      const x = (p[key] - 0.5) * k1,
        y = (q[key] - 0.5) * k2
      const u = (k1 - 1000) * 0.5,
        v = (k2 - 1000) * 0.5
      const start = Math.max(x - u, y - v),
        end = Math.min(x + u, y + v)
      const aim = start > end ? (start + end) * 0.5 : clamp(0, start, end)
      f[n] = clamp(Math.round(aim - x), -u, u) || 0
      g[n] = clamp(Math.round(aim - y), -v, v) || 0
    }
    return [f, g]
  }
  for (let i = 0; i <= 100; i++) {
    const goal = h * (1 + i * 0.01)
    const k1 = 2 * clamp(Math.round((goal * 500) / a.h), 500, 1000)
    const k2 = 2 * clamp(Math.round((goal * 500) / b.h), 500, 1000)
    const pair = position(a, b, k1, k2)
    const p = diameter(ep, { ...d, adjust: pair })
    const loss =
      p.error + (0.053 * (k1 + k2 - 2000)) / 2000 + 0.013 * Math.hypot(0.5 - p.left.x, 0.5 - p.left.y)
    if (loss < minimum) {
      best = pair
      minimum = loss
    }
    if (p.error < 0.00066) break
  }
  d.adjust = best
  return diameter(ep, d)
}
export function playPlan(d, k) {
  const total = totalFrames(d)
  k = clamp(Math.floor(k), 0, total - 1)
  const item = atFrame(d, k)
  const { i, elapsed } = item
  let mix = 0
  // Neutral cut, four-frame flash, or a six-frame overlap. Preserve the
  // actual marked edit point even when one side is a 24-frame insert.
  if (i === 2 && d.join === 2 && elapsed < 6) mix = 1 - (elapsed + 1) / 7
  const flash = d.join === 1 ? Math.max(0, 1 - Math.abs(k - (startOf(d, 2) - 0.5)) / 2.71) ** 1.34 : 0
  return { ...item, k, total, mix, flash }
}
