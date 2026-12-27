import { PI } from './kit.js'
import { FLOOR } from './data.js'
import { sink, pausePose } from './rest-pose.js'
import { slotZ, seatTop, stoolX, fullZ, gripLevel, gripX, gripZ, stepAt } from './stool-path.js'

// The X marks the centre of the solid top. The cut starts with both feet
// planted in front of it. The window-chair rig supplies the two-link knee solve.
export function stoolBend(u, scale, rising = false) {
  const pose = sink(u, scale, rising)
  // A rigid top does not sag like the lounge cushion. Keep the heels closer
  // to the hips. The offset is the thickness of the clothed seat of each rig.
  const rest =
    seatTop + 0.08365 + 0.00165 * stepAt(scale, 0.958, 0.989) - 0.00734 * stepAt(scale, 1.002, 1.021)
  pose.heel = 0.572
  pose.stagger = 0.012
  pose.reach = 0.131 + (pose.reach - 0.131) * 0.7561
  pose.hipHeight = rest + (0.909 * scale - rest) * (1 - stepAt(u, 0.044, 0.789))
  pose.lean += 0.247 * pose.recline
  return pose
}

export function onStool(actor, side, pose, time, look, shot) {
  pausePose(actor, pose, time, look, shot)
  actor.group.position.set(stoolX(side), FLOOR + 0.012, fullZ + 0.066 - pose.reach)
  actor.group.rotation.set(0, PI, 0)
  if (side < 0 && shot === 0) {
    actor.b.head.rotation.y *= -1
    actor.b.spine.rotation.y *= -1
  }
  if (shot === 1) actor.b.head.rotation.y -= (0.153 + 0.163 * side) * look
}

export function placePalm(hand, side, state) {
  const a = hand.mount
  a.visible = !state.cut
  if (state.cut) return
  const free = 1 - state.grip
  const swing = stepAt(free, 0.054, 1)
  hand.pinch(2, 0.842 * stepAt(free, 0, 0.104))
  a.rotation.set(-PI / 2 - 0.06 * swing, side * 0.133 * swing, 0, 'YXZ')
  a.position.set(
    stoolX(side) + side * (gripX + 0.226 * swing),
    FLOOR + gripLevel + 0.145 * swing,
    state.z + gripZ + 0.382 * free,
  )
}

export function resetStool(bay) {
  bay.move(slotZ, 0)
}
