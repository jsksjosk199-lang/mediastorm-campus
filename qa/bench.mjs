// Real controls on the offline file or a public Pages deployment.
import { Session, fileUrl, opts } from './session.mjs'
import assert from 'node:assert/strict'
const url = process.env.GAME_URL || fileUrl('dist/影视飓风·开机日.html')
const s = new Session({ url, manual: false, prefix: process.env.PREFIX || 'kit', device: opts() })
await s.execute(async (t) => {
  const p = t.page,
    wait = (ms) => p.waitForTimeout(ms)
  const click = (act) =>
    p
      .locator('[data-act="' + act + '"]:visible')
      .first()
      .click()
  const dims = () =>
    p.evaluate(() => {
      const elems = ['#useLens', '#detacher', '#glassPreview', '.rigTitle .tool', '#rigField']
      const w = innerWidth,
        h = innerHeight
      return elems.map((e) => {
        const b = document.querySelector(e).getBoundingClientRect()
        return [
          e,
          b.width > 10 &&
            b.height > 9 &&
            b.top >= -1 &&
            b.left >= -1 &&
            b.right <= w + 1 &&
            b.bottom <= h + 1,
        ]
      })
    })
  await p.keyboard.press('g')
  await p.locator('#rigField').waitFor()
  await wait(710)
  assert.equal(await p.locator('#mm').textContent(), '28')
  await t.shot('first')
  const box = await p.locator('#rigField').boundingBox()
  await p.mouse.move(box.x + 0.6 * box.width, box.y + box.height * 0.45)
  await p.mouse.down()
  await p.mouse.move(box.x + 0.28 * box.width, box.y + box.height * 0.526, { steps: 7 })
  await p.mouse.up()
  await p.mouse.wheel(0, -85)
  await wait(430)
  await t.shot('rotate')
  await click('rigView:home')
  const checks = new Set()
  for (let n of [14, 18, 24, 28, 35, 50, 70, 85, 105, 135]) {
    await click('tryLens:' + n)
    assert.equal(+(await p.locator('#mm').textContent()), n)
    const c = await p.evaluate(
      () => document.querySelector('#glassPreview').toDataURL('image/jpeg', 0.62).length,
    )
    assert.ok(c > 2800)
    checks.add(c)
  }
  assert.ok(checks.size >= 8)
  await p.keyboard.press('ArrowLeft')
  assert.equal(await p.locator('#mm').textContent(), '105')
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('v')
  await wait(565)
  assert.equal(await p.locator('#detacher').getAttribute('aria-pressed'), 'true')
  await t.shot('mount')
  for (let [width, height] of [
    [1280, 720],
    [1920, 1080],
    [1440, 900],
    [390, 844],
    [375, 667],
    [360, 800],
    [320, 568],
    [844, 390],
    [667, 375],
    [1024, 768],
    [768, 1024],
  ]) {
    await p.setViewportSize({ width, height })
    await wait(208)
    const failures = (await dims()).filter((a) => !a[1]).map((a) => a[0])
    console.log(width, height, failures.length ? failures : 'OK')
    if (width === 390 || width === 844 || failures.length) await t.shot('size' + width)
  }
  await p.setViewportSize({ width: 1280, height: 720 })
  await wait(290)
  await click('rigView:detach')
  await click('rigView:rear')
  await wait(508)
  await t.shot('monitor')
  await click('tryLens:35')
  await p.keyboard.press('f')
  await p.locator('#shutter').waitFor()
  assert.match(await p.locator('#lensText').textContent(), /35/)
  await p.keyboard.press('Space')
  await wait(655)
  await p.keyboard.press('Escape')
  await p.keyboard.press('p')
  await p.locator('.galleryGrid .thumbnail').first().waitFor()
  assert.match(await p.locator('.galleryGrid .thumbnail').first().innerText(), /35/)
  console.log('Checked 10 previews, shutter and album')
  console.log('Errors', JSON.stringify(t.errors), 'Warnings', JSON.stringify(t.warnings.slice(0, 3)))
})
