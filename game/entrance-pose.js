import { FLOOR } from './data.js'
import { clamp } from './kit.js'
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
  group.rotation.set(0, 0, 0, 'YXZ')
  o.pose(time, 0, 0, 0, 0, {
    wave: k.wave,
    handsFree: true,
    portrait: { yaw: 0.18 * k.look, tilt: 0.02 * k.up },
  })
  const foot = stroke(k.phase)
  const near = (k.phase % 2 < 1 ? foot : stroke(k.phase + 1)).z
  const height = 0.061 + Math.sqrt(0.411 ** 2 + 0.009 ** 2 - (near / a) ** 2)
  const shift = 0.016 * Math.sin(k.phase * Math.PI)
  const lean = 1.66 * (1 - k.up) + 0.112 * k.up
  b.root.position.set(shift, height, 0)
  b.root.rotation.set(0.532 * (1 - k.up), 0, 0)
  b.spine.rotation.set(lean - b.root.rotation.x, k.look * 0.147, -shift * 0.8)
  b.head.rotation.x = -0.835 * (1 - k.up) - 0.04 * k.up + 0.044 * Math.sin(5.32 * time)
  b.head.rotation.y = 0.376 * k.look + 0.094 * Math.sin(3.3 * time)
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
  b.head.rotation.y += k.look * 0.245
  b.head.rotation.x += 0.167 * k.sweep + 0.086 * k.smile * Math.sin(6.43 * time + slot)
  b.spine.rotation.z += 0.038 * k.look
  b.spine.rotation.x += 0.055 * k.sweep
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
