import test from 'node:test'
import { profile, anchor, projectedLeaf } from '../game/iris-plate.js'
import { sampleCut } from '../game/ep-link.js'
import { framePose } from '../game/ep-move.js'
import { shotIn } from '../game/ep-splice.js'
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

test('The wheel repeats the measured leaf seams on both sides of the axial cap', () => {
  const ep = sampleCut()
  const pose = framePose(2, shotIn(ep, ep.print, 2), ep.print.cuts[2][0])
  const turn = 0.01 + pose.t * 0.084
  const pitch = ROUND / 11
  const deg = 180 / Math.PI
  // Median angular edge peaks of the eleven repeated leaves, measured in
  // a default, 1920 by 1080 game export at the last 50 mm frame (00:08:14).
  const measured = [
    [228, 3],
    [240, 32.55],
    [252, 29.91],
    [264, 27.73],
    [276, 25.91],
    [288, 24.18],
    [300, 22.73],
    [312, 21.36],
    [324, 20.27],
    [336, 19.36],
    [348, 18.55],
    [360, 17.73],
    [372, 16.82],
    [384, 16.18],
    [396, 15.64],
    [408, 15],
    [420, 14.45],
  ]
  for (const [px, ref] of measured) {
    const target = projectedLeaf(px / 1080)
    const raw = ((target * deg + 360) % (pitch * deg)) - ref
    close(raw - Math.round(raw / (pitch * deg)) * pitch * deg, 0, 0.5)
    for (const side of [-1, 1]) {
      const distance = Math.abs(pose.z - WHEEL.z) - profile[0].z
      const radius = (px * distance * (2 * Math.tan(pose.fov / (deg * 2)))) / 1080
      const j = profile.findIndex((e) => e.r >= radius)
      assert.ok(j > 0)
      const l = profile[j - 1],
        r = profile[j]
      const blend = (radius - l.r) / (r.r - l.r)
      const phase = anchor(side, l.angle * (1 - blend) + r.angle * blend)
      const actual = side * (phase + turn) - Math.PI * 0.5
      close(actual, target, 0.12 / deg)
    }
  }
  // Do not let a triangle inside the curved metal sector fold over its neighbour.
  for (let j = 1; j < profile.length; j++) {
    const l = profile[j - 1],
      r = profile[j]
    assert.ok(l.angle > r.angle && l.r < r.r)
    assert.ok(l.half > 0 && l.half < pitch * 0.17)
    assert.ok(r.r * Math.cos(pitch / 6 + l.angle - r.angle) > l.r * Math.cos(pitch / 6))
  }
})
