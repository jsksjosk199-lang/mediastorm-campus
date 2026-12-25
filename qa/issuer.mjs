// Exercise a real entrance, route, checkout, interruption and cold reload.
import { Session, base, dims } from './session.mjs'
import assert from 'node:assert/strict'
const t = new Session({ prefix: 'issue', url: base + '?manual', device: dims(1232, 693) })
await t.execute(async (t) => {
  const snapshot = () =>
    t.eval(() => ({
      phase: game.mode,
      card: game.p.episode?.card,
      stage: game.goal()?.step,
      walk: !!game.path,
      n: game.issuing?.n,
      role: game.state.role,
    }))
  assert.equal(await t.hit('i'), 'meeting')
  await t.tap('ep:speak:2')
  await t.hit('v')
  assert.deepEqual(await t.eval(() => game.meet.pitch), { member: 2, style: 1 })
  await t.shot('treatment')
  assert.equal(await t.hit('e'), 'episode')
  assert.equal(await t.eval(() => game.p.episode.style), 1)
  assert.equal(await t.eval(() => game.depthPass == null), true)
  assert.equal(await t.tap('ep:walk'), 'play')
  assert.equal((await snapshot()).walk, true)
  const duration = await t.eval(() => {
    const a = game.input.read(0.01)
    let i = 0
    while (game.path && ++i < 2600) game.update(0.023, a)
    game.frame(0.05)
    return Math.round(i * 0.023 * 10) / 10
  })
  console.log('walk through gear entrance', duration, 's', await snapshot())
  assert.equal((await snapshot()).phase, 'epMedia')
  await t.shot('front')
  await t.hit('e')
  await t.tick(0.77)
  assert.equal((await snapshot()).n, 1)
  await t.hit('e')
  assert.equal((await snapshot()).n, 1)
  assert.equal(await t.hit('Escape'), 'play')
  assert.equal((await snapshot()).card, 0)
  assert.equal(await t.eval(() => game.nearPin()?.id), 's45')
  assert.equal(await t.hit('e'), 'epMedia')
  await t.tap('epIssue')
  await t.tick(2)
  assert.equal((await snapshot()).n, 2)
  await t.shot('tray')
  await t.hit('e')
  await t.tick(0.55)
  assert.equal((await snapshot()).card, 0)
  await t.hit('Escape')
  assert.equal((await snapshot()).card, 0)
  await t.hit('e')
  await t.hit('e')
  await t.tick(2)
  await t.hit('e')
  await t.tick(1.2)
  assert.equal((await snapshot()).card, 1)
  assert.equal((await snapshot()).n, 4)
  await t.hit('Escape')
  const before = await snapshot()
  assert.equal(before.stage, 2)
  await t.page.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.tick()
  assert.deepEqual(await snapshot(), before)
  assert.equal(
    await t.eval(() => game.world.cardLibrary.root.children.find((o) => o.name.includes('卡盒')).visible),
    false,
  )
  await t.hit('e')
  await t.shot('borrowed')
  assert.equal(await t.eval(() => game.issuing?.mode), 1)
  await t.hit('Escape')
  assert.equal(await t.hit('b'), 'episode')
  await t.tap('ep:classic')
  assert.equal((await snapshot()).phase, 'project')
  assert.equal((await snapshot()).stage, 0)
  assert.equal((await snapshot()).card, 1)
  console.log('checkout persisted, brief still available')
})
