import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hallProfile } from '../game/roof-bays.js'
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-8, x + ' differs from ' + y)

test('the glass end and the hall share a joint without moving the outside walls', () => {
  for (const depth of [7.1, 8.25, 9.72, 10.99, 11.35]) {
    for (const height of [0.56, 1.084, 1.46, 1.65]) {
      const p = hallProfile(depth, height)
      const { apron, main, light, rise, peak } = p
      near(main.end, apron.start)
      near(main.length + apron.length, 48.098)
      near(main.start, -26.049)
      near(apron.end, 22.049)
      near(main.eave + rise, 13.027)
      near(apron.eave + rise, peak - height)
      near(apron.eave, 8.536)
      near(main.eave - apron.eave, height)
      near(p.x - p.width / 2, 8.8315)
      near(p.x + p.width / 2, 30.1645)
      near(main.z + main.length / 2, p.joint)
      near(apron.z - apron.length / 2, p.joint)
      assert.ok(light.bars.at(-1) < p.joint)
    }
  }
})
test('original support stations stay clear of the west portal and stay on the same grid', () => {
  const reference = Array.from({ length: 9 }, (_, j) => -26.049 + (48.098 * j) / 8)
  for (const d of [7.1, 9.72, 11.35]) {
    const { main, apron, joint } = hallProfile(d)
    const posts = main.frames.concat(apron.frames)
    assert.equal(posts.length, 9)
    assert.equal(main.frames.length, 7)
    assert.equal(apron.frames.length, 2)
    posts.forEach((z, i) => {
      near(z, reference[i])
      assert.ok(Math.abs(z - joint) > 0.55)
      assert.ok(Math.abs(z - 12.561) > 2.25)
    })
  }
})
test('daylight panes remain inside the raised roof and pressure caps meet both ends', () => {
  const { main, light } = hallProfile()
  near(light.width, 4.913)
  near(light.z, main.z)
  near(light.bars.at(-1) - light.bars[0], light.length)
  near(light.bars[0] - main.start, light.margin)
  near(main.end - light.bars.at(-1), light.margin)
  for (let i = 1; i < light.bars.length; i++) {
    const d = light.bars[i] - light.bars[i - 1]
    assert.ok(d > 1.5 && d <= 1.711)
  }
})
test('invalid offsets cannot create an extra column or an inverted gable', () => {
  for (const d of [11.5, 6.9, 0, -3, Infinity, NaN, '9.72']) assert.throws(() => hallProfile(d), RangeError)
  for (const e of [2, 0, -2, NaN, Infinity]) assert.throws(() => hallProfile(9.72, e), RangeError)
})
