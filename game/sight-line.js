// The iris texture is shifted above the eyeball, and the two rigs need not
// be the same height. Resolve the last few degrees of a mutual glance in
// each skull's own frame, after the breathing and shoulder animation.
import { Quaternion, Vector3 } from 'three'
const a = new Vector3(),
  b = new Vector3(),
  local = new Vector3(),
  axis = new Vector3()
const inverse = new Quaternion(),
  delta = new Quaternion(),
  apply = new Quaternion()
function correct(actor, from, target, weight = actor.pairWeight) {
  if (!weight) return
  const { head, iris } = actor.b
  head.getWorldQuaternion(inverse).invert()
  local.subVectors(target, from).normalize().applyQuaternion(inverse)
  axis.set(iris.position.x, iris.position.y - 0.057, 0.012).normalize()
  delta.setFromUnitVectors(axis, local)
  // Preserve a little natural variation. Limit any single turn if a
  // partner has just changed position or the camera is still settling.
  const error = 2 * Math.acos(Math.min(1, Math.abs(delta.w)))
  if (error < 0.012) return
  const gain = (Math.min(0.295, error - 0.012) * weight) / error
  apply.identity().slerp(delta, gain)
  head.quaternion.multiply(apply)
}
export function glanceAtLens(actor, camera, weight) {
  if (!actor?.b?.iris || weight <= 0) return
  actor.b.iris.getWorldPosition(a)
  correct(actor, a, camera, weight)
}
export function meetEyes(player, guest) {
  if (!player?.b?.iris || !guest?.b?.iris || (!player.pairWeight && !guest.pairWeight)) return
  if (player.pairWeight) player.b.head.quaternion.copy(player.pairBase)
  if (guest.pairWeight) guest.b.head.quaternion.copy(guest.pairBase)
  // Turning a head also moves its eyes. Sample both targets before either
  // rotation, then refine once. Starting from the saved animation pose keeps
  // thumbnails, a full-size photograph and the preview exactly repeatable.
  for (let n = 0; n < 2; n++) {
    player.b.iris.getWorldPosition(a)
    guest.b.iris.getWorldPosition(b)
    correct(player, a, b)
    correct(guest, b, a)
  }
}
