import { T, PI, lerp, clamp } from './kit.js'
import { FLOOR } from './data.js'
import { cycle } from './stretch-pose.js'
import { radiansPerMetre } from './stride.js'

const smooth = T.MathUtils.smoothstep
const route = [
  [-35.202, 30.185, -33.564, 32.433],
  [-34.782, 30.994, -33.556, 33.257],
]
function corner(slot, u) {
  const [x0, z0, x, z] = route[slot]
  return { x: lerp(x0, x, smooth(u, 0.028, 0.604)), z: lerp(z0, z, smooth(u, 0.337, 0.988)) }
}
const lengths = route.map((_, i) => {
  const lengths = [0]
  let a = corner(i, 0)
  for (let j = 1; j <= 96; j++) {
    const b = corner(i, j / 96)
    lengths.push(lengths.at(-1) + Math.hypot(b.x - a.x, b.z - a.z))
    a = b
  }
  return lengths
})
function positionAt(i, d) {
  const path = lengths[i]
  const reach = path.at(-1)
  const at = Math.min(reach, Math.max(0, d))
  let a = 0,
    b = path.length - 1
  while (a + 1 < b) {
    const m = (a + b) >> 1
    if (path[m] > at) b = m
    else a = m
  }
  const u = (a + (at - path[a]) / Math.max(path[b] - path[a], 1e-9)) / 96
  return corner(i, u)
}
function ease(t) {
  const r = 0.194
  const a = clamp(t, 0, 1)
  const d = a < r ? (a * a) / (2 * r) : a > 1 - r ? 1 - r - (1 - a) ** 2 / (2 * r) : a - 0.5 * r
  return [d / (1 - r), Math.min(a, 1 - a, r) / r / (1 - r)]
}
// The visitors approach around the last bike, pause in the gap at the
// end of the rack and turn back. The same clock is used from all five lenses.
export function passAt(i, clock) {
  const time = ((clock + cycle - 7) % cycle) + 7
  const arrive = 9.13 + i * 0.097,
    inbound = 3.107
  const leave = 14.011 - i * 0.024,
    outbound = 3.431
  const returning = time >= leave
  const [u, v] = ease(returning ? (time - leave) / outbound : (time - arrive) / inbound)
  const total = lengths[i].at(-1)
  const at = total * (returning ? 1 - u : u)
  const p = positionAt(i, at)
  const past = positionAt(i, at - 0.176)
  const next = positionAt(i, at + 0.176)
  const tangent = Math.atan2(next.x - past.x, next.z - past.z)
  const stopTurn = i ? -1.173 : -0.72
  const towards = smooth(time, arrive + inbound - 0.617, arrive + inbound + 0.159)
  const away = smooth(time, leave - 0.482, leave + 0.473)
  const watch = towards * (1 - away)
  let yaw = lerp(lerp(tangent, stopTurn, towards), tangent - PI, away)
  const wait = 1 - smooth(at, 0, 0.187)
  yaw = lerp(yaw, returning ? -PI * 0.41 : PI * 0.41, wait)
  if (returning) yaw += PI * 0.82 * smooth(time, leave + outbound - 0.028, leave + outbound + 0.896)
  const speed = (total * v) / (returning ? outbound : inbound)
  return { ...p, yaw, speed, walk: total * (returning ? 1 + u : u), watch }
}
export function watchPractice(actor, i, t) {
  const { x, z, yaw, speed, walk, watch } = passAt(i, t)
  const { group } = actor
  group.visible = true
  group.position.set(x, FLOOR + 0.005, z)
  group.rotation.set(0, yaw, 0)
  const turn = watch * (i ? 0.46 : -0.36)
  actor.pose(t + 8.33 * i, walk * radiansPerMetre(1.32), speed, 0, watch * (i ? 0.08 : 0.24), {
    handsFree: true,
    portrait: { yaw: turn, tilt: 0 },
    focus: watch,
  })
}
