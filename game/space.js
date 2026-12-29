import { clamp, dist, buildingAt } from './kit.js'
import { buildings, FLOOR } from './data.js'
import { beyond, perimeter } from './approaches.js'

export const inside = (x, z, p = 0) => buildingAt(buildings, x, z, p)
export const levelOf = (y) => (y > FLOOR * 0.52 ? 1 : 0)
export const footprint = (b, x, z, r = 0) =>
  x >= b.x0 - r && x <= b.x1 + r && z >= b.z0 - r && z <= b.z1 + r
export function entryLevel(a) {
  const building = inside(a.x, a.z, 0.27)
  return building?.id && a.y > FLOOR * 0.5 ? building.id : 0
}

class MinHeap {
  a = []
  push(k, score) {
    const a = this.a
    let i = a.length
    while (i > 0) {
      const j = (i - 1) >> 1
      if (a[j][1] <= score) break
      a[i] = a[j]
      i = j
    }
    a[i] = [k, score]
  }
  pop() {
    const a = this.a,
      first = a[0],
      last = a.pop()
    if (a.length) {
      let i = 0
      while (2 * i + 1 < a.length) {
        let j = 2 * i + 1
        if (j + 1 < a.length && a[j + 1][1] < a[j][1]) j++
        if (a[j][1] >= last[1]) break
        a[i] = a[j]
        i = j
      }
      a[i] = last
    }
    return first[0]
  }
}
export class Space {
  constructor() {
    this.items = []
    this.index = new Map()
    this.grids = []
    this.slabs = []
    this.stairs = []
    this.terrain = []
  }
  id(x, z) {
    return Math.floor(x / 5) * 64 + Math.floor(z / 5)
  }
  rect(x, z, w, d) {
    return { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }
  }
  add(x, z, w, d, h = 2, base = 0, wall = false, opts = {}) {
    const box = { ...this.rect(x, z, w, d), y0: base, y1: h + base, wall, ...opts }
    this.items.push(box)
    for (let i = Math.floor((box.x0 - 1) / 5); i <= Math.floor((box.x1 + 1) / 5); i++)
      for (let j = Math.floor((box.z0 - 1) / 5); j <= Math.floor((box.z1 + 1) / 5); j++) {
        const id = i * 64 + j
        if (!this.index.has(id)) this.index.set(id, [])
        this.index.get(id).push(box)
      }
    return box
  }
  wall(x, z, w, d, h, base = 0, options = {}) {
    return this.add(x, z, w, d, h, base, true, options)
  }
  follow(limit, previous, dt) {
    if (previous == null || previous >= limit || dt == null) return limit
    return limit - (limit - previous) * Math.exp(-12 * Math.max(dt, 0))
  }
  canopy(x, z, w, d, h) {
    // Include the underside lights, roof lip and tinted skin. Never let
    // this envelope affect navigation or supply a second-floor surface.
    return this.add(x, z, w + 0.11, d + 0.12, 0.655, h - 0.18, false, { onlyCamera: true, canopy: true })
  }
  slab(x, z, w, d, y = FLOOR, h = 0.22) {
    this.slabs.push({ ...this.rect(x, z, w, d), y })
    return this.wall(x, z, w, d, h, y - h, { slab: true })
  }
  step(x, z, w, d, y) {
    this.terrain.push({ ...this.rect(x, z, w, d), y })
  }
  stair(x0, z0, x1, z1, w, y0 = 0, y1 = FLOOR) {
    const dx = x1 - x0,
      dz = z1 - z0,
      L = Math.hypot(dx, dz)
    const ramp = {
      ...this.rect((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(dx) || w, Math.abs(dz) || w),
      y0,
      y1,
      start: { x: x0, z: z0, y: y0 },
      end: { x: x1, z: z1, y: y1 },
      u: dx / L,
      v: dz / L,
      L,
      w,
    }
    this.stairs.push(ramp)
    return ramp
  }
  rampAt(x, z, r = 0.015) {
    for (const a of this.stairs) if (footprint(a, x, z, r)) return a
  }
  height(x, z, y = 0) {
    const ramp = this.rampAt(x, z)
    if (ramp) {
      const t = clamp(((x - ramp.start.x) * ramp.u + (z - ramp.start.z) * ramp.v) / ramp.L, 0, 1)
      return ramp.y0 + (ramp.y1 - ramp.y0) * t
    }
    if (y > FLOOR - 1.3) {
      for (let j = 0; j < this.slabs.length; j++)
        if (footprint(this.slabs[j], x, z, 0.015)) return this.slabs[j].y
      return -50
    }
    for (let j = this.terrain.length - 1; j >= 0; j--)
      if (footprint(this.terrain[j], x, z)) return this.terrain[j].y
    return 0
  }
  inBounds(x, z, y, r = 0.295) {
    if (x <= perimeter.x0 + r || x >= perimeter.x1 - r || z <= perimeter.z0 + r || z >= perimeter.z1 - r)
      return false
    if (y > FLOOR - 0.9 && !this.slabs.some((s) => footprint(s, x, z, 0.012)) && !this.rampAt(x, z))
      return false
    return true
  }
  obstacle(x, z, y = 0, r = 0.295, height = 1.8) {
    if (!this.inBounds(x, z, y, r)) return beyond
    const boxes = this.index.get(this.id(x, z))
    if (!boxes) return null
    const ramp = this.rampAt(x, z, 0.01)
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i]
      if (y + 0.102 >= b.y1 || y + height <= b.y0 || b.onlyCamera || (b.slab && ramp && y > b.y1 - 0.31))
        continue
      const dx = x - clamp(x, b.x0, b.x1),
        dz = z - clamp(z, b.z0, b.z1)
      if (dx * dx + dz * dz < r * r) return b
    }
    return null
  }
  clear(x, z, y = 0, r = 0.295, height = 1.8) {
    return !this.obstacle(x, z, y, r, height)
  }
  canStand(x, z, y, r = 0.295, dy = 0.241) {
    const ground = this.height(x, z, y)
    return Math.abs(ground - y) < dy && this.clear(x, z, ground, r)
  }
  move(p, dx, dz, r = 0.295) {
    const len = Math.hypot(dx, dz),
      n = Math.max(1, Math.ceil(len / 0.09))
    for (let i = 0; i < n; i++) {
      if (this.canStand(p.x + dx / n, p.z, p.y, r)) {
        p.x += dx / n
        p.y = this.height(p.x, p.z, p.y)
      }
      if (this.canStand(p.x, p.z + dz / n, p.y, r)) {
        p.z += dz / n
        p.y = this.height(p.x, p.z, p.y)
      }
    }
  }
  trace(a, b, wallOnly = false, pad = 0.056, minH = -1, ignoreGlass = false) {
    let f = 1
    const dx = b.x - a.x,
      dy = b.y - a.y,
      dz = b.z - a.z
    const ix = 1 / (dx || 1e-10),
      iy = 1 / (dy || 1e-10),
      iz = 1 / (dz || 1e-10)
    for (let i = 0; i < this.items.length; i++) {
      const m = this.items[i]
      if ((wallOnly && !m.wall) || m.y1 <= minH || (ignoreGlass && m.glass) || m.noTrace) continue
      let l = ((dx >= 0 ? m.x0 - pad : m.x1 + pad) - a.x) * ix
      let h = ((dx >= 0 ? m.x1 + pad : m.x0 - pad) - a.x) * ix
      if (l > f || h < 0) continue
      l = Math.max(l, ((dz >= 0 ? m.z0 - pad : m.z1 + pad) - a.z) * iz)
      h = Math.min(h, ((dz >= 0 ? m.z1 + pad : m.z0 - pad) - a.z) * iz)
      if (l > h || l > f || h < 0) continue
      l = Math.max(l, ((dy >= 0 ? m.y0 - pad : m.y1 + pad) - a.y) * iy)
      h = Math.min(h, ((dy >= 0 ? m.y1 + pad : m.y0 - pad) - a.y) * iy)
      if (l <= h && h >= 0 && l < f) f = Math.max(0, l)
    }
    return f
  }
  line(a, b, y = 0, r = 0.329) {
    const n = Math.ceil(dist(a, b) / 0.092)
    let curr = y
    for (let i = 0; i <= n; i++) {
      const t = n ? i / n : 0
      const x = a.x + (b.x - a.x) * t,
        z = a.z + (b.z - a.z) * t
      if (!this.canStand(x, z, curr, r, 0.265)) return false
      curr = this.height(x, z, curr)
    }
    return Math.abs(curr - (b.y ?? y)) < 1
  }
  grid(y) {
    const layer = levelOf(y)
    if (this.grids[layer]) return this.grids[layer]
    const n = 241,
      m = 268,
      grid = new Uint8Array(n * m),
      h = new Float32Array(n * m)
    for (let k = 0; k < n * m; k++) {
      const x = ((k % n) - 120) * 0.4,
        z = (Math.floor(k / n) - 95) * 0.4
      const floor = this.height(x, z, layer ? FLOOR : 0)
      if (floor < -3 || (layer && floor < 3) || (!layer && floor > 1.1)) continue
      h[k] = floor
      grid[k] = this.clear(x, z, floor, 0.343) ? 1 : 0
    }
    this.grids[layer] = { grid, n, m, h }
    return this.grids[layer]
  }
  path(a, b, y = a.y || 0) {
    if (this.line(a, b, y)) return [{ x: b.x, z: b.z, y: b.y ?? y }]
    const { grid, n, m, h } = this.grid(y)
    const id = (x, z) => Math.round(x / 0.4) + 120 + (Math.round(z / 0.4) + 95) * n
    const coord = (k) => ({ x: ((k % n) - 120) * 0.4, z: (Math.floor(k / n) - 95) * 0.4, y: h[k] })
    const closest = (p, start = false) => {
      let best = -1,
        d = 3.48
      const k = id(p.x, p.z)
      for (let i = -9; i <= 9; i++)
        for (let j = -9; j <= 9; j++) {
          const t = k + i + j * n
          if (grid[t] === 1) {
            const c = coord(t),
              f = dist(c, p)
            if (f < d && (!start || this.line(p, c, y, 0.288))) {
              best = t
              d = f
            }
          }
        }
      return best
    }
    const src = closest(a, true),
      dst = closest(b)
    if (src < 0 || dst < 0) return []
    const g = new Float32Array(n * m).fill(1e8),
      prev = new Int32Array(n * m).fill(-1)
    const closed = new Uint8Array(n * m),
      queue = new MinHeap()
    g[src] = 0
    queue.push(src, 0)
    const step = [1, -1, n, -n, n + 1, n - 1, 1 - n, -1 - n]
    while (queue.a.length) {
      const v = queue.pop()
      if (closed[v]) continue
      closed[v] = 1
      if (v === dst) {
        let t = v,
          raw = []
        while (t >= 0) {
          raw.push(coord(t))
          t = prev[t]
        }
        raw.reverse()
        if (this.canStand(b.x, b.z, b.y ?? y, 0.317, 0.72) && this.line(raw.at(-1), b, raw.at(-1).y))
          raw.push({ x: b.x, z: b.z, y: this.height(b.x, b.z, y) })
        const result = []
        let curr = a
        for (let i = 0; i < raw.length;) {
          let j = raw.length - 1
          while (j > i && !this.line(curr, raw[j], curr.y ?? y, 0.337)) j--
          result.push(raw[j])
          curr = raw[j]
          i = j + 1
        }
        return result
      }
      for (let i = 0; i < 8; i++) {
        const u = v + step[i]
        if (grid[u] !== 1 || closed[u] || Math.abs(h[u] - h[v]) > 0.255) continue
        if (i >= 4 && (!grid[v + (i % 2 === 0 ? 1 : -1)] || !grid[v + (i < 6 ? n : -n)])) continue
        const gNew = g[v] + (i < 4 ? 1 : 1.4142)
        if (gNew >= g[u]) continue
        g[u] = gNew
        prev[u] = v
        const X = Math.abs((u % n) - (dst % n)),
          Z = Math.abs(Math.floor(u / n) - Math.floor(dst / n))
        queue.push(u, gNew + Math.max(X, Z) + 0.4142 * Math.min(X, Z))
      }
    }
    return []
  }
  route(start, end) {
    const src = entryLevel(start),
      dst = entryLevel(end)
    if (src === dst) return this.path(start, end)
    let steps = [],
      from = start
    if (src) {
      const down = this.stairs.find((s) => inside(s.end.x, s.end.z)?.id === src)
      if (!down) return []
      const entry = { x: down.end.x + down.u * 0.62, z: down.end.z + down.v * 0.62, y: down.end.y }
      const p = this.path(from, entry)
      if (!p.length) return []
      from = { x: down.start.x - down.u * 0.62, z: down.start.z - down.v * 0.62, y: down.start.y }
      steps.push(...p, down.end, down.start, from)
    }
    if (dst) {
      const up = this.stairs.find((s) => inside(s.end.x, s.end.z)?.id === dst)
      if (!up) return []
      const entry = { x: up.start.x - up.u * 0.62, z: up.start.z - up.v * 0.62, y: up.start.y }
      const p = this.path(from, entry)
      if (!p.length) return []
      from = { x: up.end.x + up.u * 0.62, z: up.end.z + up.v * 0.62, y: up.end.y }
      steps.push(...p, up.start, up.end, from)
    }
    const last = this.path(from, end)
    if (!last.length) return []
    return steps.concat(last)
  }
}
