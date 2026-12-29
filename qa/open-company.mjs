import { start } from './browser.mjs'
import { opts } from './session.mjs'
import { strict as assert } from 'node:assert'
import { readFileSync, mkdirSync } from 'node:fs'
import http from 'node:http'

let resolveList = []
const root = 'docs/play/'
const index = readFileSync(root + 'index.html')
let delayed = true
const app = http.createServer((req, res) => {
  const name = new URL(req.url, 'http://localhost').pathname
  if (name === '/play/' || name === '/play/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(index)
    return
  }
  if (/^\/play\/[0-9a-f]{64}\.bin$/.test(name)) {
    const answer = () => {
      const data = readFileSync(root + name.slice(6))
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': data.length })
      res.end(data)
    }
    if (delayed) resolveList.push(answer)
    else answer()
    return
  }
  res.writeHead(404)
  res.end()
})
const target = process.env.DEPLOY_URL
if (!target) await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve))
const url = target || 'http://127.0.0.1:' + app.address().port + '/play/'
const prefix = process.env.PREFIX || 'opening'
mkdirSync('visuals', { recursive: true })
const { browser, page } = await start(opts())
page.setDefaultTimeout(25000)
const shot = async (name) =>
  page.screenshot({ path: 'visuals/' + prefix + '-' + name + '.jpg', quality: 92, type: 'jpeg' })
const problems = []
page.on('pageerror', (e) => problems.push(e.message.slice(0, 177)))
try {
  const t = performance.now()
  await page.goto(url + '#company', { waitUntil: 'domcontentloaded', timeout: 100000 })
  const nav = page.locator('#openingRole')
  await nav.waitFor({ timeout: 55000 })
  const ready = Math.round(performance.now() - t)
  await nav.locator('button').last().click()
  assert(page.url().endsWith('#siwei-office'))
  await shot('terms')
  if (!target) {
    await nav.locator('button').last().click()
    assert(page.url().endsWith('#company'))
    await nav.locator('button').first().click()
    assert(page.url().endsWith('#tim-office'))
    assert((await page.locator('.netRepair a').getAttribute('href')).endsWith('#tim-office'))
    await shot('editorial')
    for (const [width, height] of [
      [320, 570],
      [568, 320],
      [1440, 854],
    ]) {
      await page.setViewportSize({ width, height })
      const bad = await nav.locator('button').evaluateAll((list) =>
        list.some((b) => {
          const r = b.getBoundingClientRect()
          return (
            r.left < 1 ||
            r.right > innerWidth ||
            r.top < 0 ||
            r.bottom > innerHeight - 2 ||
            !b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
          )
        }),
      )
      await shot('v' + width)
      assert(!bad, 'booking buttons hidden at ' + width)
    }
    await page.setViewportSize(opts().viewport)
    delayed = false
    for (const run of resolveList) run()
    resolveList = []
  }
  await page.waitForFunction(() => !!document.body.dataset.ok, null, { timeout: 320000 })
  await page.waitForSelector('#boot', { state: 'detached', timeout: 15000 })
  assert.equal(await page.getAttribute('body', 'data-ok'), '1')
  const who = await page.locator('#idcard').textContent()
  assert(who.includes(target ? '李四维' : 'Tim'))
  console.log('playable', JSON.stringify({ ready, ms: Math.round(performance.now() - t), who }))
  await shot('lead')
  const meet = page.locator('#interact')
  await meet.click()
  await page.locator('.coTicket').waitFor()
  await shot('ticket')
  const close = page.locator('.coTicket .coDismiss')
  await close.click()
  await page.locator('#idcard').click()
  await page
    .locator('[data-act="officeRole:' + (target ? '1' : '2') + '"]')
    .first()
    .click()
  const second = await page.locator('#idcard').textContent()
  assert(second.includes(target ? 'Tim' : '李四维'))
  await shot('switch')
  assert.equal(await page.evaluate(() => typeof window.debugGame), 'undefined')
  assert.deepEqual(problems, [])
  console.log('selected before loading, opened the task, switched identity', second)
} finally {
  delayed = false
  for (const send of resolveList) send()
  await browser.close()
  if (!target) app.close()
}
