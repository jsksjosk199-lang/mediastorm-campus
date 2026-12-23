import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startTable, launch, advancePool, guide, cloth, opening } from '../game/billiards.js'

function untilStill(s, dt = 1 / 60, inspect = () => {}) {
  let i = 0
  do {
    advancePool(s, dt)
    inspect(s)
    assert(i++ < 20000)
  } while (s.rolling)
}
test('tutorial opens on a legal pot, input locks during travel', () => {
  const s = startTable(),
    a = opening(false)
  assert.equal(guide(s, a).b.id, 1)
  assert(launch(s, a, 0.49))
  assert(!launch(s, a, 1))
  untilStill(s)
  assert.equal(s.hits, 1)
  assert.equal(s.score, 1)
  assert.equal(s.balls[1].hole, 0)
  assert.equal(s.balls[0].sunk, false)
  assert.deepEqual(
    s.events.map((e) => e.kind),
    ['cue', 'hit', 'pocket', 'done'],
  )
})
test('24 to 144 Hz, including an irregular render cadence, finish identically', () => {
  const snapshot = (dt) => {
    const s = startTable(true)
    launch(s, Math.PI + 0.006, 0.89)
    let t = 0
    while (s.rolling) {
      advancePool(s, dt || [0.042, 0.111, 0.017, 0.019, 0.033][t % 5])
      t++
      assert(t < 4000)
    }
    return [s.events, s.balls]
  }
  const correct = snapshot(1 / 60)
  for (const h of [0, 24, 30, 50, 90, 120, 144]) assert.deepEqual(snapshot(h ? 1 / h : 0), correct)
})
test('scratch, blocked cue position and legal respot', () => {
  const s = startTable(false)
  Object.assign(s.balls[0], { x: 0, z: 0 })
  Object.assign(s.balls[1], { x: 0.66, z: 0 })
  launch(s, Math.PI * 0.5, 0.769)
  untilStill(s)
  assert.equal(s.score, 0)
  assert.equal(s.scratches, 1)
  assert.equal(s.balls[0].sunk, false)
  assert(s.balls.slice(1).every((b) => Math.hypot(b.x - s.balls[0].x, b.z - s.balls[0].z) > cloth.r * 2))
})
test('six shots finish a round even on six misses', () => {
  const s = startTable()
  for (let i = 0; i < 6; i++) {
    assert(launch(s, i % 2 ? Math.PI : 0, 0))
    untilStill(s)
  }
  assert.equal(s.finished, true)
  assert.equal(s.score, 0)
  assert.equal(launch(s, Math.PI, 1), false)
})
test('all speeds and bank angles keep balls in play, stable and dissipative', () => {
  let seed = 439
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let j = 0; j < 50; j++) {
    const s = startTable(true)
    for (let k = 0; k < 5; k++) {
      launch(s, k === 0 ? Math.PI + random() * 0.045 : random() * 2 * Math.PI, k === 0 ? 1 : random())
      let e = 99
      untilStill(s, 1 / 26, (state) => {
        let n = 0
        for (const p of state.balls) {
          if (p.sunk) continue
          assert(Math.abs(p.x) <= cloth.x - cloth.r + 0.00001)
          assert(Math.abs(p.z) <= cloth.z - cloth.r + 0.00001)
          n += p.vx * p.vx + p.vz * p.vz
        }
        assert(n <= e + 1e-7)
        e = n
      })
      assert.equal(s.score, s.balls.filter((b) => b.sunk).length)
    }
  }
})
