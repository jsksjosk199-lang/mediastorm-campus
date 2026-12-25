// Real browser touch events against the development build. Deliberately
// exercise simultaneous throttle, steering, gesture cancellation and rotation.
import { strict as assert } from 'node:assert'
import { Session, dims, base } from './session.mjs'
const s = new Session({
  prefix: 'unit-touch',
  url: base + '?manual#drive',
  device: { ...dims(390, 844), hasTouch: true, isMobile: true, deviceScaleFactor: 1.3 },
})
await s.execute(async (t) => {
  const { page } = t
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const at = async (selector, id) => {
    const b = await page.locator(selector).first().boundingBox()
    assert.ok(b, 'Missing ' + selector)
    return { x: Math.round(b.x + 0.5 * b.width), y: Math.round(b.y + 0.5 * b.height), id }
  }
  const tap = async (cmd) => {
    await page
      .locator('[data-act="' + cmd + '"]:visible')
      .first()
      .tap({ timeout: 12000 })
    await t.tick(0.022)
  }
  async function resize(w, h) {
    await page.setViewportSize({ width: w, height: h })
    await page.waitForFunction(
      (size) =>
        innerWidth === size[0] &&
        innerHeight === size[1] &&
        Math.abs(game.camera.aspect - size[0] / size[1]) < 1e-5,
      [w, h],
    )
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    await t.tick(0.018)
  }
  const controls = () =>
    t.eval(() => {
      const items = [...document.querySelectorAll('#unitUI button')]
      const hits = []
      for (const btn of items) {
        const b = btn.getBoundingClientRect()
        if (!b.width || !b.height || getComputedStyle(btn).visibility === 'hidden') continue
        const x = b.x + b.width / 2,
          y = b.y + b.height / 2
        const other = document.elementFromPoint(x, y)
        if (!btn.contains(other))
          hits.push([btn.dataset.act || btn.dataset.held, other?.id, b.x, b.y, b.width, b.height])
      }
      return hits
    })
  assert.equal(await t.eval(() => game.mode), 'drive')
  assert.deepEqual(await controls(), [])
  const gas = await at('[data-held="accelerate"]', 1)
  const turn = await at('[data-held="right"]', 2)
  await touch('touchStart', [gas])
  await touch('touchStart', [gas, turn])
  await t.tick(0.339)
  const a = await t.eval(() => ({
    cruise: game.chassis.cruise,
    side: game.chassis.side,
    held: game.input.held.size,
    gas: game.chassis.throttle,
  }))
  assert.ok(!a.cruise && a.side > 2.36 && a.held === 2 && a.gas > 0.78, JSON.stringify(a))
  await touch('touchCancel', [])
  await t.tick(0.022)
  assert.equal(await t.eval(() => game.input.held.size), 0)
  await tap('unit:auto')
  assert.equal(await t.eval(() => game.chassis.cruise), true)
  await tap('unit:view')
  assert.equal(await t.eval(() => game.drive.chase.driver), true)
  assert.equal(await page.locator('.unitSpeed').isVisible(), true)
  await resize(844, 390)
  assert.equal(await page.locator('.unitSpeed').isVisible(), false)
  assert.deepEqual(await controls(), [])
  await tap('unit:map')
  assert.deepEqual(await controls(), [])
  await tap('unit:take1')
  await t.tick(0.47)
  await tap('unit:shot')
  assert.ok(await t.eval(() => game.drive.have[1]))
  await tap('unit:pause')
  assert.equal(await t.eval(() => game.drive.paused), true)
  await tap('unit:pause')
  for (const size of [
    [360, 740],
    [320, 568],
    [667, 375],
    [812, 375],
    [932, 430],
    [1024, 768],
    [1280, 800],
  ]) {
    await resize(...size)
    const miss = await controls()
    assert.deepEqual(miss, [], 'Overlapping controls at ' + size.join('×') + ' ' + JSON.stringify(miss))
  }
  await resize(390, 844)
  await tap('unit:quit')
  assert.equal(await t.eval(() => game.mode), 'play')
  await tap('drive')
  assert.ok(await t.eval(() => game.drive.have[1]))
  await tap('unit:quit')
  console.log('Camera car touch, two simultaneous fingers, cancellation, rotation, map and HUD passed')
})
