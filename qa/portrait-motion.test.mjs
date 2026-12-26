import assert from 'node:assert/strict'
import test from 'node:test'
import { PortraitMotion } from '../game/portrait-motion.js'

test('The partner answers a wave after the first shoulder starts', () => {
  const p = new PortraitMotion()
  p.choose(1, 3)
  assert.ok(p.sample(3.1, false).arm > 0)
  assert.equal(p.sample(3.1, true).arm, 0)
  const { arm, elbow, wrist } = p.sample(3.3, false)
  assert.ok(1 > arm && arm > elbow && elbow > wrist && wrist > 0)
  assert.equal(p.sample(4, true).wrist, 1)
  for (const q of [1, -1]) {
    const a = p.resolve(4, false, q, 0.19, -0.04),
      b = p.resolve(4, true, q, 0.19, 0.04)
    assert.equal(a.side, -q)
    assert.equal(b.side, q)
    assert.equal(a.wave, 1)
    assert.equal(b.wave, 1)
    assert.notEqual(a.phase, b.phase)
  }
})

test('The eyes find the other person before the neck and shoulders turn', () => {
  const p = new PortraitMotion()
  p.choose(2, 4)
  const eyes = p.sample(4.14, false)
  assert.ok(eyes.eyes > 0.95 && eyes.head < 0.1 && eyes.torso === 0)
  const first = p.resolve(5, false, 1, 0.199, -0.147)
  const second = p.resolve(5, true, 1, 0.199, 0.147)
  assert.ok(first.pitch < 0 && second.pitch > 0)
  assert.equal(first.torso, -second.torso)
  assert.equal(first.gaze, -second.gaze)
  assert.ok(first.yaw + first.torso < 1.43)
  assert.ok(first.yaw + first.torso > 1.17)
})

test('Interruptions preserve both poses and reduced motion selects a still', () => {
  const p = new PortraitMotion()
  for (let i = 0; i < 30; i++) {
    const t = i * 0.197
    const state = [false, true].map((j) => p.sample(t, j))
    p.choose((i + 1) % 3, t)
    for (const [j, g] of [false, true].entries()) assert.deepEqual(p.sample(t, g), state[j])
    for (let k = 1; k <= 11; k++) {
      for (const g of [true, false])
        for (const v of Object.values(p.sample(t + k / 60, g))) assert.ok(v >= 0 && v <= 1)
    }
  }
  p.choose(1, 6, true)
  assert.equal(p.resolve(6, true, -1, 0.183, 0).still, true)
  assert.equal(p.sample(6, true).wrist, 1)
  p.choose(2, 6, true)
  assert.equal(p.sample(6, false).torso, 1)
  assert.equal(p.sample(6, true).arm, 0)
})
