import test from 'node:test'
import assert from 'node:assert/strict'
import {
  shots,
  channels,
  points,
  hz,
  phase,
  reel,
  decodeEpisode,
  sourceFrames,
  assignment,
  record,
  ship,
  retake,
  selectTake,
  removeTake,
  finishEdit,
} from '../game/episode-spec.js'
import {
  negative,
  kitLenses,
  framePose,
  fillPath,
  setPoint,
  interpolated,
  timecode,
  timeAt,
  rings,
  matchError,
} from '../game/ep-move.js'
import { WHEEL, carrier, roundTrip } from '../game/landing-wheel.js'
function roll(style = 0) {
  const ep = assignment(style)
  ep.card = 1
  for (let i = 0; i < 4; i++) assert.ok(record(ep, i, negative(i, style)))
  assert.ok(ship(ep))
  return ep
}
test('the motion recipes stay finite, bounded and level on each of the twelve rails', () => {
  for (let style = 0; style < 3; style++)
    for (let i = 0; i < shots.length; i++)
      for (let l = 0; l < kitLenses.length; l++) {
        const m = negative(i, style)
        m.lens = l
        for (const rate of [50, 100, 150]) {
          m.rate = rate
          let prev = null
          for (let n = 0; n < sourceFrames; n++) {
            const p = framePose(i, m, n)
            for (const k of ['mm', 'fov', 'roll', 'near', 'x', 'y', 'z', 'time', 'shade'])
              assert.ok(Number.isFinite(p[k]))
            assert.ok(p.fov >= 6.9 && p.fov <= 98)
            if (i === 0) {
              assert.ok(p.y >= 0.44 && p.y < 2)
              if (Math.abs(p.x + 7.781) < 0.38) {
                assert.equal(p.door, 1)
                assert.ok(Math.abs(p.z - 12.6) < 1.47)
              }
              if (prev) assert.ok(Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z) < 0.272)
            }
            if (i === 1) assert.ok(p.opening > 0 && p.opening <= 1)
            if (i === 2) {
              assert.ok(Math.abs(p.z - WHEEL.z) > 10.9)
              if (prev) assert.ok(Math.abs(prev.yaw - p.yaw) < 0.04)
            }
            if (i === 3) {
              const f = roundTrip(p.clock)
              const q = carrier(0, f.turn, f.speed, f.acceleration)
              assert.ok(Math.abs(p.x - WHEEL.x - q.x) < 0.4)
              assert.ok(Math.abs(p.z - WHEEL.z) < 1.01)
              const eye = p.y - WHEEL.y - q.y + WHEEL.floor
              assert.ok(eye > 1.17 && eye < 1.52)
            }
            prev = p
          }
        }
      }
})
test('the 11-blade iris aligns with the wheel at the default cut for every treatment', () => {
  for (let style = 0; style < 3; style++) {
    const ep = roll(style)
    const [lens, hub] = rings(ep, ep.draft)
    assert.ok(Math.abs(lens.h - hub.h) < 0.001)
    assert.ok(matchError(ep, ep.draft).error < 0.001)
    assert.ok(matchError(ep, ep.draft).oblique < 0.001)
    ep.draft.cuts[2][0] = 53
    assert.ok(matchError(ep, ep.draft).error > 0.13)
  }
})
test('a 12 Hz camera roll survives variable frame rate, a stall, reverse seeks and save reload', () => {
  const f = (t) => [t * 0.12, -t * 0.187, t * 0.03, -1 + t * 0.26]
  const path = (dts) => {
    const m = negative(1)
    let t = 0
    setPoint(m, 0, f(t))
    for (let i = 0; t < 5; i++) {
      let next = Math.min(5, t + dts[i % dts.length])
      fillPath(m, t, next, f(t), f(next))
      t = next
    }
    return m
  }
  const x = path([1 / 23, 0.115, 0.19, 0.014, 0.407]),
    y = path([1 / 146])
  assert.deepEqual(x, y)
  assert.equal(x.keys.length, channels * points)
  assert.equal(timecode(timeAt(8)), '00:04:23')
  for (let i = 0; i < points; i++) {
    const a = interpolated(x, i / hz)
    f(i / hz).forEach((v, j) => assert.ok(Math.abs(v - a[j]) < 0.00051))
  }
  const ep = roll()
  assert.ok(retake(ep))
  assert.ok(record(ep, 1, x))
  const fromDisk = decodeEpisode(JSON.parse(JSON.stringify(ep)), true)
  for (let k = 119; k >= 0; k--) {
    const m = reel(fromDisk, 1)
    assert.deepEqual(framePose(1, x, k), framePose(1, m, k))
  }
})
test('an exported print keeps its takes when a new roll arrives and selections change', () => {
  const ep = roll()
  assert.equal(phase(ep), 7)
  assert.ok(finishEdit(ep, ep.draft))
  ep.shown = true
  const original = JSON.stringify(ep.print)
  assert.ok(retake(ep))
  assert.ok(record(ep, 1, negative(1, 1)))
  assert.ok(record(ep, 1, negative(1, 2)))
  assert.ok(ship(ep))
  assert.equal(phase(ep), 7)
  assert.equal(JSON.stringify(ep.print), original)
  assert.equal(removeTake(ep, 1, 2), false)
  assert.equal(removeTake(ep, 1, 6), false)
  assert.ok(selectTake(ep, 1, 5))
  assert.equal(removeTake(ep, 1, 6), true)
  assert.equal(removeTake(ep, 3, 5), false)
  assert.equal(selectTake(ep, 1, 99), false)
  assert.equal(finishEdit(ep, { ...ep.draft, ids: [0, 0, 0, 0] }), false)
  assert.equal(JSON.stringify(ep.print), original)
  assert.deepEqual(decodeEpisode(ep, true), ep)
  assert.ok(finishEdit(ep, ep.draft))
  assert.equal(ep.print.ids[1], 5)
  assert.equal(ep.shown, false)
  assert.equal(phase(ep), 8)
  ep.draft.cuts[0][0] = 20
  assert.equal(ep.print.cuts[0][0], 1)
  assert.ok(removeTake(ep, 1, 2))
})
