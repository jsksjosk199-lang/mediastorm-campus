// One clock controls a person's wrists, glance, and the editor's timeline.
// Input is dwell on a subject's face, never an event from the webcam.
export const takeRate = 24
export const reelLength = 144
const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
const smooth = (v, lo, hi) => {
  const p = clamp((v - lo) / (hi - lo), 0, 1)
  return p * p * (3 - 2 * p)
}
// Use one stroke for both the rigid keycap and the pad of the thumb.
// Progress up to 0.62 is the approach: the plastic stays still until contact.
export const padArrival = (v) => smooth(v, 0, 0.62)
export const capTravel = (v) => smooth(v, 0.62, 1) * 0.00182
// The editor selects clip 2 on V1 and clicks back into clear space on
// V3. The mouse, wrist, cursor and selection all stop on this same clock.
export function mousePass(clock, p = {}) {
  const u = clock / takeRate
  const arc = (a, b, c, d) => smooth(u, a, b) * (1 - smooth(u, c, d))
  const reach = arc(0.42, 1.021, 4.43, 5.076)
  const aim = arc(1.217, 1.895, 3.013, 3.721)
  const correction = arc(1.606, 1.929, 2.095, 2.268)
  const follow = arc(2.65, 2.97, 3.13, 3.532)
  p.grip = reach
  p.lift = Math.sin(Math.PI * reach) * (1 + 2.37 * reach ** 14)
  p.x = -0.015 * aim + 0.0017 * correction - 0.0017 * follow
  p.z = 0.0053 * aim + 0.0006 * correction - 0.003 * follow
  p.cursorX = 897 + 14700 * p.x
  p.cursorY = 445 + 14800 * p.z
  p.click = arc(2.149, 2.231, 2.303, 2.39) + arc(3.799, 3.889, 3.98, 4.07)
  p.selected = u >= 2.231 && u < 3.889
  return p
}
const holdAt = 0.307,
  backAt = 0.514,
  minimum = 0.671
export function newTake(desk = 12) {
  return {
    desk,
    stage: 'work',
    elapsed: 0,
    dwell: 0,
    missed: 0,
    count: 0,
    encounters: 0,
    away: 0,
    grin: 0,
    clearEyes: 0,
    clock: 0,
    mouse: desk === 12 ? mousePass(0) : null,
    hold: false,
    onset: 0,
    frame: 0,
    gaze: 0,
    turn: 0,
    fingers: 0,
    shoulder: 0,
    listen: 0,
    answer: 0,
    holdFrame: null,
    clip: null,
    press: 0,
    release: 99,
    contact: false,
    aimed: false,
  }
}
const delayFor = (t) => (t.desk === 12 ? [0.17, 0.209, 0.178][t.count % 3] : 0.183 + 0.014 * (t.desk % 4))
function advance(t, seconds) {
  t.clock = (t.clock + seconds * takeRate) % reelLength
  t.frame = Math.floor(t.clock + 1e-8) % reelLength
}
export function stepTake(t, seconds, aimed, dialog = false) {
  if (!Number.isFinite(seconds) || seconds <= 0) return
  const before = t.hold
  if (dialog) aimed = true
  t.missed = aimed ? 0 : t.missed + seconds
  if (!aimed && t.stage === 'work') {
    t.away += seconds
    if (t.away > 25) t.encounters = 0
  }
  t.dwell = aimed ? t.dwell + seconds : 0
  let rest = seconds
  if (t.stage === 'work') {
    const delay = dialog ? 0 : delayFor(t)
    const start = aimed && t.dwell + 1e-8 >= delay
    const part = start ? Math.min(seconds, Math.max(0, seconds - (t.dwell - delay))) : seconds
    advance(t, part)
    rest -= part
    if (start) {
      t.stage = 'turn'
      t.elapsed = 0
      t.count++
      if (!dialog) t.encounters++
      t.away = 0
      t.holdFrame = null
      t.onset = t.clock
    }
  }
  if (t.stage === 'turn' || t.stage === 'watch') {
    const start = t.elapsed
    t.elapsed += rest
    const lookAway = Math.max(minimum, t.elapsed - t.missed + 0.217)
    rest = !aimed ? Math.max(0, t.elapsed - lookAway) : 0
    t.elapsed -= rest
    advance(t, Math.max(0, Math.min(t.elapsed, holdAt) - start))
    if (t.elapsed >= holdAt - 1e-8) {
      if (!t.hold) t.holdFrame = t.frame
      t.hold = true
      t.stage = 'watch'
    }
    if (rest > 0) {
      t.elapsed = 0
      t.stage = 'return'
      t.dwell = 0
    }
  }
  if (t.stage === 'return') {
    t.elapsed += rest
    if (aimed && t.dwell > 0.093 && t.elapsed < 0.307) {
      // A small correction in framing must not advance the cut or
      // trigger a second surprised look while the same person is pausing.
      t.stage = 'watch'
      t.elapsed = 1.86
    } else if (t.elapsed + 1e-8 >= backAt) {
      t.stage = 'work'
      t.hold = false
      t.dwell = 0
      advance(t, Math.max(0, t.elapsed - backAt))
      t.elapsed = 0
    }
  }
  const u = t.elapsed
  const watching = t.stage === 'watch' || t.stage === 'turn'
  const returning = t.stage === 'return'
  const ramp = (a, b, c, d) => (watching ? smooth(u, a, b) : returning ? 1 - smooth(u, c, d) : 0)
  t.gaze = ramp(0, 0.093, 0, 0.154)
  t.turn = ramp(0.083, 0.591, 0.05, 0.484)
  t.shoulder = ramp(0.145, 0.646, 0.013, 0.491)
  t.fingers = ramp(0.167, holdAt, 0.318, backAt)
  t.answer = watching ? smooth(u, 0.061, 0.226) * (1 - smooth(u, 0.377, 0.91)) : 0
  t.listen = watching ? smooth(u, 0.412, 0.827) * (1 - smooth(u, 1.24, 2.25)) : 0
  // A familiar camera gets an earlier, warmer reply. A quick correction
  // in framing never counts as a new visit. Fade out from the actual pose.
  const news = t.encounters < 2
  const warmth = news ? 0.216 : t.encounters % 3 === 2 ? 0.829 : 0.965
  const smile = watching
    ? warmth * smooth(u, news ? 0.519 : 0.321, news ? 0.962 : 0.819) * (1 - 0.912 * smooth(u, 1.517, 3.177))
    : 0
  t.grin += (smile - t.grin) * (1 - Math.exp(-seconds * (watching ? 23 : 8.7)))
  t.clearEyes = watching ? smooth(u, 0.186, 0.442) * (1 - smooth(u, 1.261, 1.545)) : 0
  t.contact = watching && u >= 0.454 && u <= 1.231
  if (before && !t.hold) t.release = 0
  else t.release += seconds
  t.press = watching
    ? smooth(u, 0.197, holdAt) * (1 - smooth(u, holdAt + 0.024, 0.461))
    : returning
      ? smooth(u, 0.372, backAt)
      : 1 - smooth(t.release, 0.014, 0.121)
  if (t.mouse) mousePass(t.clock, t.mouse)
  return before === t.hold ? '' : t.hold ? 'pause' : 'resume'
}
export function timeCode(n) {
  return '01:00:' + String(Math.floor(n / 24)).padStart(2, '0') + ':' + String(n % 24).padStart(2, '0')
}
