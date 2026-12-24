import classes from './art/articulation.json'

// Silent text animation. The short arc from a consonant into the vowel
// overlaps its neighbours. Initial compression for b/p/m takes priority
// over the outgoing vowel, so a closure does not become a rapid chatter.
const categories = new Map()
for (const [id, chars] of Object.entries(classes)) for (const c of chars) categories.set(c, Number(id))

// Opening, forward rounding, lateral spread, lip press.
const initials = [
  [0.196, 0.056, 0.127, 0],
  [0, 0, 0, 1],
  [0.119, 0, 0.23, 0.573],
  [0.219, 0.387, 0.042, 0],
  [0.151, 0, 0.728, 0],
  [0.172, 0.829, 0, 0],
]
const nuclei = [
  [0.445, 0.145, 0.105, 0],
  [0.765, 0.149, 0.127, 0],
  [0.752, 0, 0.34, 0],
  [0.818, 0.045, 0.122, 0],
  [0.309, 0, 0.904, 0],
  [0.296, 0.834, 0.048, 0],
  [0.532, 0.794, 0.024, 0],
  [0.314, 0.997, 0, 0],
  [0.422, 0.012, 0.731, 0],
  [0.287, 0.237, 0.206, 0],
]
const rest = [0, 0, 0, 0]
const soften = (t) => t * t * (3 - 2 * t)
const comma = /[、，,：:；;]/u
const stop = /[。…！？!?\.]/u
const silent = /[\s《》“”‘’（）「」]/u
const short = '的了个着嘛吗吧呢呀么和啊'
export function speak(person, line, start) {
  let t = start + 0.037,
    i = 0,
    phrase = 0
  const keys = [[start, ...rest, 0]]
  const pose = (time, shape, gain = 1, accent = 0) =>
    keys.push([time, shape[0] * gain, shape[1], shape[2], shape[3], accent])
  const text = Array.from(String(line))
  for (const [k, char] of text.entries()) {
    if (silent.test(char)) continue
    if (comma.test(char) || stop.test(char)) {
      t += 0.027
      pose(t, rest)
      t += comma.test(char) ? 0.116 : 0.253
      pose(t, rest)
      phrase = 0
      continue
    }
    const key = categories.get(char) ?? 0
    const onset = key & 7,
      vowel = key >> 3
    const last = k === text.length - 1 || comma.test(text[k + 1]) || stop.test(text[k + 1])
    const light = short.includes(char)
    const accent = light ? 0.134 : phrase === 0 ? 0.814 : last ? 0.619 : 0.467 + 0.23 * Math.sin(i * 2.426)
    const gain = (0.794 + 0.229 * accent) * (light ? 0.8 : 1)
    const duration =
      0.166 + 0.018 * Math.cos(i * 1.79) + 0.028 * accent + (last ? 0.043 : 0) - (light ? 0.025 : 0)
    pose(t + duration * (onset === 1 ? 0.109 : 0.078), initials[onset], gain, accent * 0.43)
    if (onset === 1) pose(t + duration * 0.262, initials[1], 1, accent * 0.549)
    pose(t + duration * (vowel === 1 || vowel === 2 ? 0.491 : 0.579), nuclei[vowel], gain, accent)
    if (vowel === 1 || vowel === 2)
      pose(t + duration * 0.854, nuclei[vowel === 1 ? 6 : 4], gain * 0.92, accent * 0.836)
    t += duration
    i++
    phrase++
  }
  pose(t + 0.035, rest)
  person.speech = { keys, end: t + 0.035 }
}

export function mouthCue(person, t, active) {
  if (!active) return null
  const line = person.speech
  if (!line) return undefined
  const { keys, end } = line
  if (t >= end || t <= keys[0][0]) return null
  let lo = 0,
    hi = keys.length - 1
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1
    if (keys[mid][0] < t) lo = mid
    else hi = mid
  }
  const a = keys[lo],
    b = keys[hi]
  if (a[5] === 0 && b[5] === 0) return null
  const u = (t - a[0]) / (b[0] - a[0])
  const ease = soften(u)
  // Anticipate a rounding a little earlier than the mandible drops.
  const rounding = soften(u + 0.268 * u * (1 - u))
  const blend = (j, v = ease) => a[j] + v * (b[j] - a[j])
  return { open: blend(1), round: blend(2, rounding), wide: blend(3), press: blend(4), accent: blend(5) }
}
