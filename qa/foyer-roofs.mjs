// Isolate the online loader. All traffic is fulfilled by this test, never by
// the hosted game. Hold each asset so a visitor can select before byte one.
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import { start } from './browser.mjs'
import { address, houses, locate } from '../game/visit-frame.js'

const root = 'https://visit.example.invalid/campus/'
const base = root + 'play/'
const folder = 'docs/play/'
const shell = fs.readFileSync(folder + 'index.html')
const preview = process.argv.includes('--preview')
const mobile = !!process.env.MOBILE
const prefix = 'visuals/' + (process.env.PREFIX || 'open') + '-map-' + (mobile ? 'hand' : 'desk') + '-'
const input = mobile ? [390, 844] : [1366, 768]
const query = '?demo'
assert.ok(shell.byteLength < 308000)
const { browser, page: p } = await start({
  viewport: { width: input[0], height: input[1] },
  isMobile: mobile,
  hasTouch: mobile,
  deviceScaleFactor: 1,
})
p.setDefaultTimeout(105000)
fs.mkdirSync('visuals', { recursive: true })
const errors = [],
  checks = []
const ready = () => p.locator('figure [aria-pressed=true]').waitFor()
p.on('pageerror', (e) => errors.push(e.message.slice(0, 150)))
p.on('console', (m) => {
  if (m.type() === 'error' || /context.+lost|GL_INVALID/i.test(m.text()))
    errors.push(m.text().slice(0, 144))
})
let delivered = 0,
  release,
  waiting = 0,
  paint,
  done = false
const held = new Promise((resolve) => {
  release = resolve
})
await p.route('**/*', async (route) => {
  const key = route.request().url().split('#')[0]
  if (key === base + query) return route.fulfill({ contentType: 'text/html;charset=utf-8', body: shell })
  if (key === new URL('/favicon.ico', root).href) return route.fulfill({ status: 204 })
  const part = key.slice(base.length)
  if (key.startsWith(base) && /^[a-f0-9]{64}\.bin$/.test(part) && fs.existsSync(folder + part)) {
    waiting++
    await held
    if (done || p.isClosed()) return route.abort().catch(() => {})
    const b = fs.readFileSync(folder + part)
    delivered += b.length
    return route.fulfill({ contentType: 'application/octet-stream', body: b })
  }
  errors.push('unexpected resource ' + key.slice(0, 96))
  return route.abort()
})
const snap = (n) => p.screenshot({ path: prefix + n + '.jpg', type: 'jpeg', quality: 95 })
const boxCheck = async () =>
  p.evaluate(() => {
    const issues = []
    const els = [
      ...document.querySelectorAll(
        '#boot header,.loadingMap h1,.loadingMap .sceneIntro strong,.loadingMap small,.loadingMap button,.pickupNext,#load,.loader',
      ),
    ].filter((e) => e.offsetWidth && e.offsetHeight)
    const boxes = els.map((node) => {
      const rect = node.getBoundingClientRect()
      const { x, y, width, height, right, bottom } = rect
      if (x < -0.5 || y < -0.5 || right > innerWidth + 0.5 || bottom > innerHeight + 0.5)
        issues.push(['outside', node.innerText, x, y, right, bottom])
      if (node.matches('button')) {
        if (!node.contains(document.elementFromPoint(x + width / 2, y + height / 2)))
          issues.push(['hit', node.innerText])
        if (width < 38 || height < 38 || node.scrollWidth > node.clientWidth + 1)
          issues.push(['size', node.innerText, width, height])
      }
      return [node.innerText.slice(0, 18), x, y, right, bottom]
    })
    for (let i = 1; i < boxes.length; i++) {
      const [a, x, y, u, v] = boxes[i]
      for (let j = 0; j < i; j++) {
        const [b, s, t, z, w] = boxes[j]
        if (Math.min(z, u) - Math.max(x, s) > 2 && Math.min(w, v) - Math.max(y, t) > 2)
          issues.push(['overlap', a, b])
      }
    }
    const photo = document.querySelector('.loadingMap figure')
    return {
      issues,
      width: innerWidth,
      height: innerHeight,
      loaded: photo.style.backgroundImage.includes('data:image/webp'),
      tag: document.getElementById('boot').dataset.room,
    }
  })
