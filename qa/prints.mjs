import assert from 'node:assert/strict'
import { Session } from './session.mjs'
const s = new Session({ prefix: process.env.PREFIX || 'prints' })
const wall = () => s.eval(() => game.p.wall)
const shoot = async (i) => {
  await s.fire('location:' + i)
  await s.fire('mapGo')
  await s.hit('f')
  await s.hit('Space')
  await s.hit('Escape')
  return await s.eval(() => game.p.album[0].id)
}
const show = async (n) => {
  await s.page.waitForTimeout(100)
  await s.tick(0.247)
  await s.shot(n, 80)
}
const controls = async (n) => {
  const outside = await s.eval(() => {
    const bad = []
    for (const b of document.querySelectorAll('#overlay button')) {
      const r = b.getBoundingClientRect(),
        hit = document.elementFromPoint(r.x + r.width * 0.5, r.y + r.height * 0.5)
      if (b.classList.contains('wallPick')) continue
      if (
        r.width < 1 ||
        r.x < -0.1 ||
        r.y < -0.1 ||
        r.bottom > innerHeight + 0.1 ||
        r.right > innerWidth + 0.1 ||
        !b.contains(hit)
      )
        bad.push(b.dataset.act)
    }
    return bad
  })
  assert.deepEqual(outside, [], n)
}
await s.execute(async (t) => {
  await t.eval(() => {
    const G = game
    G.go(
      G.pins.find((o) => o.action === 'prints'),
      'warp',
    )
  })
  assert.equal(await t.hit('e'), 'prints')
  await show('empty')
  await t.hit('Escape')
  const ids = []
  for (const k of [0, 2, 9]) ids.push(await shoot(k))
  const [a, b, c] = ids
  assert.equal(new Set(ids).size, 3)
  await t.hit('p')
  assert.equal(await t.tap('still:' + a), 'still')
  await show('pick')
  assert.equal(await t.tap('framePrint:' + a), 'prints')
  await t.tap('frameSet')
  await t.hit('ArrowRight')
  await t.tap('printSelect:' + b)
  await t.hit('e')
  await t.hit('ArrowRight')
  await t.tap('printSelect:' + c)
  await t.hit('e')
  assert.deepEqual(await wall(), ids)
  await show('hung')
  await t.tap('frameChoice:0')
  await t.tap('frameSet')
  assert.deepEqual(await wall(), [c, b, a])
  await t.hit('Escape')
  await t.page.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.tick(0.034)
  assert.deepEqual(await wall(), [c, b, a])
  await t.eval(() =>
    game.go(
      game.pins.find((o) => o.action === 'prints'),
      'warp',
    ),
  )
  assert.equal(await t.hit('e'), 'prints')
  await show('restored')
  await t.tap('frameChoice:1')
  await t.tap('frameClear')
  assert.deepEqual(await wall(), [c, null, a])
  await t.tap('printSelect:' + b)
  await t.tap('frameSet')
  assert.deepEqual(await wall(), [c, b, a])
  await t.hit('Escape')
  assert.equal(await t.hit('p'), 'album')
  assert.equal(await t.tap('still:' + b), 'still')
  assert.equal(await t.tap('eraseAsk:' + b), 'erase')
  await t.tap('erase:' + b)
  await t.page.waitForFunction(() => game.mode === 'album', null, { timeout: 15000 })
  assert.ok(await t.eval((id) => !game.gallery.find(id), b))
  assert.deepEqual(await wall(), [c, null, a])
  await t.fire('still:' + a)
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [568, 320],
    [844, 390],
    [768, 1024],
    [1024, 768],
  ]) {
    await t.page.setViewportSize({ width, height })
    await t.page.waitForTimeout(195)
    await t.tick(0.031)
    await show(width + '-pick')
    await controls(width + ' pick')
    assert.equal(await t.tap('framePrint:' + a), 'prints')
    await show(width + '-place')
    await controls(width + ' place')
    await t.tap('stills')
    await t.tap('still:' + a)
  }
  console.log('Print selection, hanging, swap, unmounting, deletion, reload and 6 screen sizes passed')
})
