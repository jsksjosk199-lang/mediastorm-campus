// Actor-space +Z points down the table. All dimensions in metres.
// The cue moves through a fixed bridge. Its nose reaches the cue ball
// at exactly the step on which the live billiard solver is launched.
import { T, V, lerp } from './kit.js'
import { meetWrist } from './stretch-pose.js'
import { cloth } from './billiards.js'

export const contactTime = 1.436
const smooth = T.MathUtils.smoothstep
export const breakFoot = { x: 0.298, z: -1.981 }
export const baize = 0.817
const r = cloth.r
const tilt = 0.105
const white = 0.719
const bend = new T.Quaternion(),
  world = new T.Quaternion()
const rotation = new T.Euler(),
  goal = V(),
  line = V()
const matrix = new T.Matrix4()
const top = V(0, 1, 0),
  back = V(0, 0, -1),
  left = V(-1, 0, 0)
const bridgeQ = new T.Quaternion().setFromRotationMatrix(matrix.makeBasis(top, back, left))

export function cueAt(time) {
  const t = time - contactTime
  // Two small feathers followed by the draw, the stroke and the follow-through.
  const rest = 0.053 + 0.078 * (0.5 - 0.5 * Math.cos(time * 11.91))
  const rise = smooth(t, 0.437, 1.945)
  let d
  if (t < -0.09) d = lerp(rest, 0.177, smooth(t, -0.443, -0.09))
  else if (t < 0.09) d = 0.177 - 0.354 * smooth(t, -0.09, 0.09)
  else d = lerp(-0.177, 0.138, smooth(t, 0.19, 0.849))
  return {
    t,
    rise,
    d,
    angle: tilt + 0.092 * rise,
    x: -0.031 * smooth(t, 0.439, 1.051),
    z: -white - r - Math.cos(tilt) * d + 0.231 * rise,
    y:
      baize +
      r +
      Math.sin(tilt) * d +
      0.007 +
      0.088 * smooth(t, 0.281, 1.243) -
      0.121 * smooth(t, 1.18, 1.931),
  }
}

// The planted foot yaw is independent of the pitch of the knee.
// The shoes stay put as the upper body comes up from the table.
function base(b, s) {
  const hip = b['hip' + s],
    knee = b['knee' + s],
    foot = b['ankle' + s]
  const dx = 0.117 * s,
    dy = 0.853 - 0.093,
    dz = s === 1 ? 0.165 : -0.264
  const h = Math.hypot(dx, dy)
  const alpha = Math.atan2(dx, dy)
  const d = Math.hypot(dz, h)
  const a = knee.position.length(),
    c = foot.position.length()
  const bend1 = Math.acos((d * d + a * a - c * c) / (2 * a * d))
  const bend2 = Math.acos((d * d + c * c - a * a) / (2 * c * d))
  const biasA = Math.atan2(knee.position.z, -knee.position.y)
  const biasB = Math.atan2(foot.position.z, -foot.position.y)
  hip.rotation.set(-Math.atan2(dz, h) - bend1 + biasA, 0, alpha, 'ZXY')
  knee.rotation.set(bend1 + bend2 - biasA + biasB, 0, 0)
  foot.quaternion
    .copy(hip.quaternion)
    .multiply(knee.quaternion)
    .invert()
    .multiply(bend.setFromAxisAngle(top, s > 0 ? 0.177 : -0.463))
}

function solve(actor, s, x, y, z, Q, dx, dy, dz) {
  const { b, look } = actor
  world.copy(b.spine.quaternion).invert()
  goal
    .set(x - breakFoot.x, y - 0.012, z - breakFoot.z)
    .divideScalar(look.tall)
    .sub(b.root.position)
    .sub(b.spine.position)
    .applyQuaternion(world)
  line.set(dx, dy, dz).applyQuaternion(world)
  const distance = goal.distanceTo(b['arm' + s].position)
  meetWrist(b, s, goal, world.multiply(Q), line)
  return distance
}

