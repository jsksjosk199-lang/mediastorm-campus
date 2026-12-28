import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cornerSeat, seatPath, wrapSeat } from '../game/upholstery.js'
const extent = (wrapSeat.pitch * wrapSeat.modules) / 2
const positions = Array.from({ length: 1101 }, (_, i) => extent * ((2 * i) / 1100 - 1))
const close = (a, b, tol = 1e-5) => assert.ok(Math.abs(a - b) < tol, String(a) + ' vs ' + b)

test('Continuous corner profile, constant cushion depth and turn angle', () => {
  const point = (s) => seatPath(s)
  const start = point(-extent),
    end = point(extent)
  close(start.yaw - end.yaw, Math.PI / 2)
  for (let s of positions) {
    const frame = point(s),
      ahead = point(s + 0.0001),
      behind = point(s - 0.0001)
    const dx = (ahead.x - behind.x) / 0.0002,
      dz = (ahead.z - behind.z) / 0.0002
    close(Math.hypot(dx, dz), 1)
    close(dx, Math.cos(frame.yaw))
    close(dz, -Math.sin(frame.yaw))
    const back = seatPath(s, -0.59),
      front = seatPath(s, 0.55)
    close(Math.hypot(back.x - front.x, back.z - front.z), 1.14)
    close((front.x - back.x) * dx + (front.z - back.z) * dz, 0)
    const inner = seatPath(s + 0.001, 0.55)
    assert.ok(Math.hypot(inner.x - front.x, inner.z - front.z) > 0.0003)
  }
})
test('Both elbow rests lie in the measured opening from the entryway', () => {
  const horizontal = (o) => {
    const x = o.x + 9.622,
      z = o.z - 41.146,
      c = Math.cos(1.1716),
      s = Math.sin(1.1716)
    return 426 + ((240 / Math.tan((55.41 * Math.PI) / 360)) * (x * c - z * s)) / (-x * s - z * c)
  }
  const left = horizontal(seatPath(-extent)),
    right = horizontal(seatPath(extent))
  assert.ok(left > 214 && left < 236, String(left))
  assert.ok(right > 301 && right < 334, String(right))
})
test('The shell is finite and collision slabs cover its path, leaving the inside open', () => {
  const blocks = [],
    arms = []
  let geom
  const b = {
    at(x, y, z, yaw, fn) {
      return fn()
    },
    shade() {},
    box() {},
    mesh(g) {
      if (g.name) arms.push(g)
      else geom = g
    },
  }
  const space = {
    add(x, z, w, d, h, y) {
      assert.ok(w > 0 && d > 0 && h > 0.9 && y === -0.39)
      blocks.push({ x, z, w, d })
    },
  }
  cornerSeat(b, space)
  const has = (x, z) => blocks.some((r) => Math.abs(x - r.x) <= r.w / 2 && Math.abs(z - r.z) <= r.d / 2)
  assert.equal(arms.length, 4)
  for (const detail of arms) {
    for (const key of ['position', 'normal', 'color'])
      assert.ok(detail.attributes[key].array.every(Number.isFinite))
    detail.computeBoundingBox()
    const { min, max } = detail.boundingBox
    if (detail.name === '米灰靠枕') {
      assert.ok(min.y < 0.468 && min.y > 0.4, 'cushion contacts the seat')
      assert.ok(max.y < 0.7 && max.y > 0.626)
    } else {
      assert.equal(detail.name, '皮革扶手')
      assert.ok(max.y > 0.54 && min.y < 0.12)
    }
  }
  for (let s of positions)
    for (let z of [-0.58, 0, 0.53]) {
      const p = seatPath(s, z)
      assert.ok(has(p.x, p.z), [s, z].join(' '))
    }
  for (const [x, z] of [
    [-21.86, 39.49],
    [-20.32, 40],
    [-18.578, 39.065],
    [-24.9, 40.34],
    [-22.423, 36.954],
  ])
    assert.ok(!has(x, z))
  for (let attr of ['position', 'normal', 'color']) {
    assert.ok(geom.attributes[attr].count > 4400)
    assert.ok(geom.attributes[attr].array.every(Number.isFinite))
  }
  const n = geom.attributes.position.count
  assert.ok(geom.index.array.every((i) => i < n))
  geom.computeBoundingBox()
  assert.ok(geom.boundingBox.min.x < -24 && geom.boundingBox.max.z > 41.72)
})
