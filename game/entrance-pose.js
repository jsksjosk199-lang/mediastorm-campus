import { FLOOR } from './data.js'
import { clamp, T, V } from './kit.js'
import { markFoot } from './stage-step.js'
const temple = V(),
  cheek = new T.Quaternion(),
  wrist = new T.Quaternion(),
  orientation = new T.Euler()
const handOnCheek = new T.Quaternion()
  .setFromRotationMatrix(
    new T.Matrix4().set(0, -0.728, -0.685595, 0, 0, -0.685595, 0.728, 0, -1, 0, 0, 0, 0, 0, 0, 1),
  )
  .normalize()
import { opening, lowStep, stroke, stepOut, ease } from './entrance.js'
import { fittingRails, curtainZ } from './pleats.js'
import { reachWrist, fingers } from './hands.js'

const ground = 0.014
// Horizontal stances are calculated in metres. Only joint offsets are
// scaled to the performer, which keeps a planted hand still for every role.
function duck(o, time) {
  const k = lowStep(time)
  const { group, b, look, feet, shadow } = o
  const a = look.tall
  group.position.set(k.x, FLOOR + ground, k.z)
  group.rotation.set(0, k.yaw, 0, 'YXZ')
  o.pose(time, 0, 0, 0, 0, {
    wave: k.wave,
    handsFree: true,
    portrait: { yaw: 0.18 * k.look, tilt: 0.02 * k.up },
  })
  // A half-height wave starts in front of the body. Letting the elbow
  // swing out to the side would take the fingertips past the left edge.
  b['arm-1'].rotation.z += 0.48 * k.wave
  b['arm-1'].rotation.x -= 0.479 * k.wave
  b['arm-1'].rotation.y += 0.23 * k.wave
  const foot = stroke(k.phase)
  const near = (k.phase % 2 < 1 ? foot : stroke(k.phase + 1)).z
  const height = 0.061 + Math.sqrt(0.411 ** 2 + 0.009 ** 2 - (near / a) ** 2)
  const shift = 0.016 * Math.sin(k.phase * Math.PI)
  const lean = 1.66 * (1 - k.up) + 0.112 * k.up
  b.root.position.set(shift, height, 0)
  b.root.rotation.set(0.532 * (1 - k.up), 0, 0)
  b.spine.rotation.set(lean - b.root.rotation.x, k.look * 0.147, -shift * 0.8)
  b.head.rotation.x = -0.835 * (1 - k.up) - 0.04 * k.up + 0.044 * Math.sin(5.32 * time) - 0.667 * k.peek
  b.head.rotation.y = 0.556 * k.look + 0.094 * Math.sin(3.3 * time)
  shadow.scale.set(1.135, 1.422 - 0.571 * k.up, 1)
  shadow.position.z = 0.167 * (1 - k.up)
  for (const s of [-1, 1]) {
    const idx = s === 1 ? 1 : 0
    const knee = stroke(k.phase + idx)
    const hand = stroke(k.phase + 1 - idx)
    const upper = Math.atan2(0.009, 0.411) - Math.asin(clamp(knee.z / (0.4111 * a), -0.99, 0.99))
    const lower = 1.797 + 0.071 * knee.lift
    b['hip' + s].rotation.set(upper - b.root.rotation.x, 0, s * 0.097)
    b['knee' + s].rotation.set(lower - upper, 0, 0)
    b['ankle' + s].rotation.set(0.529 - lower, 0.046 * s, -0.124 * s)
    feet[idx].position.set(0.145 * s, 0.009, knee.z - 0.03)
    feet[idx].scale.set(0.258, 0.357, 1)
    const plant = 1 - ease(0.006, 0.67, k.up)
    if (plant > 0) {
      const wristX = 0.237 * s
      const wristZ = 0.535 * a + hand.z
      reachWrist(
        b,
        a,
        s,
        wristX,
        0.036 + 0.092 * hand.lift + 0.297 * k.up,
        wristZ,
        -1.54,
        -s * 1.537,
        s * 0.12,
        plant,
        0.56,
      )
      fingers(b, s, 0.032, 0, null, 0.41 * plant, 0, true)
    }
  }
}
const old = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()]
function brace(o, k) {
  const { b, feet } = o,
    t = k.setFeet
  if (!t) return
  // Finish the sidestep before the bow. The centre of mass shifts toward
  // the lifted hand while each shoe keeps an independent fixed mark.
  b.root.rotation.x *= 1 - t
  b.root.rotation.y *= 1 - t
  b.root.rotation.z *= 1 - t
  b.root.position.x += (0.059 * k.duck - b.root.position.x) * t
  b.root.position.y += (0.884 - 0.083 * k.duck - b.root.position.y) * t
  for (const s of [-1, 1]) {
    const shoe = feet[+(s > 0)].position,
      x = shoe.x,
      z = shoe.z
    const hip = b['hip' + s].quaternion,
      knee = b['knee' + s].quaternion,
      foot = b['ankle' + s].quaternion
    old[0].copy(hip)
    old[1].copy(knee)
    old[2].copy(foot)
    markFoot(o, s, 0.157, s * 0.061, s * 0.237)
    hip.slerp(old[0], 1 - t)
    knee.slerp(old[1], 1 - t)
    foot.slerp(old[2], 1 - t)
    shoe.x = x + (shoe.x - x) * t
    shoe.z = z + (shoe.z - z) * t
  }
}
function walk(o, slot, time, surface) {
  const k = stepOut(slot, time)
  const { group, b, look } = o
  group.position.set(k.x, FLOOR + ground, k.z)
  group.rotation.set(0, k.yaw, 0, 'YXZ')
  o.pose(time, k.step, k.speed, 0, 0, {
    ground: surface,
    clearance: ground,
    handsFree: true,
    wave: k.wave,
    portrait: { yaw: k.look * 0.413, tilt: -0.021 + k.pose * (slot - 2) * 0.049 },
  })
  brace(o, k)
  // Give the performers a shared cue, then stagger the response.
  // One bows, the next glances across and the last turns a shoulder.
  // Keep both feet where the gait solver planted them.
  b.head.rotation.y += k.look * 0.245 + 0.321 * k.glance - 0.269 * k.aside + 0.17 * k.duck
  b.head.rotation.x +=
    0.167 * k.sweep + 0.086 * k.smile * Math.sin(6.43 * time + slot) + 0.176 * k.glance - 0.058 * k.duck
  b.spine.rotation.z +=
    0.038 * k.look - 0.385 * k.duck + 0.343 * k.recoil + 0.086 * k.glance - 0.051 * k.aside
  b.spine.rotation.x += 0.055 * k.sweep + 1.218 * k.duck - 0.119 * k.recoil + 0.038 * k.glance
  b.spine.rotation.y += 0.498 * k.duck - 0.52 * k.recoil + 0.17 * k.glance + 1.212 * k.aside
  if (k.duck > 0) {
    for (const s of [-1, 1]) {
      const arm = b['arm' + s],
        fore = b['elbow' + s]
      arm.rotation.x -= k.duck * (0.48 + 0.14 * s)
      arm.rotation.z += s * k.duck * (0.269 - 0.049 * s)
      fore.rotation.x -= k.duck * (0.43 + 0.084 * s)
    }
  }
  if (k.recoil > 0) {
    b.arm1.rotation.x -= 0.237 * k.recoil
    b.elbow1.rotation.x -= 0.762 * k.recoil
  }
  if (k.brush > 0) {
    // The bow turns into a salute. Follow the temple, even for the
    // different heights a wardrobe swap can put in the second booth.
    b.root.updateMatrix()
    b.spine.updateMatrix()
    b.head.updateMatrix()
    const side = k.duck
    // Start beside the cheek and let the wrist trace a
    // short arc around the side of the face as the head comes back up.
    cheek.copy(b.root.quaternion).multiply(b.spine.quaternion).multiply(b.head.quaternion)
    wrist
      .setFromEuler(orientation.set(-2.85, 1.116, 0.181))
      .slerp(handOnCheek, side)
      .premultiply(cheek)
    orientation.setFromQuaternion(wrist)
    const a = look.tall
    const wave = k.brush * (1 - k.wave)
    const reach = Math.sin(Math.PI * side)
    // Clearance follows the bridge and hair of the two alternate outfits.
    const pad = look.glasses ? -0.014 : 0.019
    const space = 0.046 * (1 - ease(0.939, 1, wave))
    const at = temple
      .set(
        -0.093 - (look.glasses ? 0.08 : 0.075) * (1 - side) - 0.033 * reach,
        0.031 - 0.034 * side,
        0.043 + (0.155 + pad + space) * side + 0.016 * reach,
      )
      .applyMatrix4(b.head.matrix)
      .applyMatrix4(b.spine.matrix)
      .applyMatrix4(b.root.matrix)
      .multiplyScalar(a)
    reachWrist(
      b,
      a,
      -1,
      at.x,
      at.y,
      at.z,
      orientation.x,
      orientation.y,
      orientation.z,
      wave,
      2.054 - 1.356 * side,
    )
    fingers(b, -1, 0.343 * wave, 0, null, 0.496 * wave)
  }
  if (k.aside > 0) {
    b['arm-1'].rotation.x -= 0.203 * k.aside
    b['elbow-1'].rotation.x -= 0.295 * k.aside
    b.arm1.rotation.x += 0.164 * k.aside
    b.head.rotation.y -= 1.012 * k.aside
  }
  if (k.sweep > 0) {
    const side = -1
    const amount = opening(slot, time, 0.38)
    const z = curtainZ - k.z + 0.012
    const x = fittingRails[slot] + 0.593 - amount * 0.965 - k.x
    const cover = ease(0.39, 0.607, amount) * k.sweep
    reachWrist(b, look.tall, side, x, 1.31 * look.tall, z, -1.283, 1.01, 0.141, cover)
    if (cover > 0.02) fingers(b, side, 0.591 * cover, 0, null)
  }
}
export function entrancePose(o, slot, frame, surface) {
  if (slot === 0) duck(o, frame / 60)
  else walk(o, slot, frame / 60, surface)
}
