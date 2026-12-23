import { Session } from './session.mjs'
import assert from 'node:assert/strict'
const s = new Session({ prefix: 'cabinet' })
await s.execute(async (t) => {
  await t.eval(() => {
    game.warp({ x: 19.438, y: 4.5, z: 2.73, pitch: 0.282, yaw: 0 })
    game.state.mode = 1
    game.hud.sync()
  })
  await t.tick(0.36)
  const before = await t.eval(() => [
    game.nearPin()?.action,
    game.world.patternTable.rotation.x,
    game.p.tableFolded,
  ])
  assert.deepEqual(before, ['table', 0, false])
  await t.shot('out')
  await t.hit('e')
  await t.tick(1.2)
  assert(await t.eval(() => game.world.patternTable.rotation.x > 1.54 && game.p.tableFolded))
  await t.shot('in')
  await t.page.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  assert(await t.eval(() => game.world.patternTable.rotation.x > 1.54 && game.p.tableFolded))
  await t.tick(0.3)
  await t.hit('e')
  await t.tick(1.1)
  assert(await t.eval(() => game.world.patternTable.rotation.x < 0.01 && !game.p.tableFolded))
  console.log('fitting table: fold, reload, unfold passed')
})
