import { T, V, PI, lerp, clamp, dist, wrap } from './kit.js'
import { FLOOR } from './data.js'
import { explain } from './explain.js'
import { tracksuit } from './gym-kit.js'
import { radiansPerMetre } from './stride.js'

// Two separate lanes. The inside walker crosses less ground around the
// turn, so each character accumulates their own heel-to-toe distance.
const lanes = [
  [-22.117, 31.36, -21.303, 31.323],
  [-23.325, 31.925, -22.735, 31.322],
  [-24.535, 32.089, -24.264, 31.306],
  [-28.906, 32.112, -28.738, 31.314],
  [-29.785, 32.23, -29.811, 31.424],
  [-30.424, 32.407, -30.616, 31.644],
  [-30.962, 32.756, -31.259, 31.944],
  [-31.268, 33.123, -31.835, 32.533],
  [-31.386, 33.585, -32.105, 33.115],
  [-31.404, 34.134, -32.196, 33.867],
  [-31.423, 36.464, -32.195, 36.381],
  [-31.614, 37.191, -32.242, 36.855],
  [-31.824, 37.579, -32.282, 37.046],
  [-32.308, 38.092, -32.292, 37.331],
  [-32.823, 38.334, -32.789, 37.6],
  [-33.85, 38.52, -33.605, 37.702],
]
// Blend the two rails with monotone cubics. This avoids overshooting a
// tight turn and pulsing the speed each time the route advances a knot.
function staging() {
  const slope = (a, b) => (a * b <= 0 ? 0 : (2 * a * b) / (a + b))
  const points = []
  for (let i = 0; i < lanes.length - 1; i++) {
    const a = lanes[i],
      b = lanes[i + 1]
    const count = Math.ceil(
      Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(a[2] - b[2], a[3] - b[3])) * 14,
    )
    for (let j = i ? 1 : 0; j <= count; j++) {
      const t = j / count
      const [x, z, u, v] = a.map((p, axis) => {
        const q = b[axis],
          d = q - p
        const m0 = i ? slope(p - lanes[i - 1][axis], d) : d
        const m1 = lanes[i + 2] ? slope(d, lanes[i + 2][axis] - q) : d
        return p + t * (m0 + t * (3 * d - 2 * m0 - m1 + t * (m0 + m1 - 2 * d)))
      })
      const entry = { x, z, y: FLOOR, other: { x: u, z: v, y: FLOOR }, at: 0 }
      const prev = points.at(-1)
      if (prev) entry.at = prev.at + 0.5 * (dist(prev, entry) + dist(prev.other, entry.other))
      points.push(entry)
    }
  }
  return points
}
const rail = staging()
const smooth = T.MathUtils.smoothstep
const reset = (o, p) => {
  Object.assign(o, p, { blocked: 0, turn: 0, speed: 0, chat: 0, distant: false })
  o.follow = { list: [], anchor: { ...p }, idle: 0, retry: 0 }
}
function isOpen(g) {
  for (let i = 1; i < rail.length; i++) {
    const a = rail[i - 1],
      b = rail[i]
    if (!g.space.line(a, b, FLOOR, 0.295) || !g.space.line(a.other, b.other, FLOOR, 0.269)) return false
  }
  return true
}

