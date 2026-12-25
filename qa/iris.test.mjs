import test from 'node:test'
import assert from 'node:assert/strict'
import { readMark, markCut, sampleCut } from '../game/ep-link.js'
import { recipes } from '../site/iris-codec.mjs'
import { first, move, clock, pointAt, pixel, hashFor, readHash, gamePin, position } from '../site/rings.js'
test('read the dial clockwise from noon and wrap across the twelfth hour', () => {
  const p = first()
  assert.equal(clock(p.angle), '5:40')
  assert.equal(clock(move(p, 4, 0).angle), '6:00')
  assert.equal(clock(move(p, -69, 0).angle), '11:55')
  assert.equal(clock(move(p, -68, 0).angle), '12:00')
  for (const [x, y, t] of [
    [0, -1, '12:00'],
    [1, 0, '3:00'],
    [0, 1, '6:00'],
    [-1, 0, '9:00'],
  ])
    assert.equal(clock(pointAt(p, 340 * x, 340 * y).angle), t)
  assert.equal(pointAt(p, 0, 0).angle, p.angle)
  assert.equal(pointAt(p, 1, 1).r, 228)
  assert.equal(pointAt(p, 880, 550).r, 420)
})
test('opening a shared view repeatedly preserves the 10-bit mark, including the two radial limits', () => {
  for (const plate of [1, 2])
    for (const r of [228, 229, 346, 419, 420])
      for (let i = 0; i < 2880; i++) {
        const view = { plate, r, angle: (i / 2880) * Math.PI * 2 }
        const hash = hashFor(view)
        const saved = readHash(hash)
        assert.equal(hashFor(saved), hash)
        assert.deepEqual(pixel(saved), pixel(view))
        const a = position(saved),
          b = position(view)
        assert.ok(Math.hypot(a.dx - b.dx, a.dy - b.dy) < 1.08)
      }
  for (const bad of ['', '#3-0000', '#2-zzzz', '#2--@@@', '#2-e8e8', '#1-0000', hashFor(first()) + '?'])
    assert.equal(readHash(bad), null)
})
test('tiny page jumps into the actual four-shot cut at 00:08:15 on the same wheel and pixel', () => {
  for (const plate of [1, 2])
    for (const i of [0, 11, 38, 84, 120, 144]) {
      const view = move({ ...first(), plate }, i, i * 5 - 150)
      const hash = gamePin(recipes, view),
        point = { frame: 207, ...pixel(view) }
      assert.equal(hash, markCut(sampleCut(plate), point))
      const read = readMark(hash)
      assert.equal(read.ep.plate, plate)
      assert.deepEqual(read.point, point)
    }
})
