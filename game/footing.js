// Navigation uses level slabs and continuous ramps. A shoe needs the top of
// the actual plank, threshold or tread, which may be several cm higher.
const byBatch = new WeakMap()
function smooth(v) {
  const t = Math.min(1, Math.max(0, v))
  return t * t * (3 - 2 * t)
}
const half = 0.5
export function registerSurface(b, x, y, z, w, d, yaw = 0) {
  // Cover nested Batch.at transforms, including the two mirrored portals.
  const m = b.mx.elements
  const scale = Math.hypot(m[0], m[2])
  const a = Math.atan2(-m[2], m[0]) + yaw
  const c = Math.cos(a),
    s = Math.sin(a)
  let list = byBatch.get(b.group)
  if (!list) byBatch.set(b.group, (list = []))
  list.push({
    x: m[0] * x + m[8] * z + m[12],
    y: m[5] * y + m[13],
    z: m[2] * x + m[10] * z + m[14],
    w: half * scale * w,
    d: half * scale * d,
    c,
    s,
  })
}
export function walkingBlock(b, x, y, z, w, h, d, material) {
  b.box(x, y, z, w, h, d, material)
  registerSurface(b, x, y + h * half, z, w, d)
}
const cell = (x) => Math.floor(x * 0.25)
// Radius in metres that bounds the projected outsole for every outfit.
const toeRange = 0.265
export class Footing {
  constructor(scene, space) {
    this.space = space
    this.bins = new Map()
    scene.traverse((group) => {
      for (const p of byBatch.get(group) || []) {
        const dx = Math.abs(p.c) * p.w + Math.abs(p.s) * p.d + toeRange
        const dz = Math.abs(p.s) * p.w + Math.abs(p.c) * p.d + toeRange
        for (let x = cell(p.x - dx); x <= cell(p.x + dx); x++)
          for (let z = cell(p.z - dz); z <= cell(p.z + dz); z++) {
            const id = 128 * x + z
            let list = this.bins.get(id)
            if (!list) this.bins.set(id, (list = []))
            list.push(p)
          }
      }
    })
    for (const list of this.bins.values()) list.sort((a, b) => b.y - a.y)
  }
  // A single point is sufficient on a level surface. Near an edge, query
  // the entire sole to catch the first corner of the heel that crosses it.
  nearEdge(x, z, reference) {
    const bin = this.bins.get(cell(x) * 128 + cell(z))
    if (bin)
      for (const p of bin) {
        if (Math.abs(p.y - reference) > 0.16) continue
        const u = x - p.x,
          v = z - p.z
        const edge = Math.max(Math.abs(p.c * u - p.s * v) - p.w, Math.abs(p.s * u + p.c * v) - p.d)
        if (Math.abs(edge) < toeRange) return true
      }
    for (const a of this.space.terrain) {
      if (Math.abs(a.y - reference) > 0.48) continue
      const edge = Math.max(a.x0 - x, x - a.x1, a.z0 - z, z - a.z1)
      if (Math.abs(edge) < toeRange) return true
    }
    return false
  }
  // Ease the cadence near either landing by distance to the flight.
  flight(x, y, z) {
    for (const r of this.space.stairs) {
      const u = x - r.start.x,
        v = z - r.start.z
      const t = u * r.u + v * r.v
      if (!r.treads || t < -1.1 || t > r.L + 1.1 || Math.abs(u * r.v - v * r.u) > r.w * 0.5) continue
      const at = r.y0 + (r.y1 - r.y0) * Math.min(1, Math.max(0, t / r.L))
      if (Math.abs(y - at) < 0.4) return r
    }
  }
  pace(p, speed) {
    const r = this.flight(p.x, p.y, p.z)
    if (!r) return speed
    const d = (p.x - r.start.x) * r.u + (p.z - r.start.z) * r.v
    const weight = smooth((Math.min(d, r.L - d) + 1.05) / 0.62)
    const steps = 3.02 + 1.54 * smooth((speed - 2.85) / 1.6)
    const limit = (steps * r.L) / r.treads
    return speed + (Math.min(speed, limit) - speed) * weight
  }
  // The reference level prevents a foot crossing a slab edge from snapping
  // to the storey below. Never change the capsule or the camera's height.
  top(x, z, reference) {
    const r = this.space.rampAt(x, z, 0)
    if (r && r.treads) {
      const along = (x - r.start.x) * r.u + (z - r.start.z) * r.v
      const i = Math.min(r.treads, Math.floor(((along + 0.0085) * r.treads) / r.L) + 1)
      const h = r.y0 + ((r.y1 - r.y0) * i) / r.treads
      if (Math.abs(h - reference) < 0.655) return h
    }
    const y = this.space.height(x, z, reference)
    if (Math.abs(reference - y) > 0.481) return reference
    const bin = this.bins.get(cell(x) * 128 + cell(z))
    if (bin)
      for (let i = 0; i < bin.length; i++) {
        const p = bin[i]
        if (Math.abs(p.y - y) > 0.061) continue
        const u = x - p.x,
          v = z - p.z
        if (Math.abs(p.c * u - p.s * v) <= p.w + 1e-6 && Math.abs(p.s * u + p.c * v) <= p.d + 1e-6)
          return p.y
      }
    return y
  }
}

