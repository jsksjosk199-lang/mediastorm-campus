// Exercise normal game controls in an isolated production build. Inspect the
// address bar before the game's copy button can affect the URL.
import { strict as a } from 'node:assert'
import { start } from './browser.mjs'
import { readWalk } from '../game/walk-link.js'
import fs from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'

const phone = !!process.env.MOBILE
const initial = '#space-lounge-f00_-18578_-390_39065_15708_1580'
const incoming = '#space-lounge-f00_-18578_-390_39065_47124_1580'
const root = 'https://jsksjosk199-lang.github.io/mediastorm-campus/play/'
const html = 'docs/index.html',
  url = pathToFileURL(resolve(html)).href + initial
const prefix = 'visuals/' + (process.env.PREFIX || 'room-direction') + (phone ? '-hand' : '-desk')
const r = {
  phone,
  build: createHash('sha256').update(fs.readFileSync(html)).digest('hex'),
  angles: [],
  errors: [],
  ok: false,
}
fs.mkdirSync('visuals', { recursive: true })
const { browser, page } = await start({
  viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 720 },
  hasTouch: phone,
  isMobile: phone,
  deviceScaleFactor: 1,
})
const press = async (act) => {
  const button = page.locator('[data-act="' + act + '"]:visible').first()
  await (phone ? button.tap() : button.click())
}
const hud = async () => {
  await page.locator('body[data-ok="1"]').waitFor({ state: 'attached', timeout: 185000 })
  await page.locator('#boot').waitFor({ state: 'detached', timeout: 65000 })
  await page.locator('[data-act="walkShare"]:visible').waitFor()
  a.equal(await page.locator('[data-act=walkContact]').count(), 0)
  a.equal(await page.evaluate(() => typeof window.debugGame), 'undefined')
}
async function turn() {
  if (phone) {
    const t = await page.context().newCDPSession(page)
    const send = (type, x = 0, y = 0) =>
      t.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 4 }],
      })
    await send('touchStart', 64, 377)
    for (let i = 1; i <= 11; i++) await send('touchMove', 64 + 23 * i, 377 - 2 * i)
    await send('touchEnd')
    await t.detach()
  } else {
    await page.mouse.move(411, 303)
    await page.mouse.down()
    await page.mouse.move(832, 274, { steps: 11 })
    await page.mouse.up()
  }
}
const shot = async (name) =>
  page.screenshot({ path: prefix + '-' + name + '.jpg', type: 'jpeg', quality: 97 })
const hash = () => new URL(page.url()).hash
const historySize = () => page.evaluate(() => history.length)
async function compare(label) {
  await page.waitForTimeout(440)
  const bar = hash(),
    n = await page.evaluate(() => window.staged.length)
  await shot(label)
  await press('walkShare')
  await page.waitForFunction((n) => window.staged.length === n + 1, n)
  const button = await page.evaluate(() => window.staged.at(-1))
  a.ok(button.startsWith(root))
  const cut = new URL(button).hash,
    pose = readWalk(cut)
  a.ok(pose && pose.room.id === 'lounge' && !pose.cast && pose.mode === 1)
  r.angles.push({ label, bar, button, hash: cut })
  console.log(label, bar, cut, 'equal', bar === cut)
  a.equal(hash(), cut)
  a.equal(bar, cut, 'address before copy must already match')
  return cut
}
try {
  await page.addInitScript(() => {
    window.staged = []
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (x) => window.staged.push(x) },
    })
  })
  page.on('pageerror', (e) => r.errors.push(e.message))
  await page.context().setOffline(true)
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 183000 })
  await hud()
  const size = await historySize()
  a.equal(hash(), initial)
  await turn()
  const first = await compare('right')
  a.notEqual(first, initial)
  const body = readWalk(first).pose,
    original = readWalk(initial).pose
  for (let k of ['x', 'y', 'z']) a.equal(body[k], original[k])
  a.ok(Math.cos(body.yaw) > 0.88, 'expected the bar')
  a.equal(await historySize(), size)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await hud()
  a.equal(await compare('reopened'), first)
  // A newer fragment may arrive between the last movement and idle save.
  await page.keyboard.down('KeyA')
  await page.waitForTimeout(285)
  await page.keyboard.up('KeyA')
  const moved = await compare('walk')
  a.notEqual(moved, first)
  a.equal(await historySize(), size)
  await page.keyboard.down('KeyD')
  await page.waitForTimeout(260)
  await page.evaluate((s) => {
    location.hash = s
  }, incoming)
  await page.keyboard.up('KeyD')
  await page.waitForTimeout(750)
  a.equal(await compare('newer'), incoming)
  await press('walkLens')
  await press('finderSlot:b')
  a.equal(readWalk(hash()).finder.active, 'b')
  await press('finderBack')
  a.equal(hash(), incoming)
  await press('walkBack')
  await page.waitForTimeout(500)
  a.equal(hash(), '')
  a.equal(await page.locator('.walkShow').count(), 0)
  a.deepEqual(r.errors, [])
  r.ok = true
  console.log('Turn, refresh, movement, new share and exit passed', phone)
} catch (err) {
  r.reason = String(err).slice(0, 265)
  await shot('failed').catch(() => {})
  throw err
} finally {
  fs.writeFileSync(prefix + '-angles.json', JSON.stringify(r, null, 2))
  await browser.close()
}
