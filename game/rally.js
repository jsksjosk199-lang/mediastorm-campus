// Timestamps belong to the ball, not the renderer. A press inside the
// green band commits the forehand. Finish the incoming bounce before the
// ball leaves the rubber, even if the player pressed at the first pixel.
export const greenStart = 0.71,
  greenEnd = 0.956,
  backTime = 0.78
export const floorLevel = 0.764
export const radius = 0.021
const landing = floorLevel + radius
const clamp = (u) => Math.min(1, Math.max(0, u))
const lerp = (a, b, u) => a + (b - a) * u
// World axes relative to table centre, in metres above the floor. Both
// partners are right handed. Alternate the width and height of the feeds.
const ends = [
  [-1.353, 1.038, 0.244],
  [1.324, 1.002, -0.196],
  [-1.299, 1.082, 0.193],
  [1.399, 1.047, -0.287],
  [-1.36, 1.026, 0.22],
  [1.292, 1.109, -0.176],
  [-1.345, 1.042, 0.255],
]
export function rallySpot(k) {
  const [x, y, z] = ends[k]
  return { x, y, z }
}
export const incoming = (point) => 1.558 - point * 0.181
const leg = (id, start, end) => ({ id, start, end, bounce: start + 0.57 * (end - start) })

export function newRally() {
  return {
    ready: true,
    active: false,
    won: false,
    fail: false,
    dur: incoming(0),
    time: 0,
    clock: 0,
    streak: 0,
    returning: false,
    pressed: null,
    error: 0,
    last: 0,
    review: null,
    legs: [leg(0, 0, incoming(0))],
    presses: [],
  }
}
function miss(s, delta) {
  s.active = false
  s.fail = true
  s.error = delta
  s.last = s.clock
}
export function swing(s) {
  if (!s.active) {
    Object.assign(s, newRally(), { ready: false, active: true })
    return 'serve'
  }
  if (s.returning) return 'busy'
  const u = s.time / s.dur
  if (u < greenStart - 1e-9 || u > greenEnd + 1e-9) {
    miss(s, s.time - (u < greenStart ? greenStart : greenEnd) * s.dur)
    return 'miss'
  }
  s.presses.push(s.clock)
  s.pressed = s.clock
  s.returning = true
  s.time = 0
  const prev = s.legs.at(-1)
  s.legs.push(leg(prev.id + 1, prev.end, s.clock + backTime))
  return 'armed'
}

function steps(s, t, until, emit) {
  for (const l of s.legs) {
    if (t < l.bounce && until >= l.bounce) emit('bounce', l.id, l.bounce)
    if (t < l.end && until >= l.end) {
      if (l.id % 2 === 0) {
        if (!s.returning) continue
        s.streak++
        emit('return', l.id, l.end)
      } else if (l.id < 5) emit('feed', l.id, l.end)
    }
  }
}
export function advanceRally(s, dt, emit = () => {}) {
  if (s.ready || !(dt > 0)) return
  if (s.review) {
    const r = s.review
    r.time += dt * 0.25
    if (r.time >= r.out + 0.14) s.review = null
    return
  }
  if (!s.active) {
    s.clock = Math.min(s.legs.at(-1).end + 1.39, s.clock + dt)
    return
  }
  // Bounded subdivision at the incoming/return boundary. Carry residual
  // time across that boundary, even on displays below the replay rate.
  while (dt > 0 && s.active) {
    const limit = s.legs.at(-1).end
    const until = Math.min(limit, s.clock + dt)
    steps(s, s.clock, until, emit)
    dt -= until - s.clock
    s.clock = until
    s.time = until - (s.returning ? s.pressed : s.legs.at(-1).start)
    if (until < limit) break
    if (!s.returning) {
      miss(s, (1 - greenEnd) * s.dur)
      emit('miss', s.legs.at(-1).id, limit)
      break
    }
    s.time = 0
    s.returning = false
    if (s.streak === 3) {
      s.active = false
      s.won = true
      s.last = s.clock
      emit('finish', 5, limit)
      break
    }
    s.dur = incoming(s.streak)
    s.legs.push(leg(s.streak * 2, limit, limit + s.dur))
  }
  if (!s.active && dt > 0) s.clock = Math.min(s.legs.at(-1).end + 1.39, s.clock + dt)
}
export function replayRally(s) {
  if (s.ready || s.active) return false
  const feed = s.legs[s.legs.length - (s.won ? 2 : 1)]
  if (s.clock < feed.end + 0.32) return false
  s.review = { time: Math.max(feed.start, feed.end - 0.88), out: feed.end + 0.32, leg: feed.id }
  return true
}
export function rallyTime(s) {
  return s.review ? Math.min(s.review.time, s.review.out) : s.clock
}

// The horizontal velocity carries through each table bounce. Arc height
// falls on the second hop. The orange centre clears the net on every leg.
export function inFlight(k, u) {
  const a = ends[k],
    b = ends[k + 1]
  const t = clamp(u)
  const q = t + 0.31 * t * (1 - t)
  const before = t < 0.57
  const v = before ? t / 0.57 : (t - 0.57) / 0.43
  const arch = 4 * v * (1 - v)
  const y = before ? lerp(a[1], landing, v) + 0.248 * arch : lerp(landing, b[1], v) + 0.119 * arch
  return {
    x: lerp(a[0], b[0], q),
    y,
    z: lerp(a[2], b[2], q) + Math.sin(Math.PI * t) * (0.109 * (k % 2 ? 1 : -1)),
  }
}
function loose(k, elapsed, won) {
  const p = rallySpot(k)
  const t = clamp(elapsed / (won ? 0.234 : 0.418))
  const drop = won ? landing : radius
  const raise = Math.max(0, elapsed - (won ? 0.234 : 0.418))
  const bounce = (start, len, height) => {
    const v = clamp((raise - start) / len)
    return height * 4 * v * (1 - v)
  }
  const r = 1 - (1 - clamp(elapsed / 1.13)) ** 2
  return {
    x: p.x + (won ? 0.57 : 1.184) * r,
    y:
      lerp(p.y, drop, t * t) +
      bounce(0, 0.263, won ? 0.074 : 0.162) +
      bounce(0.263, 0.156, won ? 0.026 : 0.054) +
      bounce(0.419, 0.085, 0.011),
    z: p.z + (won ? -0.176 : -0.345) * r,
  }
}
export function trajectory(s, at = rallyTime(s)) {
  let leg = s.legs[0]
  for (let k = 1; k < s.legs.length && s.legs[k].start <= at; k++) leg = s.legs[k]
  const u = clamp((at - leg.start) / (leg.end - leg.start))
  const ball = at <= leg.end ? inFlight(leg.id, u) : loose(leg.id + 1, at - leg.end, s.won)
  return { ball, id: leg.id, u, marker: leg.id % 2 ? 1 - u : u }
}
