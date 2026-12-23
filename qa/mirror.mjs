import { Session } from './session.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const t = new Session({ prefix: process.env.PREFIX || 'mirror' })
await t.execute(async () => {
  for (const id of [6, 10, 11, 13, 12]) {
    const outcome = await t.eval((id) => {
      game.stop(id)
      game.frame(0.062)
      game.draw(0)
      const { view } = debugGame.stops[id],
        p = game.camera.position
      return {
        id,
        valid: !!debugGame.stops[id].sky || game.space.canStand(p.x, p.z, view.y || 0, 0.297, 0.21),
        shot: game.el.toDataURL('image/jpeg', 0.954).split(',')[1],
      }
    }, id)
    console.log('Stop', id, outcome.valid)
    fs.writeFileSync('visuals/' + t.prefix + '-' + id + '.jpg', Buffer.from(outcome.shot, 'base64'))
  }
  await t.tap('stopEnter')
  await t.tick(0.34)
  await t.shot('play')
  assert.equal(await t.eval(() => game.nearPin()?.action), 'mirror')
  const checks = []
  for (let role of [0, 1, 2, 3, 4, 5]) {
    await t.hit(String(role + 1))
    await t.hit('e')
    await t.tick(0.25)
    assert.equal(await t.eval(() => game.mode), 'photo')
    assert.equal(await t.eval(() => game.state.role), role)
    if ([0, 2, 5].includes(role)) await t.shot('role' + role)
    await t.hit('Space')
    const len = await t.eval(() => game.p.album[0].thumb.length)
    assert.ok(len > 5000)
    checks.push(len)
    await t.hit('Escape')
  }
  console.log('Mirror thumbnails', checks)
  assert.ok(new Set(checks).size >= 4)
  console.log('WebGL', JSON.stringify({ warnings: t.warnings.slice(0, 3), errors: t.errors.slice(0, 3) }))
})
