import { Session } from './session.mjs'
import assert from 'node:assert/strict'
import { assisted } from '../game/billiards.js'

const t = new Session({ prefix: process.env.PREFIX || 'poolQA' })
await t.execute(async (s) => {
  await s.fire('location:11')
  await s.fire('mapGo')
  await s.fire('near:s41')
  await s.tick(2.313)
  assert.equal(await s.eval(() => game.mode), 'pool')
  for (const [width, height] of [
    [1366, 768],
    [390, 844],
    [844, 390],
    [320, 568],
    [568, 320],
    [667, 375],
    [768, 1024],
    [1024, 768],
    [1512, 982],
  ]) {
    await s.page.setViewportSize({ width, height })
    await s.page.waitForTimeout(150)
    await s.fire((await s.eval(() => game.pool.full)) ? 'poolSwitch' : 'poolReset')
    await s.tick(0.1)
    const initial = await s.eval(() => {
      const g = game,
        d = g.world.billiards.stage
      if (!d.visible || !d.children.some((o) => o.visible && o.isInstancedMesh && o.count === 4))
        throw Error('No ball render')
      const from = d.position.clone()
      const limits = [
        document.getElementById('poolHeader').getBoundingClientRect().bottom,
        document.getElementById('poolBottom').getBoundingClientRect().top,
      ]
      const blocked = []
      for (const x of [-1.452, 1.452])
        for (const z of [-0.767, 0.767]) {
          d.localToWorld(from.set(x, 0, z))
          const p = g.project(from.x, from.y, from.z)
          if (p.x < 0 || p.x > innerWidth || p.y < limits[0] || p.y > limits[1]) blocked.push([p.x, p.y])
        }
      for (const el of document.querySelectorAll('#overlay button,#poolPower')) {
        const r = el.getBoundingClientRect()
        if (
          !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) ||
          r.x < 0 ||
          r.right > innerWidth
        )
          blocked.push(el.dataset.act || el.id)
      }
      return blocked
    })
    if (width !== 1512) await s.shot('challenge' + width, 40)
    assert.deepEqual(initial, [], width + ' to ' + height)
    await s.hit('ArrowUp')
    await s.hit('ArrowDown')
    assert.equal(await s.eval(() => game.pool.force), 0.49)
    await s.hit('Space')
    await s.tick(2.94)
    assert.equal(await s.eval(() => game.pool.score), 1)
    for (const j of [2, 3]) {
      const next = await s.eval(() => {
        const s = game.pool
        return { balls: s.balls.map(({ id, x, z, sunk }) => ({ id, x, z, sunk })) }
      })
      const guess = assisted(next, -1.81, Math.PI)
      assert(guess.lit)
      const target = await s.eval((angle) => {
        const G = game,
          a = G.pool.balls[0],
          d = G.world.billiards.stage
        const v = d.position.clone()
        d.localToWorld(v.set(a.x + 0.818 * Math.cos(angle), 0, a.z + 0.818 * Math.sin(angle)))
        return G.project(v.x, v.y, v.z)
      }, guess.angle)
      await s.page.mouse.move(target.x + 4, target.y + 4)
      await s.page.mouse.down()
      await s.page.mouse.move(target.x, target.y, { steps: 4 })
      await s.page.mouse.up()
      await s.tick(0.078)
      assert.equal(await s.eval(() => game.pool.locked), true)
      await s.tap('poolFire')
      await s.tick(5.41)
      assert.equal(await s.eval(() => game.pool.score), j, 'Pointer aim ' + width + ' pot ' + j)
    }
    assert(await s.eval(() => game.pool.finished && game.p.poolBest === 3))
    await s.tap('poolFire')
    assert(await s.eval(() => !game.pool.finished && game.pool.score === 0))
    await s.tap('poolSwitch')
    assert(await s.eval(() => game.pool.full && game.pool.balls.length === 16))
    if ([1366, 390, 844].includes(width)) {
      await s.shot('full' + width, 40)
      await s.tap('poolFire')
      await s.tick(0.978)
      await s.shot('break' + width, 40)
      await s.tick(7)
      assert(await s.eval(() => !game.pool.rolling))
    }
    console.log(width, height, '3 pots • 3 shots')
  }
  await s.hit('Escape')
  assert.equal(await s.eval(() => game.mode), 'play')
  await s.page.reload({ waitUntil: 'domcontentloaded' })
  await s.ready()
  assert.equal(await s.eval(() => game.p.poolBest), 3)
  console.log('Best score restored')
})
