import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { Space } from '../game/space.js'
import { newTake, stepTake, timeCode, capTravel, padArrival, mousePass } from '../game/attention.js'
import { inShot, blocked } from '../game/work-sight.js'
function segment(a, duration, hz, watch, event) {
  const ticks = Math.ceil(duration * hz)
  for (let i = 0; i < ticks; i++) {
    const result = stepTake(a, duration / ticks, watch)
    if (result && event) event(result, a)
  }
}
test('a short pan leaves the editor and playback undisturbed', () => {
  const a = newTake()
  for (let i = 0; i < 9; i++) {
    segment(a, 0.14, 60, true)
    segment(a, 0.15, 60, false)
  }
  assert.equal(a.count, 0)
  assert.equal(a.hold, false)
  assert.equal(a.frame, 62)
  assert.equal(a.gaze, 0)
})
test('at 15 to 144 Hz eyes lead, spacebar stops the frame and play resumes at its original subframe', () => {
  const stops = new Set(),
    timings = []
  for (const hz of [15, 24, 30, 50, 60, 90, 120, 144]) {
    const a = newTake()
    segment(a, 1.25, hz, false)
    segment(a, 0.232, hz, true)
    assert.ok(a.gaze > 0.71 && a.turn === 0 && a.fingers === 0)
    segment(a, 0.202, hz, true)
    assert.ok(!a.hold && a.turn > 0 && a.shoulder < a.turn && a.press > 0.25)
    segment(a, 0.044, hz, true)
    assert.ok(a.hold && a.press > 0.99 && a.fingers > 0.999)
    const x = a.clock
    stops.add(a.frame)
    assert.equal(timeCode(a.frame), '01:00:01:17')
    segment(a, 0.47, hz, true)
    assert.equal(a.contact, true)
    assert.ok(a.turn > 0.999)
    assert.equal(a.press, 0)
    segment(a, 8.382, hz, true)
    assert.equal(a.clock, x)
    assert.equal(a.contact, false)
    segment(a, 0.637, hz, false)
    assert.equal(a.clock, x)
    assert.equal(a.hold, true)
    segment(a, 0.094, hz, false)
    assert.equal(a.stage, 'work')
    assert.equal(a.hold, false)
    assert.ok(Math.abs(a.clock - x) < 1e-7)
    segment(a, 1 / 24, hz, false)
    assert.equal(a.frame, a.holdFrame + 1)
    timings.push(a.clock)
  }
  assert.deepEqual([...stops], [41])
  assert.ok(Math.max(...timings) - Math.min(...timings) < 1e-7)
})
test('brief reframing does not count a new glance, and each new take waits for a fresh look', () => {
  const a = newTake()
  const events = []
  const add = (name) => events.push(name)
  for (let i = 0; i < 4; i++) {
    segment(a, 0.906, 60, true, add)
    const hold = a.clock
    segment(a, 0.285, 60, false, add)
    segment(a, 0.403, 60, true, add)
    assert.equal(a.clock, hold)
    assert.equal(a.count, i + 1)
    segment(a, 1.345, 60, false, add)
  }
  assert.deepEqual(events, ['pause', 'resume', 'pause', 'resume', 'pause', 'resume', 'pause', 'resume'])
})
test('select V1 with the right hand, freeze the pointer with the playhead and clear in empty space', () => {
  const t = newTake()
  let selected = 0
  for (let i = 0; i < 720; i++) {
    const prev = !!t.mouse.selected
    stepTake(t, 1 / 120, false)
    const p = t.mouse
    if (prev !== p.selected) {
      assert.equal(p.grip, 1)
      assert.ok(p.click > 0.92)
      if (p.selected) assert.ok(p.cursorX > 571 && p.cursorX < 873 && p.cursorY > 508 && p.cursorY < 542)
      else assert.ok(p.cursorX > 533 && p.cursorX < 951 && p.cursorY > 432 && p.cursorY < 466)
      selected++
    }
  }
  assert.equal(selected, 2)
  segment(t, 1.133, 60, false)
  segment(t, 0.67, 60, true)
  const m = { ...t.mouse }
  assert.equal(m.grip, 1)
  segment(t, 1.726, 60, true)
  assert.deepEqual(t.mouse, m)
  assert.deepEqual(mousePass(t.clock), m)
})
test('the cap moves only after touch, then travels with the thumb', () => {
  for (let i = 0; i <= 1000; i++) {
    const u = i / 1000
    if (padArrival(u) < 1) assert.equal(capTravel(u), 0)
    if (capTravel(u) > 0) assert.equal(padArrival(u), 1)
    if (i > 0) assert.ok(capTravel(u) >= capTravel(u - 0.001))
  }
  assert.equal(capTravel(1), 0.00182)
})
test('first look and familiar lens yield different smiles without advancing a held shot', () => {
  for (const hz of [15, 24, 30, 60, 144]) {
    const a = newTake()
    const levels = []
    for (let count = 0; count < 3; count++) {
      segment(a, 1.22, hz, true)
      assert.equal(a.encounters, count + 1)
      assert.ok(a.contact && a.clearEyes === 1)
      levels.push(a.grin)
      const f = a.frame
      segment(a, 0.282, hz, false)
      segment(a, 0.404, hz, true)
      assert.equal(a.encounters, count + 1)
      assert.equal(a.frame, f)
      segment(a, 1.3, hz, false)
      assert.ok(a.grin < 0.0006)
    }
    assert.ok(levels[0] < 0.23 && levels[1] > 0.7 && levels[2] > levels[1])
    segment(a, 26.1, hz, false)
    assert.equal(a.encounters, 0)
    segment(a, 1.22, hz, true)
    assert.ok(a.grin < 0.23)
  }
})
test('the rig ignores non-finite intervals and wraps after the last proxy frame', () => {
  const a = newTake()
  for (const dt of [-0.03, 0, NaN, Infinity]) stepTake(a, dt, true)
  assert.equal(a.count, 0)
  assert.equal(a.frame, 0)
  segment(a, 143 / 24, 60, false)
  assert.equal(a.frame, 143)
  assert.equal(timeCode(143), '01:00:05:23')
  segment(a, 1 / 24, 90, false)
  assert.equal(a.frame, 0)
})
const local = (x, y, z) => new Vector3(27.7545 - z, y, -12.358 + x)
test('camera sight uses a live projection, distance, headroom, facing and actual partitions', () => {
  const camera = new PerspectiveCamera(37, 16 / 9, 0.036, 162)
  const space = new Space()
  const game = { camera, space }
  const person = {
    x: 27.7545,
    z: -12.556,
    y: 0.002,
    yaw: Math.PI * 0.5 - 0.081,
    actor: { eyes: 1.26 },
    keys: { editing: true },
  }
  const aim = (from, at = local(-0.198, 1.25, -0.084)) => {
    camera.position.copy(from)
    camera.lookAt(at)
    camera.updateMatrixWorld()
    return inShot(game, person, false)
  }
  const home = local(-1.11, 1.242, -0.348)
  assert.equal(aim(home), true)
  assert.equal(aim(home, local(-0.611, 1.102, -0.9)), false)
  assert.equal(aim(local(-4.11, 1.38, -0.66)), false)
  assert.equal(aim(local(-0.21, 1.32, 1.752)), false)
  assert.equal(aim(local(-0.23, 2.99, -0.86)), false)
  assert.equal(aim(local(-0.27, 1.1, -1.28)), false)
  assert.equal(aim(local(-0.23, 1.737, -1.288)), true)
  const cut = local(-0.61, 1.3, -0.207)
  space.wall(cut.x, cut.z, 0.67, 0.106, 3.96)
  assert.equal(aim(home), false)
})
test('a clear shot must reach the editor without crossing either monitor', () => {
  const subject = local(-0.198, 1.25, -0.084)
  assert.equal(blocked(local(-1.11, 1.06, -1.329), subject), true)
  assert.equal(blocked(local(-0.047, 1.146, -1.226), subject), true)
  assert.equal(blocked(local(-1.453, 1.265, -0.301), subject), false)
})
