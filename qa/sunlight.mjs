import assert from 'node:assert/strict'
import { Session, dims } from './session.mjs'

// Compare the isolated shaft contribution through a small camera pan. The
// rest of the scene may move. Always subtract a second image at the same pose.
await new Session({ prefix: 'sun', device: dims(880, 495) }).execute(async (t) => {
  await t.eval(() => {
    game.setQuality(2)
    game.resolution = 1
    game.resize()
    game.disableDust = true
  })
  for (const [view, day] of [
    [3, 0],
    [8, 0],
    [2, 1],
    [17, 1],
    [3, 2],
  ]) {
    const row = await t.eval(
      ([view, day]) => {
        const g = game,
          r = g.renderer,
          gl = r.getContext()
        g.scriptView = null
        g.stop(view - 1, view === 3 || view === 8)
        if (g.state.day !== day) g.changeDay(day)
        g.cameraPose(0, true)
        g.draw(0)
        const w = gl.drawingBufferWidth,
          h = gl.drawingBufferHeight
        const base = new Uint8Array(w * h * 4),
          lit = new Uint8Array(w * h * 4)
        const last = new Int16Array(w * h)
        function grab(data, enabled) {
          g.disableShafts = !enabled
          g.draw(0)
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
        }
        let min = 1e9,
          max = 0,
          peak = 0,
          jitter = 0,
          reset = 0
        const start = g.camera.rotation.y
        for (const i of [0, 1, 2, 3, 4, 4]) {
          g.camera.rotation.y = start + i * 0.00052
          g.camera.updateMatrixWorld(true)
          grab(base, false)
          grab(lit, true)
          let sum = 0,
            d = 0
          for (let j = 0, p = 0; j < last.length; j++, p += 4) {
            const b = lit[p] + lit[p + 1] + lit[p + 2] - base[p] - base[p + 1] - base[p + 2]
            sum += Math.abs(b)
            d += Math.abs(last[j] - b)
            peak = Math.max(peak, Math.abs(b))
            last[j] = b
          }
          min = Math.min(min, sum / (w * h * 3))
          max = Math.max(max, sum / (w * h * 3))
          reset = d / (w * h * 3)
          if (i) jitter = Math.max(jitter, reset)
        }
        g.disableDust = false
        grab(base, true)
        g.disableDust = true
        grab(lit, true)
        let glowing = 0
        for (let j = 0; j < base.length; j += 4) if (base[j] - lit[j] > 2) glowing++
        return {
          view,
          day,
          min,
          max,
          peak,
          jitter,
          reset,
          glowing,
          clean: !g.scene.getObjectByName('天窗 · 光尘') && r.getRenderTarget() === null,
          err: gl.getError(),
        }
      },
      [view, day],
    )
    console.log(JSON.stringify(row))
    assert.equal(row.err, 0)
    assert.ok(row.clean)
    if (day === 2) {
      assert.ok(row.max < 0.015)
      assert.equal(row.glowing, 0)
    } else {
      assert.ok(row.min > 0.05 && row.peak >= 9)
      assert.ok(row.jitter < 1.1 && row.jitter < row.min * 0.33 + 0.14)
      assert.ok(row.glowing < 3100)
    }
    assert.ok(row.reset < 0.02)
  }
})
