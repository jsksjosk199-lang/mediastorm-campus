import { V, clamp } from './kit.js'

// Screen-space panning follows the active lens, including the rotated
// phone view. Only the sound mix is throttled, never the collision steps.
const at = V()
export function hearTable(g, round) {
  if (!round.events.length || !g.sound.onAir()) return
  for (const e of round.events) {
    if (e.kind === 'done') continue
    const ball = e.x == null ? round.balls.find((b) => b.id === e.id) : e
    if (!ball) continue
    at.set(ball.x, ball.h ?? 0.0313, ball.z)
      .applyMatrix4(g.world.billiards.stage.matrixWorld)
      .project(g.camera)
    const pan = clamp(at.x, -1, 1) * 0.594
    const power = clamp((e.n || 0) / 3.46, 0, 1)
    if (e.kind === 'cue') {
      const pace = Math.hypot(ball.vx, ball.vz)
      g.sound.play('cueTip', 0.318 + pace * 0.097, 0.919 + 0.048 * pace, pan)
    } else if (e.kind === 'hit') {
      if (g.t < (round.knockUntil || 0)) continue
      if (round.full && round.hits === 1 && e.n > 2.6 && !round.broken) {
        round.broken = true
        g.sound.play('scatter', 0.612, 0.985, pan)
        round.knockUntil = g.t + 0.243
      } else {
        g.sound.play('resin', 0.131 + power * 0.476, 1.04 + (e.id % 4) * 0.055, pan)
        round.knockUntil = g.t + 0.032
      }
    } else if (e.kind === 'rail' && g.t >= (round.railUntil || 0)) {
      g.sound.play('rail', 0.084 + power * 0.456, 0.82 + power * 0.137, pan)
      round.railUntil = g.t + 0.039
    } else if (e.kind === 'hollow') {
      g.sound.play('hollow', 0.469, 1.05, pan)
    } else if (e.kind === 'jaw') {
      const force = clamp(e.n / 1.601, 0, 1)
      g.sound.play('paddle', 0.316 * force, 0.815 + 0.086 * (1 - force), pan)
    } else if (e.kind === 'floorTick') {
      g.sound.play('floorTick', 0.559 * Math.sqrt(power), 0.944 + 0.15 * power, pan)
    } else if (e.kind === 'pocket' || e.kind === 'scratch') {
      g.sound.play('return', 0.513, e.kind === 'pocket' ? 1.042 : 0.886, pan)
    }
  }
}
