import assert from 'node:assert/strict'
import { Session, dims } from './session.mjs'

// Use the real shutter, not a synthetic full-screen pass. Inspect a centre
// patch of the objective as well as the stored exposure.
await new Session({ prefix: 'lens', device: dims(1232, 737) }).execute(async (t) => {
  await t.hit('g')
  await t.tap('tryLens:50')
  await t.tap('rigView:macro')
  const rows = []
  for (const n of [1.4, 2.8, 5.6, 11, 1.4]) {
    await t.tap('rigF:' + n)
    const row = await t.eval(() => {
      const g = game,
        b = g.bench
      for (let i = 0; i < 10; i++) b.render(0.1)
      const rect = b.field.getBoundingClientRect()
      const gl = g.renderer.getContext(),
        w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight
      const x = Math.round(((rect.left + rect.width * 0.5) * w) / innerWidth),
        y = Math.round((1 - (rect.top + rect.height * 0.5) / innerHeight) * h)
      const radius = Math.floor(
        Math.min((rect.height * h) / innerHeight, (rect.width * w) / innerWidth) * 0.193,
      )
      const data = new Uint8Array(16 * radius * radius)
      gl.readPixels(x - radius, y - radius, radius * 2, radius * 2, gl.RGBA, gl.UNSIGNED_BYTE, data)
      let red = 0,
        blue = 0,
        green = 0,
        peak = 0,
        shadow = 0
      for (let i = 0; i < data.length; i += 4) {
        red += data[i]
        green += data[i + 1]
        blue += data[i + 2]
        let y = (data[i] + data[i + 1] + data[i + 2]) / 3
        if (y < 34) shadow++
        peak = Math.max(peak, y)
      }
      const size = data.length / 4
      return {
        stop: b.aperture,
        open: b.opening,
        red: red / size,
        green: green / size,
        blue: blue / size,
        peak,
        shadow: shadow / size,
        err: gl.getError(),
      }
    })
    assert.equal(row.stop, n)
    assert.equal(row.err, 0)
    assert.ok(Math.abs(row.open - 1.4 / n) < 0.001)
    assert.ok(row.peak > 45)
    rows.push(row)
    console.log(JSON.stringify(row))
  }
  assert.ok(Math.abs(rows[4].green - rows[0].green) < 0.05)
  assert.ok(rows[3].green - rows[0].green > 1)
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [667, 375],
    [734, 577],
    [1024, 768],
    [1232, 737],
  ]) {
    await t.page.setViewportSize({ width, height })
    await t.page.waitForFunction(
      ([w, h]) => innerWidth === w && innerHeight === h && Math.abs(game.camera.aspect - w / h) < 0.001,
      [width, height],
    )
    await t.tick(0.04)
    const bad = await t.eval(() => {
      const all = [
        ...document.querySelectorAll('.rigWrap button,.rigWrap .rigField,.rigWrap canvas'),
      ].filter((e) => e.offsetWidth)
      return all
        .filter((e) => {
          const r = e.getBoundingClientRect()
          return (
            r.left < -0.2 ||
            r.top < -0.2 ||
            r.right > innerWidth + 0.5 ||
            r.bottom > innerHeight + 0.5 ||
            r.height < 13 ||
            r.width < 17 ||
            !e.contains(document.elementFromPoint((r.left + r.right) * 0.5, (r.top + r.bottom) * 0.5))
          )
        })
        .map((e) => e.dataset.act || e.id)
    })
    assert.deepEqual(bad, [], width + 'x' + height + ' blocked controls')
  }
  await t.hit('ArrowDown')
  assert.equal(await t.eval(() => game.bench.aperture), 2.8)
  await t.hit('ArrowUp')
  await t.hit('f')
  assert.deepEqual(await t.eval(() => [game.mode, game.iris.f, game.photoLens]), ['photo', 1.4, 50])
  await t.hit('Space')
  await t.tick(0.23)
  assert.equal(await t.eval(() => game.p.album.find((p) => p.iris === 1.4)?.iris), 1.4)
  await t.tap('lens')
  assert.equal(await t.eval(() => game.bench.aperture), 1.4)
  await t.hit('i')
  await t.tap('rigF:0')
  await t.hit('f')
  assert.equal(await t.eval(() => game.iris.f), 0)
  await t.hit('Escape')
  assert.equal(await t.eval(() => !!game.depthPass), false)
  console.log('Reopened, stopped down and equipped. Saved picture with lens and aperture.')
})