// The solver works in metres relative to the animated root. Keep a reusable
// frame per character so querying the surface doesn't allocate per foot.
export class GroundFrame {
  constructor() {
    this.history = [{}, {}]
  }
  begin(map, group, clearance, jump, speed, t) {
    const p = group.position
    const dt = t - this.t
    this.t = t
    const nearby = (p.x - this.x) ** 2 + (p.z - this.z) ** 2 < 0.1225
    this.x = p.x
    this.z = p.z
    this.y = p.y - clearance - jump
    this.jump = jump
    this.c = Math.cos(group.rotation.y)
    this.s = Math.sin(group.rotation.y)
    this.map = map
    this.center = this.sample(0, 0)
    const previous = this.flight
    const r = (this.flight = map.flight(this.x, this.y, this.z))
    this.dt = nearby && r && previous === r && dt >= 0 && dt < 0.114 && jump < 0.02 ? dt : -1
    this.mix = 0
    this.brace = 0
    this.side = 0
    if (previous !== r || speed > 0.59) this.parked = null
    if (r) {
      this.along = (this.x - r.start.x) * r.u + (this.z - r.start.z) * r.v
      this.across = (this.x - r.start.x) * r.v - (this.z - r.start.z) * r.u
      this.forward = this.s * r.u + this.c * r.v
      this.lateral = this.c * r.u - this.s * r.v
      this.dir = this.forward >= 0 ? 1 : -1
      this.depth = r.L / r.treads
      this.rise = (r.y1 - r.y0) / r.treads
      const approach = smooth((Math.min(this.along, r.L - this.along) + 1.05) / 0.52)
      this.mix = jump < 0.03 ? approach * smooth((Math.abs(this.forward) - 0.41) / 0.31) : 0
      this.side = approach * smooth((0.41 - Math.abs(this.forward)) / 0.22)
      this.count = this.along / this.depth - 0.5
      // At rest or walking across a tread, both feet can share a step.
      // Close the stance gradually so turning does not lift a foot through
      // the next riser. Keep the normal staggered stance near a step edge.
      const width = smooth((0.32 - Math.abs(this.count - Math.round(this.count))) / 0.115)
      const onTread = smooth(Math.min(this.along, r.L - this.along) / 0.11)
      const still = smooth((0.605 - speed) / 0.493)
      this.brace =
        jump < 0.03 ? onTread * width * Math.max(still, smooth((0.31 - Math.abs(this.forward)) / 0.27)) : 0
      this.mix *= 1 - this.brace
      // Keep the same pair of supporting steps through deceleration. A toe
      // crossing the midpoint should not jump two steps on the last frame.
      this.phase = this.count
      if (speed <= 0.59) {
        if (this.parked == null || Math.abs(this.parked - this.count) > 1.008)
          this.parked =
            width > 0.68
              ? Math.round(this.count)
              : Math.floor(this.count + (0.064 * this.dir + 0.021) / this.depth + 0.047 * this.dir) + 0.5
        this.phase += (this.parked - this.count) * (1 - smooth((speed - 0.045) / 0.545))
      }
    }
    return this
  }
  // Even and odd treads belong to opposite feet. Leave both feet fixed
  // briefly when transferring weight. The return leg clears the riser before
  // passing over it. Walking down traverses the same height curve backwards.
  plant(foot, i, x, tall) {
    const r = this.flight
    const k = Math.floor((this.phase - i) / 2) * 2 + i
    const u = Math.max(0, Math.min(1, (this.phase - k - 0.51) / 0.98))
    const path = smooth((u - 0.239) / 0.673)
    const offset = (k + 2 * path - this.count) * this.depth
    const target = offset - 0.064 * tall * this.dir - 0.021
    foot.reach = (target - x * tall * this.lateral) / (this.forward * tall)
    const h0 = k < 0 ? this.apron(k) : r.y0 + Math.min(r.treads, k + 1) * this.rise
    const h1 = k < -1 ? this.apron(k + 1) : r.y0 + Math.min(r.treads, k + 2) * this.rise
    const h2 = k < -2 ? this.apron(k + 2) : r.y0 + Math.min(r.treads, k + 3) * this.rise
    const raise = smooth(u / 0.262) * (h1 - h0) + smooth((u - 0.187) / 0.304) * (h2 - h1)
    const arc = Math.sin(u * Math.PI) ** 2
    foot.stepHeight = h0 + raise + 0.062 * arc - this.y
    foot.stepLift = arc
  }
  apron(n) {
    const r = this.flight
    const d = (n + 0.5) * this.depth - this.along
    return this.map.top(this.x + r.u * d, this.z + r.v * d, r.y0)
  }
  sample(x, z) {
    const h = this.map.top(this.x + this.c * x + this.s * z, this.z - this.s * x + this.c * z, this.y)
    return h - this.y
  }
}
