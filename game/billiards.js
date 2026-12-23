// Top-down billiards in metres. Positive Z points down-screen in landscape.
// Equal masses, restitution at nose and ball contacts, constant rolling drag.
// No side spin, jump shots or international competition rules are assumed.
export const cloth = { x: 1.395, z: 0.737, r: 0.0313, drag: 0.624 }
const { x: X, z: Z, r: R, drag } = cloth
export const holes = [
  [-X, -Z],
  [0, -Z],
  [X, -Z],
  [X, Z],
  [0, Z],
  [-X, Z],
]
const diameter = R * 2
const event = (kind, id = 0, n = 0) => ({ kind, id, n })
const make = (id, x, z) => ({ id, x, z, vx: 0, vz: 0, sunk: false, age: 0 })
export function rack(full) {
  if (!full)
    return [
      make(0, 0.655, 0.045),
      make(1, -0.577, 0.045 + ((-Z - 0.045) * 1.232) / (X + 0.655)),
      make(3, -0.943, 0.53),
      make(6, 0.894, -0.473),
    ]
  const colors = [1, 11, 4, 6, 8, 13, 15, 5, 9, 2, 3, 12, 14, 7, 10]
  const out = [make(0, 0.719, 0)]
  for (let i = 0; i < 5; i++)
    for (let k = 0; k <= i; k++)
      out.push(
        make(
          colors.shift(),
          -0.496 - i * (diameter + 0.0005) * 0.866026,
          (diameter + 0.0005) * (k - i * 0.5),
        ),
      )
  return out
}
export function startTable(full = false) {
  return {
    full,
    balls: rack(full),
    hits: 0,
    time: 0,
    score: 0,
    scratches: 0,
    rolling: false,
    finished: false,
    paid: 0,
    events: [],
    carry: 0,
  }
}
export function launch(state, angle, force) {
  if (
    state.finished ||
    state.rolling ||
    state.balls[0].sunk ||
    !Number.isFinite(angle) ||
    !Number.isFinite(force)
  )
    return false
  state.hits++
  state.paid = 0
  const v = 0.485 + Math.max(0, Math.min(force, 1)) * 3.778
  const b = state.balls[0]
  b.vx = v * Math.cos(angle)
  b.vz = v * Math.sin(angle)
  state.rolling = true
  state.events.push(event('cue'))
  state.carry = 0
  return true
}
export function respot(state) {
  const list = state.balls.slice(1)
  for (let n = 0; n < 729; n++) {
    const ring = (n + 2) >> 1,
      z = (ring % 19) * (diameter + 0.008) * (n % 2 ? -1 : 1)
    const q = Math.floor(ring / 19)
    const x = 0.66 + (diameter + 0.008) * q * (q % 2 ? -0.61 : 0.61)
    if (Math.abs(x) > X - R || Math.abs(z) > Z - R) continue
    if (list.some((b) => !b.sunk && Math.hypot(b.x - x, b.z - z) < diameter + 0.003)) continue
    Object.assign(state.balls[0], make(0, x, z))
    return
  }
  throw Error('No space for cue ball')
}
function cushion(s, b) {
  if (Math.abs(b.z) > Z - 0.096) {
    for (let k = 0; k < holes.length; k++) {
      const [x, z] = holes[k]
      const radius = x === 0 ? 0.081 : 0.0965
      if ((b.x - x) ** 2 + (b.z - z) ** 2 >= radius * radius) continue
      b.hole = k
      b.age = 0
      b.sunk = true
      b.vz = b.vx = 0
      if (b.id) {
        s.score++
        s.paid++
        s.events.push(event('pocket', b.id, k))
      } else {
        s.scratches++
        s.events.push(event('scratch', 0, k))
      }
      return
    }
  }
  for (const k of ['x', 'z']) {
    const v = k === 'x' ? 'vx' : 'vz',
      sign = Math.sign(b[k])
    const extra = Math.abs(b[k]) - cloth[k] + R
    if (extra <= 0) continue
    b[k] = sign * (cloth[k] - R)
    if (b[v] * sign > 0) {
      if (Math.abs(b[v]) > 0.156) s.events.push(event('rail', b.id, Math.abs(b[v])))
      b[v] *= -0.793
    }
  }
}
function pair(s, a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  const d2 = dx * dx + dz * dz
  if (d2 >= diameter * diameter) return
  const d = Math.sqrt(d2)
  const nx = d > 1e-8 ? dx / d : 1,
    nz = d > 1e-8 ? dz / d : 0
  const adjust = 0.5 * (diameter - d + 0.000003)
  a.x -= adjust * nx
  a.z -= adjust * nz
  b.x += adjust * nx
  b.z += adjust * nz
  const close = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz
  if (close <= 0) return
  const impulse = close * 0.976
  a.vx -= impulse * nx
  a.vz -= impulse * nz
  b.vx += impulse * nx
  b.vz += impulse * nz
  if (close > 0.074) s.events.push(event('hit', b.id, close))
}
function step(s, dt) {
  const balls = s.balls
  let motion = false
  s.time += dt
  for (const b of balls) {
    if (b.sunk) {
      if (b.age < 0.231) motion = true
      b.age += dt
      continue
    }
    const speed = Math.hypot(b.vx, b.vz)
    if (speed < 0.009) {
      b.vx = 0
      b.vz = 0
      continue
    }
    const remaining = Math.max(0, 1 - (drag * dt) / speed)
    b.x += b.vx * dt * (0.5 + 0.5 * remaining)
    b.z += b.vz * dt * (0.5 + 0.5 * remaining)
    b.vx *= remaining
    b.vz *= remaining
    cushion(s, b)
    motion = true
  }
  for (let i = 0; i < balls.length; i++)
    if (!balls[i].sunk) {
      for (let j = i + 1; j < balls.length; j++) if (!balls[j].sunk) pair(s, balls[i], balls[j])
    }
  for (const b of balls) if (!b.sunk) cushion(s, b)
  if (!motion) {
    s.rolling = false
    if (balls[0].sunk) respot(s)
    s.finished = s.score === balls.length - 1 || (!s.full && s.hits >= 6)
    s.events.push(event('done'))
  }
}
// A maximum 4.3 m/s break travels less than one ball radius per step.
// Leave residual time in the accumulator: 24, 60 and 120 fps agree.
export function advancePool(s, seconds) {
  if (!s.rolling) return
  const h = 1 / 240
  s.carry += Math.max(0, seconds)
  while (s.carry >= h - 1e-10 && s.rolling) {
    step(s, h)
    s.carry -= h
  }
}
function rayTo(a, dx, dz, balls, skip) {
  const x = dx > 0 ? X - R : -(X - R),
    z = dz > 0 ? Z - R : -(Z - R)
  let d = Math.min(dx ? (x - a.x) / dx : Infinity, dz ? (z - a.z) / dz : Infinity),
    hit = null
  for (const b of balls) {
    if (a === b || skip === b || b.sunk) continue
    const ux = b.x - a.x,
      uz = b.z - a.z
    const cross = ux * dz - uz * dx,
      proj = ux * dx + uz * dz
    if (proj <= 0 || Math.abs(cross) > diameter) continue
    const t = proj - Math.sqrt(diameter * diameter - cross * cross)
    if (t >= -1e-5 && t < d) {
      hit = b
      d = Math.max(0, t)
    }
  }
  return { x: a.x + dx * d, z: a.z + dz * d, d, hit }
}
export function guide(s, angle) {
  const a = s.balls[0],
    dx = Math.cos(angle),
    dz = Math.sin(angle)
  const p = rayTo(a, dx, dz, s.balls, null),
    b = p.hit
  if (b) {
    const d = Math.hypot(b.x - p.x, b.z - p.z) || 1
    const nx = (b.x - p.x) / d,
      nz = (b.z - p.z) / d
    const next = rayTo(b, nx, nz, s.balls, a)
    const dot = nx * dx + nz * dz
    return { p, b, next, deflect: [dx - nx * dot, dz - nz * dot] }
  }
  return { p }
}
export function opening(full) {
  return full ? Math.PI : Math.atan2(-Z - 0.045, -X - 0.655)
}

