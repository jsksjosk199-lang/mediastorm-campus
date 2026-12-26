import { V, T, PI, clamp } from './kit.js'
import { radius, rallySpot, rallyTime, trajectory } from './rally.js'
import { meetWrist } from './stretch-pose.js'
import { fingers } from './hands.js'
import { holdPaddle } from './rubber-grip.js'

const step = T.MathUtils.smoothstep
const up = V(0, 1, 0)
const swingQ = new T.Quaternion(),
  poseQ = new T.Quaternion(),
  inv = new T.Quaternion()
const r = new T.Euler()
const axis = V(),
  normal = V(),
  handle = V()
const aim = V(),
  held = V(),
  centre = V(),
  press = V(),
  bend = V(),
  pole = V(),
  wrist = V()
const matrix = new T.Matrix4()

// Length runs towards the windows, width towards the landing. Keep
// physics, the free camera and the skinned wrists in one court frame.
export function onCourt(out, table, along, height, across) {
  return out.set(table.x + across, table.y - 0.778 + height, table.z - along)
}
const lift = 0.016
// When the challenge closes the two bats rest on different ends, with
// the handles pointing away from the net. Restore their original sizes.
export function restPaddles(table) {
  const { ball, pads, shade } = table
  onCourt(ball.position, table, 0.943, 0.785, -0.091)
  for (let i = 0; i < 2; i++) {
    const p = pads[i],
      sign = i ? 1 : -1
    onCourt(p.position, table, 1.317 * sign, 0.77085, -0.247 * sign)
    p.rotation.set(0, ((1 - sign) * PI) / 2, 0)
    p.scale.setScalar(1)
  }
  shade.visible = false
}

export function shadowBall(table, p) {
  const { ball, shade } = table
  onCourt(ball.position, table, p.x, p.y, p.z)
  const gap = Math.max(0, p.y - 0.785)
  shade.visible = Math.abs(p.x) < 1.315 && Math.abs(p.z) < 0.692
  const size = 0.084 + 0.223 * gap
  shade.scale.set(size, size, 1)
  shade.position.set(ball.position.x + 0.026 * gap, table.y - 0.01, ball.position.z - 0.037 * gap)
  shade.material.opacity = 0.89 / (1 + 9.16 * gap)
}

// Ankle IK keeps the toes planted as the hips shift through contact.
function plant(a, s) {
  const b = a.b,
    foot = b['ankle' + s],
    hip = b['hip' + s],
    knee = b['knee' + s]
  const dx = 0.133 * s - b.root.position.x
  const dy = b.root.position.y - 0.093
  const dz = s === 1 ? 0.101 : -0.142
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
    .multiply(poseQ.setFromAxisAngle(up, s === 1 ? 0.181 : -0.305))
  const shadow = a.feet[+(s > 0)]
  shadow.position.x = (hip.position.x + 0.133 * s) * a.look.tall
  shadow.position.z = (dz + 0.047) * a.look.tall
  shadow.scale.set(0.251, 0.43, 1)
}

export function nearestDrive(s, side, now) {
  let k = side > 0 ? 1 : 0
  let time = side > 0 ? s.legs[0].end : 0
  for (let i = k + 2; i <= s.legs.length; i += 2) {
    const t = s.legs[i - 1].end
    if (Math.abs(now - t) < Math.abs(now - time)) {
      k = i
      time = t
    }
  }
  return { k, dt: now - time, commit: side < 0 || s.legs.length > k }
}

function bladeFrame(q, turn, angle, slope) {
  normal.set(Math.sin(turn), Math.sin(angle), -Math.cos(turn)).normalize()
  handle.set(-1, slope, 0.064)
  handle.addScaledVector(normal, -handle.dot(normal)).normalize()
  axis.crossVectors(normal, handle)
  return q.setFromRotationMatrix(matrix.makeBasis(axis, normal, handle))
}

