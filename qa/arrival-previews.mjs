// Local HTTP only. No account, external site or game script dependency during the first-screen check.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { strict as a } from 'node:assert'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { start } from './browser.mjs'
import { stops } from '../game/stops.js'
import { gunzipSync } from 'node:zlib'
import { split } from '../site/online.mjs'
const tag = process.argv[2] || 'preview'
a.match(tag, /^[a-z0-9-]{2,16}$/)
const out = 'visuals/arrivals-' + tag
fs.mkdirSync(out, { recursive: true })
const sha = (d) => createHash('sha256').update(d).digest('hex')
const original = 'docs/play/'
const doc = fs.readFileSync(original + 'index.html')
const { manifest } = split(fs.readFileSync('docs/index.html', 'utf8'))
const proof = { map: manifest.map.map((row) => row[0]), size: doc.length, hash: sha(doc) }
a.ok(proof.size < 308000)
const first = proof.map[0] + '.bin'
const packet = fs.readFileSync(original + first)
a.equal(sha(packet), proof.map[0])
const expected = fs.readFileSync('game/art/tour.webp')
const encoded = gunzipSync(packet).toString().split('\n')
a.equal(encoded.length, 3)
// Shipping the editor footage before the first still delays every stop.
a.equal(encoded[0], '')
a.equal(encoded[2], '')
a.deepEqual(manifest.plan[1], [0, 0, manifest.map[0][2]])
a.ok(packet.length < expected.length * 1.08)
a.deepEqual(Buffer.from(encoded[1].split(',')[1], 'base64'), expected)
let release
const gate = new Promise((r) => (release = r))
const requests = [],
  unknown = [],
  reaches = [],
  details = [],
  frames = [],
  overlap = [],
  consoleErrors = []
