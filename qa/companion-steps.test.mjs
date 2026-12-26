import test from 'node:test'
import assert from 'node:assert/strict'
import { CompanionSteps, companionMix } from '../game/companion-steps.js'
import { radiansPerMetre, contactHalf, runAmount } from '../game/stride.js'

const origin = { x: 0, y: 0, z: 0 }
const walker = () => ({ ...origin, x: 1, speed: 2, gait: 0, follow: {} })

test('Panning turns with the view and keeps the ears at the actor', () => {
  const p = walker()
  const cue = (yaw) => companionMix(p, origin, yaw, 0)
  assert.ok(cue(0).pan > 0.7)
  assert.ok(cue(Math.PI).pan < -0.7)
  assert.ok(Math.abs(cue(Math.PI / 2).pan) < 1e-6)
  assert.ok(cue(Math.PI / 2).volume < cue(-Math.PI / 2).volume)
  const close = cue(0).volume
  p.y = 2
  assert.ok(cue(0).volume < close)
  p.x = 9.95
  p.y = 0
  assert.ok(cue(0).volume < close / 100)
  p.x = 10
  assert.equal(cue(0), null)
  p.x = 0
  assert.equal(cue(0).pan, 0)
})

test('One sample per landing at both walking and running speeds across frame rates', () => {
  for (const speed of [1.47, 3.7, 4.52, 5.42]) {
    const p = walker()
    p.speed = speed
    const phase = radiansPerMetre(speed) * speed
    const expected = Math.floor((phase * 4 + contactHalf(runAmount(speed))) / Math.PI)
    let first
    for (const hz of [24, 30, 60, 90, 120]) {
      const track = new CompanionSteps()
      const names = []
      for (let i = 0; i <= hz * 4; i++) {
        p.gait = (phase * i) / hz
        const hit = track.advance(p, origin, 0)
        if (!hit) continue
        assert.equal(Math.floor((p.gait + contactHalf(runAmount(speed))) / Math.PI), names.length + 1)
        names.push(hit.name)
        assert.ok(hit.rate > 1 && hit.rate < 1.3 && hit.volume > 0 && hit.volume < 0.23)
      }
      assert.equal(names.length, expected)
      first ??= names
      assert.deepEqual(names, first)
    }
  }
})

test('Starting, braking, muting and rejoining cannot replay an old step', () => {
  const p = walker(),
    track = new CompanionSteps()
  const step = () => track.advance(p, origin, 0)
  assert.equal(step(), undefined)
  p.gait = 1.75
  assert.ok(step())
  p.speed = 5.5
  p.gait += 0.006
  assert.equal(step(), undefined)
  p.speed = 1
  p.gait += 0.004
  assert.equal(step(), undefined)
  p.gait = 4.1
  p.follow = {}
  assert.equal(step(), undefined)
  p.speed = 0
  p.gait = 4.77
  assert.equal(step(), undefined)
  p.speed = 2.4
  p.gait = 21
  assert.equal(step(), undefined)
  track.reset()
  p.gait = 22.5
  assert.equal(step(), undefined)
  assert.equal(track.advance(null, origin, 0), undefined)
  p.gait = 24
  assert.equal(step(), undefined)
})

test('A motionless companion cannot make a sound as the player pans', () => {
  const track = new CompanionSteps(),
    p = walker()
  p.gait = 1.44
  for (let i = 0; i < 90; i++) {
    p.speed = 5.4 * Math.exp(-i / 7)
    assert.equal(track.advance(p, origin, i / 8), undefined)
  }
  p.gait = 1.59
  assert.equal(track.advance(p, origin, 0), undefined)
  p.speed = 1.93
  p.gait = 1.8
  assert.equal(track.advance(p, origin, 0.4), undefined)
})
