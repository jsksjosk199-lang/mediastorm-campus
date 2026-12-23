import { start } from './browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const doc = fs.readFileSync('qa/play.html', 'utf8').split('<script>')[0] + '</body></html>'
const { browser, page } = await start()
try {
  await page.setContent(doc)
  await page.evaluate(() => document.getElementById('boot').style.setProperty('--progress', 0.647))
  for (const [width, height] of [
    [1024, 576],
    [1280, 720],
    [390, 840],
    [320, 584],
    [812, 375],
    [622, 291],
  ]) {
    await page.setViewportSize({ width, height })
    const clips = await page.evaluate(() => {
      const a = [...document.querySelectorAll('#boot *')].filter((e) => e.getClientRects().length)
      const b = a.filter((e) => {
        const r = e.getBoundingClientRect()
        return r.left < -0.1 || r.right > innerWidth + 0.1 || r.top < -0.1 || r.bottom > innerHeight + 0.1
      })
      return b.map((e) => e.tagName + ' ' + e.className)
    })
    assert.deepEqual(clips, [])
    await page.waitForTimeout(224)
    await page.screenshot({ path: 'visuals/loading-' + width + '.jpg', type: 'jpeg', quality: 96 })
    console.log(width, height)
  }
} finally {
  await page.close()
  await browser.close()
}