const server = createServer(async (r, s) => {
  const url = new URL(r.url, 'http://127.0.0.1/')
  const file = url.pathname.split('/').at(-1)
  const send = (bytes, type = 'application/octet-stream') => {
    s.writeHead(200, { 'Content-Length': bytes.length, 'Content-Type': type, 'Cache-Control': 'no-store' })
    s.end(bytes)
  }
  if (url.pathname === '/play/') return send(doc, 'text/html;charset=utf-8')
  if (url.pathname === '/favicon.ico') {
    s.writeHead(204)
    return s.end()
  }
  if (
    !/^[a-f0-9]{64}\.bin$/.test(file) ||
    !proof.map.includes(file.slice(0, 64)) ||
    url.pathname !== '/play/' + file
  ) {
    unknown.push(url.pathname)
    s.writeHead(404)
    s.end()
    return
  }
  requests.push(file)
  if (file === first) {
    await gate
    if (!s.destroyed) send(packet)
    return
  }
  // A slow stream, to keep the preview visible during layout tests.
  s.writeHead(200, {
    'Content-Length': fs.statSync(original + file).size,
    'Content-Type': 'application/octet-stream',
  })
  const f = fs.openSync(original + file)
  let i = 0
  const timer = setInterval(() => {
    if (s.destroyed) return
    const raw = Buffer.alloc(1)
    if (fs.readSync(f, raw, 0, 1, i++)) s.write(raw)
  }, 2800)
  s.once('close', () => {
    clearInterval(timer)
    fs.closeSync(f)
  })
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
let b
const home = 'http://127.0.0.1:' + server.address().port
try {
  const { browser, page: p } = await start(
    { viewport: { width: 390, height: 720 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
    ['--disable-gpu'],
  )
  b = browser
  p.setDefaultTimeout(46000)
  p.on('pageerror', (e) => consoleErrors.push(e.message.slice(0, 200)))
  p.on('request', (r) => {
    if (!r.url().startsWith(home + '/') && !r.url().startsWith('data:')) unknown.push(r.url().slice(0, 80))
  })
  const shot = async (name) => {
    const f = out + '/' + name + '.jpg'
    await p.screenshot({ path: f, quality: 90, type: 'jpeg', timeout: 50000 })
    frames.push([name, sha(fs.readFileSync(f))])
  }
  const play = p.locator('#arrivalChoice')
  await p.goto(home + '/play/#spot-11', { waitUntil: 'domcontentloaded' })
  a.match(await play.innerText(), /航拍/)
  a.match(await p.locator('.sceneIntro small').textContent(), /航拍/)
  a.equal(await p.locator('#spotStill').count(), 0)
  await play.tap()
  a.equal(await play.getAttribute('aria-pressed'), 'true')
  await shot('chosen')
  release()
  await p.waitForSelector('#spotStill')
  a.equal(await play.getAttribute('aria-pressed'), 'true')
  const view = await p.evaluate(() => ({
    raw: document.getElementById('spotStill').style.backgroundImage,
    css: getComputedStyle(document.getElementById('spotStill')).backgroundSize,
    mark: performance.getEntriesByType('mark').map((t) => [t.name, t.startTime]),
  }))
  a.deepEqual(Buffer.from(view.raw.match(/base64,([A-Za-z0-9+/=]+)/)[1], 'base64'), expected)
  a.equal(view.css, '500% 800%')
  a.ok(!view.mark.some((v) => v[0] === 'campus-ready'))
  await shot('aerial')
  const select = async (id) =>
    p.evaluate(async (id) => {
      if (location.hash !== '#' + id) {
        const done = new Promise((resolve) =>
          window.addEventListener('hashchange', resolve, { once: true }),
        )
        location.hash = id
        await done
      }
      const q = document.querySelector('#spotStill'),
        b = document.getElementById('arrivalChoice')
      return {
        id,
        position: q?.style.backgroundPosition,
        tag: q?.textContent,
        heading: document.querySelector('.sceneIntro small').textContent,
        button: b.hidden ? '' : b.textContent,
        on: b.getAttribute('aria-pressed') === 'true',
      }
    }, id)
  const form = async (w, h) => {
    await p.setViewportSize({ width: w, height: h })
    const info = await p.evaluate(() => {
      const list = [
        '#spotStill',
        '#arrivalChoice',
        '.sceneIntro b',
        '.sceneIntro small',
        '.sceneIntro strong',
        '#load',
        '.loader',
        '.bootrow:first-child',
        '.bootGuide',
      ]
      const boxes = {}
      for (const selector of list) {
        const el = document.querySelector(selector)
        if (!el || !el.getClientRects().length) continue
        const r = el.getBoundingClientRect()
        boxes[selector] = [r.left, r.top, r.right, r.bottom]
      }
      const problems = []
      for (const [k, [l, t, r, b]] of Object.entries(boxes)) {
        if (l < -1 || t < -1 || r > innerWidth + 1 || b > innerHeight + 1) problems.push('cut ' + k)
        if (k === '#arrivalChoice' && b > innerHeight - 62) problems.push('bottom')
        for (const [n, [x, y, z, w]] of Object.entries(boxes)) {
          if (
            k >= n ||
            (!['#spotStill', '#arrivalChoice'].includes(k) && !['#spotStill', '#arrivalChoice'].includes(n))
          )
            continue
          if (Math.min(z, r) - Math.max(l, x) > 0.8 && Math.min(w, b) - Math.max(t, y) > 0.8)
            problems.push(k + ' over ' + n)
        }
      }
      if (boxes['#arrivalChoice']) {
        const [l, t, r, b] = boxes['#arrivalChoice'],
          el = document.getElementById('arrivalChoice')
        if (!el.contains(document.elementFromPoint((l + r) / 2, (t + b) / 2))) problems.push('blocked')
      }
      return { width: innerWidth, height: innerHeight, route: location.hash, boxes, problems }
    })
    if (info.problems.length) overlap.push(info)
    reaches.push(info)
  }
  for (let i = 1; i <= 40; i++) {
    const s = await select('spot-' + i)
    details.push(s)
    a.ok(s.heading?.trim() && !s.heading.includes('去器材区领张卡'), JSON.stringify(s))
    a.equal(!!s.button, i !== 7)
    if (i !== 7) {
      a.equal(s.on, false)
      a.ok(s.tag === '实机预览　/　' + i)
      const [x, y] = s.position.split(' ').map(parseFloat)
      a.ok(
        Math.abs(x - ((i - 1) % 5) * 25) < 0.001 &&
          Math.abs(y - (Math.floor((i - 1) / 5) * 100) / 7) < 0.001,
      )
      a.equal(s.button.includes('航拍'), !!stops[i - 1].sky)
    }
    if ([1, 11, 13, 16, 22, 28, 38, 40].includes(i)) {
      for (const [w, h] of [
        [320, 568],
        [344, 882],
        [360, 640],
        [375, 812],
        [390, 720],
        [390, 844],
        [412, 915],
        [480, 288],
        [568, 320],
        [667, 375],
        [812, 375],
        [844, 390],
        [920, 412],
        [834, 480],
        [800, 800],
        [1024, 768],
        [1280, 720],
        [1440, 900],
        [1920, 1080],
      ])
        await form(w, h)
      if (i === 11 || i === 28 || i === 38) {
        await form(1440, 900)
        await shot('desk-' + i)
        await form(390, 844)
        await shot('mobile-' + i)
      }
    }
  }
  for (const k of [
    'pickup-rear',
    'point-3',
    'phone-3',
    'visit',
    'spot-0',
    'spot-41',
    'spot-11-extra',
    'show',
  ]) {
    const s = await select(k)
    a.equal(s.button, '', k)
    a.ok(!s.position, k)
    details.push(s)
  }
  await form(390, 844)
  const final = await select('spot-16')
  a.ok(!final.on && final.button.includes('航拍'))
  await play.tap()
  a.equal(await play.getAttribute('aria-pressed'), 'true')
  await play.tap()
  a.equal(await play.getAttribute('aria-pressed'), 'false')
  a.equal(await p.evaluate(() => !!localStorage.getItem('open-film-campus-v2')), false)
  a.deepEqual(unknown, [])
  a.deepEqual(consoleErrors, [])
  a.ok(requests.includes(first))
  a.equal(new Set(requests).size, 5)
  a.equal(details.length, 48)
  a.equal(reaches.length, 159)
  console.log(
    'first screen',
    details.length,
    reaches.length,
    overlap.length,
    'external',
    unknown.length,
    'issues',
    JSON.stringify(overlap.slice(0, 2)),
  )
} finally {
  release()
  if (b) await b.close()
  server.closeAllConnections()
  server.close()
  fs.writeFileSync(
    out + '/checks.json',
    JSON.stringify(
      { hash: proof.hash, requests, unknown, reaches, details, frames, overlap, consoleErrors },
      null,
      2,
    ),
  )
}
a.equal(overlap.length, 0)