// Pick the unobstructed pot closest to the direction the player indicated.
// Aim help only changes the sight line. The same integrator handles the shot.
export function assisted(s, angle, radius = 0.06) {
  let aim = angle,
    delta = radius
  const a = s.balls[0]
  for (const b of s.balls.slice(1)) {
    if (b.sunk) continue
    for (const [x, z] of holes) {
      const dx = x - b.x,
        dz = z - b.z,
        d = Math.hypot(dx, dz)
      if (d < 0.0001) continue
      const ux = dx / d,
        uz = dz / d
      const sx = b.x - diameter * ux,
        sz = b.z - diameter * uz
      if (Math.abs(sx) > X - R || Math.abs(sz) > Z - R) continue
      const shot = Math.atan2(sz - a.z, sx - a.x),
        nx = Math.cos(shot),
        nz = Math.sin(shot)
      if (nx * ux + nz * uz < 0.472) continue
      const dif = Math.abs(Math.atan2(Math.sin(angle - shot), Math.cos(angle - shot)))
      if (dif >= delta) continue
      if (rayTo(a, nx, nz, s.balls, null).hit !== b) continue
      const p = rayTo(b, ux, uz, s.balls, a)
      if (p.hit || Math.hypot(x - p.x, z - p.z) > (x === 0 ? 0.073 : 0.094)) continue
      aim = shot
      delta = dif
    }
  }
  return { angle: aim, lit: delta < radius }
}
