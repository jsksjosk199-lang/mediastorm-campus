// Simulate a suspended connection, select a viewpoint during transfer,
// then finish startup with unmodified public bytes and take a real photo.
import { start } from './browser.mjs'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import fs from 'node:fs'
import { readTruckView } from '../game/vehicle-view.js'

const preview = process.argv.includes('--preview')
const mobile = !!process.env.MOBILE
const bridge = process.argv.includes('--bridge')
const startFrame = '#space-slide-f00_-20627_4500_-4841_62732_-4814--ca17_35h255'
const lamp = [startFrame, startFrame.replace('--ca', '--cb')]
const root = 'docs/play/'
const shell = fs.readFileSync(root + 'index.html')
const source = fs.readFileSync('docs/index.html', 'utf8')
const theme = source.match(/<style>([\s\S]*?)<\/style>/)[1]
const parts = fs.readdirSync(root).filter((s) => /^[a-f0-9]{64}\.bin$/.test(s))
assert.ok(shell.byteLength < 308000)
assert.ok(!shell.includes(Buffer.from(theme)))
const truck = ['#spot-7', '#pickup-side', '#pickup-rear']
const hashes = bridge ? lamp : truck
for (let i = 0; i < 3; i++) assert.equal(readTruckView(truck[i]), i)
for (const s of ['#pickup', ' #spot-7', '#pickup-rear/', '?x=#spot-7', '#pickup-undefined'])
  assert.equal(readTruckView(s), -1)
let releasing = false
let sent = 0
const held = []
const listener = createServer((req, res) => {
  const link = new URL(req.url, 'http://127.0.0.1/')
  const part = link.pathname.split('/').at(-1)
  if (link.pathname === '/campus/play/') {
    res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-store' })
    return res.end(shell)
  }
  if (parts.includes(part) && link.pathname === '/campus/play/' + part) {
    const flush = () => {
      const body = fs.readFileSync(root + part)
      sent += body.length
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': body.length })
      res.end(body)
    }
    if (!releasing) held.push({ res, flush })
    else flush()
    return
  }
  if (link.pathname === '/favicon.ico') {
    res.writeHead(204)
    return res.end()
  }
  res.writeHead(404)
  res.end()
})
listener.listen(0, '127.0.0.1')
await once(listener, 'listening')
const origin = 'http://127.0.0.1:' + listener.address().port
const { browser, page } = await start(
  mobile
    ? { isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.33 }
    : { viewport: { width: 1440, height: 900 } },
)
fs.mkdirSync('visuals', { recursive: true })
const prefix = 'visuals/' + (process.env.PREFIX || 'load') + (bridge ? '-lamp-' : '-pickup-')
const issues = []
page.on('pageerror', (e) => issues.push(e.message))
page.on('console', (event) => {
  if (
    event.type() === 'error' ||
    /WebGL: INVALID|GL_INVALID|Shader Error|WebGL context (?:was )?lost/i.test(event.text())
  )
    issues.push(event.text().slice(0, 387))
})
page.on('request', (r) => {
  if (r.url().startsWith('http') && !r.url().startsWith(origin + '/')) issues.push('external request')
})
page.setDefaultTimeout(95000)
const snap = (label) =>
  page.screenshot({ path: prefix + label + '.jpg', quality: 93, type: 'jpeg', timeout: 65000 })
