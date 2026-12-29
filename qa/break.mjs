// A live opening, alternating the trick ball and a normal break. Neither
// preview is allowed to put points or a scratch on the player's record.
import assert from 'node:assert/strict'
import { Session, base, opts } from './session.mjs'
const device = opts()
const s = new Session({ device, url: base + '?manual#spot-27' })
await s.execute(async (t) => {
  const tap = async (key, action) => {
    if (!device.hasTouch && key) return t.hit(key)
    if (!device.hasTouch) return t.tap(action)
    await t.page
      .locator(action === '#interact' ? action : '[data-act="' + action + '"]:visible')
      .first()
      .tap()
    await t.tick()
    return t.eval(() => game.mode)
  }
  const data = () =>
    t.eval(() => {
      const p = game.breakShot,
        table = p.game
      return [
        game.mode,
        p.trick,
        table.hits,
        table.scratches,
        !!p.running,
        game.p.poolBest,
        table.balls.length,
      ]
    })
  const position = () =>
    t.eval(() => {
      const b = game.breakShot.yellow
      const p = game.world.billiards.stage.localToWorld(debugGame.V(b.x, b.h, b.z)).project(game.camera)
      const y = 0.5 * (1 - p.y) * innerHeight
      return {
        x: (p.x + 1) * 0.5,
        y: y / innerHeight,
        clear: y < document.querySelector('.station footer').getBoundingClientRect().top - 4,
      }
    })
  const onScreen = async () => {
    const v = await position()
    console.log('Ball in frame', v)
    assert(v.x > 0.012 && v.x < 0.988 && v.y > 0.135 && v.y < 0.845 && v.clear)
  }
  const fit = () =>
    t.eval(() => {
      const bad = []
      for (const a of document.querySelectorAll('.station button')) {
        if (a.offsetWidth === 0 || a.classList.contains('seeFrame')) continue
        const r = a.getBoundingClientRect(),
          x = r.x + r.width * 0.5,
          y = r.y + r.height * 0.5
        if (
          !a.contains(document.elementFromPoint(x, y)) ||
          r.left < -0.65 ||
          r.right > innerWidth + 0.65 ||
          r.top < -0.65 ||
          r.bottom > innerHeight + 0.65
        )
          bad.push([a.dataset.act, r.x, r.y, r.width, r.height])
      }
      return bad
    })
  const best = await t.eval(() => game.p.poolBest)
  const ready = ['stops', true, 0, 0, true, best, 1]
  assert.deepEqual(await data(), ready)
  await t.eval(() => {
    window.runners = game.breakShot.players
    window.savedBilliards = game.world.billiards
  })
  await t.tick(1.312)
  assert.deepEqual(await data(), ready)
  assert.deepEqual(await fit(), [])
  await onScreen()
  await t.shot('setup')
  await t.tick(0.13)
  assert.deepEqual(await data(), ['stops', true, 1, 0, true, best, 1])
  await t.tick(0.99)
  assert.deepEqual(await data(), ['stops', true, 1, 1, true, best, 1])
  await onScreen()
  await t.shot('jump')
  if (device.hasTouch) {
    await t.tick(0.574)
    await t.shot('floor')
    await onScreen()
    await t.tick(2.302)
  } else await t.tick(2.876)
  await t.shot('guest')
  await t.tick(1.441)
  assert.deepEqual(await data(), ['stops', true, 1, 1, false, best, 1])
  assert.equal(await tap('KeyV', 'rerack'), 'stops')
  assert.deepEqual(await data(), ['stops', false, 0, 0, true, best, 16])
  await t.tick(2.193)
  assert.equal(await t.eval(() => game.breakShot.game.hits), 1)
  await t.shot('break')
  assert.equal(await tap('KeyV', 'rerack'), 'stops')
  assert.deepEqual(await data(), ready)
  if (device.hasTouch) {
    for (const [width, height] of [
      [320, 568],
      [350, 610],
      [360, 640],
      [667, 375],
      [844, 390],
      [390, 844],
    ]) {
      await t.page.setViewportSize({ width, height })
      await t.page.waitForTimeout(220)
      await t.tick(0.045)
      assert.deepEqual(await fit(), [], width + ' controls')
      await t.shot('width' + width)
      if (width <= 390) {
        // Use a fresh preview so the footers at different widths can
        // never mask the first bounce or the face of the onlooker.
        await t.eval(() => game.stop(26))
        await t.tick(3.18)
        await t.shot('bounce' + width)
        await onScreen()
        await t.eval(() => game.stop(26))
        await t.tick(0.045)
      }
    }
  }
  const cam = () =>
    t.eval(() => [
      ...game.camera.position.toArray(),
      game.camera.rotation.y,
      game.camera.rotation.x,
      game.camera.fov,
    ])
  const before = await cam()
  assert.equal(await tap(null, 'atMark'), 'photo')
  const after = await cam()
  console.log('Marked view', before, after)
  before.forEach((v, i) => assert(Math.abs(v - after[i]) < (i === 5 ? 1.75 : 0.012), 'mark ' + i))
  await t.shot('mark')
  await t.eval(() => game.stop(26))
  await t.tick(0.05)
  await t.fire('stopNext')
  assert(await t.eval(() => !game.breakShot && runners.every((p) => !p.actor.mesh.userData.court)))
  await t.eval(() => {
    game.p.settings.reduce = true
  })
  await t.fire('stopPrev')
  await t.tick(4.51)
  assert.deepEqual(await data(), ['stops', true, 0, 0, false, best, 1])
  assert.equal(await t.page.locator('[data-act="rerack"]').count(), 0)
  await t.eval(() => {
    game.p.settings.reduce = false
  })
  await t.fire('stopNext')
  await t.fire('stopPrev')
  await t.tick(1.716)
  assert.equal(await tap(null, 'stopEnter'), 'play')
  assert(await t.eval(() => !game.breakShot && runners.every((p) => !p.actor.mesh.userData.court)))
  await t.shot('walk')
  assert.equal(await t.eval(() => game.nearPin()?.action), 'pool')
  assert.equal(await tap('KeyE', '#interact'), 'pool')
  const newGame = await t.eval(() => [
    game.world.billiards === savedBilliards,
    game.pool.hits,
    game.pool.scratches,
    game.pool.score,
    game.p.poolBest,
  ])
  assert.deepEqual(newGame, [true, 0, 0, 0, best])
  await t.shot('free')
  console.log('Billiards preview OK:', device.hasTouch ? 'touch' : 'keys', 'fresh start', newGame)
})
