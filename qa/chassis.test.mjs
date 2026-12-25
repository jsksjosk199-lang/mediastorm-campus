import test from 'node:test'
import assert from 'node:assert/strict'
import { traceway, offset } from '../game/traceway.js'
import { trafficFlow } from '../game/trafficflow.js'
import { Chassis } from '../game/chassis.js'

const r = traceway()
const near = (x, y, e = 1e-5) => assert.ok(Math.abs(x - y) < e, `${x} != ${y}±${e}`)
const empty = (options) => new Chassis(r, null, { s: 0, speed: 0, cruise: false, ...options })
test('The route closes with an orthonormal continuous road frame', () => {
  assert.ok(r.length > 2600 && r.length < 2700)
  for (let s = -1; s <= r.length + 1; s += 1.357) {
    const a = r.sample(s),
      b = r.sample(s + r.length)
    near(a.p.distanceTo(b.p), 0)
    near(a.r.dot(a.f), 0)
    near(a.up.dot(a.f), 0)
    near(a.r.length(), 1)
    near(offset(a, 1, 1).distanceTo(a.p), Math.SQRT2)
    assert.ok(Math.abs(a.k) < 0.038)
  }
  near(r.signed(0.83, r.length - 1.9), 2.73)
})
test('100 km/h stops have the same distance at 24 to 240 fps and leave more room in rain', () => {
  let last = 0
  for (const day of [0, 1, 2]) {
    const stops = [24, 30, 60, 90, 144, 240].map((fps) => {
      const h = empty({ speed: 100 / 3.6 })
      while (h.speed > 0.001 && h.clock < 4) h.advance(1 / fps, { brake: 1 }, day)
      near(h.speed, 0)
      near(h.progress, h.distance, 0.01)
      return h.distance
    })
    for (let s of stops) near(s, stops[0], 1e-7)
    assert.ok(stops[0] > last && stops[0] < 33)
    last = stops[0]
  }
})
test('Reverse hold distinguishes a stop, reverse and handbrake', () => {
  const h = empty({ s: 0.5 })
  h.advance(0.2, { brake: 1 })
  near(h.speed, 0)
  h.advance(2, { brake: 1 })
  assert.equal(h.gear, -1)
  assert.ok(h.speed < -5 && h.s > r.length - 10 && h.brake === 0)
  h.advance(1.2, { handbrake: true })
  near(h.speed, 0)
  h.advance(2, { gas: 1 })
  assert.ok(h.speed > 12 && h.gear >= 2)
  h.advance(2, { handbrake: true })
  near(h.speed, 0)
})
test('replaying the same manoeuvre at different refresh rates preserves car and traffic state', () => {
  function run(fps) {
    const traffic = trafficFlow(r)
    const h = new Chassis(r, traffic)
    for (const [sec, input] of [
      [4, {}],
      [1, { turn: 1 }],
      [2, { gas: 1 }],
      [1, { turn: -1 }],
      [2, { brake: 0.56 }],
      [3, { gas: 0.6 }],
    ]) {
      for (let j = 0; j < sec * fps; j++) h.advance(1 / fps, input, 1)
    }
    assert.equal(h.cruise, false)
    return [h.s, h.side, h.yaw, h.gear, h.speed, h.hits, h.distance, ...traffic.cars.map((a) => a.s)]
  }
  const a = run(24)
  for (const fps of [60, 90, 144]) run(fps).forEach((v, i) => near(v, a[i], 1e-7))
})
test('the camera car can circle through the tunnel and bridges without contact', () => {
  for (let [s, side, speed, day] of [
    [453, 2.26, 23, 2],
    [0, 6.41, 0, 1],
    [840, 2.3, 13, 0],
  ]) {
    const flow = trafficFlow(r, s)
    const h = new Chassis(r, flow, { s, side, speed })
    assert.ok(flow.vacancy(h.s, h.side))
    for (let i = 0; i < 2100; i++) {
      h.advance(0.1, {}, day)
      assert.ok(h.side > 1.8 && h.side < 7)
      assert.ok(Math.abs(h.yaw) < 0.31)
      assert.equal(h.hits, 0)
    }
    assert.equal(flow.cars.length, 72)
    assert.ok(h.laps >= 2)
  }
})
test('background traffic queues behind a parked car and proceeds after it leaves', () => {
  const flow = trafficFlow(r, 130)
  const h = new Chassis(r, flow, { s: 130, speed: 0, cruise: false })
  h.advance(60)
  const waiting = flow.queues[0].filter((a) => a.speed < 0.2)
  assert.ok(waiting.length > 3)
  near(h.progress, 0)
  assert.equal(h.hits, 0)
  for (const a of flow.cars) assert.ok(a.gap > 0.28)
  for (let i = 0; i < 1200; i++) flow.move(1 / 120)
  assert.ok(waiting.every((a) => a.speed > 0.5))
})
test('traffic and rails catch a manually driven vehicle', () => {
  const h = new Chassis(r, trafficFlow(r))
  h.advance(8, { gas: 1 })
  assert.equal(h.cruise, false)
  assert.equal(h.impact, 'traffic')
  assert.ok(h.hits >= 1 && h.speed < 24)
  const ramp = empty({ speed: 29 })
  ramp.advance(2.6, { gas: 1, turn: 1 })
  assert.equal(ramp.impact, 'rail')
  assert.ok(ramp.side < 8.05)
  ramp.setCruise(true)
  ramp.advance(6)
  near(ramp.side, 6.56, 0.08)
})

test('moving starts on a bend have no counter-steer transient', () => {
  for (let s of [452, 1900, 835, 1637, 396, 1740, 2288, 525]) {
    const results = [-1, 0, 1].map((turn) => {
      const h = new Chassis(r, trafficFlow(r), { s, speed: 24 })
      h.advance(0.05)
      h.advance(0.339, { turn, gas: 1 })
      return h.side
    })
    assert.ok(results[0] < 2.16 && results[2] > 2.36)
    assert.ok(Math.abs(results[1] - 2.26) < 0.12)
  }
})
