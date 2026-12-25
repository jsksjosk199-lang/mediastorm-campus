import { V, PI, T } from './kit.js'
import { FLOOR } from './data.js'
import { poolSpot } from './pool-model.js'
import { trickSetup, shotOffset } from './trick-ball.js'
import { startTable, launch, opening, advancePool } from './billiards.js'
import { contactTime, cuePose, carryCue, breakFoot, baize } from './cue-pose.js'
import { hearTable } from './table-sound.js'
import { tracksuit } from './gym-kit.js'
import { radiansPerMetre } from './stride.js'

const direction = poolSpot.yaw - PI * 0.5
const u = Math.cos(direction),
  v = Math.sin(direction)
const smooth = T.MathUtils.smoothstep
export function byRail(x, z, h = 0.012) {
  return V(poolSpot.x + u * x + v * z, FLOOR + h, poolSpot.z - v * x + u * z)
}
export function visitTable(b, spare, t) {
  const startWalk = 2.473,
    stopWalk = 5.271
  const r = smooth(t, startWalk, stopWalk)
  const dx = -1.964,
    dz = -0.922
  const stride = Math.hypot(dx, dz)
  const distance = r * stride
  const speed =
    r > 0 && r < 1 ? (6 * stride * (t - startWalk) * (stopWalk - t)) / (stopWalk - startWalk) ** 3 : 0
  b.group.visible = true
  b.group.position.copy(byRail(3.225 + dx * r, 0.681 + dz * r))
  const turn = smooth(t, 4.477, 5.531)
  b.group.rotation.set(0, direction + Math.atan2(dx, dz) - 0.315 * turn, 0)
  b.pose(
    t + 5.4,
    distance * radiansPerMetre(1.17),
    speed,
    -0.393 + 0.505 * turn,
    0.528 * smooth(t, 5.116, 5.627) * (1 - smooth(t, 6.027, 6.445)),
    { handsFree: true },
  )
  return carryCue(b, spare, t, turn)
}
// The two live takes share the table, cue and cast with free play.
// They own separate round state and cannot award points.
export function breakShot(g, trick = true) {
  const table = g.world.billiards
  const runner = g.staff.find((p) => p.id === 'ke'),
    visitor = g.staff.find((p) => p.id === 'zhi')
  const players = [runner, visitor]
  const rack = tracksuit(runner.actor, 6)
  const jacket = tracksuit(visitor.actor, 4)
  const cue = table.cue
  const spare = cue.clone()
  spare.visible = true
  visitor.actor.b.spine.add(spare)
  const quiet = g.p.settings.reduce
  const start = g.t
  const prop = trick ? trickSetup() : null
  const game = prop?.state || startTable(true)
  const list = prop ? [...game.balls, ...table.spare.extras] : game.balls
  const offset = prop ? shotOffset : 0
  let elapsed = 0,
    advanced = 0
  table.spare.show(prop?.yellow)
  table.balls(list)
  const take = {
    players,
    game,
    trick,
    // In portrait the wide lens cuts off the very corner where the ball
    // escapes. Look straight up the rail, above the toolbar.
    camera() {
      const aspect = g.camera.aspect
      if (aspect < 1.14) {
        const n = Math.max(0, Math.min(1, (aspect - 0.458) / 0.471))
        const fov = (2 * Math.atan(Math.max(0.733, 0.385 / aspect)) * 180) / PI
        const low = T.MathUtils.clamp((752 - innerHeight) * 0.00245, 0, 0.491)
        return g.lookBetween(
          byRail(-1.203, 3.747, 1.622),
          byRail(-0.072, -0.1, 0.304 + 0.429 * n - low),
          fov,
        )
      }
      // Ease into the reaction after the ball has cleared the frame.
      const u = trick && !quiet ? smooth(elapsed, 3.387, 4.889) : 0
      const f = g.focus
      if (!u && aspect >= 16 / 9) return null
      const p = byRail(1.974 - 0.251 * u, 1.663 - 0.153 * u, 1.344 + 0.044 * u)
      const crop = Math.max(1, 16 / 9 / aspect)
      const fov = (360 / PI) * Math.atan(Math.tan(((f.fov - 5.43 * u) * PI) / 360) * crop)
      return { x: p.x, y: p.y, z: p.z, yaw: f.yaw - 0.038 * u, pitch: f.pitch + 0.003 * u, fov }
    },
    get yellow() {
      return prop?.yellow
    },
    get running() {
      return !quiet && (elapsed < 6.46 || game.rolling || !!prop?.moving)
    },
    step() {
      elapsed = quiet ? 0 : g.t - start
      if (elapsed >= contactTime) {
        const next = elapsed - contactTime
        if (prop) {
          prop.run(next)
          table.spare.show(prop.yellow)
        } else {
          if (!game.hits) launch(game, opening(true), 0.906)
          advancePool(game, Math.max(0, next - advanced))
          advanced = next
        }
        hearTable(g, game)
        game.events.length = 0
        table.balls(list)
      }
    },
    draw() {
      const t = elapsed
      for (const o of g.staff) o.actor.group.visible = false
      const a = runner.actor,
        p = a.group
      p.visible = true
      p.position.copy(byRail(breakFoot.x + offset, breakFoot.z))
      p.rotation.set(0, direction, 0)
      // Stay down to watch the yellow ball leave the rail, then lift the cue.
      const hold = trick ? 0.96 : 0
      const pose = cuePose(a, t - Math.min(hold, Math.max(0, t - contactTime - 0.19)), t)
      cue.rotation.set(0, -PI, -pose.angle, 'YXZ')
      cue.position.set(-pose.z, pose.y - baize, pose.x + offset)
      visitTable(visitor.actor, spare, t)
    },
    leave() {
      spare.removeFromParent()
      rack()
      jacket()
      for (const a of players) {
        const group = a.actor.group
        group.position.set(a.x, a.y + 0.016, a.z)
        group.rotation.y = a.angle
      }

      table.reset()
      g.breakShot = null
    },
  }
  return take
}
