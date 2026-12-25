import { strict as assert } from 'node:assert'
import { Session, dims, base } from './session.mjs'

// A direct read of the simulated droplets, not a colour threshold on
// bright buildings. Exercise depth restoration on all three render paths.
const s = new Session({ prefix: 'rain', url: base + '?manual#drive-cabin', device: dims(1080, 608) })
await s.execute(async (t) => {
  const wet = () =>
    t.eval(() => {
      const g = game,
        r = g.renderer,
        f = g.vehicle.wetGlass,
        rt = f.field
      const out = new Uint8Array(rt.width * rt.height * 4)
      r.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, out)
      let a = 0,
        n = 0,
        checksum = 0
      for (let y = 0; y < rt.height; y++)
        for (let x = 0; x < rt.width; x++) {
          const v = out[(y * rt.width + x) * 4 + 3]
          checksum = (checksum + v * (x + y * 223)) >>> 0
          if (v > 23) {
            a++
            if (x >= 247 && x <= 426 && y > 266 && y < 487) n++
          }
        }
      const p = f.arms3d.obj.geometry.attributes.position
      let high = 0
      for (let i = 0; i < p.count; i++) high = Math.max(high, p.getY(i))
      return { a, n, checksum, high, phase: f.sprayer.phase.value }
    })
  const inspect = () =>
    t.eval(() => {
      const g = game,
        d = g.district,
        r = g.renderer
      return {
        rig: g.drive.chase.mode,
        day: g.state.day,
        weather: d.rain.layers.map((o) => o.mesh.visible),
        foam: d.spray.mesh.visible,
        active: g.vehicle.wetGlass.enabled,
        gl: r.getContext().getError(),
        restored: r.autoClear && r.getRenderTarget() === null,
      }
    })
  const location = (s, q = 1) =>
    t.eval(
      ([s, q]) => {
        const g = game
        g.setQuality(q)
        g.drive.place(s, 1)
        g.drive.tick(0)
      },
      [s, q],
    )
  for (const q of [0, 1, 2]) {
    await location(609, q)
    const init = await inspect()
    assert.ok(init.rig === 1 && init.gl === 0 && init.restored && init.active && init.foam)
    assert.ok(init.weather[0])
    const rain = await wet()
    assert.ok(rain.a > 29000)
    for (let k = 0; k < 3; k++) await t.tick(0.19)
    const swept = await wet()
    assert.ok(swept.high > rain.high + 0.29)
    assert.ok(swept.n < rain.n * 0.6)
    await t.hit('Enter')
    const stopped = await wet()
    await t.tick(0.5)
    assert.deepEqual(stopped, await wet())
    await t.hit('Enter')
    await t.eval(() => {
      for (let j = 0; j < 6; j++) game.frame(0.182)
    })
    const rest = await wet()
    assert.ok(rest.high < rain.high + 0.02 && rest.n > swept.n)
    console.log('Quality', q, 'water at driver', rain.n, swept.n, rest.n)
  }
  await location(1510)
  const tunnel = await inspect()
  assert.deepEqual(tunnel.weather, [false, false])
  assert.ok(!tunnel.active && !tunnel.foam && tunnel.restored && tunnel.gl === 0)
  await location(1983)
  assert.ok((await inspect()).active)
  await t.hit('n')
  const day = await inspect()
  assert.equal(day.day, 0)
  assert.ok(!day.active && !day.foam && !day.weather.some(Boolean))
  await t.hit('n')
  await t.hit('n')
  await t.eval(() => {
    game.p.settings.reduce = true
    game.frame(0.038)
  })
  const reduced = await inspect()
  assert.ok(!reduced.active && !reduced.weather[1] && reduced.gl === 0 && reduced.restored)
  await t.hit('j')
  assert.equal(await t.eval(() => game.mode), 'play')
  console.log('Wet / dry portals, depth state, wipers and pause passed.')
})
