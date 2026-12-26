import { V, T, clamp } from './kit.js'
const up = V(0, 1, 0),
  poseQ = new T.Quaternion()
// Ankle IK keeps the toes planted as the hips shift through contact.
export function markFoot(a, s, span, dz, angle) {
  const b = a.b,
    foot = b['ankle' + s],
    hip = b['hip' + s],
    knee = b['knee' + s]
  const dx = span * s - b.root.position.x
  const dy = b.root.position.y - 0.093
  const length = Math.hypot(dx, dy),
    d = Math.hypot(length, dz)
  const u = knee.position.length(),
    v = foot.position.length()
  const bend1 = Math.acos(clamp((d * d + u * u - v * v) / (2 * u * d), -1, 1))
  const bend2 = Math.acos(clamp((d * d + v * v - u * u) / (2 * v * d), -1, 1))
  const offset1 = Math.atan2(knee.position.z, -knee.position.y)
  const offset2 = Math.atan2(foot.position.z, -foot.position.y)
  hip.rotation.set(-Math.atan2(dz, length) - bend1 + offset1, 0, Math.atan2(dx, dy), 'ZXY')
  knee.rotation.set(bend1 + bend2 - offset1 + offset2, 0, 0)
  foot.quaternion
    .copy(hip.quaternion)
    .multiply(knee.quaternion)
    .invert()
    .multiply(poseQ.setFromAxisAngle(up, angle))
  const shadow = a.feet[+(s > 0)]
  shadow.position.x = (hip.position.x + span * s) * a.look.tall
  shadow.position.z = (dz + 0.047) * a.look.tall
  shadow.scale.set(0.251, 0.43, 1)
}
