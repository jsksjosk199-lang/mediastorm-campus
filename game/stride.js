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
  // Retain the lowest points along the heel, midsole and toe. A single
  // contact point at the ankle would miss a raised threshold under the toe.
  const bands = new Map()
  const hull = { 1: [], '-1': [] }
  const ankle = m.b.ankle1.userData.base
  for (let i = first; i < m.n; i++) {
    const x = m.v[i * 3]
    const y = m.v[i * 3 + 1]
    if (y <= 0.104) {
      const side = x > 0 ? 1 : -1,
        origin = m.b['ankle' + side].userData.base
      hull[side].push(x - origin.x, y - origin.y, m.v[3 * i + 2] - origin.z)
    }
    if (x < 0 || y > 0.064) continue
    const z = m.v[i * 3 + 2] - ankle.z
    const index = Math.floor(z * 36) * 2 + Number(x > ankle.x)
    if (!bands.has(index) || y - ankle.y < bands.get(index).y)
      bands.set(index, { x: x - ankle.x, y: y - ankle.y, z })
  }
  a.treads = [...bands.values()]
  a.profile = { 1: new Float32Array(hull[1]), '-1': new Float32Array(hull[-1]) }
}
export function runAmount(speed) {
  return clamp((speed - 2.64) / 2.5, 0, 1)
}
export function contactHalf(run) {
  return PI * 0.5 - run * 0.551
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
function offsetAtSole(foot, a, s, reach, x, y, ground) {
  const cp = Math.cos(foot.pitch),
    sp = Math.sin(foot.pitch)
  const cy = Math.cos(foot.yaw),
    sy = Math.sin(foot.yaw)
  let offset = -Infinity,
    shadeAt = ground.center
  const r = ground.flight
  if (!r) {
    const t = a.tall
    const ax = ground.x + (ground.c * x + ground.s * reach) * t
    const az = ground.z + (ground.c * reach - ground.s * x) * t
    if (!ground.map.nearEdge(ax, az, ground.y)) {
      foot.shade = ground.map.top(ax, az, ground.y) - ground.y
      return foot.shade
    }
    const profile = a.profile[s]
    const c = (ground.c * cy - ground.s * sy) * t
    const v = (ground.c * sy + ground.s * cy) * t
    for (let i = 0; i < profile.length; i += 3) {
      const dx = profile[i],
        py = profile[i + 1],
        pz = profile[i + 2]
      const dz = cp * pz + sp * py
      const h = ground.map.top(ax + c * dx + v * dz, az + c * dz - v * dx, ground.y) - ground.y
      const level = h - (y + cp * py - sp * pz) * t
      if (level > offset) {
        offset = level
        shadeAt = h
      }
    }
    foot.shade = shadeAt
    return offset
  }
  for (const p of a.treads) {
    const dx = p.x * s
    const dz = cp * p.z + sp * p.y
    const gap = Math.max(0, y + cp * p.y - sp * p.z)
    const h = ground.sample((x + cy * dx + sy * dz) * a.tall, (reach + cy * dz - sy * dx) * a.tall)
    const level = h - gap * a.tall
    if (level > offset) {
      offset = level
      shadeAt = h
    }
  }
  // A shoe turned across the staircase can catch the corner of a higher
  // step between the coarse support samples. Project its complete outsole.
  const along = ground.along + (x * ground.lateral + reach * ground.forward) * a.tall
  const cz = (ground.forward * cy + ground.lateral * sy) * a.tall
  const cx = (ground.lateral * cy - ground.forward * sy) * a.tall
  const profile = a.profile[s]
  for (let i = 0; i < profile.length; i += 3) {
    const py = profile[i + 1],
      pz = profile[i + 2]
    const at = along + cx * profile[i] + cz * (cp * pz + sp * py)
    if (at < 0 || at > r.L) continue
    const j = Math.min(r.treads, Math.floor((at + 0.00851) / ground.depth) + 1)
    const h = r.y0 + ground.rise * j - ground.y
    const level = h - (y + cp * py - sp * pz) * a.tall
    if (level > offset) {
      offset = level
      shadeAt = h
    }
  }
  foot.shade = shadeAt
  return Number.isFinite(offset) ? offset : ground.center
}
// A pivot on a tread can change the desired height by a whole riser in
// one frame. Bound the ankle velocity in the staircase frame. While the
// foot is lifting, push back only the part that would cross a solid riser.
function clearRiser(goal, a, s, ground, contact, clearance, speed) {
  const p = goal.at,
    t = a.tall,
    r = ground.flight,
    dt = ground.dt
  const f = ground.forward,
    l = ground.lateral
  const prev = ground.history[s > 0 ? 1 : 0]
  let u = ground.along + (p.x * l + p.z * f) * t
  let v = ground.across + (p.x * f - p.z * l) * t
  let h = p.y * t + ground.y + clearance
  goal.floorY = ground.y + goal.floor + contact * t + 0.001
  goal.held = null
  if (dt >= 0 && prev.r === r) {
    if (prev.down) {
      goal.held = prev.step
      goal.heldU = prev.u
    }
    const du = u - prev.u,
      dv = v - prev.v
    const k = Math.min(1, ((2.21 + Math.min(3.43, speed * 3.63)) * dt) / Math.max(1e-7, Math.hypot(du, dv)))
    u = prev.u + du * k
    v = prev.v + dv * k
    const y0 = h
    const allowance = (1.63 + Math.min(2.31, 2.55 * speed)) * dt
    h = clamp(h, prev.h - allowance, prev.h + allowance)
    if (k < 1 || h < y0) {
      const c = Math.cos(goal.yaw),
        b = Math.sin(goal.yaw)
      const cp = Math.cos(goal.pitch),
        sp = Math.sin(goal.pitch)
      const X = (l * c - f * b) * t,
        Z = (f * c + l * b) * t
      const profile = a.profile[s]
      if (h < y0 && h > prev.h && goal.floorY > prev.h + 0.007)
        for (let i = 0; i < profile.length; i += 3) {
          const py = profile[i + 1],
            pz = profile[i + 2]
          const n = Math.floor((h + (py * cp - pz * sp) * t - r.y0 - 0.00048) / ground.rise)
          if (n >= r.treads) continue
          const gap = Math.max(0, n * ground.depth - 0.0086)
          u = Math.min(u, gap - 0.0001 - (X * profile[i] + Z * (pz * cp + py * sp)))
        }
      p.x = ((u - ground.along) * l + (v - ground.across) * f) / t
      p.z = ((u - ground.along) * f - (v - ground.across) * l) / t
      const surface = offsetAtSole(goal, a, s, p.z, p.x, contact, ground)
      goal.floorY = ground.y + surface + contact * t + 0.001
      h = Math.max(h, goal.floorY)
    }
    p.y = (h - ground.y - clearance) / t
  }
  prev.r = r
  prev.u = u
  prev.v = v
  prev.h = h
  prev.down = h - goal.floorY < 0.004
  prev.step = Math.round((ground.y + goal.shade - r.y0) / ground.rise)
}
// On diagonal transfers keep one foot on the old tread until the new
// foot bears weight. Where possible let the heel pivot towards the turn.
function keepSupport(a, ground, clearance) {
  const r = ground.flight
  const feet = ground.history
  if (feet[0].down || feet[1].down) return
  const t = a.tall,
    l = ground.lateral,
    f = ground.forward
  const near = feet[0].h - goals[0].floorY < feet[1].h - goals[1].floorY ? 0 : 1
  if (feet[near].h - goals[near].floorY < 0.026) {
    const g = goals[near],
      p = feet[near]
    p.down = true
    p.h = g.floorY
    g.at.y = (p.h - ground.y - clearance) / t
    return
  }
  const first =
    goals[1].held == null || Math.abs(feet[0].u - goals[0].heldU) < Math.abs(feet[1].u - goals[1].heldU)
      ? 0
      : 1
  for (let i of [first, 1 - first]) {
    const g = goals[i],
      n = g.held,
      p = feet[i],
      s = i ? 1 : -1
    if (n == null || n <= 0 || n > r.treads) continue
    const c = Math.cos(g.yaw),
      v = Math.sin(g.yaw)
    const X = l * c - f * v,
      Z = f * c + l * v
    const verts = a.profile[s],
      cp = Math.cos(g.pitch),
      sp = Math.sin(g.pitch)
    let tip = -Infinity
    for (let j = 0; j < verts.length; j += 3)
      tip = Math.max(tip, (X * verts[j] + Z * (cp * verts[j + 2] + sp * verts[j + 1])) * t)
    const u = clamp(
      p.u,
      (n - 1) * ground.depth + 0.009 - tip,
      n < r.treads ? n * ground.depth - 0.0096 - tip : Infinity,
    )
    if (Math.abs(u - ground.along) > 0.37 || Math.abs(u - g.heldU) > 0.085) continue
    g.at.x += (l * (u - p.u)) / t
    g.at.z += (f * (u - p.u)) / t
    const support = offsetAtSole(g, a, s, g.at.z, g.at.x, g.contact, ground)
    p.down = true
    p.step = n
    p.u = u
    p.h = ground.y + support + g.contact * t + 0.001
    g.at.y = (p.h - ground.y - clearance) / t
    return
  }
}
export function stepCycle(b, a, feet, gait, speed, lead, run, clearance, weight, ground = null, stance) {
  if (weight <= 0) return
  const walk = smooth(speed / 0.94)
  const climb = ground?.mix || 0
  const brace = ground?.brace || 0
  const side = ground?.side || 0
  const factor = radiansPerMetre(speed) * a.tall
  const half = contactHalf(run)
  const length = half / factor
  let ceiling = 1.1,
    rise = 0
  const limit = ground?.flight && weight > 0.999 && ground.jump < 0.02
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
    const flatX = s * lerp(stance ?? 0.125 * a.broad + 0.012, 0.085 + 0.012 * pivot, walk)
    let x = lerp(flatX, s * 0.105, climb)
    if (climb) ground.plant(goal, i, x, a.tall)
    let reach = climb ? lerp(idle + forward * walk, goal.reach, climb) : idle + forward * walk
    const angle = phase / half
    const roll = swing
      ? 0.354 * (1 - smooth((q - 0.16) / 0.76)) - 0.184 * smooth((q - 0.4) / 0.6)
      : 0.354 * smooth((angle - 0.414) / 0.586) - 0.184 * smooth((-angle - 0.498) / 0.502)
    goal.pitch = lerp(-0.051 + walk * roll, -0.027, Math.max(climb, brace, side))
    const index = clamp(goal.pitch * 50 + 20, 0, 49.99),
      k = Math.floor(index)
    const contact = lerp(a.sole[k], a.sole[k + 1], index - k)
    const surface = contact - (clearance - 0.001) / a.tall
    const lift = pivot * pivot * (0.077 + 0.116 * run) * walk * (1 - climb)
    goal.yaw = s * (0.128 + 0.046 * Math.sin(a.s * 1.716) - walk * 0.081) + lead * 0.31
    goal.anchor.copy(b['hip' + s].position).applyQuaternion(b.root.quaternion)
    if (climb)
      goal.yaw = lerp(goal.yaw, Math.atan2(ground.lateral * ground.dir, Math.abs(ground.forward)), climb)
    goal.yaw *= 1 - side
    if (brace) {
      // Keep the uphill rim of the outsole just shy of the riser, even
      // when the turned shoe is wider along the slope than the ankle.
      goal.yaw *= 1 - brace * 0.91
      const c = Math.cos(goal.yaw),
        v = Math.sin(goal.yaw)
      const across = ground.lateral * c - ground.forward * v
      const along = ground.forward * c + ground.lateral * v
      const edge = ((Math.round(ground.count) - ground.count + 0.5) * ground.depth - 0.0096) / a.tall
      const limit = edge - 0.0585 * Math.abs(across) - Math.max(0.204 * along, -0.074 * along)
      const slide = smooth(brace / 0.22) * Math.min(0, limit - x * ground.lateral - reach * ground.forward)
      x += slide * ground.lateral
      reach += slide * ground.forward
    }
    if (limit && ground.along > 0 && ground.along < ground.flight.L) {
      // Near a handrail, shorten a lateral stride before a toe reaches
      // past the end of the plank. Leave the capsule's path unchanged.
      const l = ground.lateral,
        f = ground.forward
      const c = Math.cos(goal.yaw),
        v = Math.sin(goal.yaw)
      const sideX = Math.abs(f * c + l * v) * 0.06
      const sideZ = f * v - l * c
      const margin = ground.flight.w * 0.5 - sideX * a.tall
      const world = ground.across + (x * f - reach * l) * a.tall
      const correction =
        clamp(
          world,
          -margin + Math.max(-0.212 * sideZ, 0.08 * sideZ) * a.tall,
          margin - Math.max(0.212 * sideZ, -0.08 * sideZ) * a.tall,
        ) - world
      x += (f * correction) / a.tall
      reach -= (l * correction) / a.tall
    }
    const floor = ground ? offsetAtSole(goal, a, s, reach, x, contact, ground) : 0
    const displacement = (climb ? lerp(floor, Math.max(floor, goal.stepHeight), climb) : floor) / a.tall
    goal.at.set(x, surface + lift + displacement, reach)
    goal.floor = floor
    goal.contact = contact
    goal.surface = surface
    goal.lift = lift
    if (limit) clearRiser(goal, a, s, ground, contact, clearance, speed)
  }
  if (limit) keepSupport(a, ground, clearance)
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1,
      goal = goals[i]
    const { anchor, surface, lift } = goal
    const x = goal.at.x,
      reach = goal.at.z
    rise += (goal.at.y - surface - lift) * 0.5
    const v = temp.copy(anchor).add(b.root.position)
    const u = (v.x - x) ** 2 + (v.z - reach) ** 2
    const span =
      b['knee' + s].position.length() + b['ankle' + s].position.length() - (limit ? 0.012 : 0.0013)
    ceiling = Math.min(ceiling, goal.at.y + Math.sqrt(Math.max(0, span * span - u)) - anchor.y)
    const f = feet[i],
      shade = 1 - lift * 2.31 - (climb ? climb * goal.stepLift * 0.68 : 0)
    f.position.x = lerp(f.position.x, (x + 0.058 * Math.sin(goal.yaw)) * a.tall, weight)
    f.position.z = lerp(f.position.z, (reach + 0.057) * a.tall, weight)
    const shadeY = ground ? goal.shade + 0.0031 - ground.jump : 0.018
    f.position.y = lerp(f.position.y, shadeY - clearance, weight)
    f.scale.set(0.228 * shade, 0.463 * shade, 1)
  }
  // Follow the average support height with the pelvis, then allow each
  // knee to bend independently. The two feet can be on different treads.
  b.root.position.y += weight * rise
  if (ground?.flight) {
    const r = ground.flight
    const slope = r.y0 + ground.rise * Math.max(0, Math.min(r.treads, ground.count + 1))
    const alignment = (slope - ground.y - clearance) / a.tall
    const transfer = Math.cos(ground.count * PI * 2)
    const center = alignment + 0.786 + 0.018 * transfer + 0.022 * (1 - climb) + 0.048 * brace
    const support = Math.max(climb, smooth(Math.min(ground.along, r.L - ground.along) / 0.13))
    b.root.position.y = lerp(b.root.position.y, center, support * weight)
    if (limit && ground.dt > 0 && Number.isFinite(ground.lastHip)) {
      const y = (ground.lastHip - ground.y - clearance) / a.tall
      const range = ((1.148 + 0.74 * speed) * ground.dt) / a.tall
      b.root.position.y = clamp(b.root.position.y, y - range, y + range)
    }
  }
  const dy = b.root.position.y - ceiling
  b.root.position.y -= 0.5 * weight * (dy + Math.sqrt(dy * dy + 0.000049))
  if (ground) ground.lastHip = limit ? ground.y + clearance + b.root.position.y * a.tall : NaN
  for (let i = 0; i < 2; i++) solve(b, i ? 1 : -1, goals[i], weight)
}
