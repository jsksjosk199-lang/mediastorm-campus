// A real turn behind the counter. Only the starting mark is a shortcut.
import { Session, dims } from './session.mjs'
import assert from 'node:assert/strict'
await new Session({ prefix: 'salon', device: dims(1040, 585) }).execute(async (t) => {
  const here = () =>
    t.eval(() => {
      const g = game,
        { x, z, y } = g.state,
        p = g.nearPin()
      return {
        x,
        z,
        y,
        p: p?.id,
        action: p?.action,
        drink: g.p.coffee,
        boost: g.boost,
        open: g.p.barOpen,
        shutter: g.world.shutters.fraction,
        mode: g.mode,
      }
    })
  const step = async (key, n) => {
    await t.page.keyboard.down(key)
    try {
      await t.eval((n) => {
        const g = game
        for (let i = 0; i < n; i++) g.frame(0.05)
      }, n)
    } finally {
      await t.page.keyboard.up(key)
    }
    const at = await here()
    console.log(key, n, at.x.toFixed(2), at.z.toFixed(2), at.p, at.action)
    return at
  }
  const place = async (x, z, yaw = 0) => {
    assert.equal(
      await t.eval(
        (p) => {
          game.state.mode = 1
          return game.warp(p)
        },
        { x, z, yaw },
      ),
      true,
    )
    await t.tick()
    return here()
  }
  let a = await place(-12.35, 34.2)
  await t.shot('in', 30)
  a = await step('w', 18)
  assert.ok(a.z < 32.04 && a.z > 31.25)
  await t.eval(() => (game.state.yaw = Math.PI / 2))
  a = await step('w', 22)
  assert.ok(a.x < -14.9)
  assert.equal(a.p, 'li')
  await t.shot('behind', 30)
  assert.equal(await t.hit('e'), 'chat')
  await t.shot('hello', 30)
  assert.equal(await t.hit('Enter'), 'play')
  a = await here()
  assert.ok(a.drink && a.boost > 49)
  // Exit the same way with the temporary walking boost.
  a = await step('s', 17)
  assert.ok(a.x > -12.78)
  await t.eval(() => (game.state.yaw = 0))
  a = await step('s', 15)
  assert.ok(a.z > 34.05)
  a = await place(-20.316, 34.326)
  assert.equal(a.action, 'bar')
  assert.equal(a.open, false)
  for (const open of [true, false]) {
    assert.equal(await t.hit('e'), 'play')
    for (let j = 0; j < 5; j++) await t.tick(0.397)
    a = await here()
    console.log('shutter', a.open, a.shutter)
    assert.equal(a.open, open)
    assert.ok(Math.abs(a.shutter - (open ? 0.065 : 1)) < 0.01)
    await t.shot(open ? 'open' : 'closed', 40)
  }
  console.log('backstage route, dialogue, drink and signs passed')
})
