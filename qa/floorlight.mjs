import assert from 'node:assert/strict'
import { Session, dims } from './session.mjs'

// Hold the room, exposure and time still. A snapshot made with only the
// baked probe should differ at the floor, and return after the live pass.
await new Session({ prefix: 'polish', device: dims(960, 540) }).execute(async (t) => {
  await t.eval(() => {
    game.setQuality(2)
    game.resolution = 1
    game.resize()
  })
  for (const [view, expected] of [
    [10, 'pit'],
    [3, 'oak'],
    [2, 'foyer'],
    [7, 'hall'],
    [8, 'sample'],
  ]) {
    const row = await t.eval((number) => {
      const g = game,
        r = g.renderer,
        p = g.floorLight,
        gl = r.getContext()
      g.scriptView = null
      g.stop(number - 1, false)
      g.cameraPose(0, true)
      g.draw(0)
      const w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight
      function grab(enabled) {
        g.disableFloor = !enabled
        g.draw(0)
        const data = new Uint8Array(w * h * 4)
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
        return data
      }
      const a = grab(false),
        b = grab(true),
        picked = p.last,
        c = grab(false)
      function count(base, pic) {
        let k = 0,
          largest = 0
        for (let i = 0; i < base.length; i += 4) {
          const d =
            Math.abs(base[i] - pic[i]) +
            Math.abs(base[i + 1] - pic[i + 1]) +
            Math.abs(base[i + 2] - pic[i + 2])
          if (d > 6) k++
          largest = Math.max(d, largest)
        }
        return { k, largest }
      }
      g.disableFloor = false
      return {
        picked,
        change: count(a, b),
        restore: count(a, c),
        restored: r.getRenderTarget() === null && p.state.x === 0 && p.last === null,
        err: gl.getError(),
      }
    }, view)
    console.log(expected, JSON.stringify(row))
    assert.equal(row.err, 0)
    assert.equal(row.picked, expected)
    assert.ok(row.change.k > 12)
    assert.ok(row.restored)
    assert.ok(row.restore.k < Math.max(5, row.change.k * 0.065))
  }
  const marks = await t.eval(() => {
    const g = game,
      p = g.floorLight
    const marks = []
    for (const q of [1, 0, 2]) {
      g.setQuality(q)
      const before = p.shots
      for (let i = 0; i < 3; i++) g.draw(0)
      marks.push([q, p.shots - before])
    }
    return marks
  })
  assert.equal(marks[0][1] + marks[1][1], 0)
  assert.ok(marks[2][1] > 0)
  console.log('tier changes', marks)
  const road = await t.eval(() => {
    const g = game,
      p = g.floorLight
    const gl = g.renderer.getContext()
    const view = g.lookBetween(debugGame.V(-2.2, 1.681, 58.7), debugGame.V(20.82, 6.81, 42.6), 57)
    g.scriptView = view
    g.cameraPose(0, true)
    const read = (day, dry) => {
      g.dryPavement = dry
      if (day !== g.state.day) g.changeDay(day)
      g.draw(0)
      g.draw(0)
      const data = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4)
      gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, data)
      return { data, plate: p.last }
    }
    const dry = read(2, true),
      wet = read(2, false),
      check = read(2, true)
    const dusk = read(1, false),
      day = read(0, false)
    let diff = 0,
      restored = 0
    for (let i = 0; i < dry.data.length; i += 4) {
      let d = 0,
        a = 0
      for (let k = 0; k < 3; k++) {
        d += Math.abs(wet.data[i + k] - dry.data[i + k])
        a += Math.abs(check.data[i + k] - dry.data[i + k])
      }
      if (d > 9) diff++
      if (a > 9) restored++
    }
    return {
      dry: dry.plate,
      wet: wet.plate,
      dusk: dusk.plate,
      day: day.plate,
      err: gl.getError(),
      diff,
      restored,
      pass: g.renderer.getRenderTarget() === null && p.state.x === 0,
    }
  })
  console.log('Forecourt night reflection', JSON.stringify(road))
  assert.equal(road.wet, 'yard')
  assert.ok(road.pass && road.err === 0)
  assert.deepEqual([road.dry, road.dusk, road.day], [null, null, null])
  assert.ok(road.diff > 480 && road.restored < Math.max(64, road.diff * 0.07))
})
