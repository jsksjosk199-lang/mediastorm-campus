import test from 'node:test'
import assert from 'node:assert/strict'
import { traceway, offset, walks, GATE_Z } from '../game/traceway.js'
import { sailing, fleets, craft, clearWidth, bend, waterY, length } from '../game/riverway.js'

const route = traceway(),
  m = route.marks
const supports = []
for (let i = 0; i < 34 * 28; i += 11) {
  const s = (i * route.length) / (34 * 28),
    a = route.sample(s)
  if (a.p.y < 2.63 || (s > m.eastStart && s < m.eastEnd)) continue
  for (let k of [-1, 1]) supports.push({ ...offset(a, 5.11 * k, -1.95), r: 1.46 })
}
for (let s of [m.pylonA, m.pylonB]) {
  const a = route.sample(s)
  supports.push({ ...a.p, r: 14.61 })
}

test('All shipping lanes are continuous and stay clear of bridge foundations and soffits', () => {
  for (const config of craft) {
    const boat = fleets.find((o) => o.config === config)
    let free = 200,
      sill = 200,
      edge = 200,
      last = null
    for (let i = 0; i < length * 2; i++) {
      const p = sailing(boat, (i * 0.5) / Math.abs(config.speed))
      edge = Math.min(edge, clearWidth(p) - config.width / 2)
      if (last && Math.abs(p.x - last.x) < 1)
        assert.ok(Math.abs(Math.hypot(p.x - last.x, p.z - last.z) - 0.5) < 0.003)
      last = p
      if (Math.abs(p.x) > 600) continue
      const floor = route.nearest(p.x, p.z)
      if (floor.distance < 14) sill = Math.min(sill, floor.roadY - 1.88 - waterY - config.height - 0.431)
      for (const col of supports) {
        if (Math.abs(col.x - p.x) > 1) continue
        free = Math.min(free, Math.abs(col.z - p.z) - col.r - config.width * 0.5)
      }
    }
    console.log(
      config.type,
      'hull to pier / air / shore gap, m',
      free.toFixed(2),
      sill.toFixed(2),
      edge.toFixed(2),
    )
    assert.ok(edge >= 45 && free > 2.5 && sill > 0.65)
  }
})
test('Parallel courses clear one another on the outside bends and departures never overlap', () => {
  for (const a of craft) {
    const starts = [...a.begins].sort((a, b) => a - b)
    starts.push(starts[0] + length)
    for (let i = 1; i < starts.length; i++) assert.ok(starts[i] - starts[i - 1] > a.length + 150)
    for (const b of craft) {
      if (a === b) continue
      // Conservative perpendicular clearance at the tightest tangent.
      let separation = 1e5
      for (let i = -1510; i < 1510; i++) {
        const slope = (bend(i + 1) - bend(i - 1)) * 0.5
        separation = Math.min(separation, Math.abs(a.lane - b.lane) / Math.hypot(slope, 1))
      }
      assert.ok(separation > (a.width + b.width) / 2 + 4)
    }
  }
})

test('Both front walks share their longitudinal coordinates across the road seam', () => {
  assert.equal(walks.length, 2)
  // The west path is beside the end of the spline. Neither path should
  // open straight into the base of a light post.
  const unit = 1e-4
  for (const { centre, half, mouth } of walks) {
    assert.ok(mouth > half && half > 1.5)
    for (const pole of [-23.548, 0, 23.548]) assert.ok(Math.abs(centre - pole) > half + 0.1485)
    for (const shift of [-route.length, 0, route.length]) {
      for (let j = -4; j <= 4; j++) {
        const x = centre + (j * half) / 4
        const a = route.sample(x + shift)
        assert.ok(Math.abs(a.p.x - x) < unit)
        assert.ok(Math.abs(a.p.z - GATE_Z) < unit)
        assert.ok(Math.abs(route.signed(x + shift, centre) - (x - centre)) < unit)
      }
    }
  }
  const separation = Math.abs(walks[0].centre - walks[1].centre)
  assert.ok(separation > walks[0].mouth + walks[1].mouth)
})
