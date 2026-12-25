// Keep the gimbal on the playable part of the channel. Resolve an actual
// bridge passage above or below the deck, and remember which side of the
// deck we entered on. Raising the lens under a road must never teleport
// a player through that road.
import { MathUtils } from 'three'
const { clamp, lerp } = MathUtils
import { BANK_A, BANK_B, offset } from './traceway.js'
import { waterY, fleets, sailing } from './riverway.js'

const blend = (x, a, b) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
export const low = waterY + 1.13,
  high = waterY + 223
export const reach = 768

export class Airspace {
  constructor(route) {
    this.route = route
    this.piers = []
    const m = route.marks
    for (let i = 0; i < 34 * 28; i += 11) {
      const s = (i * route.length) / (34 * 28),
        a = route.sample(s)
      if (a.p.x > 0 || a.p.z < BANK_A - 14 || a.p.z > BANK_B + 14) continue
      // The two legs share a pile cap. A single swept box also keeps
      // guidance for one leg from pushing the camera through the other.
      const left = offset(a, -5.11, -1.95),
        right = offset(a, 5.11, -1.95)
      this.piers.push({
        x: (left.x + right.x) * 0.5,
        z: (left.z + right.z) * 0.5,
        rx: Math.abs(left.x - right.x) * 0.5 + 2.89,
        rz: Math.abs(left.z - right.z) * 0.5 + 2.98,
      })
    }
    for (const s of [m.pylonA, m.pylonB]) {
      const a = route.sample(s)
      for (const k of [-1, 1]) {
        const p = offset(a, k * 14.136, 0)
        this.piers.push({ x: p.x, z: p.z, rx: 6.65, rz: 8.34 })
      }
    }
    this.ships = fleets.map((boat) => ({ boat }))
    this.cut()
  }
  cut() {
    this.pass = 0
    for (const pier of this.piers) pier.guide = 0
  }
  update(t) {
    for (const ship of this.ships) sailing(ship.boat, t, ship)
  }
  closest(model) {
    let found
    for (const ship of this.ships) {
      if (ship.boat.model === model && (!found || Math.abs(ship.x) < Math.abs(found.x))) found = ship
    }
    return found
  }
  resolve(p, locked = true) {
    const wantX = p.x,
      wantY = p.y,
      wantZ = p.z
    p.x = clamp(p.x, -reach, reach)
    p.z = clamp(p.z, BANK_A + 11, BANK_B - 11)
    p.y = clamp(p.y, low, high)
    const road = this.route
    const east = p.x > 0
    const radius = east ? 20.9 : 14.3
    const near = road.nearest(p.x, p.z)
    const below = near.roadY - 3.2
    const above = near.roadY + (east ? 88 : 29.5)
    const d = near.distance
    if (d > radius + 54) this.pass = 0
    // Tracking shots continue through a span. Start the change in
    // altitude before reaching the cables. In manual flight the player
    // can also slide along the edge of the bridge to find a way around.
    if (!this.pass && d < radius + 52) {
      if (locked || p.y <= below || p.y >= above) this.pass = p.y > (above + below) * 0.43 ? 1 : -1
      else if (d < radius) {
        const a = road.sample(near.s)
        const dir = Math.sign(near.edge) || 1
        p.x = a.p.x + a.r.x * dir * (radius + 0.54)
        p.z = clamp(a.p.z + a.r.z * dir * (radius + 0.54), BANK_A + 11, BANK_B - 11)
      }
    }
    if (this.pass) {
      const weight = 1 - blend(d, radius + 4, radius + (locked ? 52 : 10))
      p.y = lerp(p.y, this.pass < 0 ? Math.min(p.y, below) : Math.max(p.y, above), weight)
    }
    if (p.y < near.roadY + 1 && d < radius + 24) {
      // A swept tunnel through each gap. Give the wide eastern footings
      // rounded corners, while retaining a clear lane down their centre.
      for (const pier of this.piers) {
        const { x, z, rx, rz } = pier
        const dx = p.x - x,
          dz = p.z - z
        if (Math.abs(dx) > rx + 14.6 || Math.abs(dz) > rz + 18) {
          pier.guide = 0
          continue
        }
        if (locked) {
          // Choosing the nearest side every frame would make a camera on
          // the centre line jump all the way across a column in one tick.
          const ease = 1 - blend(Math.abs(dx), rx, rx + 14.5)
          if (Math.abs(dz) < rz + 2 && !pier.guide) pier.guide = Math.sign(dz) || 1
          if (pier.guide) p.z += pier.guide * Math.max(0, rz + 0.67 - pier.guide * dz) * ease
        } else if (Math.abs(dx) < rx && Math.abs(dz) < rz) {
          if (rx - Math.abs(dx) < rz - Math.abs(dz)) p.x = x + (Math.sign(dx) || 1) * rx
          else p.z = z + (Math.sign(dz) || 1) * rz
        }
      }
    } else if (locked) for (const pier of this.piers) pier.guide = 0
    // In the central basin headings are precisely parallel to X.
    // Lift ahead of a moving hull, including roll and the mast.
    for (const ship of this.ships) {
      const dx = Math.abs(p.x - ship.x),
        dz = Math.abs(p.z - ship.z)
      if (dx > 46 || dz > 18) continue
      const spec = ship.boat.config
      const gap = Math.hypot(Math.max(0, dx - spec.length * 0.5), Math.max(0, dz - spec.width * 0.5))
      const roof = ship.y + spec.height + 1.01
      if (p.y < roof) p.y = lerp(p.y, roof, 1 - blend(gap, 1.05, 12.56))
    }
    p.x = clamp(p.x, -reach, reach)
    p.z = clamp(p.z, BANK_A + 11, BANK_B - 11)
    this.adjusted = Math.hypot(wantX - p.x, wantY - p.y, wantZ - p.z) > 0.07
    return p
  }
}
