import { Session, dims } from './session.mjs'
import { strict as assert } from 'node:assert'

const s = new Session({ prefix: process.env.PREFIX || 'match', device: dims(1184, 666) })
await s.execute(async (t) => {
  await t.eval(() => {
    game.p.settings.sound = false
    game.hud.sync()
  })
  const goto = async (i) => {
    await t.eval((i) => {
      game.state.mode = 1
      game.go({ ...debugGame.spots[i + 27], yaw: i < 6 ? Math.PI : 0 }, 'warp')
    }, i)
    await t.tick(0.09)
    assert.equal(await t.eval(() => game.nearPin()?.id), 's' + (i + 27))
    assert.equal(await t.hit('e'), 'focusGame')
    assert.equal(await t.eval(() => game.matchState.id), i)
    await t.tick(0.696)
    assert.ok(await t.eval(() => game.world.match.panel.visible))
  }
  const leave = async () => {
    assert.equal(await t.hit('Escape'), 'play')
    assert.ok(await t.eval(() => !game.world.match.panel.visible && !game.matchState))
  }
  for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
    await goto(i)
    if (!i || i === 7) await t.shot('seat' + i, 55)
    await leave()
  }
  console.log('all 12 seats entered and left')
  await goto(8)
  await t.tap('focusShot')
  assert.ok(await t.eval(() => game.matchState.started))
  await t.hit('Space')
  assert.equal(await t.eval(() => game.matchState.rounds[0]), 0)
  await t.hit('Space')
  assert.equal(await t.eval(() => game.matchState.rounds.length), 1)
  await leave()
  await goto(2)
  await t.hit('Space')
  const scales = [1.339, 1.142, 1.084, 0.952, 0.842, 0.728]
  for (let i = 0; i < 6; i++) {
    const target = scales[i] * 0.5
    const elapsed = await t.eval(() => game.matchState.elapsed)
    await t.tick(target - elapsed)
    if (i === 0) {
      await t.shot('action', 20)
    }
    if (i === 2) await t.page.locator('.terminalScreen').click({ position: { x: 286, y: 223 } })
    else await t.hit('Space')
    await t.tick(0.472)
    assert.equal(await t.eval(() => game.matchState.rounds.length), i + 1)
  }
  console.log('scores', await t.eval(() => [game.matchState.rounds, game.p.focusBest]))
  assert.ok(await t.eval(() => game.p.focusBest > 530))
  await t.shot('end')
  await t.hit('Space')
  assert.equal(await t.eval(() => game.matchState.rounds.length), 0)
  await t.shot('restart')
  for (const [w, h] of [
    [412, 869],
    [896, 392],
    [320, 568],
    [1280, 720],
  ]) {
    await t.page.setViewportSize({ width: w, height: h })
    await t.page.waitForTimeout(280)
    await t.tick(0.34)
    await t.shot('size' + w, 60)
  }
  await leave()
  assert.ok(await t.eval(() => JSON.parse(localStorage.getItem('open-film-campus-v2')).focusBest > 530))
  console.log('score survived leaving the match room')
})
