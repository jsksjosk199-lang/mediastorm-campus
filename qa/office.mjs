import { Session } from './session.mjs'
import { strict as assert } from 'node:assert'
const session = new Session({ prefix: 'crew' })
await session.execute(async (s) => {
  const ids = await s.eval(() => game.population.seated.map((o) => o.id))
  console.log('Desk spots', ids.length)
  const marks = []
  for (const id of ids) {
    const result = await s.eval((id) => {
      const o = game.population.seated.find((k) => k.id === id)
      const a = game.state
      const check = (angle, r) => {
        const x = o.x + Math.sin(angle) * r,
          z = o.z + Math.cos(angle) * r,
          y = o.y
        if (!game.space.canStand(x, z, y, 0.31)) return false
        Object.assign(a, { x, y, z, yaw: angle, pitch: 0.33 })
        if (game.nearPin()?.id !== id) return false
        if (!game.warp({ ...a, yaw: angle, pitch: 0.262 })) return false
        return true
      }
      let ok = false
      search: for (let d of [1.626, 1.917, 2.184, 1.036, 2.524]) {
        for (let b of [1.376, -1.376, 1.814, -1.814, 2.27, -2.27, 0.7, -0.7, 2.97, -2.97, 0.0]) {
          if (check(o.yaw + b, d)) {
            ok = true
            break search
          }
        }
      }
      if (ok) {
        game.frame(0.08)
      }
      return {
        ok,
        id,
        x: +o.x.toFixed(2),
        y: +o.y.toFixed(2),
        z: +o.z.toFixed(2),
        a: Math.round(o.angle * 57.2958),
        current: game.nearPin()?.id,
      }
    }, id)
    console.log(JSON.stringify(result))
    marks.push(result)
    if (result.ok) {
      if (process.env.SHOTS) await s.shot(id)
      await s.hit('e')
      await s.tick(0.46)
      assert.equal(await s.eval(() => game.mode), 'deskChat')
      if (process.env.SHOTS) await s.shot(id + 'chat')
      await s.hit('e')
      const mode = await s.eval(() => game.mode)
      assert.notEqual(mode, 'deskChat')
      if (mode !== 'play') await s.fire('close')
    }
  }
  assert.ok(
    marks.every((o) => o.ok),
    'seated coworker out of reach',
  )
  assert.equal(ids.length, 13)
  assert.equal(await s.eval(() => game.p.chatted?.length), 13)
})
