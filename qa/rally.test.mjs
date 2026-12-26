import assert from 'node:assert/strict'
import test from 'node:test'
import {
  greenStart,
  greenEnd,
  backTime,
  floorLevel,
  radius,
  newRally,
  swing,
  advanceRally,
  trajectory,
  inFlight,
  rallySpot,
  replayRally,
  incoming,
} from '../game/rally.js'

function near(a, b, eps = 1e-8) {
  assert.ok(Math.abs(a - b) < eps, a + ' != ' + b)
}
test('six flights share their end points, clear the tape, and bounce on the right half', () => {
  for (let k = 0; k < 6; k++) {
    const sign = k % 2 ? -1 : 1
    const twice = trajectory({ legs: [{ id: k, start: 0, end: 1 }] }, 0.57)
    const drop = twice.ball
    near(drop.y, floorLevel + radius)
    assert.ok(sign * drop.x > 0.22 && sign * drop.x < 1.31 && Math.abs(drop.z) < 0.736)
    for (let j = 0; j <= 2400; j++) {
      const b = inFlight(k, j / 2400)
      if (!j || j === 2400) {
        const target = rallySpot(j ? k + 1 : k)
        for (const axis of ['x', 'y', 'z']) near(b[axis], target[axis])
      }
      assert.ok(b.y - radius >= floorLevel - 1e-12 && Math.abs(b.z) < 0.67)
      if (Math.abs(b.x) <= radius + 0.0105) assert.ok(b.y - radius > 0.94 + 0.039)
    }
  }
})
test('space arms a forehand without snapping the ball to the other end', () => {
  for (const edge of [greenStart, 0.82, greenEnd]) {
    const s = newRally(),
      events = []
    const watch = (name, id, t) => events.push([name, id, t])
    assert.equal(swing(s), 'serve')
    for (let k = 0; k < 3; k++) {
      const id = 2 * k,
        feed = s.legs.at(-1)
      near(s.dur, incoming(k))
      advanceRally(s, edge * s.dur - s.time, watch)
      const { ball, marker } = trajectory(s)
      near(marker, edge)
      assert.equal(swing(s), 'armed')
      assert.equal(swing(s), 'busy')
      assert.deepEqual(trajectory(s).ball, ball)
      assert.equal(s.streak, k)
      advanceRally(s, feed.end - s.clock, watch)
      assert.equal(s.streak, k + 1)
      assert.deepEqual(trajectory(s).ball, rallySpot(id + 1))
      advanceRally(s, s.pressed + backTime - s.clock + 0.01, watch)
      assert.equal(s.returning, false)
    }
    assert.equal(s.won, true)
    assert.deepEqual(
      events.map((e) => e[0]),
      [
        'bounce',
        'return',
        'bounce',
        'feed',
        'bounce',
        'return',
        'bounce',
        'feed',
        'bounce',
        'return',
        'bounce',
        'finish',
      ],
    )
    assert.deepEqual(
      events.map((e) => e[1]),
      [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5],
    )
    assert.equal(s.legs.length, 6)
    for (let i = 1; i < events.length; i++) assert.ok(events[i][2] > events[i - 1][2])
    advanceRally(s, 2)
    near(trajectory(s).ball.y, floorLevel + radius)
  }
})
test('a premature press, a late swing and a complete miss can all restart', () => {
  const s = newRally()
  for (const edge of [0, greenStart - 0.001, greenEnd + 0.001, 1.1]) {
    assert.equal(swing(s), 'serve')
    assert.equal(replayRally(s), false)
    advanceRally(s, edge * s.dur)
    if (edge < 1) assert.equal(swing(s), 'miss')
    assert.ok(s.fail && !s.active && !s.won && s.streak === 0)
    assert.equal(s.error < 0, edge < greenStart)
    const t = s.clock
    advanceRally(s, 3)
    near(trajectory(s).ball.y, radius)
    assert.ok(s.clock > t)
    assert.ok(replayRally(s))
    const frame = s.review.time
    const before = trajectory(s, frame + 0.1)
    advanceRally(s, 0.4)
    assert.deepEqual(trajectory(s), before)
    assert.equal(s.fail, true)
  }
})
test('timestamps, input windows and points survive 15 to 240 Hz and quarter-speed replay', () => {
  function play(rate) {
    const s = newRally(),
      events = []
    const step = (dt) => advanceRally(s, dt, (name, id, t) => events.push({ name, id, t }))
    function to(limit) {
      while (s.clock + 1 / rate < limit - 1e-9) step(1 / rate)
      step(limit - s.clock)
    }
    swing(s)
    for (const frames of [78, 67, 56]) {
      to(s.legs.at(-1).start + frames / 60)
      assert.equal(swing(s), 'armed')
      to(s.legs.at(-1).end + 0.008)
    }
    step(1.8)
    const snapshot = JSON.stringify(s)
    assert.ok(replayRally(s))
    assert.equal(s.review.leg, 4)
    const watch = trajectory(s)
    near(watch.u, 1 - 0.88 / incoming(2))
    assert.ok(watch.marker < greenStart)
    for (let n = 0; n < 6 * rate; n++) step(1 / rate)
    assert.equal(JSON.stringify(s), snapshot)
    return { events, legs: s.legs }
  }
  const ref = play(15)
  for (const hz of [24, 30, 59, 60, 90, 120, 240]) assert.deepEqual(play(hz), ref)
})
test('repeating 78 frames misses only the final ball, six frames before another press', () => {
  const s = newRally()
  swing(s)
  for (let i = 0; i < 2; i++) {
    advanceRally(s, 1.3)
    assert.equal(swing(s), 'armed')
    for (let j = 0; j < 47; j++) advanceRally(s, 1 / 60)
  }
  assert.equal(s.streak, 2)
  let elapsed = 0
  while (!s.fail && elapsed < 80) {
    advanceRally(s, 1 / 60)
    elapsed++
  }
  assert.equal(elapsed, 72)
  assert.equal(swing(s), 'serve')
  assert.equal(s.streak, 0)
})
