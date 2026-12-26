import { T, V, PI, clamp, lerp } from './kit.js'
import { fingers } from './hands.js'

const smooth = T.MathUtils.smoothstep
export const bar = 5.54
export const cycle = 2 * bar + 4.66
export const delay = [0.106, -0.079, -0.21, 0.043]
// One continuous rehearsal, with two mirrored beats. A little anticipation
// from the person on the left, then the row behind, then the player.
export function beatAt(t) {
  const phase = t - cycle * Math.floor(t / cycle)
  if (phase >= 2 * bar) {
    const u = phase - 2 * bar
    const up = smooth(u, 0.091, 1.802) * (1 - smooth(u, 2.665, 4.488))
    // The trainer frees the lower hand first. Keep the upper palm
    // stable while the other arm drops away from the face.
    const early = Math.min(up, 1 - smooth(u, 2.141, 3.881))
    return { side: 1, lift: 0, lean: 0, up, early }
  }
  const beat = Math.floor(phase / bar),
    u = phase - beat * bar
  const lift = smooth(u, 0.132, 1.419) * (1 - smooth(u, 4.045, 5.381))
  const lean = smooth(u, 1.433, 2.312) * (1 - smooth(u, 3.17, 4.024))
  const glance = beat % 2 ? smooth(u, 2.501, 3.012) * (1 - smooth(u, 3.351, 4.02)) : 0
  return { side: beat % 2 ? -1 : 1, lift, lean, glance }
}

const wrist = V(),
  axis = V(),
  guide = V(),
  elbow = V(),
  v = V(),
  u = V()
const q = () => new T.Quaternion(),
  armQ = q(),
  foreQ = q(),
  handQ = q(),
  tmp = q()
const angles = new T.Euler()
const xx = V(),
  yy = V(),
  zz = V(),
  matrix = new T.Matrix4(),
  twist = q()
function reach(b, s, amount, plant = false) {
  const upper = b['arm' + s],
    fore = b['elbow' + s],
    hand = b['hand' + s]
  const a = upper.position
  axis.copy(wrist).sub(a)
  const D = axis.length(),
    L = fore.position.length(),
    R = hand.position.length()
  axis.normalize()
  const along = clamp((L * L + D * D - R * R) / (2 * D), -L, L)
  const h = Math.sqrt(Math.max(0, L * L - along * along))
  guide.addScaledVector(axis, -axis.dot(guide)).normalize()
  elbow.copy(a).addScaledVector(axis, along).addScaledVector(guide, h)
  // Bind the humerus to the bend plane, with a common hinge axis at the
  // elbow. A shortest rotation from a straight arm loses that plane when
  // the forearm passes overhead and can spin the wrist half a turn.
  yy.copy(a).sub(elbow).normalize()
  zz.copy(wrist).sub(elbow).normalize()
  xx.crossVectors(yy, zz).normalize()
  zz.crossVectors(xx, yy)
  armQ.setFromRotationMatrix(matrix.makeBasis(xx, yy, zz))
  yy.copy(elbow).sub(wrist).normalize()
  zz.crossVectors(xx, yy)
  foreQ.setFromRotationMatrix(matrix.makeBasis(xx, yy, zz))
  if (!plant) handQ.copy(foreQ)
  else {
    tmp.copy(foreQ).invert().multiply(handQ)
    twist.set(0, tmp.y, 0, tmp.w).normalize()
    foreQ.multiply(twist)
  }
  armQ.multiply(tmp.setFromUnitVectors(v.copy(fore.position).normalize(), u.set(0, -1, 0)))
  foreQ.multiply(tmp.setFromUnitVectors(v.copy(hand.position).normalize(), u.set(0, -1, 0)))
  upper.quaternion.slerp(armQ, amount)
  fore.quaternion.slerp(tmp.copy(armQ).invert().multiply(foreQ), amount)
  hand.quaternion.slerp(tmp.copy(foreQ).invert().multiply(handQ), amount)
}

// A contact point expressed in the actor's spine coordinates. The grip
// orientation and elbow pole belong to the activity, not the arm solver.
export function meetWrist(b, s, position, rotation, pole, amount = 1) {
  wrist.copy(position)
  handQ.copy(rotation)
  guide.copy(pole)
  reach(b, s, amount, true)
}

