// Controlled local server: block the first byte of each model part so the
// pre-load choice is unambiguously a user action during the network stage.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import { once } from 'node:events'
import { start } from './browser.mjs'
const tag = process.argv[2] || 'arrive'
assert.match(tag, /^[a-z0-9-]{1,30}$/)
const [name, cut] = [process.argv[3] || 'spot-10', process.argv[4] || 'walk']
assert.match(name, /^(?:spot-(?:[1-9]|[1-3]\d|40)|phone-3|point-3|show)$/)
const folder = 'visuals/' + tag
fs.mkdirSync(folder, { recursive: true })
const index = fs.readFileSync('docs/play/index.html')
let release
const hold = new Promise((r) => (release = r))
const srv = http.createServer(async (req, res) => {
  if (req.url === '/play/' || req.url === '/play/index.html') {
    res.setHeader('Content-Type', 'text/html;charset=utf-8')
    return res.end(index)
  }
  if (req.url === '/favicon.ico') return res.writeHead(204).end()
  const match = req.url.match(/^\/play\/([a-f0-9]{64}\.bin)$/)
  if (!match) return res.writeHead(404).end()
  await hold
  const bytes = fs.readFileSync('docs/play/' + match[1])
  res.writeHead(200, {
    'Content-Type': 'application/octet-stream',
    'Content-Length': bytes.length,
    'Cache-Control': 'public,max-age=3600',
  })
  res.end(bytes)
})
srv.listen(0, '127.0.0.1')
await once(srv, 'listening')
const url = 'http://127.0.0.1:' + srv.address().port + '/play/#' + name
const [width, height] = cut === 'short' ? [568, 320] : [390, 720]
const { browser, page: p } = await start({
  viewport: { width, height },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
})
const errors = []
p.on('pageerror', (err) => errors.push(String(err.message).slice(0, 144)))
p.setDefaultTimeout(90000)
const picture = (k) => p.screenshot({ path: folder + '/' + k + '.jpg', quality: 91, type: 'jpeg' })
try {
  await p.addInitScript(() => {
    window.localPhase = []
    const mo = new MutationObserver(() => {
      const val = document.getElementById('load')?.textContent
      if (val && !val.includes(' MB') && val !== localPhase.at(-1)?.[0])
        localPhase.push([val, Math.round(performance.now())])
    })
    mo.observe(document, { childList: true, subtree: true, characterData: true })
  })
  await p.goto(url, { waitUntil: 'domcontentloaded' })
  const opt = p.locator('#arrivalChoice')
  const offered = await opt.isVisible()
  const shot = name.startsWith('spot-') && name !== 'spot-7'
  assert.equal(offered, shot)
  const measure = () =>
    p.evaluate(() => ({
      elapsed: Math.round(performance.now()),
      paint: performance.getEntriesByType('paint').map((r) => [r.name, Math.round(r.startTime)]),
      marks: performance
        .getEntriesByType('mark')
        .filter((v) => v.name.startsWith('campus-'))
        .map((r) => [r.name, Math.round(r.startTime)]),
      url: location.hash,
      steps: localPhase.slice(-15),
      view: document.querySelector('.station h2')?.innerText,
      mode: document.body.className,
      playing:
        !!document.getElementById('hud') &&
        !document.getElementById('hud').hidden &&
        !document.body.classList.contains('dialog'),
      slot: !!localStorage.getItem('open-film-campus-v2'),
      zone: document.getElementById('zone')?.textContent,
      at: document.getElementById('arrivalChoice')?.getBoundingClientRect().bottom,
    }))
  await p.evaluate(() => document.fonts.ready)
  const ready = await measure()
  if (offered) {
    assert.ok(ready.at < height - 60)
    assert.equal(ready.slot, false)
    await opt.tap()
    assert.equal(await opt.getAttribute('aria-pressed'), 'true')
    if (cut === 'cancel') {
      await opt.tap()
      assert.equal(await opt.getAttribute('aria-pressed'), 'false')
    }
    if (cut === 'change') {
      await p.evaluate(() => (location.hash = 'spot-9'))
      await p.waitForFunction(
        () => document.querySelector('#arrivalChoice')?.getAttribute('aria-pressed') === 'false',
      )
    }
  }
  const input = await measure()
  assert.equal(input.slot, false)
  await picture('early')
  console.log('shell', JSON.stringify({ name, cut, ready, inputMs: input.elapsed }))
  if (cut === 'layout') {
    const states = []
    for (const [w, h] of [
      [320, 568],
      [344, 882],
      [360, 640],
      [390, 844],
      [412, 915],
      [480, 288],
      [568, 320],
      [667, 375],
      [812, 375],
      [844, 390],
      [920, 412],
      [1024, 768],
    ]) {
      await p.setViewportSize({ width: w, height: h })
      for (const value of [
        'spot-1',
        'spot-3',
        'spot-4',
        'spot-8',
        'spot-9',
        'spot-10',
        'spot-11',
        'spot-28',
        'spot-39',
      ]) {
        await p.evaluate(async (id) => {
          location.hash = id
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        }, value)
        const state = await p.evaluate(() => {
          const els = [
            '#arrivalChoice',
            '#load',
            '#boot .sceneIntro small',
            '#boot .sceneIntro strong',
            '.loader',
          ].map((s) => document.querySelector(s))
          const rects = els.map((x) => x.getBoundingClientRect())
          const [b] = rects,
            fail = []
          if (!els[0].contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)))
            fail.push('button')
          if (b.bottom > innerHeight - 62) fail.push('bar')
          for (const [n, r] of rects.entries()) {
            if (r.right > innerWidth + 1 || r.left < -1 || r.top < -1 || r.bottom > innerHeight + 1)
              fail.push('offscreen-' + n)
            if (
              n &&
              Math.min(b.right, r.right) > Math.max(b.left, r.left) &&
              Math.min(b.bottom, r.bottom) > Math.max(b.top, r.top)
            )
              fail.push('overlap-' + n)
          }
          return { fail, b: [b.x, b.y, b.width, b.height] }
        })
        states.push({ w, h, value, ...state })
        if (
          (value === 'spot-10' && [568, 390, 480].includes(w)) ||
          (state.fail.length && value === 'spot-3')
        )
          await picture(value + '-' + w)
      }
    }
    const failed = states.filter((x) => x.fail.length)
    console.log('checked', states.length, 'issues', failed.length, JSON.stringify(failed.slice(0, 4)))
    fs.writeFileSync(folder + '/layout.json', JSON.stringify({ states, failed }, null, 2))
    assert.deepEqual(failed.length, 0)
  } else {
    release()
    await p.waitForFunction(() => document.body.dataset.ok)
    assert.equal(await p.getAttribute('body', 'data-ok'), '1')
    await p.waitForTimeout(570)
    const entered = await measure()
    assert.equal(entered.url, cut === 'change' ? '#spot-9' : '#' + name)
    assert.ok(entered.marks.some((x) => x[0] === 'campus-ready'))
    if (offered && cut === 'walk') {
      assert.equal(entered.playing, true)
      assert.equal(entered.view, undefined)
      assert.ok(await p.locator('#joy').isVisible())
      if (name === 'spot-10') assert.ok(entered.zone.includes('客厅'))
    }
    if (['cancel', 'change'].includes(cut)) assert.ok(entered.view)
    console.log('3D', JSON.stringify(entered))
    await picture('actual')
    fs.writeFileSync(
      folder + '/arrival.json',
      JSON.stringify({ tag, ready, input, entered, errors }, null, 2),
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  release()
  srv.closeAllConnections()
  srv.close()
}
