import test from 'node:test'
import assert from 'node:assert/strict'
import {
  Rim,
  DOCK,
  WHEEL,
  carrier,
  cabinAtDock,
  PITCH,
  ROUND,
  roundTrip,
  seatLocation,
} from '../game/landing-wheel.js'

const close = (a, b, t = 1e-7) => assert.ok(Math.abs(a - b) <= t, `${a} differs from ${b}`)
test('All 30 gondolas meet the same gate, with no teleport when changing indices', () => {
  const r = new Rim()
  let peak = 0.0
  for (let i = -600; i <= 600; i++) {
    r.mode = 'free'
    r.last = 0
    r.turn = i / 31.19
    const old = carrier(cabinAtDock(r.turn), r.turn)
    r.queue()
    r.update(0)
    close(old.x, r.seat.x)
    close(old.y, r.seat.y)
    let p = r.seat
    for (let f = 1; f <= 252; f++) {
      r.update(f / 60)
      let q = r.seat
      const step = Math.hypot(q.x - p.x, q.y - p.y)
      peak = Math.max(peak, step)
      if (r.gap > 0) assert.ok(Math.abs(q.x) < 1e-5)
      p = q
    }
    const floor = seatLocation(p, 0, -WHEEL.floor, -1.312)
    close(floor.x, WHEEL.x)
    close(floor.y, DOCK)
    close(r.gap, 1)
  }
  assert.ok(peak < 0.03)
  console.log({ maxBoardingStep: peak })
})
test('Speed profile integrates to one revolution and rolling remains small', () => {
  for (const duration of [56, 78, 114, 168]) {
    let travel = 0,
      prior = 0,
      max = 0,
      roof = 0
    for (let f = 0; f <= duration * 120; f++) {
      const { turn, speed, acceleration } = roundTrip(f / 120, duration)
      assert.ok(Number.isFinite(turn) && speed >= 0 && turn >= prior - 1e-10)
      const c = carrier(0, turn, speed, acceleration)
      max = Math.max(max, Math.abs(c.roll))
      roof = Math.max(roof, WHEEL.y + c.y)
      travel += speed / 120
      prior = turn
      const next = carrier(1, turn)
      close(Math.hypot(c.x - next.x, c.y - next.y), 2 * WHEEL.r * Math.sin(PITCH / 2))
    }
    close(roof, WHEEL.y + WHEEL.r)
    close(travel, ROUND, 1e-6)
    assert.ok(max < 0.095)
    console.log({ duration, maxAngle: (max * 360) / ROUND })
  }
})
test('A paused game stops the wheel, and a full ride returns to the platform', () => {
  for (const fps of [7, 24, 30, 55, 60, 120]) {
    const r = new Rim()
    r.update(0)
    r.update(11)
    r.queue()
    r.update(18)
    const index = r.board
    r.go()
    for (let k = 0; k <= 79 * fps; k++) {
      r.update(18 + k / fps)
      const s = r.seat
      r.update(18 + k / fps)
      assert.deepEqual(r.seat, s)
    }
    assert.equal(r.board, index)
    assert.equal(r.mode, 'landed')
    close(r.gap, 1)
    close(r.seat.x, 0)
    close(seatLocation(r.seat, 0, -WHEEL.floor, 0).y, DOCK)
    r.resume()
    r.update(99)
    assert.ok(r.speed > 0 && r.gap === 0)
  }
})
