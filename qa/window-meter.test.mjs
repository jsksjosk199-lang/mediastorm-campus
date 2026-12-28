import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { windowGain, windowStops } from '../game/window-meter.js'
const middle = { x: -18.578, y: 1.135, z: 39.065 }
const gain = (x) => windowGain({ ...middle, ...x }, 0)
test('The meter only changes daylight from inside the screening lounge', () => {
  const full = 2 ** windowStops - 1
  assert.ok(full > 4 && full < 8)
  assert.equal(gain({}), full)
  assert.equal(gain({ x: -19.96, y: 0.51, z: 36.296 }), full)
  for (const p of [
    { x: -29.6 },
    { x: -9.43 },
    { z: 31.27 },
    { z: 46.12 },
    { y: 4.34 },
    { y: -1.12 },
    { x: 0, z: 0 },
    { x: 25 },
    { y: 12 },
  ]) {
    assert.equal(gain(p), 0)
  }
  for (const season of [1, 2]) assert.equal(windowGain(middle, season), 0)
})
test('Exposure eases along the camera path and resets on exit', () => {
  for (const [prop, first, scale] of [
    ['z', 46.12, -1],
    ['x', -9.43, -1],
    ['x', -29.6, 1],
    ['z', 31.27, 1],
    ['y', 4.34, -1 / 1.45],
  ]) {
    let last = 0
    for (let n = 0; n <= 2000; n++) {
      const a = gain({ [prop]: first + scale * n * 0.001 })
      assert.ok(Number.isFinite(a) && a >= last && a - last < 0.019)
      last = a
    }
    assert.equal(last, gain({}))
    assert.equal(gain({ [prop]: first }), 0)
  }
})
