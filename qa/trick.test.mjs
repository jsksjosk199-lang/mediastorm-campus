import test from 'node:test'
import assert from 'node:assert/strict'
import { trickSetup, shotOffset, trickSurface } from '../game/trick-ball.js'
import { rack } from '../game/billiards.js'

test('shot clock: light ball clears the rim, white scratches without points', () => {
  const a = trickSetup()
  assert.equal(a.state.balls.length, 1)
  assert.equal(a.state.balls[0].z, shotOffset)
  assert.equal(a.state.hits, 0)
  const elapsed = []
  let phase = a.phase,
    peak = 0,
    clear = false,
    bounce = false
  let previous = a.yellow.vy
  for (let step = 0; step <= 1100; step++) {
    const time = step / 240
    a.run(time)
    const { x, h, vy } = a.yellow
    if (a.phase !== phase) {
      assert.equal(a.phase, phase + 1)
      elapsed.push(time)
      phase = a.phase
    }
    peak = Math.max(peak, h)
    if (x < -1.539 && h >= 0.1) clear = true
    if (h < -0.754 && vy > 0 && previous < 0) bounce = true
    assert(h >= -0.783 && h < 0.18)
    previous = vy
  }
  assert(Math.abs(elapsed[0] - 0.773) < 0.005)
  assert(peak > 0.14 && clear && bounce)
  assert.equal(a.phase, 4)
  assert.equal(a.state.scratches, 1)
  const bangs = a.state.events.filter((e) => e.kind === 'floorTick')
  assert(bangs.length >= 5 && bangs.every((v, i) => !i || v.n < bangs[i - 1].n))
  assert.equal(a.state.events.filter((e) => e.kind === 'hollow').length, 1)
  assert.equal(a.state.hits, 1)
  assert.equal(a.state.rolling, false)
  assert.equal(a.state.score, 0)
  assert.equal(a.state.paid, 0)
  assert.equal(a.state.balls[0].sunk, true)
  assert.equal(a.state.balls[0].hole, 0)
  assert.equal(rack(true).length, 16)
})
test('a distinct tap on the pocket lip, then the flat rail, then the floor', () => {
  const a = trickSetup()
  const contacts = []
  let first = 0
  for (let n = 0; n <= 240 * 2; n++) {
    a.run(n / 240)
    for (const e of a.state.events.splice(0)) {
      if (e.kind === 'hollow') first = n
      if (e.kind === 'jaw' || e.kind === 'floorTick')
        contacts.push({ t: (n - first) / 240, s: trickSurface(e.x, e.z), impact: e.n, x: e.x })
    }
  }
  const [deflect, lip, rail, ground] = contacts
  assert.equal(contacts.length, 4)
  assert(deflect.impact > lip.impact && lip.impact > rail.impact)
  assert.equal(lip.s, 0.089)
  assert.equal(rail.s, 0.08)
  assert(ground.s < -0.8 && rail.x > -1.553 && ground.x < -1.553)
  // Times relative to the white/yellow contact. Reference BV115DDBkEvD,
  // about 9:14. First floor hit bracketed by the two frame exits.
  assert(Math.abs(lip.t - 0.32) < 0.018)
  assert(Math.abs(rail.t - 0.487) < 0.018)
  assert(ground.t > 0.9 && ground.t < 1.06)
})
test('24, 30, 60 and 120 Hz and a delayed frame follow the same flight', () => {
  function observe(fps) {
    const a = trickSetup(),
      points = []
    for (let j = 0; j <= 5; j++) {
      const count = fps / 2
      for (let n = 1; n <= count; n++) a.run(0.5 * j + n / fps)
      points.push([a.phase, a.yellow.x, a.yellow.z, a.yellow.h, a.state.balls[0].x])
    }
    a.run(4.57)
    assert.equal(a.phase, 4)
    return points
  }
  const reference = observe(120)
  for (const hz of [2, 24, 30, 60]) assert.deepEqual(observe(hz), reference)
})
