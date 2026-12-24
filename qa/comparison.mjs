import { testGlass } from './reference-glass.mjs'
import { Session, base, opts } from './session.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const dev = opts()
const s = new Session({
  prefix: process.env.PREFIX || 'matchwalk',
  url: base + '?manual#compare',
  device: dev,
})
await s.execute(async (t) => {
  await t.eval((q) => game.setQuality(q), Number(process.env.Q || 2))
  const modes = async () =>
    t.eval(() => [
      game.mode,
      game.stopNo,
      game.population.root.visible,
      game.world.screeningFurniture.every((piece) => piece.visible),
      !!game.camera.view?.enabled,
    ])
  for (const mark of [2, 7, 9]) {
    await t.tick(0.028)
    assert.deepEqual(await modes(), ['stops', mark, false, mark !== 2, true])
    const result = await t.eval(() => {
      const g = game
      g.draw(0)
      const rects = Array.from(
        document.querySelectorAll('.stopHead button,.stopHead .kicker,.station footer button'),
        (b) => b.getBoundingClientRect(),
      )
      const errors = []
      rects.forEach((v, i) => {
        if (v.left < -0.2 || v.right > innerWidth + 0.2 || v.top < 0 || v.bottom > innerHeight + 0.2)
          errors.push('clip' + i)
        for (let j = 0; j < i; j++) {
          const u = rects[j]
          if (
            Math.min(v.right, u.right) > Math.max(v.left, u.left) + 1 &&
            Math.min(v.bottom, u.bottom) > Math.max(v.top, u.top) + 1
          )
            errors.push('overlap ' + i + ' ' + j)
        }
      })
      const { x, y = 0, z } = debugGame.stops[g.stopNo].view
      const valid = g.space.canStand(x, z, y)
      const src = document.querySelector('.station footer a')?.href
      return { errors, valid, src, frame: g.el.toDataURL('image/jpeg', 0.971).split(',')[1] }
    })
    console.log(mark, result.valid, result.src, result.errors)
    writeFileSync(
      'visuals/' + t.prefix + '-' + String(mark).padStart(2, '0') + '.jpg',
      Buffer.from(result.frame, 'base64'),
    )
    await t.shot('hud' + mark, 50)
    assert.deepEqual(result.errors, [])
    assert.equal(result.valid, true)
    assert.match(result.src, /bilibili\.com\/video\/BV/)
    await t.tap('compareMode')
    assert.deepEqual(await modes(), ['stops', mark, true, true, true])
    await t.tap('compareMode')
    await t.tap('stopNext')
  }
  await t.tick()
  await testGlass(t)
  assert.equal(await t.tap('atMark'), 'photo')
  await t.tick()
  assert.deepEqual(await modes(), ['photo', 2, false, false, true])
  assert.equal(await t.hit('f'), 'play')
  await t.tick()
  assert.deepEqual(await modes(), ['play', 2, true, true, false])
  await t.eval(() => game.stop(9, true))
  assert.equal(await t.tap('stopEnter'), 'play')
  await t.tick()
  assert.deepEqual(await modes(), ['play', 9, true, true, false])
  assert.ok(await t.eval(() => debugGame.dist(game.state, debugGame.stops[9].view) < 0.05))
  assert.deepEqual(
    t.errors.concat(t.warnings.filter((x) => /WebGL|NaN|undefined|program error/i.test(x))),
    [],
  )
})
