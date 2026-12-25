// A sixteen-second rehearsal, cut in the camera, never a movie texture.
// Only the pace of the stretch changes. Footsteps, breathing, speech, blinking,
// and pausing use the elapsed clock. All views share the very same actors.
import { cycle, bar } from './stretch-pose.js'

const cues = [
  [0, 1],
  [110, 2],
  [492, 0],
  [652, 2],
  [884, 3],
]
const last = 988
const ease = (t) => (3 - 2 * t) * t * t
export function followAt(seconds) {
  const f = 60 * seconds + 1e-6
  let shot = 1
  for (const [start, lens] of cues) if (f >= start) shot = lens
  let time
  if (f < 110) {
    // Hold the stretch for a beat before letting the hands part.
    const release = Math.max(0, Math.min(1, (f - 78) / 36))
    time = 2 * bar + 2.045 + 0.427 * seconds + 0.286 * ease(release)
  } else if (f < 696) time = cycle + 2.553 + 0.523 * ease((f - 110) / 586)
  else if (f < 896) time = cycle + 3.076 + (bar + 2.945 - 3.076) * ease((f - 696) / 200)
  else time = cycle + bar + 2.945 + (f - 896) * 0.0061
  return { shot, time, finished: f >= last }
}

export function elapsed(g) {
  const l = g.stretch
  return l.quiet ? l.still : (l.pause ?? g.t) - l.start
}
export function rehearsal(g) {
  const l = g.stretch
  const t = elapsed(g)
  if (l.follow === undefined) return { shot: l.shot, time: t + (l.offset || 0) }
  return followAt(t - l.follow)
}
export function dropFollow(g) {
  const l = g.stretch
  if (l.follow === undefined) return
  // Do not pop to another pose when switching to the handheld camera.
  l.offset = rehearsal(g).time - elapsed(g)
  l.follow = undefined
}
