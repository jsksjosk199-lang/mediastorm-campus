import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { originalSet, wallX, wallZ } from '../game/archive-wall.js'
import { inspector, phoneView } from '../game/phone-view.js'
import { handsetGeometry } from '../game/pocket-phones.js'
import { stops } from '../game/stops.js'

const base = stops[28].view
function projected(n) {
  const camera = phoneView(base, n)
  const c = new PerspectiveCamera(camera.fov, 852 / 480, 0.036, 30)
  c.position.set(camera.x, camera.eye, camera.z)
  c.rotation.set(-camera.pitch, camera.yaw, 0, 'YXZ')
  c.updateMatrixWorld()
  const g = handsetGeometry(originalSet)
  return g.userData.ranges.map(({ first, count }) => {
    let box = [1, 1, -1, -1]
    for (let i = first; i < first + count; i++) {
      const local = new Vector3().fromBufferAttribute(g.attributes.position, i)
      const p = new Vector3(wallX - local.z, local.y, wallZ + local.x).project(c)
      assert.ok(p.z > 0 && p.z < 1)
      box = [Math.min(box[0], p.x), Math.min(box[1], -p.y), Math.max(box[2], p.x), Math.max(box[3], -p.y)]
    }
    return box
  })
}
test('reference 08:59.37 stays registered to all seven case silhouettes', () => {
  assert.ok(stops[28].phones)
  const measured = [
    [217, 143, 273, 230],
    [282, 145, 335, 230],
    [349, 146, 398, 230],
    [411, 147, 455, 230],
    [471, 147, 518, 230],
    [522, 132, 577, 230],
    [580, 119, 646, 230],
  ]
  const errors = projected(0).flatMap((row, i) =>
    row.map((v, j) => (1 + v) * (j % 2 ? 240 : 426) - measured[i][j]),
  )
  assert.ok(Math.max(...errors.map(Math.abs)) <= 2.5)
  assert.ok(Math.sqrt(errors.reduce((s, x) => s + x * x, 0) / errors.length) < 1.1)
})
test('all seven close views fit a real photo lens, place the case on axis and keep room for the glass', () => {
  for (let i = 1; i <= 7; i++) {
    const v = phoneView(base, i)
    const lens = 10.125 / Math.tan((v.fov * Math.PI) / 360)
    assert.ok(14 <= lens && lens <= 135)
    const [x, y, X, Y] = projected(i)[i - 1]
    assert.ok(Math.abs(x + X) < 0.06 && Math.abs(y + Y) < 0.06)
    assert.ok(y > -0.77 && y < -0.57 && Y > 0.57 && Y < 0.77)
  }
})
test('seeking among cases is continuous, rate independent and cancellable', () => {
  const fields = (c) => [c.x, c.y, c.z, c.yaw, c.pitch, c.fov]
  const a = inspector(base),
    b = inspector(base),
    c = inspector(base)
  const initial = fields(a)
  assert.equal(a.select(-1), false)
  assert.equal(a.select(8), false)
  assert.equal(a.select(NaN), false)
  assert.equal(a.select(7), true)
  assert.equal(b.select(7), true)
  for (let i = 0; i < 18; i++) a.advance(1 / 60)
  for (let i = 0; i < 9; i++) b.advance(1 / 30)
  fields(a).forEach((v, i) => assert.ok(Math.abs(v - fields(b)[i]) < 1e-10))
  const mid = fields(a)
  a.select(1)
  fields(a).forEach((v, i) => assert.ok(Math.abs(v - mid[i]) < 1e-10))
  a.advance(1)
  c.select(1, true)
  assert.deepEqual(fields(a), fields(c))
  assert.equal(c.advance(0.03), false)
  a.select(0)
  a.advance(1)
  assert.deepEqual(fields(a), initial)
})

test('a guide points across one uninterrupted view, changes direction and withdraws', () => {
  const a = inspector(base),
    b = inspector(base)
  const vec = (v) => v.toArray()
  const compare = (left, right) => {
    for (const [i, v] of left.entries()) assert.ok(Math.abs(v - right[i]) < 1e-9)
  }
  for (const slot of [1, 3, 7, 5, 4, 6, 2]) {
    const from = a.stroke?.at.clone()
    a.select(slot, false, true)
    b.select(slot, false, true)
    if (from) compare(vec(a.stroke.at), vec(from))
    for (let k = 0; k < 12; k++) a.advance(1 / 60)
    for (let k = 0; k < 6; k++) b.advance(1 / 30)
    compare(vec(a.stroke.at), vec(b.stroke.at))
    compare(vec(a.stroke.gaze), vec(b.stroke.gaze))
  }
  a.advance(1)
  b.advance(1)
  compare(vec(a.stroke.at), vec(a.stroke.gaze))
  assert.equal(a.guide, true)
  assert.equal(a.stroke.strength, 1)
  assert.equal(a.advance(0.1), false)
  a.select(0)
  assert.ok(!a.guide && a.stroke)
  a.advance(1)
  assert.ok(!a.stroke)
  assert.equal(a.view, base)
  b.select(7, true, true)
  assert.ok(b.guide && b.stroke.strength === 1)
  b.select(7, true, false)
  assert.equal(b.stroke, null)
  assert.deepEqual(b.view, phoneView(base, 7))
})
test('the fingertip is on the viewing ray for all seven cases', () => {
  const c = inspector(base)
  for (let i = 1; i <= 7; i++) {
    c.select(i, true, true)
    const z = originalSet[i - 1]
    assert.ok(Math.abs(c.stroke.at.x - z.x * 0.001) < 0.033)
    assert.ok(c.stroke.at.y > z.y * 0.001 && c.stroke.at.y < (z.y + z.h) * 0.001)
    assert.ok(c.stroke.at.z > 0.12 && c.stroke.at.z < 0.165)
  }
})
