import { service as counter } from '../game/shutter-path.js'
// Geometry is in game metres. No browser, third-party images or recorded clips.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import {
  barScreen as screen,
  nameplate,
  letterX,
  pitch,
  lip,
  slat,
  fold,
  ShutterDrive,
} from '../game/shutter-path.js'
const close = (a, b, d = 1e-7) => assert.ok(Math.abs(a - b) < d, a + ' vs ' + b)
const levels = screen.count * 2
test('Nine equal centres, a sill above the worktop and a roller behind the valance', () => {
  assert.equal(nameplate, 'STORMBASE')
  close(letterX(4), screen.centre)
  for (let i = 1; i < 9; i++) close(letterX(i) - letterX(i - 1), pitch)
  close(lip(1), 1.181)
  for (let j = 0; j <= 250; j++) {
    const amount = screen.open + ((1 - screen.open) * j) / 250
    const bottom = slat(levels, amount)
    close(bottom.y, lip(amount))
    close(bottom.z, screen.face)
    let arc = 0
    let p = slat(0, amount)
    for (let i = 1; i <= levels; i++) {
      const s = slat(i, amount)
      close(Math.hypot(s.ny, s.nz), 1)
      assert.ok(s.y >= lip(amount) - 1e-6 && s.y < screen.head + 0.135)
      assert.ok(s.z <= screen.face + 0.002 && s.z > screen.face - 0.26)
      if (i % 2 === 0) {
        const length = Math.hypot(s.y - p.y, s.z - p.z)
        assert.ok(
          length > (0.9978 * screen.drop) / screen.count &&
            length < (1.000001 * screen.drop) / screen.count,
        )
        arc += length
        p = s
      }
    }
    assert.ok(Math.abs(screen.drop - arc) < 0.0027)
  }
})
test('Ink stays on the same material when the shutter is raised', () => {
  const point = (f, h) => fold(h - screen.head + screen.drop * (1 - f))
  const display = (f) =>
    [screen.glyph - screen.glyphHeight / 2, screen.glyph, screen.glyph + screen.glyphHeight / 2].map((y) =>
      point(f, y),
    )
  for (const f of [1, 0.96, 0.88, 0.76, 0.7]) {
    const [lo, centre, hi] = display(f)
    close(hi.y - lo.y, screen.glyphHeight)
    close(centre.y, screen.glyph + (1 - f) * screen.drop)
    close(centre.z, screen.face)
  }
  const [low, mid, high] = display(0.49)
  assert.ok(low.z === screen.face && high.z < screen.face - 0.006)
  assert.ok(mid.y >= screen.head)
  assert.ok(display(screen.open).every((r) => r.z < screen.face))
})
test('The drive is independent of frame rate including an interrupted lift', () => {
  const run = (hz) => {
    const drive = new ShutterDrive()
    const rows = []
    let ticks = 0
    const control = [
      [true, 0.6],
      [false, 0.3],
      [true, 0.4],
      [false, 2],
      [true, 2],
      [false, 2],
    ]
    for (const [open, seconds] of control) {
      for (let i = 0; i < Math.round(hz * seconds); i++) {
        const old = drive.velocity,
          prev = drive.value
        drive.advance(open, 1 / hz)
        assert.ok(Math.abs(drive.velocity) <= 0.69500001)
        assert.ok(Math.abs(drive.velocity - old) * hz <= 2.6000001)
        assert.ok(Math.abs(drive.value - prev) * hz <= 0.69500001)
        assert.ok(drive.value >= screen.open && drive.value <= 1)
        if (++ticks % (hz / 10) === 0) rows.push([drive.value, drive.velocity])
      }
    }
    assert.equal(drive.value, 1)
    assert.equal(drive.velocity, 0)
    return rows
  }
  const reference = run(120)
  for (const hz of [10, 30, 60, 90, 240]) {
    const r = run(hz)
    assert.equal(r.length, reference.length)
    for (const [i, k] of r.entries()) for (let j = 0; j <= 1; j++) close(reference[i][j], k[j])
  }
})
test('A saved position and a paused tab always reach the correct stop', () => {
  const motor = new ShutterDrive(true)
  assert.equal(motor.value, screen.open)
  for (let i = 0; i < 5; i++) motor.advance(false, 0.397)
  assert.equal(motor.value, 1)
  for (let i = 0; i < 5; i++) motor.advance(true, 0.397)
  assert.equal(motor.value, screen.open)
  motor.advance(false, 0.52)
  const prev = motor.value
  for (const dt of [0, -1, NaN, Infinity]) close(motor.advance(true, dt), prev)
  assert.equal(motor.advance(true, 40), screen.open)
  assert.equal(motor.advance(false, 4), 1)
})
test('The same pier crosses the O from the glazed door and the M facing the bar', () => {
  const testView = (x, z, yaw, hidden) => {
    const project = (u, v) => {
      const a = u - x,
        b = v - z,
        c = Math.cos(yaw),
        s = Math.sin(yaw)
      return (a * c - b * s) / (-a * s - b * c)
    }
    let p = []
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        p.push(project(screen.pier + i * 0.5 * screen.breadth, screen.z + j * 0.5 * screen.thickness))
    const behind = Array.from(nameplate).filter((_, i) => {
      const coord = project(letterX(i), screen.face)
      return coord >= Math.min(...p) && coord <= Math.max(...p)
    })
    assert.deepEqual(behind, [hidden])
  }
  testView(-9.622, 41.146, 1.1716, 'O')
  testView(-18.578, 39.065, -0.0334, 'M')
})
test('Counter corners keep the service aisle and the end piers in view', () => {
  const { left, right, aisleZ, customerZ } = counter
  assert.ok(aisleZ - (screen.face + 0.056) > 1.35, 'walking strip')
  assert.ok(aisleZ - 32.03 > 0.38, 'standing host')
  assert.ok(customerZ - aisleZ >= 0.68, 'top supports equipment')
  assert.ok(left < -22.916 - 0.14 && right > -14.508 + 0.37)
  assert.ok(left < screen.pier && screen.pier < right)
  const pixels = (side, position) => {
    const [x, z, yaw, fov] = side ? [-9.622, 41.146, 1.1716, 55.41] : [-18.5779, 39.0654, -0.0334, 58.67]
    const a = position - x,
      b = customerZ - z,
      s = Math.sin(yaw),
      c = Math.cos(yaw)
    return 426 + ((240 / Math.tan((fov * Math.PI) / 360)) * (a * c - b * s)) / (-a * s - b * c)
  }
  // Normalised width 852. The second view checks the left edge only.
  assert.ok(Math.abs(pixels(false, left) - 73) < 5)
  assert.ok(Math.abs(pixels(false, right) - 731) < 5)
  assert.ok(Math.abs(pixels(true, left) - 485) < 8)
  // The right jamb is near the edge in the oblique view, with a larger tolerance.
  assert.ok(Math.abs(pixels(true, right + counter.returnWidth) - 821) < 14)
})
