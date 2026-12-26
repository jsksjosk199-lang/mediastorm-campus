import { test } from 'node:test'
import assert from 'node:assert/strict'
import { crownPlan } from '../game/branch-plan.js'

const root = Object.freeze({ x: -50, y: -0.6, z: 10, h: 8.1, type: 2, w: 0.84, near: 60 })
const secondary = Object.freeze({ ...root, x: 40.33, z: 9.18, type: 3, h: 5.7, near: 19 })

test('A crown is a deterministic function of a trunk, independent of scene order', () => {
  const ab = crownPlan(Object.freeze([root, secondary]))
  const ba = crownPlan([secondary, root])
  assert.equal(ab.trees.length, 2)
  assert.deepEqual(
    ab.trees.map(({ count }) => count),
    [11, 6],
  )
  assert.deepEqual(ab.pieces.slice(0, 11), ba.pieces.slice(6))
  assert.deepEqual(ab.pieces.slice(11), ba.pieces.slice(0, 6))
  assert.deepEqual(ab, crownPlan([root, secondary]))
})
test('Bays, low shrubs and remote scenery do not gain tree tops', () => {
  const hidden = [
    { h: 2.14 },
    { z: 99 },
    { z: -104 },
    { x: 93 },
    { x: -113 },
    { type: 4 },
    { type: -1 },
    { near: 0 },
    { near: -11 },
    { type: NaN },
    { type: 0.2 },
    { x: Infinity },
    { y: NaN },
    { h: NaN },
    { w: 0 },
    { w: 0.021 },
  ]
  assert.deepEqual(crownPlan(hidden.map((t) => ({ ...root, ...t }))), { pieces: [], trees: [] })
})
test('Packed instances stay over their own trunk and have finite bounds', () => {
  const sites = Array.from({ length: 64 }, (_, j) => ({
    ...root,
    x: -87.2 + j * 2.7,
    z: j - 0.25,
    w: 0.47 + j / 75,
    type: j % 4,
    near: 17 + j,
  }))
  const { pieces, trees } = crownPlan(sites)
  let count = 0
  for (const [j, t] of trees.entries()) {
    assert.equal(t.first, count)
    assert.equal(t.x, sites[j].x)
    assert.equal(t.z, sites[j].z)
    assert.equal(t.y, sites[j].y)
    assert.ok(t.radius < t.h * 0.71 && t.spread <= t.radius)
    const cluster = pieces.slice(t.first, t.first + t.count)
    assert.equal(cluster[0][0], t.x)
    assert.equal(cluster[0][2], t.z)
    for (const p of cluster) {
      assert.equal(p.length, 10)
      assert.ok(p.every(Number.isFinite))
      const [x, y, z, w, h, d, r, g, b] = p
      assert.ok(Math.abs(x - t.x) + w < t.radius * 1.34 && Math.abs(z - t.z) + d < t.spread * 1.34)
      assert.ok(y - h > t.y && y + h < t.y + 1.36 * t.h)
      assert.ok(Math.min(w, h, d, r, g, b) > 0)
    }
    count += t.count
  }
  assert.equal(trees.length, sites.length)
  assert.equal(pieces.length, count)
})
