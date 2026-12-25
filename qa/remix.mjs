import { Session, dims, base } from './session.mjs'
import { strict as assert } from 'node:assert'
import { encodeCut, sampleCut } from '../game/ep-link.js'
const t = new Session({ prefix: 'remix', url: base + '?manual#match', device: dims(1040, 717) })
await t.execute(async (t) => {
  const { page } = t
  const save = () => t.eval(() => JSON.stringify(game.p.episode ?? null))
  const local = await save()
  const initial = await t.eval(() => [game.state.role, game.unit.walk.x, game.unit.walk.z])
  assert.equal(await t.eval(() => game.mode), 'epEdit')
  assert.equal(await t.eval(() => game.unit.guest !== null), true)
  await t.hit('b')
  assert.equal(await t.eval(() => game.unit.draft.join), 2)
  await t.hit('a')
  assert.equal(await t.eval(() => game.unit.draft.join), 0)
  await t.tap('cam:join:2')
  await t.tap('cam:grade:3')
  await t.tap('cam:bars')
  assert.equal(await t.hit('e'), 'epShow')
  await t.tick(20.5)
  for (let i = 0; i < 4; i++) {
    await t.tap('cam:ask')
    const visible = await t.eval(() => {
      const u = game.unit,
        actor = u.house.actors[u.house.speaker].actor
      const offset = actor.group.position.clone().setY(1.22).project(game.camera)
      return actor.group.visible && Math.abs(offset.x) < 0.19 && Math.abs(offset.y) < 0.49
    })
    assert.ok(visible)
  }
  await t.hit('d')
  const link = await page.locator('.cutCopy input').inputValue()
  assert.ok(link.startsWith('https://jsksjosk199-lang.github.io/mediastorm-campus/#reel-'))
  const { hash } = new URL(link)
  assert.notEqual(hash, encodeCut(sampleCut()))
  assert.equal(await save(), local)
  await t.hit('Escape')
  await t.hit('Escape')
  assert.deepEqual(await t.eval(() => [game.state.role, game.state.x, game.state.z]), initial)
  assert.equal(await t.hit('i'), 'meeting')
  await t.hit('e')
  const before = await save()
  assert.notEqual(before, 'null')
  await t.eval(() => game.keep())
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(base + '?manual&visit=screen' + hash, { waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.tick()
  assert.equal(await t.eval(() => game.mode), 'epShow')
  assert.equal(await save(), before)
  assert.deepEqual(
    await t.eval(() => {
      const d = game.unit.draft
      return [d.join, d.grade, d.bars]
    }),
    [2, 3, true],
  )
  await t.tap('cam:edit')
  assert.equal(await t.eval(() => game.mode), 'epEdit')
  await t.tap('cam:join:0')
  await t.tap('cam:lock')
  await t.tick(18)
  await t.hit('Escape')
  assert.equal(await save(), before)
  await t.hit('i')
  assert.equal(await t.eval(() => game.mode), 'episode')
  console.log('Verified sample and guest remixes, save isolation, link length', link.length)
})