const upright = new T.Quaternion()
const floorPose = new T.Quaternion()
const boneTurn = new T.Quaternion()
const goal = V()
// The rubber rests on the table with just the handle hanging over.
// Close the fingers in place, lift clear of the lip, then roll the wrist.
// Work in world coordinates until the final transform to the spine.
export function takePaddle(actor, table, side, dt) {
  const { group, b, look } = actor
  const pad = table.pads[+(side > 0)],
    tall = look.tall
  const stoop = step(dt, -0.793, -0.117)
  const reach = step(dt, -0.723, -0.312)
  const raise = step(dt, 0, 0.71)
  const liftOff = step(dt, 0, 0.287)
  const roll = step(dt, 0.157, 0.756)
  const down = stoop * (1 - raise)
  floorPose.setFromAxisAngle(up, side === 1 ? 0 : PI)
  onCourt(pad.position, table, side * 1.317, 0.764 + 0.00685 * tall, -side * 0.247)
  pad.quaternion.copy(floorPose)
  pad.scale.setScalar(tall)
  if (stoop === 0) return
  b.spine.rotation.x += 0.882 * down + 0.136 * raise
  b.head.rotation.x -= 0.372 * down + 0.199 * raise
  b['arm1'].rotation.x -= 0.668 * down
  b['arm1'].rotation.z += 0.106 * down
  if (reach === 0) return
  bladeFrame(upright, 0.164, 0.196, 0.417)
  pad.quaternion.multiply(swingQ.identity().slerp(upright, roll))
  onCourt(goal, table, side * (1.871 - 0.396 * tall), lift + 1.058 * tall, side * (0.119 - 0.265 * tall))
  pad.position.lerp(goal, raise)
  pad.position.y += 0.102 * liftOff * (1 - raise)
  const grip = holdPaddle(b, look.f, step(dt, -0.463, -0.236))
  const slide = 0.18 * (1 - step(dt, -0.314, -0.048))
  held
    .set(grip[0], grip[1], grip[2] - 0.139 - slide)
    .multiplyScalar(tall)
    .applyQuaternion(pad.quaternion)
  wrist.copy(pad.position).add(held).sub(group.position)
  wrist.y += 0.142 * (1 - step(dt, -0.636, -0.283))
  wrist.applyQuaternion(inv.copy(group.quaternion).invert()).divideScalar(tall).sub(b.root.position)
  wrist.applyQuaternion(boneTurn.copy(b.root.quaternion).invert()).sub(b.spine.position)
  inv.premultiply(boneTurn)
  wrist.applyQuaternion(boneTurn.copy(b.spine.quaternion).invert())
  inv.premultiply(boneTurn)
  poseQ
    .setFromEuler(r.set(grip[3], grip[4], grip[5], 'XYZ'))
    .premultiply(pad.quaternion)
    .premultiply(inv)
  meetWrist(b, -1, wrist, poseQ, pole.set(-0.844, -0.891, -0.796).applyQuaternion(boneTurn), reach)
}

