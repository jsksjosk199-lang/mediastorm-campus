import { T, V, clamp, lerp, PI } from './kit.js'

// Sample a support curve for the actual shoes, measured from the ankles.
// Rotation at heel strike and toe off changes which tread touches the floor.
export function soleShape(m, a, first) {
  const samples = new Float32Array(51)
  for (let k = 0; k < samples.length; k++) {
    const pitch = (k - 20) * 0.02
    const cos = Math.cos(pitch),
      sin = Math.sin(pitch)
    let max = 0
    for (let i = first; i < m.n; i++) {
      if (m.v[i * 3 + 1] > 0.103) continue
      max = Math.max(max, (0.093 - m.v[3 * i + 1]) * cos + (0.007 + m.v[3 * i + 2]) * sin)
    }
    samples[k] = max
  }
  a.sole = samples
}
export function radiansPerMetre(speed) {
  return speed > 3.82 ? 3.873 : 4.738
}
const xaxis = V(1, 0, 0),
  yaxis = V(0, 1, 0)
const target = V(),
  start = V(),
  axis = V(),
  dir = V(),
  pole = V(),
  knee = V(),
  q = V(),
  temp = V()
const quat = () => new T.Quaternion()
const local = quat(),
  upper = quat(),
  lower = quat(),
  shoe = quat(),
  turn = quat()
function solve(b, s, ankle, weight) {
  const hip = b['hip' + s],
    joint = b['knee' + s],
    foot = b['ankle' + s]
  target.copy(ankle.at)
  start.copy(ankle.anchor).add(b.root.position)
  dir.copy(target).sub(start)
  const d = dir.length(),
    a = joint.position.length(),
    c = foot.position.length()
  dir.multiplyScalar(1 / Math.max(0.001, d))
  const length = clamp((a * a + d * d - c * c) / (2 * d), -a, a)
  const offset = Math.sqrt(Math.max(0, a * a - length * length))
  pole.set(Math.sin(ankle.yaw), 0, Math.cos(ankle.yaw))
  pole.addScaledVector(dir, -dir.dot(pole)).normalize()
  knee.copy(start).addScaledVector(dir, length).addScaledVector(pole, offset)
  turn.setFromAxisAngle(yaxis, ankle.yaw)
  axis.copy(joint.position).applyQuaternion(turn).normalize()
  upper.setFromUnitVectors(axis, q.copy(knee).sub(start).normalize()).multiply(turn)
  axis.copy(foot.position).applyQuaternion(turn).normalize()
  lower.setFromUnitVectors(axis, q.copy(target).sub(knee).normalize()).multiply(turn)
  shoe.setFromAxisAngle(xaxis, ankle.pitch).premultiply(turn)
  hip.quaternion.slerp(local.copy(b.root.quaternion).invert().multiply(upper), weight)
  joint.quaternion.slerp(local.copy(upper).invert().multiply(lower), weight)
  foot.quaternion.slerp(local.copy(lower).invert().multiply(shoe), weight)
}
const smooth = (x) => {
  x = clamp(x, 0, 1)
  return x * x * (3 - 2 * x)
}
const goals = [-1, 1].map(() => ({ at: V(), anchor: V() }))
export function stepCycle(b, a, feet, gait, speed, lead, run, clearance, weight) {
  if (weight <= 0) return
  const walk = smooth(speed / 0.94)
  const factor = radiansPerMetre(speed) * a.tall
  const half = PI * 0.5 - run * 0.551
  const length = half / factor
  let ceiling = 1.1
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1,
      goal = goals[i]
    const phi = gait + (i - 1) * PI
    const phase = Math.atan2(Math.sin(phi), Math.cos(phi))
    const swing = Math.abs(phase) > half
    const q = swing ? ((phase < 0 ? phase + 2 * PI : phase) - half) / (2 * (PI - half)) : 0
    const pivot = swing ? Math.sin(q * PI) : 0
    // Linear backward motion during contact cancels world displacement.
    // The swing cubic matches that velocity at both ends.
    const forward = swing
      ? length * (2 * smooth(q) - 1) - (q * (q - 1) * (2 * q - 1) * 2 * (PI - half)) / factor
      : -phase / factor
    const idle = s * lead * (s * lead > 0 ? 0.852 : 0.606)
    const reach = idle + forward * walk
    const angle = phase / half
    const roll = swing
      ? 0.354 * (1 - smooth((q - 0.16) / 0.76)) - 0.184 * smooth((q - 0.4) / 0.6)
      : 0.354 * smooth((angle - 0.414) / 0.586) - 0.184 * smooth((-angle - 0.498) / 0.502)
    goal.pitch = -0.051 + walk * roll
    const index = clamp(goal.pitch * 50 + 20, 0, 49.99),
      k = Math.floor(index)
    const contact = lerp(a.sole[k], a.sole[k + 1], index - k)
    const surface = contact - (clearance - 0.001) / a.tall
    const lift = pivot * pivot * (0.077 + 0.116 * run) * walk
    goal.yaw = s * (0.128 + 0.046 * Math.sin(a.s * 1.716) - walk * 0.081) + lead * 0.31
    const anchor = goal.anchor.copy(b['hip' + s].position).applyQuaternion(b.root.quaternion)
    const x = s * lerp(0.125 * a.broad + 0.012, 0.085 + 0.012 * pivot, walk)
    goal.at.set(x, surface + lift, reach)
    const v = temp.copy(anchor).add(b.root.position)
    const u = (v.x - x) ** 2 + (v.z - reach) ** 2
    const span = b['knee' + s].position.length() + b['ankle' + s].position.length() - 0.0013
    ceiling = Math.min(ceiling, goal.at.y + Math.sqrt(Math.max(0, span * span - u)) - anchor.y)
    const f = feet[i],
      shade = 1 - lift * 2.31
    f.position.x = lerp(f.position.x, (x + 0.058 * Math.sin(goal.yaw)) * a.tall, weight)
    f.position.z = lerp(f.position.z, (reach + 0.057) * a.tall, weight)
    f.position.y = lerp(f.position.y, 0.018 - clearance, weight)
    f.scale.set(0.228 * shade, 0.463 * shade, 1)
  }
  const dy = b.root.position.y - ceiling
  b.root.position.y -= 0.5 * weight * (dy + Math.sqrt(dy * dy + 0.000049))
  for (let i = 0; i < 2; i++) solve(b, i ? 1 : -1, goals[i], weight)
}
