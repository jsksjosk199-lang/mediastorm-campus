// The equipment manager uses his normal body and hands. The target is in
// shelf space, with metres along the rail, up and out from the wall.
import { T, V, clamp } from './kit.js'
import { wallX, wallZ } from './archive-wall.js'

const down = V(0, -1, 0),
  along = V(),
  outside = V(),
  normal = V(),
  pole = V(),
  delta = V()
const start = V(),
  end = V(),
  elbow = V(),
  finger = V(),
  tip = V(),
  wrist = V()
const frame = new T.Matrix4(),
  parent = new T.Quaternion(),
  upper = new T.Quaternion(),
  fore = new T.Quaternion(),
  align = new T.Quaternion()
const rest = new T.Euler()
const pose = [
  [0.18, -0.27, 0.457, 0.664, 0.217, 0.363, 0.376, -0.067, 0.158],
  [0.136, 0.01, 0.126, 0.006, 0.01, 0.113, -0.03, 0, 0.172],
  [0.091, 0.024, -0.93, 0.029, -0.005, -1.07, 0.01, 0, -0.538],
  [-0.051, 0.036, -0.918, 0.012, 0.086, -1.166, -0.01, 0.009, -0.64],
  [-0.16, 0.216, -0.989, 0.044, 0.108, -1.213, -0.047, 0.055, -0.702],
]
function digits(b, t) {
  for (let i = 0; i < 5; i++) {
    const p = pose[i]
    for (let k = 0; k < 3; k++) {
      const f = b['digit1_' + i + '_' + k],
        j = k * 3
      f.rotation.set(p[j], p[j + 1], p[j + 2] - (i === 1 ? 0.79 : 0) * (1 - t))
    }
  }
  // Tip in the last index joint's frame of the male hand.
  tip.set(-0.010776, -0.024246, 0.002694)
  for (let j = 2; j >= 0; j--) {
    const joint = b['digit1_1_' + j]
    joint.updateMatrix()
    tip.applyMatrix4(joint.matrix)
  }
}
const offset = -0.554,
  away = 0.424,
  level = 0.016,
  angle = -2.543
export function showCase(actor, stroke, time, reduced = false, words = null) {
  if (!actor?.b || !stroke) return
  const { b, group, look } = actor
  const t = reduced ? 0 : time
  group.visible = true
  group.position.set(wallX - away, level, wallZ + offset + stroke.shift)
  group.rotation.y = angle - Math.PI / 2
  const progress = stroke.strength
  const cue = reduced ? null : words
  actor.pose(t, 2.79 * progress, 1.04 * 4 * progress * (1 - progress), 0, cue ? 0.86 : 0, {
    cue,
    focus: 0.77,
  })
  const mark = stroke.at,
    lean = clamp((stroke.shift - mark.x - 0.73) / 0.5, 0, 1)
  b.spine.rotation.set(0.112 + lean * 0.089, 0.306 * lean - 0.223, 0.045 + lean * 0.036)
  // Lead a change of direction with the eyes. Work in the space of the
  // bending torso so its rotation doesn't get added to the head twice.
  const gaze = stroke.gaze
  b.head.getWorldPosition(start)
  b.spine.getWorldQuaternion(parent).invert()
  delta
    .set(wallX - gaze.z, gaze.y, wallZ + gaze.x)
    .sub(start)
    .applyQuaternion(parent)
    .normalize()
  b.head.quaternion.setFromEuler(
    rest.set(
      -clamp(Math.asin(delta.y), -0.25, 0.597),
      clamp(Math.atan2(delta.x, delta.z), -0.751, 0.751),
      0.028,
      'YXZ',
    ),
  )
  digits(b, stroke.strength)
  // Solve directly to the pad. Include the hand and its finger curl
  // in the effective forearm so a rigid wrist never has to fold back to
  // compensate for a short reach. The two circle intersections are fixed
  // by the low elbow pole and the plane of the palm.
  const shoulder = b.arm1,
    lower = b.elbow1,
    hand = b.hand1
  hand.quaternion.setFromEuler(rest.set(0.07 + 0.083 * lean, -0.024, 0.057 - 0.138 * lean, 'XYZ'))
  finger.copy(tip).applyQuaternion(hand.quaternion).add(hand.position)
  const L = lower.position.length() * look.tall,
    R = finger.length() * look.tall
  shoulder.getWorldPosition(start)
  end.set(wallX - mark.z, mark.y, wallZ + mark.x)
  delta.subVectors(end, start)
  const D = delta.length()
  delta.normalize()
  const h = clamp((D * D + L * L - R * R) / (2 * D), -L, L)
  const rise = Math.sqrt(Math.max(0, L * L - h * h))
  pole.set(0.241, -1, 0.33).addScaledVector(delta, -pole.dot(delta)).normalize()
  elbow.copy(start).addScaledVector(delta, h).addScaledVector(pole, rise)
  along.subVectors(start, elbow).normalize()
  outside.subVectors(end, elbow).normalize()
  normal.crossVectors(along, outside).normalize()
  outside.crossVectors(normal, along)
  upper.setFromRotationMatrix(frame.makeBasis(normal, along, outside))
  align.setFromUnitVectors(normal.copy(lower.position).normalize(), down)
  upper.multiply(align)
  shoulder.quaternion.multiplyQuaternions(parent, upper)
  along.subVectors(elbow, end).normalize()
  outside.set(0.012, 1, 0.233).addScaledVector(along, -along.dot(outside)).normalize()
  normal.crossVectors(along, outside)
  fore.setFromRotationMatrix(frame.makeBasis(normal, along, outside))
  fore.multiply(align.setFromUnitVectors(finger.normalize(), down))
  lower.quaternion.multiplyQuaternions(upper.invert(), fore)
  wrist.copy(end).sub(tip.applyQuaternion(hand.quaternion).applyQuaternion(fore).multiplyScalar(look.tall))
  return group.worldToLocal(wrist)
}