export function cuePose(actor, time, clock = time) {
  const { b } = actor
  const cue = cueAt(time)
  const { t, rise, angle } = cue
  actor.pose(1.943 + clock, 0, 0, 0, 0, { handsFree: true })
  b.root.position.set(0, 0.853, 0)
  b.root.rotation.set(0, 0, 0)
  for (const s of [1, -1]) base(b, s)
  const prepare = smooth(t, -0.436, -0.136) * (1 - smooth(t, 0.053, 0.401))
  const sway = 0.009 * Math.cos(time * 5.1)
  const lean = lerp(1.171 + sway * 0.57 + 0.008 * prepare, 0.437, rise)
  const turn = lerp(-0.51, -0.179, rise)
  b.spine.rotation.set(lean, turn, -0.045 + 0.053 * rise, 'YXZ')
  b.head.quaternion
    .copy(b.spine.quaternion)
    .invert()
    .multiply(
      bend.setFromEuler(
        rotation.set(
          0.511 - 0.422 * rise - 0.326 * smooth(clock, contactTime, contactTime + 0.86) * (1 - rise),
          -0.158 +
            0.272 * smooth(clock, contactTime + 0.15, contactTime + 0.924) +
            0.901 * smooth(t, 1.067, 1.971),
          -0.067,
          'YXZ',
        ),
      ),
    )
  const f = smooth(t, 0.437, 1.769)
  const [x, y, z, rx, ry, rz] = bridge
  const palm = bend.copy(bridgeQ).multiply(world.setFromEuler(rotation.set(rx, ry, rz, 'XYZ')))
  const reach = solve(
    actor,
    1,
    x + 0.243 * f,
    y + 0.155 * smooth(t, 0.44, 1.291) - 0.075 * smooth(t, 1.332, 1.753),
    z - 0.29 * f,
    palm,
    0.62,
    0.166,
    0.293,
  )
  fitDigits(b, 1, bridge)
  const [ax, ay, az, tx, ty, tz] = butt
  const width = 1.318
  const along = cue.z + (az - width) * Math.cos(angle) + ay * Math.sin(angle)
  const height = cue.y + (width - az) * Math.sin(angle) + ay * Math.cos(angle)
  const grip = bend
    .setFromAxisAngle(axisX, angle)
    .multiply(world.setFromEuler(rotation.set(tx, ty, tz, 'XYZ')))
  const rear = solve(actor, -1, cue.x + ax, height, along, grip, -0.817, 1.367, -0.812)
  fitDigits(b, -1, butt)
  return { ...cue, reach, rear }
}
const axisX = V(1, 0, 0)
function fitDigits(b, s, points) {
  let j = 6
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 5; i++) {
      b['digit' + s + '_' + i + '_' + k].rotation.set(points[j], points[j + 1], points[j + 2])
      j += 3
    }
}

// Contact targets fitted in the bridge and grip frames, in metres and radians.
const bridge = [
  0.0213374, 0.835073, -1.2088698, 0.14366, 0.18712, 0.28263, 0.20282, -0.01729, 0.36769, 0.17092, -0.13684,
  -0.82761, 0.00164, 0.00039, -0.58234, -0.12815, 0.00338, -0.56661, -0.22675, 0.04609, -0.75919, 0.14462,
  0.07941, 0.15874, 0.0999, -0.02844, -0.47838, 0.00009, -0.00004, -0.59264, -0.04409, 0.00095, -0.6003,
  -0.07805, 0.01019, -0.58936, 0.13056, 0.18149, -0.15321, 0.03847, -0.00744, -0.13245, -0.00005, -0.00005,
  -0.27656, -0.00016, 0.00034, -0.24212, -0.00634, 0.00231, -0.20249,
]
const butt = [
  -0.0399984, 0.0698913, 0.0028283, 0.00802, -0.13345, 0.10856, 0.12663, -0.1304, 0.27838, -0.06941,
  0.24082, 2.28009, 0.10863, -0.05199, 1.81727, 0.2177, -0.10928, 1.76727, 0.19393, -0.16351, 2.1013,
  -0.22571, 0.01465, 1.08712, -0.02136, -0.02687, 0.08314, 0.0293, 0.01169, 0.97201, 0.01985, -0.03386,
  1.00918, -0.00365, -0.00847, 0.13618, 0.4773, 0.25191, 0.52501, 0.00774, -0.08865, -0.63253, 0.08523,
  -0.01947, -1.10718, -0.01044, 0.06811, -0.92831, 0.04412, 0.11152, -0.45214,
]

// A second player carries the cue with the opposite hand. The shaft and
// grip both live in spine space, so taking a step cannot slip the fingers.
const leftHand = butt.map((v, i) => (i === 0 || (i >= 3 && i % 3 !== 0) ? -v : v))
const rodToZ = new T.Quaternion().setFromAxisAngle(top, -Math.PI * 0.5)
export function carryCue(actor, rod, t, turn) {
  const { b } = actor
  const [ox, oy, oz, rx, ry, rz] = leftHand
  const lift = 0.017 * Math.sin(t * 4.83) + 0.021 * turn
  const q = bend.setFromEuler(
    rotation.set(-0.229 - 0.046 * turn + 0.028 * Math.cos(6 * t), -0.136 + 0.062 * turn, 0, 'YXZ'),
  )
  const center = rod.position.set(0.277, 0.047 + lift, 0.252)
  goal.set(ox, oy, oz).applyQuaternion(q).add(center)
  const d = b.arm1.position.distanceTo(goal)
  const hand = world.setFromEuler(rotation.set(rx, ry, rz, 'XYZ')).premultiply(q)
  meetWrist(b, 1, goal, hand, line.set(0.714, -1.361, -0.811))
  fitDigits(b, 1, leftHand)
  center.add(line.set(0, 0, 0.751).applyQuaternion(q))
  rod.quaternion.copy(q).multiply(rodToZ)
  return d
}
