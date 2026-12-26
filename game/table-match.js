import { V, PI, clamp } from './kit.js'
import { arriveAtTable } from './table-arrival.js'
import { tracksuit } from './gym-kit.js'
import { onCourt, rallyPose, restPaddles } from './paddle-pose.js'
import { rallyTime } from './rally.js'

// Borrow the actual player and the colleague from the floor above. Return
// clothes and tools intact, including the role's stowed camera.
export function playAtTable(g, preview = false, hold = null) {
  const o = g.staff.find((a) => a.id === 'zhi'),
    partner = o.actor
  const user = g.population.player[g.state.role]
  const actors = [partner, user]
  // The grey tee and the blue warm-up jacket stay legible from both
  // sides of the table. A photographer's sling cannot cross their swing.
  const changeBack = [tracksuit(partner, 6), tracksuit(user, 4)]
  const entrance = preview ? arriveAtTable(g, actors, hold) : null
  const table = g.world.ping
  const space = V(),
    aim = V()
  const camera = () => {
    const s = g.gameBall,
      aspect = g.camera.aspect,
      small = aspect < 0.96
    if (s.review) {
      const dt = rallyTime(s) - s.legs[s.review.leg].end
      // The ball crosses the rubber near the middle of the frame. With
      // reduced motion the replay keeps a single static inspection angle.
      const pan = g.p.settings.reduce ? 1 : clamp((dt + 0.88) / 0.88, 0, 1)
      const slide = pan * pan * (3 - 2 * pan)
      onCourt(space, table, 0.616 + 0.138 * slide, 1.276, 1.073)
      onCourt(aim, table, 0.714 + 0.618 * slide, 1.037, -0.194)
      const fov = (2 * Math.atan(0.518 / Math.min(aspect, 1.54)) * 180) / PI
      return g.lookBetween(space, aim, fov)
    }
    const other = g.rallyReverse
    if (small) {
      onCourt(space, table, (other ? -1 : 1) * 3.94, 2.072, 1.336)
      onCourt(aim, table, other ? 0.02 : -0.02, 0.912, -0.082)
      return g.lookBetween(space, aim, Math.min(91, (2 * Math.atan(0.502 / aspect) * 180) / PI))
    }
    onCourt(space, table, (other ? 1 : -1) * 1.21, 1.656, 3.34)
    onCourt(aim, table, 0.427 * (other ? 1 : -1), 0.779, 0)
    const aspectAngle = (2 * Math.atan(0.838 / aspect) * 180) / PI
    return g.lookBetween(space, aim, Math.max(46, aspectAngle))
  }
  return {
    actors,
    entrance,
    guest: o,
    camera,
    draw() {
      for (const m of g.staff) m.actor.group.visible = false
      if (entrance) entrance.draw()
      else rallyPose(g.world.ping, actors, g.gameBall)
    },
    leave() {
      restPaddles(g.world.ping)
      changeBack.forEach((restore) => restore())
      partner.group.position.set(o.x, o.y + 0.016, o.z)
      partner.group.rotation.set(0, o.angle, 0)
      user.group.visible = false
      g.rallyReverse = false
      g.tableMatch = null
    },
  }
}