const metrics = []
let first = null
try {
  // A blocked clipboard exercises the copy fallback and never touches
  // the host clipboard, including on localhost with a secure context.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
  })
  const startSlot = bridge && mobile ? 1 : 0
  const entry = origin + '/campus/play/?demo' + hashes[startSlot]
  await page.goto(entry, { waitUntil: 'domcontentloaded' })
  const choice = page.locator('.pickupBoard button')
  await choice.nth(0).waitFor()
  await page.evaluate(() => document.querySelector('.pickupBoard img').decode())
  await page.waitForFunction(() =>
    performance.getEntriesByType('paint').some((o) => o.name === 'first-contentful-paint'),
  )
  first = await page.evaluate(() => [
    performance.getEntriesByType('paint').find((o) => o.name === 'first-contentful-paint').startTime,
    performance.now(),
  ])
  assert.equal(sent, 0)
  assert.ok(held.length > 0)
  if (bridge) {
    assert.equal(await choice.count(), 2)
    assert.equal(await choice.nth(startSlot).getAttribute('aria-pressed'), 'true')
    const historySize = await page.evaluate(() => history.length)
    await choice.nth(0).focus()
    await page.keyboard.press('ArrowRight')
    assert.equal(new URL(page.url()).hash, hashes[1])
    await page.keyboard.press('ArrowRight')
    assert.equal(new URL(page.url()).hash, hashes[0])
    assert.equal(await page.evaluate(() => history.length), historySize)
    // A new hash during download may replace the entire kind of preview.
    const enter = (hash) =>
      page.evaluate((s) => {
        location.hash = s
      }, hash)
    await enter('#pickup-rear')
    await page.locator('#boot[data-pickup="2"]').waitFor()
    assert.equal(await choice.count(), 3)
    await enter(hashes[0].replace('17_35', '17_50'))
    await page.locator('.pickupBoard').waitFor({ state: 'detached' })
    assert.ok(!(await page.locator('#boot strong').textContent()).includes('银色皮卡'))
    assert.ok(
      (await page.locator('.netRepair a').getAttribute('href')).endsWith(
        hashes[0].replace('17_35', '17_50'),
      ),
    )
    await enter(hashes[0])
    await page.locator('#boot[data-lens="0"]').waitFor()
    assert.equal(await choice.count(), 2)
  }
  const sizes = preview
    ? [
        [1440, 900],
        [390, 844],
        [320, 568],
        [568, 320],
        [740, 414],
        [852, 393],
        [768, 1024],
        [1024, 768],
        [960, 520],
        [660, 608],
        [608, 660],
        [412, 915],
        [1366, 768],
      ]
    : [mobile ? [390, 844] : [1366, 768]]
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    let i = sizes.indexOf(sizes.find((s) => s[0] === width))
    let j = preview ? i % hashes.length : bridge ? (mobile ? 0 : 1) : 2
    if (mobile) await choice.nth(j).tap({ timeout: 6500 })
    else await choice.nth(j).click({ timeout: 6500 })
    const rect = await page.evaluate(async () => {
      const img = document.querySelector('.pickupBoard img')
      await img.decode()
      const items = [
        '#boot header',
        '.pickupBoard figure',
        '.pickupBoard strong',
        '.pickupBoard .sceneIntro small',
        '.pickupBoard nav',
        '#load',
        '.loader',
      ]
      const get = (e) => {
        const r = e.getBoundingClientRect()
        return [r.left, r.top, r.right, r.bottom].map(Math.round)
      }
      return {
        widthRatio: img.naturalWidth / img.naturalHeight,
        visibleRatio: img.getBoundingClientRect().width / img.getBoundingClientRect().height,
        alt: img.alt,
        width: img.naturalWidth,
        rects: items.map((s) => get(document.querySelector(s))),
        current: document.querySelector('.pickupBoard [aria-pressed=true]').innerText,
        phase: document.querySelector('#boot').dataset.phase,
        repair: document.querySelector('.netRepair a').href,
        box: get(document.querySelector('.pickupBoard button')),
      }
    })
    console.log('view', width, height, rect.current)
    metrics.push([width, height, rect])
    await snap(width + 'x' + height)
    assert.ok(
      rect.alt.replace(/\s/g, '').includes(rect.current.replace(/\s/g, '')) &&
        rect.width === (bridge ? 832 : 960),
    )
    assert.ok(Math.abs(rect.widthRatio - rect.visibleRatio) < 0.002)
    if (bridge) {
      const image = await page.locator('.pickupBoard img').getAttribute('src')
      const lens = j == 0 ? 17 : 35
      assert.equal(
        image,
        'data:image/webp;base64,' +
          fs.readFileSync('site/preview/lens-' + lens + '.webp').toString('base64'),
      )
    }
    assert.equal(rect.phase, 'network')
    assert.equal(page.url(), entry.split('#')[0] + hashes[j])
    assert.equal(rect.repair, origin + '/campus/?demo' + hashes[j])
    assert.ok(rect.box[3] - rect.box[1] >= 34)
    assert.equal(await choice.filter({ hasText: rect.current }).count(), 1)
    let bad = []
    for (const [k, [x, y, u, v]] of rect.rects.entries()) {
      if (x < -1 || y < -1 || u > width + 1 || v > height + 1 || u - x < 12 || v - y < 3) bad.push(k)
      for (const [m, [a, b, c, d]] of rect.rects.slice(0, k).entries()) {
        const overlap = Math.min(c, u) - Math.max(a, x) > 2 && Math.min(v, d) - Math.max(y, b) > 2
        if (overlap) bad.push([m, k])
      }
    }
    if (bad.length) issues.push([width, height, bad, rect.rects])
  }
  assert.equal(sent, 0)
  if (!preview) {
    releasing = true
    const began = Date.now()
    for (const x of held) x.flush()
    await page.waitForSelector('body[data-ok="1"]', { state: 'attached' })
    await page.locator('#boot').waitFor({ state: 'hidden' })
    if (bridge) {
      const chosen = mobile ? 0 : 1
      const act = async (name) => {
        const b = page.locator('[data-act="' + name + '"]:visible').first()
        if (mobile) await b.tap()
        else await b.click()
      }
      assert.equal(await page.evaluate(() => typeof window.debugGame), 'undefined')
      assert.ok((await page.locator('#foyer').textContent()) === theme, 'restored full stylesheet')
      await snap('arrived')
      assert.equal(new URL(page.url()).hash, hashes[chosen], 'selection lost at handoff')
      for (let k of [chosen, 1 - chosen, chosen]) {
        const slot = k ? 'b' : 'a'
        if (k !== chosen || new URL(page.url()).hash !== hashes[k]) await act('finderSlot:' + slot)
        assert.equal(new URL(page.url()).hash, hashes[k])
        assert.equal(
          await page.locator('[data-act="finderSlot:' + slot + '"]:visible').getAttribute('aria-pressed'),
          'true',
        )
        assert.ok((await page.locator('.finderReadout strong').textContent()).includes(String(k ? 35 : 17)))
        await act('finderShare')
        const field = page.locator('input[aria-label="机位链接"]:visible')
        await field.waitFor()
        assert.equal(
          await field.inputValue(),
          'https://jsksjosk199-lang.github.io/mediastorm-campus/play/' + hashes[k],
        )
        await act('walkDismiss')
      }
      const promise = page.waitForEvent('download')
      await act('finderPhoto')
      const file = await promise
      const bytes = fs.readFileSync(await file.path())
      assert.equal(bytes.readUInt16BE(0), 0xffd8)
      assert.ok(bytes.length > 35000)
      fs.writeFileSync(prefix + 'export.jpg', bytes)
      console.log(
        'Lens preview, select during transfer, switch after loading, share and photo passed',
        Date.now() - began,
        'ms',
        sent,
      )
    } else {
      const values = await page.evaluate(() => [
        document.querySelector('#foyer').textContent,
        typeof window.debugGame,
        document.querySelector('.station h2').textContent,
        document.querySelector('.truckStops [aria-pressed=true]').textContent,
      ])
      assert.equal(values[0] === theme, true, 'shell restored full stylesheet')
      assert.deepEqual(values.slice(1), ['undefined', '皮卡与圆镜', '车尾'])
      assert.equal(new URL(page.url()).hash, hashes[2])
      const historySize = await page.evaluate(() => history.length)
      console.log('live', Date.now() - began, 'ms', sent)
      await snap('arrived')
      const act = async (a) => {
        const b = page.locator('[data-act="' + a + '"]:visible').first()
        await b.waitFor()
        if (mobile) await b.tap()
        else await b.click()
      }
      assert.equal(await page.locator('.station .truckStops button').count(), 3)
      await act('truckView:1')
      assert.equal(new URL(page.url()).hash, hashes[1])
      await snap('flank')
      await act('stopLink')
      const link = page.locator('.stopUrl')
      await link.waitFor()
      const clear = await page.locator('.truckStops').evaluate((bar) => {
        const field = document.querySelector('.stopUrl').getBoundingClientRect()
        return [...bar.children].every((el) => {
          const b = el.getBoundingClientRect()
          const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)
          return b.bottom <= field.top && field.right <= innerWidth && field.left >= 0 && el.contains(top)
        })
      })
      assert.ok(clear, 'the manual URL field must not cover any view buttons')
      const side = await link.inputValue()
      assert.ok(side.endsWith('/#pickup-side') && !side.includes('demo') && !side.includes('localhost'))
      await act('truckView:2')
      assert.equal(new URL(page.url()).hash, hashes[2])
      assert.equal(new URL(await link.inputValue()).hash, hashes[2])
      await act('stopLink')
      await act('truckView:0')
      assert.equal(new URL(page.url()).hash, hashes[0])
      if (!mobile) {
        await page.keyboard.press('v')
        await page.waitForFunction(() => location.hash === '#pickup-side')
        assert.equal(new URL(page.url()).hash, hashes[1])
      }
      await act('truckView:2')
      await act('stopLink')
      await link.waitFor()
      assert.equal(await page.evaluate(() => history.length), historySize)
      assert.equal((await link.inputValue()).replace('#pickup-rear', '#pickup-side'), side)
      await act('stopLink')
      const saved = () =>
        page.evaluate(() => JSON.parse(localStorage.getItem('open-film-campus-v2') || '{}')?.last)
      const empty = await saved()
      // Entering photo mode must be the first operation that changes the save.
      if (empty) assert.ok(Math.hypot(empty.x - 9.74917, empty.z - 21.173244) > 1)
      await act('atMark')
      const shutter = page.locator('#shutter:visible')
      await shutter.waitFor()
      await snap('finder')
      await act('shutter')
      await page.locator('#previewSnap img:visible').waitFor()
      await snap('picture')
      const rear = await saved()
      assert.ok(rear && Math.hypot(rear.x - 9.74917, rear.z - 21.173244) < 0.005)
      await page.goto(entry.split('#')[0] + '#pickup-side')
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page.locator('#boot').waitFor({ state: 'hidden' })
      assert.equal(await page.locator('.truckStops [aria-pressed=true]').textContent(), '车侧')
      const before = await saved()
      assert.ok(before && Math.hypot(before.x - rear.x, before.z - rear.z) < 0.005)
      await act('stopEnter')
      await page.locator('#hud:visible').waitFor()
      const walking = await saved()
      assert.ok(walking && Math.hypot(walking.x - 11.677055, walking.z - 14.164189) < 0.005)
      await snap('walk')
      console.log('Angle link, photo, saved position and exact walk-in OK')
    }
  }
  console.log(
    'first paint and interactive preview ms',
    first,
    'entry bytes',
    shell.byteLength,
    'problems',
    JSON.stringify(issues),
  )
  assert.deepEqual(issues, [])
} catch (e) {
  console.log('failed at', page.viewportSize(), String(e).slice(0, 450))
  await snap('issue').catch(() => {})
  throw e
} finally {
  fs.writeFileSync(
    prefix + 'report.json',
    JSON.stringify({ first, bytes: shell.byteLength, metrics, issues }),
  )
  await browser.close()
  for (const e of held) e.res.destroy()
  listener.close()
}
