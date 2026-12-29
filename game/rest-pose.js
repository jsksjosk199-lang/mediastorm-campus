import { T, V, lerp, clamp } from './kit.js'
import { FLOOR } from './data.js'
import { quietSeat } from './quiet-corner.js'
import { lapHands } from './hands.js'

function step(a, b, t) {
  const u = clamp((t - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

// Place the heels on the floor, clear of the purple step. The actor leans
// forward before the cloth takes the weight. The hips sink with the seat,
// then come to rest a little farther back as the filling moves sideways.
export function sink(u, scale, leaving = false) {
  const bend = step(0.031, 0.629, u)
  const settle = step(0.572, 0.857, u)
  const spring = step(0.762, 0.855, u) * (1 - step(0.855, 1, u))
  const load = leaving ? step(0.559, 0.859, u) * 0.964 : 0.964 * settle + 0.036 * spring
  const pivot = step(0.127, 0.661, u)
  const recline = step(0.74, 1, u)
  const forwardBias = step(0.444, 0.606, u)
  const supported = step(0.69, 0.843, u)
  // Hip clearance was measured on the clothed figures. The fabric on each
  // body rests a few millimetres higher or lower at the same pressure.
  const lift = step(0.941, 0.961, scale)
  const thickness = 0.034 - 0.014 * lift - 0.013 * step(1.0, 1.023, scale)
  const sag = 0.033 + 0.003 * lift
  // Approach the gathered lip before transferring weight. A small
  // counter-movement keeps contact when the filling springs back.
  const press = step(0.558, 0.642, u) * (1 - step(0.645, 0.714, u))
  const rebound = step(0.824, 0.853, u) * (1 - step(0.9, 0.962, u))
  const hipHeight =
    lerp(0.909 * scale, 0.546 + 0.105 * (scale - 1), bend) -
    0.133 * load -
    sag * forwardBias +
    (sag + thickness) * supported -
    0.0091 * press +
    0.00185 * rebound +
    0.00044 * recline -
    0.0032 * step(0.739, 0.788, u) * (1 - step(0.788, 0.826, u))
  const raise = step(0.008, 0.391, u) * (1 - step(0.492, 0.923, u))
  return {
    load,
    hipHeight,
    bend,
    recline,
    reach: 0.701 - 0.457 * pivot - 0.113 * settle,
    lean: 0.018 + 0.584 * raise - 0.177 * recline,
    brace: step(0.063, 0.35, u),
    sweep: 1 - step(0.246, 0.777, u),
  }
}

const rot = new T.Quaternion(),
  xAxis = V(1, 0, 0),
  yAxis = V(0, 1, 0),
  zAxis = V(0, 0, 1)
const upper = Math.hypot(0.411, 0.009),
  lower = Math.hypot(0.412, 0.016)
const high = Math.atan2(0.009, 0.411),
  low = Math.atan2(-0.016, 0.412)
export const faceRoom = 0.196
const sx = Math.sin(faceRoom),
  cz = Math.cos(faceRoom)
const angle = (a, b, c) => Math.acos(clamp((a * a + b * b - c * c) / (2 * a * b), -1, 1))

function support(actor, pose, s) {
  const { b, look } = actor,
    k = look.tall
  const foot = actor.feet[s < 0 ? 0 : 1]
  const reach = (pose.heel ?? 0.712) + (pose.stagger ?? 0.023) * s - pose.reach
  const rise = pose.hipHeight / k - 0.093
  const side = s * 0.047
  const forward = reach / k,
    down = Math.hypot(rise, side)
  const h = Math.hypot(down, forward)
  const aim = Math.atan2(forward, down)
  const outward = Math.atan2(side, rise)
  const thigh = high - aim - angle(upper, h, lower)
  const shin = low - aim + angle(lower, h, upper)
  // Include the bind offsets in both links. Undo the exact tilt and splay
  // at the ankle, so a low seat doesn't drive the toes through the tiles.
  const hip = b['hip' + s]
  hip.quaternion
    .setFromAxisAngle(xAxis, -b.root.rotation.x)
    .multiply(rot.setFromAxisAngle(zAxis, outward))
    .multiply(rot.setFromAxisAngle(xAxis, thigh))
  b['knee' + s].rotation.set(shin - thigh, 0, 0)
  b['ankle' + s].quaternion
    .setFromAxisAngle(xAxis, -shin)
    .multiply(rot.setFromAxisAngle(zAxis, -outward))
    .multiply(rot.setFromAxisAngle(yAxis, 0.099 * s))
  foot.position.set((hip.position.x + side) * k, 0.003, reach + 0.042)
}

// Left and right palm heights above the leg joints, in millimetres.
// Each playable outfit has a different sleeve and trouser cut.
const supportedHands = [
  [133.3, 144.5],
  [122, 118.6],
  [129, 126],
  [134.8, 135.7],
  [124.8, 134.3],
  [133.8, 140.6],
]
const armKeys = ['arm-1', 'arm1', 'elbow-1', 'elbow1', 'hand-1', 'hand1']
const neutral = armKeys.map(() => new T.Quaternion())
export function pausePose(actor, pose, t, lookAt = 0, shot = 0) {
  const { b, group, look } = actor,
    k = look.tall
  const { reach, lean, bend, recline, brace } = pose
  const phase = t * 1.176 + look.style * 1.617
  const breath = Math.sin(phase * 1.61)
  group.visible = true
  group.position.set(quietSeat.x + sx * reach, FLOOR + 0.012, quietSeat.z + cz * reach)
  group.rotation.set(0, faceRoom, 0)
  actor.pose(t, 0, 0, 0, 0, { handsFree: true, portrait: { yaw: 0, tilt: 0 } })
  b.root.position.set(0, pose.hipHeight / k, 0)
  b.root.rotation.set(0.58 * lean, 0, 0)
  const gaze = (0.73 + 0.127 * Math.cos(0.53 * phase)) * Math.sin(0.389 * phase + 0.602) * recline
  const yaw = shot === 0 ? -1.145 : shot === 1 ? 0.158 : 0.45
  const pitch = shot === 0 ? -0.051 : shot === 1 ? -0.102 : -0.502
  const turn = lerp(0.159 * gaze, yaw * 0.26 * brace, lookAt)
  b.spine.rotation.set(0.42 * lean + 0.04 + 0.012 * breath, turn, 0.01 * Math.sin(phase * 0.7))
  b.head.rotation.set(
    lerp(-0.055 - lean * 0.74 - 0.04 * recline + 0.012 * breath, pitch - lean - 0.044, lookAt),
    lerp(-0.126 * bend + 0.43 * gaze, yaw * 0.74, lookAt),
    0.035 * recline * Math.sin(phase * 0.53),
  )
  b.smile.position.y = -0.0072 + lookAt * 0.001
  support(actor, pose, -1)
  support(actor, pose, 1)
  if (brace > 0) {
    if (brace < 1) for (let i = 0; i < armKeys.length; i++) neutral[i].copy(b[armKeys[i]].quaternion)
    lapHands(b, look, look.style, phase, 0, false, pose.palmMm ?? supportedHands[look.style], pose.sweep)
    if (brace < 1)
      for (let i = 0; i < armKeys.length; i++) b[armKeys[i]].quaternion.slerp(neutral[i], 1 - brace)
  }
  actor.shadow.position.y = 0.002
  actor.shadow.scale.set(1.07 - 0.35 * bend, 0.78 - 0.36 * bend, 1)
}