const press = async (el) => {
  if (mobile) await el.tap()
  else await el.click()
}
const room = (i) => p.locator('.loadingMap nav button').nth(i)
const roof = (i) => p.locator('.loadingMap figure button').nth(i)
const check = async (h, i, hash = address(h, i)) => {
  assert.equal(new URL(p.url()).hash, hash)
  assert.equal(await roof(h).getAttribute('aria-pressed'), 'true')
  assert.equal(await room(i).getAttribute('aria-pressed'), 'true')
  assert.equal(await room(i).innerText(), houses[h].marks[i][1])
  assert.equal(await p.locator('.loadingMap strong').innerText(), houses[h].name)
  assert.equal(await p.locator('.netRepair a').getAttribute('href'), root + query + hash)
  assert.deepEqual(locate(hash), { house: h, index: i })
  const state = await boxCheck()
  checks.push([h, i, state])
  assert.ok(state.loaded)
  assert.equal(state.tag, address(h, i).slice(1))
}
try {
  const start = mobile ? address(1, 1) : '#visit'
  await p.goto(base + query + start, { waitUntil: 'domcontentloaded' })
  await ready()
  await p.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length)
  paint = await p.evaluate(() => [
    performance.getEntriesByName('first-contentful-paint')[0].startTime,
    performance.now(),
  ])
  assert.ok(waiting > 0)
  await check(mobile ? 1 : 0, mobile ? 1 : 0, start)
  const stack = await p.evaluate(() => history.length)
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
        [344, 882],
        [882, 344],
        [384, 640],
      ]
    : [input]
  for (const [j, [width, height]] of sizes.entries()) {
    await p.setViewportSize({ width, height })
    const h = preview ? j % 3 : mobile ? 2 : 1,
      i = preview ? (j >> 1) % 4 : 1
    await press(roof(h))
    await press(room(i))
    await check(h, i)
    await snap(width + 'x' + height)
  }
  const [h, i] = mobile ? [2, 1] : [1, 1]
  if (preview) {
    for (let j = 0; j < houses.length; j++) {
      await press(roof(j))
      for (let k = 0; k < 4; k++) {
        await press(room(k))
        await check(j, k)
      }
    }
    await room(3).focus()
    await p.keyboard.press('ArrowRight')
    await check(2, 0)
    await roof(2).focus()
    await p.keyboard.press('ArrowRight')
    await check(0, 0)
  }
  assert.equal(await p.evaluate(() => history.length), stack)
  assert.equal(delivered, 0)
  if (preview) {
    for (const fragment of [
      '#visit-3-7',
      '#visit-7',
      '#pickup-side',
      '#visit-6-39',
      '#day-night-3',
      '#visit-5',
      '#visit-3-10',
    ]) {
      await p.evaluate((hash) => {
        location.hash = hash
      }, fragment)
      const place = locate(fragment)
      if (place) {
        await ready()
        await p.locator('#boot[data-room="' + address(place.house, place.index).slice(1) + '"]').waitFor()
        await check(place.house, place.index, fragment)
      } else {
        await p.locator('.loadingMap').waitFor({ state: 'detached' })
        if (fragment === '#pickup-side') await p.locator('#boot[data-pickup="1"]').waitFor()
      }
      assert.equal(await p.locator('.netRepair a').getAttribute('href'), root + query + fragment)
    }
    assert.equal(delivered, 0)
  } else {
    release()
    await p.locator('body[data-ok="1"]').waitFor({ state: 'attached', timeout: 205000 })
    await p.locator('#boot').waitFor({ state: 'detached' })
    assert.equal(await p.evaluate(() => typeof window.debugGame), 'undefined')
    assert.equal(await p.locator('.vtWhere').innerText(), houses[h].name)
    assert.equal(await p.locator('.vtPin[aria-pressed=true]').innerText(), houses[h].label)
    assert.equal(await p.locator('.vtPanel nav [aria-pressed=true]').innerText(), houses[h].marks[i][1])
    assert.equal(new URL(p.url()).hash, address(h, i))
    assert.equal(await p.evaluate(() => history.length), stack)
    await snap('ready')
    await press(p.locator('[data-act=visitEnter]'))
    await p.locator('#idcard:visible').waitFor()
    assert.ok((await p.locator('#hud').innerText()).includes(houses[h].label))
    await snap('entered')
    await press(p.locator('[data-act=backToVisit]'))
    await p.locator('.vtPanel nav').waitFor()
    assert.equal(await p.locator('.vtPanel nav [aria-pressed=true]').innerText(), houses[h].marks[i][1])
    await snap('returned')
    assert.ok(delivered > 10000000)
  }
  const problems = checks.filter((x) => x[2].issues.length)
  assert.deepEqual(problems, [])
  assert.deepEqual(errors, [])
  console.log(
    'Roof preview',
    preview ? 'grid' : mobile ? 'phone' : 'desktop',
    checks.length,
    'choices and layouts',
    paint,
    'bytes',
    delivered,
  )
} catch (e) {
  errors.push(String(e).slice(0, 395))
  await snap('issue').catch(() => {})
  throw e
} finally {
  done = true
  fs.writeFileSync(
    prefix + 'report.json',
    JSON.stringify({ mobile, preview, checks, errors, paint, delivered, bytes: shell.length }),
  )
  await browser.close()
  release()
}