function forehand(actor, pad, table, side, s, now, ball) {
  const { group, b, look } = actor
  const tall = look.tall
  const { k, dt, commit } = nearestDrive(s, side, now)
  const failed = !commit && dt > -0.052
  const stop = k === 6
  const pre = step(dt, -0.613, -0.158) * (1 - step(dt, -0.158, 0.022))
  const drive = step(dt, -0.156, 0.157)
  const sweep = stop ? 0.12 : failed ? 0.24 : 1
  const finish = step(dt, 0, 0.212) * (1 - step(dt, 0.223, 0.634))
  const miss = failed ? step(dt, -0.052, 0.016) * (1 - step(dt, 0.197, 0.523)) : 0
  const wake = step(dt, -0.57, -0.217) * (1 - step(dt, 0.201, 0.621))
  const pressUp = pre * (1 - step(dt, -0.086, 0))
  const rest = s.ready && side > 0 ? 0 : Math.cos(now * 4.6 + side * 0.82)
  const root = side * (1.877 + 0.039 * (1 - tall))
  const lateral = side * 0.119
  actor.pose(2.19 + now + (side > 0 ? 0.47 : 0), 0, 0, 0, 0, { handsFree: true })
  group.visible = true
  onCourt(group.position, table, root, lift, lateral)
  group.rotation.set(0, ((1 - side) * PI) / 2, 0)
  b.root.position.set(
    -0.054 * pre + 0.032 * finish,
    0.823 + 0.032 * (1 - wake) - 0.039 * pre + 0.015 * finish + 0.003 * rest,
    0,
  )
  b.root.rotation.set(0, 0, 0)
  for (const foot of [-1, 1]) plant(actor, foot)
  const cross = (drive - 0.5) * wake
  const tilt = 0.147 + 0.29 * wake - 0.086 * finish
  b.spine.rotation.set(tilt, 0.092 + 0.62 * cross - 0.21 * pressUp, -0.096 * pre + 0.084 * finish, 'YXZ')
  inv.copy(b.spine.quaternion).invert()
  // Follow the approaching ball, then lift the eyes over the net.
  const forward = side * (root - ball.x)
  const azimuth = Math.atan2(side * (ball.z - lateral), Math.max(0.2, forward))
  const pitch = Math.atan2(Math.max(-0.32, 1.44 * tall - ball.y), Math.max(0.43, forward))
  b.head.quaternion
    .copy(inv)
    .multiply(
      poseQ.setFromEuler(
        r.set(
          0.025 + 0.71 * clamp(pitch, -0.23, 0.68),
          clamp(0.82 * azimuth, -0.68, 0.68),
          -0.046 * cross,
          'YXZ',
        ),
      ),
    )
  // Form a right-handed paddle frame. The rubber is normal to local -Y.
  // Aim the thumb-side edge up. Constrain the blade centre, then solve the
  // wrist and forearm, not the other way around.
  const q = rallySpot(k)
  const angle = 0.162 + 0.044 * (k % 3) + 0.214 * pressUp - 0.169 * finish
  const turn = 0.163 - 0.25 * pre + 0.258 * finish + 0.015 * rest
  bladeFrame(swingQ, turn, angle, 0.377 + 0.335 * finish - 0.386 * pressUp)
  // Sphere and rubber meet at the exact event time in both directions.
  const skin = radius + 0.00685 * tall
  centre.set(side * (q.z - lateral), q.y - lift, side * (root - q.x)).addScaledVector(normal, skin)
  const strike = stop ? 0.021 : 0.069
  centre.x -= 0.159 * pressUp + 0.08 * miss - 0.173 * finish * sweep
  centre.y -= 0.072 * pressUp - 0.16 * miss - 0.163 * finish * sweep
  centre.z -= 0.148 * pressUp + 0.08 * miss - strike * finish
  aim.set(-0.265, 1.049 + 0.006 * rest, 0.399).multiplyScalar(tall)
  centre.lerp(aim, 1 - wake)
  const grip = holdPaddle(b, look.f)
  held
    .set(grip[0], grip[1], grip[2] - 0.139)
    .multiplyScalar(tall)
    .applyQuaternion(swingQ)
  wrist
    .copy(centre)
    .add(held)
    .divideScalar(tall)
    .sub(b.root.position)
    .sub(b.spine.position)
    .applyQuaternion(inv)
  const shoulder = b['arm-1'].position
  const extent = wrist.distanceTo(shoulder)
  // Limit the outer follow-through for shorter rigs. Translate the entire
  // bat together with the wrist so the fingers do not slide on the wood.
  if (extent > 0.551) {
    press
      .copy(wrist)
      .sub(shoulder)
      .multiplyScalar((0.551 - extent) / extent)
    wrist.add(press)
    centre.add(press.applyQuaternion(b.spine.quaternion).multiplyScalar(tall))
  }
  poseQ
    .setFromEuler(r.set(grip[3], grip[4], grip[5], 'XYZ'))
    .premultiply(swingQ)
    .premultiply(inv)
  meetWrist(b, -1, wrist, poseQ, pole.set(-0.96, -1.17, -0.63).applyQuaternion(inv))
  const target = b.arm1.position
  bend.set(
    0.299 + 0.098 * pre - 0.137 * finish,
    1.066 + 0.174 * wake + 0.065 * finish,
    0.263 + 0.042 * wake,
  )
  bend.sub(b.root.position).sub(b.spine.position).applyQuaternion(inv)
  if (bend.distanceTo(target) > 0.549) bend.sub(target).setLength(0.549).add(target)
  poseQ.setFromEuler(r.set(-1.323, -0.504 - 0.377 * finish, 0.258, 'XYZ')).premultiply(inv)
  meetWrist(b, 1, bend, poseQ, pole.set(0.91, -1.12, -0.52).applyQuaternion(inv))
  fingers(b, 1, 0.33 - 0.1 * wake, 0, null, 0.11 * pre)
  pad.position.copy(centre).applyQuaternion(group.quaternion).add(group.position)
  pad.scale.setScalar(tall)
  pad.quaternion.copy(group.quaternion).multiply(swingQ)
  return extent
}

export function rallyPose(table, actors, s) {
  const now = rallyTime(s)
  const { ball } = trajectory(s, now)
  shadowBall(table, ball)
  const west = forehand(actors[0], table.pads[0], table, -1, s, now, ball)
  const east = forehand(actors[1], table.pads[1], table, 1, s, now, ball)
  return [west, east]
}