// The camera changes are confined to this one button in the lounge.
// Any manual input or a new activity gives control back straight away.
export function trackingShot(g) {
  if (g.p.settings.reduce || !g.path || !isOpen(g)) return null
  const guest = g.buddy || g.staff.find((o) => o.id === 'zhi')
  const path = g.path
  if (dist(g.state, rail[0]) > 0.03) return null
  path.list = rail.slice(1)
  path.next = 0
  path.target.pace = 1.462
  const start = g.t
  const original = guest.home ?? { x: guest.x, y: guest.y, z: guest.z, angle: guest.angle }
  guest.returning = null
  reset(guest, rail[0].other)
  guest.angle = -PI / 2
  g.angle = -PI / 2
  const restoreGuest = tracksuit(guest.actor, 4)
  const restorePlayer = tracksuit(g.population.player[g.state.role], 5)
  const shot = {
    guest,
    path,
    manual: false,
    u: 0,
    metres: 0,
    advance(dt, looking) {
      const a = g.state
      this.metres = Math.min(rail.at(-1).at, this.metres + dt * g.world.footing.pace(a, path.target.pace))
      while (path.next + 1 < rail.length && this.metres >= rail[path.next + 1].at) path.next++
      if (path.next >= path.list.length) {
        g.path = null
        g.speed = 0
        path.done()
        return false
      }
      const p = rail[path.next],
        q = rail[path.next + 1]
      const u = (this.u = (this.metres - p.at) / (q.at - p.at))
      const dx = lerp(p.x, q.x, u) - a.x,
        dz = lerp(p.z, q.z, u) - a.z
      if (!looking && Math.hypot(dx, dz) > 1e-6) {
        a.yaw += wrap(Math.atan2(-dx, -dz) - a.yaw) * (1 - Math.exp(-dt * 7.336))
        a.pitch += (0.091 - a.pitch) * (1 - Math.exp(-dt * 4.6))
      }
      g.space.move(a, dx, dz)
      return true
    },
    release() {
      if (g.stroll !== this) return
      restoreGuest()
      restorePlayer()
      if (guest === g.buddy) {
        reset(guest, { x: guest.x, y: guest.y, z: guest.z })
      } else {
        guest.follow = null
        guest.home = original
        guest.chat = 0
        guest.returning = g.space.route(guest, original)
        guest.blocked = 0
      }
      g.stroll = null
    },
    step(dt, looking) {
      if (path !== g.path || g.mode !== 'play') return this.release()
      if (looking) this.manual = true
      const a = rail[path.next],
        b = rail[path.next + 1]
      const u = this.u
      const x = lerp(a.other.x, b.other.x, u),
        z = lerp(a.other.z, b.other.z, u)
      const dx = x - guest.x,
        dz = z - guest.z
      const distance = Math.hypot(dx, dz)
      const move = distance / Math.max(0.00001, dt)
      guest.gait += distance * radiansPerMetre(move)
      guest.speed += (move - guest.speed) * (1 - Math.exp(-dt * 12.3))
      if (distance > 0.0001)
        guest.angle += wrap(Math.atan2(dx, dz) - guest.angle) * (1 - Math.exp(-dt * 13.5))
      guest.x = x
      guest.z = z
    },
    acting(companion) {
      const t = g.t - start
      const pulse = (a, b) => smooth(t, a, a + 0.41) * (1 - smooth(t, b - 0.41, b))
      const turn = companion
        ? pulse(0.32, 2.211) + pulse(4.562, 6.721) + pulse(8.59, 9.93)
        : pulse(1.34, 3.75) + pulse(6.13, 8.739)
      const talk = companion
        ? pulse(0.12, 1.683) + pulse(4.967, 6.3) + pulse(8.113, 9.42)
        : pulse(1.648, 4.568) + pulse(6.372, 8.253)
      return {
        turn: (companion ? 0.813 : -0.833) * turn,
        chat: talk * 0.84,
        wave: 0,
      }
    },
    gesture(actor) {
      explain(actor, g.t - start, false)
    },
    drawGuest() {
      const actor = guest.actor
      actor.group.visible = true
      actor.group.position.set(guest.x, FLOOR + 0.012, guest.z)
      actor.group.rotation.set(0, guest.angle, 0)
      const { turn, chat, wave } = this.acting(true)
      actor.pose(g.t, guest.gait, guest.speed, turn, chat, {
        clearance: 0.012,
        handsFree: true,
        ground: g.world.footing,
        wave,
      })
      explain(actor, g.t - start, true)
    },
    camera() {
      if (this.manual || g.path !== path) return
      const a = g.state,
        o = guest,
        t = g.t - start
      const cx = (a.x + o.x) / 2,
        cz = (a.z + o.z) / 2
      const height = (guest.actor.eyes + g.eyeHeight()) * 0.5
      const narrow = 1 - smooth(g.camera.aspect, 0.598, 1.615)
      const aim = V(cx, FLOOR + height - 0.311 - 0.25 * narrow, cz)
      const eye = V(0, FLOOR + height - 0.209 + 0.009 * Math.sin(3.37 * t), 0)
      {
        // Round the corner ahead of both walkers. A straight chord here
        // passes through the wall of the screening room for half a second.
        const forward = smooth(-a.x, 28.833, 30.329)
        const corner = smooth(-a.x, 29.863, 31.427)
        const travel = smooth(a.z, 32.774, 34.135)
        const z0 = 31.689 + 0.052 * Math.sin(0.89 * t) - 1.604 * (1 - smooth(t, -0.08, 1.273))
        eye.x = lerp(a.x - 2.198 + 0.063 * Math.cos(t * 1.162), -32.246, forward) + 0.391 * travel
        eye.z = lerp(z0 + 0.343 * forward + 3.075 * corner, a.z + 2.372, travel)
        const intoGym = smooth(this.metres, 13.04, 16.008)
        eye.x = lerp(eye.x, -35.823, intoGym)
        eye.z = lerp(eye.z, 38.819, intoGym)
      }
      // A short two-shot while the speakers face each other, a wider
      // turn to show the equipment, then another two-shot at the window.
      // Measure along the rail so pauses and slower walkers stay in frame.
      const d = this.metres
      const intro = smooth(d, 0.055, 1.131) * (1 - smooth(d, 2.001, 3.941))
      const window = smooth(d, 9.612, 11.616) * (1 - smooth(d, 13.733, 15.873))
      const tighten = (1 - narrow) * (0.227 * intro + 0.295 * window)
      aim.y -= 0.299 * tighten
      const heightInFrame = (1 - tighten) * 0.931 * clamp(2.34 / dist(aim, eye), 0.847, 1.528)
      const fov =
        (360 / PI) * Math.atan(Math.max(0.427, (0.804 - 0.285 * narrow) / g.camera.aspect) * heightInFrame)
      const frame = g.lookBetween(eye, aim, fov)
      frame.allowPlayer = true
      return frame
    },
  }
  return shot
}
