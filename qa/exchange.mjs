import { Session, base, opts } from './session.mjs'
import { strict as assert } from 'node:assert'
const s = new Session({ url: base + '?manual#duo', device: opts(), prefix: process.env.PREFIX || 'duet' })
await s.execute(async (t) => {
  const check = async function (label) {
    const layout = await t.eval(() => {
      const overlay = document.getElementById('overlay')
      const bounds = overlay.getBoundingClientRect()
      const safe = []
      for (const b of overlay.querySelectorAll('button')) {
        const r = b.getBoundingClientRect()
        if (!r.width || !r.height || b.disabled) continue
        if (
          r.left < -0.5 ||
          r.right > innerWidth + 0.5 ||
          r.top < -0.5 ||
          r.bottom >
            Math.min(bounds.bottom, innerHeight - (matchMedia('(pointer: coarse)').matches ? 56 : 0)) + 1
        )
          safe.push([b.dataset.act, r.toJSON()])
        if (!b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)))
          safe.push(b.dataset.act)
      }
      return safe
    })
    await t.shot(label, 110)
    assert.deepEqual(layout, [], label)
  }
  const act = async (key) => {
    if (!process.env.MOBILE) {
      await t.page
        .locator('[data-act="' + key + '"]:visible')
        .first()
        .click({ timeout: 12000 })
      return t.tick()
    }
    await t.page
      .locator('[data-act="' + key + '"]:visible')
      .first()
      .tap({ timeout: 12000 })
    await t.tick()
  }
  const save = async (action, expected) => {
    const d = t.page.waitForEvent('download', { timeout: 18000 })
    await act(action)
    const dl = await d
    assert.match(dl.suggestedFilename(), expected)
    assert.equal(await dl.failure(), null)
    await dl.saveAs('visuals/' + s.prefix + '-' + dl.suggestedFilename())
  }
  await check('group')
  await act('callSnap')
  await act('callNext')
  assert.equal(await t.eval(() => game.exchange.i), 1)
  await check('siwei')
  await act('callLens')
  await check('cloth')
  await act('callLens')
  await check('half')
  await act('callSnap')
  await act('callNext')
  await check('tim')
  await act('callLens')
  await check('camera')
  await act('callLens')
  await act('callLens')
  await act('callSnap')
  await t.page.waitForSelector('.proofPaper')
  await check('proof')
  await save('callSave:3', /三联照\.jpg$/)
  await act('fourth')
  await check('fourth')
  await save('saveFourth', /同人插画\.webp$/)
  await act('visitFourth')
  assert.deepEqual(await t.eval(() => [game.mode, game.state.mode, game.state.x, game.state.z]), [
    'play',
    1,
    -21.23,
    6.85,
  ])
  await t.hit('9')
  assert.equal(await t.eval(() => game.proofs.filter(Boolean).length), 3)
  for (const [width, height] of [
    [568, 320],
    [320, 593],
    [846, 390],
  ]) {
    await t.page.setViewportSize({ width, height })
    await t.page.waitForFunction(() => Math.abs(game.camera.aspect - innerWidth / innerHeight) < 1e-5)
    await t.tick()
    await t.tick()
    await check('photo' + width)
    await act('duo:2')
    await check('tim' + width)
    await act('callReview')
    await t.page.waitForSelector('.proofPaper')
    await check('print' + width)
    await act('fourth')
    await check('bonus' + width)
    await t.hit('Escape')
    await t.page.waitForSelector('.proofReview:not(.fourthPlate) .proofPaper')
    await act('duo:2')
    await act('duo:0')
  }
  await act('duo:1')
  await act('walkFromCall')
  assert.equal(await t.eval(() => game.nearPin().camera), 1)
  await t.hit('e')
  assert.equal(await t.eval(() => game.exchange.i), 1)
  await act('duo:2')
  await act('walkFromCall')
  assert.equal(await t.eval(() => game.nearPin().camera), 2)
  await t.hit('e')
  assert.equal(await t.eval(() => game.exchange.i), 2)
  await t.hit('Escape')
  await t.hit('9')
  await t.page.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.tick()
  await t.page.waitForFunction(() => window.game.proofs.filter(Boolean).length === 3)
  await act('callReview')
  await t.page.waitForSelector('.proofPaper')
  console.log(
    'Three original stills, the fourth card, one uninterrupted local copy, both lobby pins and reopen',
  )
})