// Fitted separately to each side of the nine silhouettes, including
// the cap button and uneven hair part. Distances in metres and angles
// in radians, relative to the pivot of the head.
const contacts = {
  0: [
    [0.10743, 0.23247, 0.02327, 0.121, 0.0426, 0.151],
    [0.10111, 0.23252, 0.02548, 0.0783, -0.0732, 0.1736],
  ],
  1: [
    [0.10917, 0.23775, 0.02505, 0.1113, 0.0664, 0.2584],
    [0.10009, 0.23347, 0.02723, 0.1075, -0.1332, 0.2622],
  ],
  2: [
    [0.1155, 0.23716, 0.01341, 0.1205, 0.11, 0.1667],
    [0.10808, 0.23853, 0.03117, 0.1032, -0.0833, 0.2084],
  ],
  3: [
    [0.10797, 0.24091, 0.02226, 0.1135, 0.2478, 0.2748],
    [0.09781, 0.22544, 0.01778, 0.1161, 0.2239, 0.1791],
  ],
  4: [
    [0.11287, 0.21529, 0.01345, 0.0982, 0.1667, 0.1509],
    [0.12087, 0.20763, 0.03649, 0.0194, -0.134, 0.1201],
  ],
  5: [
    [0.10123, 0.1967, 0.0176, 0.1718, 0.1623, -0.0014],
    [0.11021, 0.18716, 0.02273, 0.1754, 0.0724, -0.0845],
  ],
  lin: [
    [0.11889, 0.2256, 0.01853, 0.1421, 0.2546, 0.1424],
    [0.09782, 0.22547, 0.01782, 0.1161, 0.2237, 0.1794],
  ],
  yan: [
    [0.09643, 0.23146, 0.02144, 0.1657, 0.0836, 0.245],
    [0.10009, 0.23346, 0.02723, 0.1074, -0.1333, 0.2623],
  ],
  li: [
    [0.09565, 0.20544, 0.02761, 0.1279, 0.1636, 0.1181],
    [0.10137, 0.21064, 0.01594, 0.1153, 0.2497, 0.1568],
  ],
}
export function crown(look, s) {
  return (contacts[look.id ?? look.style] || contacts[0])[+(s > 0)]
}
// Brace the free hand against the waist on the return beat. Point
// the palm in towards the shirt and let the thumb turn upwards.
function brace(b, amount) {
  const a = smooth(amount, 0.061, 0.97)
  const lift = 4 * a * (1 - a)
  wrist.set(0.226298 + 0.084 * lift, 0.037112 - 0.077 * lift, 0.062955 + 0.078 * lift)
  guide.set(1, 0.193, -0.139)
  xx.set(0.55791, -0.000501, 0.829901).normalize()
  yy.set(0.828739, -0.052575, -0.55716)
  zz.crossVectors(xx, yy).normalize()
  yy.crossVectors(zz, xx)
  handQ.setFromRotationMatrix(matrix.makeBasis(xx, yy, zz))
  reach(b, 1, a, true)
  fingers(b, 1, 0.399 - 0.092 * a, 0, null, 0.062 * a)
  b.digit1_0_0.rotation.z += 0.431 * a
  b.digit1_0_0.rotation.y += 0.258 * a
  b.digit1_2_0.rotation.z -= 0.082 * a
  b.digit1_3_0.rotation.z -= 0.034 * a
}
// Lift in the sagittal plane first, then roll the palms up. The lower
// hand arrives just before the upper one and takes the weight of the fingers.
function overhead(b, look, u, early) {
  const arc = Math.sin(PI * u)
  const height = 0.392
  const slim = look.f
  const across = slim ? 0.108184 : 0.114821
  const atop = slim ? 0.032216 : 0.03391
  for (const s of [-1, 1]) {
    const lift = s < 0 && look.id === 'li' ? Math.min(early ?? u, u) : u
    const curve = Math.sin(PI * lift)
    const seat = smooth(lift, 0.962, 1)
    const shoulder = b['arm' + s].position
    const join = smooth(lift, 0.737, 1)
    const palm = smooth(lift, 0.615, 0.968)
    const top = s > 0
    const y = top ? 0.932 : 0.887 + (0.045 - atop) * seat - 0.011 * smooth(lift, 0.815, 0.918) * (1 - seat)
    const side = lerp(Math.abs(shoulder.x), across, join) + 0.121 * curve
    const z = 0.067 + 0.477 * curve - (top ? (slim ? 0.002623 : 0.0036165) * join : 0)
    wrist.set(s * side, height - Math.cos(PI * lift) * lerp(0.505, y - height, lift), z)
    guide.set(0.689 * s, -0.061, -0.394)
    handQ
      .setFromEuler(angles.set(-PI * lift, 0, -s * PI * 0.5 * palm, 'XYZ'))
      .multiply(tmp.setFromEuler(angles.set(0, s * PI * smooth(lift, 0.129, 0.851), 0, 'XYZ')))
    if (top) {
      const orient = slim
        ? angles.set(-0.079033, 0.032651, -PI / 2 + 0.089396, 'XYZ')
        : angles.set(-0.041237, -0.02593, -PI / 2 + 0.078194, 'XYZ')
      handQ.slerp(tmp.setFromEuler(orient), smooth(lift, 0.759, 0.989))
    }
    reach(b, s, smooth(lift, 0.003, 0.37), true)
    fingers(b, s, 0.328 - 0.292 * palm, 0, null, 0.097 * palm)
    b['digit' + s + '_0_0'].rotation.z += s * 0.389 * palm
  }
  b.spine.rotation.x -= 0.036 * u
  b.head.rotation.x -= 0.036 * u + 0.084 * arc * arc * smooth(u, 0.43, 0.732)
}
// Pose in spine coordinates, keeping the palm attached to the rotating
// top of the head. The elbow sweeps in front of the shoulder on the way up
// to avoid the neighbouring hands on the narrow shared mat.
export function stretchPose(actor, t, motion) {
  const { b, look } = actor
  const { side: s, lift, lean } = motion
  actor.pose(t, 0, 0, 0, 0, {
    handsFree: true,
    stance: look.id === 'yan' ? 0.221 : look.id === 'lin' ? 0.191 : look.id === 'li' ? 0.157 : undefined,
    portrait: { yaw: 0, tilt: 0 },
  })
  if (motion.up > 0) return overhead(b, look, motion.up, motion.early)
  if (lift === 0) return
  const glance = look.id === 'yan' ? (motion.glance ?? 0) * lift : 0
  const sway =
    (1 - 0.901 * glance) *
    lean *
    (0.934 + 0.056 * Math.cos(look.features.seed * 23.8) + 0.032 * Math.sin(t * 2.5))
  b.spine.rotation.z -= s * 0.143 * sway
  b.head.rotation.z = lerp(b.head.rotation.z, -s * 0.431 * sway, lift)
  b.head.rotation.x += 0.091 * sway
  b.head.rotation.y *= 1 - 0.78 * lift
  b.head.rotation.y += glance * 0.973
  if (s < 0 && look.id === 'lin') brace(b, lift)
  const carry = smooth(lift, 0.004, 0.756)
  const contact = smooth(lift, 0.234, 1)
  wrist.set(s * 0.455, 0.58, 0.275)
  guide.set(s * 0.63, -0.516, 0.269)
  reach(b, s, carry)
  const [x, y, z, rx, ry, rz] = crown(look, s)
  const clear = 4 * contact * (1 - contact)
  const sweep = clear * (1 - smooth(lift, 0.817, 0.934))
  wrist
    .set(s * (x + 0.014 * sweep), y + 0.096 * clear, z + 0.022 * sweep)
    .applyQuaternion(b.head.quaternion)
    .add(b.head.position)
  guide.set(0.891 * s, 0.21, 0.377)
  handQ
    .copy(b.head.quaternion)
    .multiply(tmp.setFromEuler(angles.set(rx, s * ry, s * rz, 'XYZ')))
    .multiply(tmp.setFromEuler(angles.set(0, PI, (s * PI) / 2, 'XYZ')))
  reach(b, s, lerp(contact, 1, smooth(lift, 0.773, 0.943)), true)
  const open = Math.min(1, lift / 0.93)
  fingers(b, s, 0.283 + 0.043 * open, 0, null, 0.267 * open)
  b['digit' + s + '_0_0'].rotation.z += s * 0.27 * open
}
