// Small monitor, touch, keyboard, raw-frame holds, direct links and the
// actual receiving player. All requests stay local unless IRIS_BASE is set.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createServer } from 'node:http'
import { fileUrl, dims } from './session.mjs'
import { start } from './browser.mjs'
import { readMark } from '../game/ep-link.js'
import { readHash, pixel, hashFor, first } from '../site/rings.js'
fs.mkdirSync('visuals', { recursive: true })
const base = process.env.IRIS_BASE
const fixture = {
  '/game/': 'docs/index.html',
  '/game/iris/': 'docs/iris/index.html',
  ...Object.fromEntries(
    ['glass', 'straight', 'curved'].map((s) => ['/game/iris/' + s + '.webp', 'docs/iris/' + s + '.webp']),
  ),
}
const server = createServer((req, res) => {
  const name = fixture[req.url]
  if (!name) {
    res.writeHead(404)
    res.end()
    return
  }
  res.writeHead(200, { 'Content-Type': name.endsWith('.html') ? 'text/html;charset=utf-8' : 'image/webp' })
  fs.createReadStream(name).pipe(res)
})
const { page: p, browser } = await start({ ...dims(1366, 768), hasTouch: true })
const errors = []
p.on('pageerror', (err) => errors.push(err.message))
try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const root = base || 'http://127.0.0.1:' + server.address().port + '/game/'
  const url = root + 'iris/'
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text) => {
          if (window.denyCopy) throw Error('denied by browser')
          window.lastCopy = text
        },
      },
    })
  })
  const ready = async (link) => {
    await p.goto(link)
    await p.waitForSelector('body[data-review="ready"]')
    // Same-document navigation preserves the old ready flag. Wait for
    // this location's hashchange handler and rendering pass as well.
    const view = hashFor(readHash(new URL(link).hash) || first())
    await p.waitForFunction((v) => document.querySelector('#monitor')?.dataset.view === v, view)
  }
  const next = () =>
    p.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
  const hash = () => p.locator('#monitor').getAttribute('data-view')
  const jump = async () => {
    const dest = await p.locator('#enter').getAttribute('href')
    const mark = readMark(dest.slice(dest.indexOf('#')))
    const view = readHash(await hash())
    assert.equal(mark.ep.plate, view.plate)
    assert.deepEqual(mark.point, { frame: 207, ...pixel(view) })
    return mark.point
  }
  const shot = async (name) => {
    if (process.env.NO_SCREENSHOTS) return
    await p.screenshot({ path: 'visuals/irisdesk-' + name + '.jpg', quality: 94, fullPage: true })
  }
  const layout = async (name, w, h) => {
    await p.setViewportSize({ width: w, height: h })
    await next()
    const row = await p.evaluate(() => {
      const rect = (id) => document.querySelector(id).getBoundingClientRect()
      const bad = [...document.querySelectorAll('button,a,h1,.controls,.monitor,header .frame,footer')]
        .filter(
          (el) =>
            el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().right > innerWidth + 0.5,
        )
        .map((el) => el.outerHTML.slice(0, 52))
      return [
        bad,
        Math.round(rect('#screen').width),
        Math.ceil(rect('#enter').bottom + scrollY),
        document.documentElement.scrollHeight,
      ]
    })
    assert.deepEqual(row[0], [], name)
    assert.ok(row[1] >= 281)
    if (w >= 370 && h >= 800) assert.ok(row[2] <= h, name + ': ' + row)
    console.log(name, row.slice(1).join(' '))
    await shot(name)
  }
  await ready(url)
  assert.equal(await hash(), hashFor(first()))
  assert.equal(await p.textContent('#dial'), '5:40')
  assert.ok((await p.locator('#enter').getAttribute('href')).startsWith(root + '#pin-'))
  await jump()
  await layout('old', 1366, 768)
  const sig = () => p.evaluate(() => document.querySelector('#zoom').toDataURL().slice(210, 4400))
  const orig = await sig()
  await p.keyboard.press('h')
  await next()
  assert.notEqual(await sig(), orig)
  await layout('desktop', 1440, 900)
  await p.keyboard.press('h')
  await next()
  assert.equal(await sig(), orig)
  await p.keyboard.press('ArrowRight')
  await next()
  assert.equal(await p.textContent('#dial'), '5:45')
  await p.keyboard.press('ArrowUp')
  const bb = await p.locator('#screen').boundingBox()
  await p.mouse.move(bb.x + bb.width * 0.5, bb.y + bb.height * 0.8)
  await p.mouse.down()
  await p.mouse.move(bb.x + bb.width * 0.76, bb.y + bb.height * 0.5, { steps: 14 })
  await p.mouse.up()
  await next()
  assert.equal(await p.textContent('#dial'), '3:00')
  await jump()
  for (const sel of ['1', '2']) {
    const el = p.locator('button[data-show="' + sel + '"]')
    const q = await el.boundingBox()
    await p.mouse.move(q.x + 20, q.y + 13)
    await p.mouse.down()
    await next()
    assert.equal(await el.getAttribute('aria-pressed'), 'true')
    await p.mouse.move(1, 1)
    await p.mouse.up()
    await next()
    assert.equal(await el.getAttribute('aria-pressed'), 'false')
  }
  await ready(url + '#oops')
  assert.equal(await hash(), hashFor(first()))
  await p.locator('[data-plate="2"]').tap()
  for (const f of [
    ['small', 320, 568],
    ['mini', 375, 667],
    ['pro', 412, 915],
    ['tablet', 768, 1024],
    ['land', 844, 390],
    ['compact', 1024, 700],
    ['hd', 1280, 720],
    ['touch', 390, 844],
  ])
    await layout(...f)
  const b = await p.locator('#screen').boundingBox()
  await p.touchscreen.tap(b.x + b.width * 0.18, b.y + b.height * 0.5)
  await next()
  assert.equal(await p.textContent('#dial'), '9:00')
  const note = await hash()
  assert.equal(readHash(note).plate, 2)
  const target = await jump()
  await p.locator('#copy').tap()
  await next()
  const shared = await p.evaluate(() => window.lastCopy)
  assert.equal(shared, url + note)
  await shot('copied')
  await ready(fileUrl('dist/开机日-对照室.html') + note)
  assert.equal(await hash(), note)
  await jump()
  await p.locator('#copy').click()
  assert.equal(
    await p.evaluate(() => window.lastCopy),
    'https://jsksjosk199-lang.github.io/mediastorm-campus/iris/' + note,
  )
  await p.evaluate(() => (window.denyCopy = true))
  await p.locator('#copy').click()
  assert.ok(await p.locator('#manual').isVisible())
  assert.equal(await p.locator('#manual').inputValue(), await p.evaluate(() => window.lastCopy))
  await shot('fallback')
  await ready(shared)
  assert.equal(await hash(), note)
  assert.deepEqual(await jump(), target)
  assert.deepEqual(errors, [])
  if (!process.env.SKIP_PLAYER) {
    p.setDefaultTimeout(95000)
    await p.locator('#enter').click()
    await p.waitForSelector('.pinRing', { timeout: 95000 })
    await p.waitForSelector('.plateFlip')
    await next()
    const clip = await p.locator('.prImage').boundingBox()
    const ring = await p.locator('.pinRing').boundingBox()
    for (const [a, w] of [
      ['x', 'width'],
      ['y', 'height'],
    ])
      assert.ok(Math.abs(ring[a] + ring[w] / 2 - clip[a] - (clip[w] * target[a]) / 1023) < 1.8)
    assert.match(await p.locator('.pinJog output').textContent(), /08:15/)
    await shot('player')
    console.log('Player received', target, await p.locator('.plateFlip').textContent())
  }
  assert.deepEqual(errors, [])
  console.log('IRIS OK')
} finally {
  await browser.close()
  server.close()
}
