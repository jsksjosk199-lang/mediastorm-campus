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
})
