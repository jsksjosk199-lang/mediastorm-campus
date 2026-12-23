import { Session, dims } from './session.mjs'
import { strict as assert } from 'node:assert'
const s = new Session({ prefix: process.env.PREFIX || 'rider', device: dims(864, 486) })
await s.execute(async (t) => {
  await s.eval(() => {
    game.p.settings.show = true
    game.p.settings.sound = false
    game.hud.sync()
  })
  await t.fire('find:1')
  await t.shot('dialog')
  for (let k = 0; k < 2; k++) {
    if (k) await t.fire('find:1')
    assert.equal(await t.tap('slideTop:' + (k + 20)), 'play')
    await t.shot('ready' + k, 70)
    const action = await s.eval(() => game.nearPin()?.id)
    assert.equal(action, 's' + (20 + k))
    await t.hit('e')
    const details = await s.eval(() => {
      let G = game,
        tr = G.trip,
        small = 1e6,
        large = 0,
        points = 0,
        old
      const track = G.world.slides[+(tr.name === '弯道滑梯')],
        N = 360
      for (let i = 0; i < N; i++) {
        const v = tr.sample((i / N) * tr.duration)
        if (old) {
          const gradient = Math.abs(Math.atan2(Math.sin(v.yaw - old.yaw), Math.cos(v.yaw - old.yaw)))
          large = Math.max(large, gradient)
        }
        if (track.covered && v.progress < 0.21 && v.seated.pos.x >= track.first.x - 0.05) {
          const p = track.curve.getPointAt(v.progress)
          const h = v.y - p.y
          small = Math.min(small, h, 1.115 - h)
          points++
        }
        old = v
      }
      return { duration: tr.duration, turn: large, headroom: small, points }
    })
    assert.ok(details.headroom > 0.079)
    console.log(k, details)
    for (const v of [0, 1]) {
      if (v) await t.page.keyboard.press('v')
      const times = [
        0.028, 0.099, 0.167, 0.24, 0.32, 0.397, 0.462, 0.54, 0.615, 0.661, 0.723, 0.77, 0.833, 0.899, 0.979,
      ]
      for (const [i, time] of times.entries()) {
        await s.eval(
          ([time, v]) => {
            const tr = game.trip
            if (!tr || !!tr.outside !== !!v) throw Error('Missing slide or camera switch')
            tr.time = tr.duration * time
            game.frame(0.002)
          },
          [time, v],
        )
        await t.shot('' + k + v + '-' + i, 22)
      }
    }
    await s.tick(0.193)
    assert.equal(await s.eval(() => !!game.trip), false)
    await t.shot('exit' + k, 42)
  }
  assert.equal(await t.eval(() => game.p.slideRides), 2)
  console.log('rides completed')
})
