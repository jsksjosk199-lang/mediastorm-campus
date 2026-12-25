// End-to-end tests for the online package. Serve only known test files,
// on a throwaway loopback port. Inject transport failures on the server,
// leaving the player, HTTP cache, digest checks and rendering unmodified.
import fs from 'node:fs'
import http from 'node:http'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { start } from './browser.mjs'
import { split } from '../site/online.mjs'
const source = fs.readFileSync('docs/index.html', 'utf8')
const html = fs.readFileSync('docs/play/index.html')
const { manifest, files } = split(source)
const names = [...files.keys()]
assert.equal(files.size, manifest.map.length)
assert.ok(names.length > 4)
assert.ok(html.byteLength < 960000)
assert(html.includes(manifest.hash))
assert.deepEqual(fs.readFileSync('dist/影视飓风·开机日.html'), Buffer.from(source))
for (const [name, bytes] of files) assert.deepEqual(fs.readFileSync('docs/play/' + name), bytes)
const variant = split(source.replace('<script>', '<script>/* slight code change */'))
let shared = 0
for (const [file, bytes] of variant.files) if (files.has(file)) shared += bytes.length
assert(variant.manifest.hash !== manifest.hash)
assert(shared > manifest.length * 0.75)
console.log(
  'first page',
  html.byteLength,
  'verified parts',
  files.size,
  'shared after code-only edit',
  ((100 * shared) / manifest.length).toFixed(1) + '%',
)
const counts = names.map(() => 0)
let fault = 'damaged'
let single = 0
const held = []
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  const send = (type, bytes, cache = 'no-store') => {
    if (res.destroyed) return
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': bytes.length, 'Cache-Control': cache })
    res.end(bytes)
  }
  if (url.pathname === '/demo/play/' || url.pathname === '/demo/play/index.html')
    return send('text/html;charset=utf-8', html)
  if (url.pathname === '/demo/') {
    single++
    return send('text/html;charset=utf-8', Buffer.from('<body id="backup">fallback route</body>'))
  }
  if (url.pathname === '/favicon.ico') return res.writeHead(204).end()
  const key = url.pathname.split('/').at(-1)
  if (url.pathname !== '/demo/play/' + key || !files.has(key)) return res.writeHead(404).end()
  const i = names.indexOf(key)
  counts[i]++
  const sendPart = (b, cache = 'no-store') => send('application/octet-stream', b, cache)
  const bytes = files.get(key)
  if (fault === 'damaged') {
    if (i === 1) return sendPart(bytes.subarray(0, bytes.length - 2))
    if (i === 3) {
      const bad = Buffer.from(bytes)
      bad[50] ^= 7
      return sendPart(bad)
    }
    if (i === 4 && counts[i] === 1) return sendPart(Buffer.concat([bytes, Buffer.alloc(1)]))
  }
  if (fault === 'cut' && i > 1) {
    held.push(res)
    return
  }
  sendPart(bytes, 'public, max-age=7200, immutable')
})
const output = 'visuals/' + (process.env.PREFIX || 'network')
fs.mkdirSync('visuals', { recursive: true })
const shots = []
const capture = async (page, name) => {
  const rects = await page.evaluate(() => {
    const els = ['#load', '.netRepair button', '.netRepair a', '.sceneIntro strong']
    return els.map((s) => {
      const { left, top, width, height } = document.querySelector(s).getBoundingClientRect()
      return [left, top, width, height].map(Math.round)
    })
  })
  const { width, height } = page.viewportSize()
  for (const [x, y, w, h] of rects) {
    assert(
      w >= 18 && h >= 9 && x >= -1 && y >= -1 && x + w <= width + 1 && y + h <= height + 1,
      [name, width, height, JSON.stringify(rects)].join(' '),
    )
  }
  const [label, button, link] = rects
  assert(button[3] >= 40 && link[3] >= 40)
  const overlap = (a, b) =>
    Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]) > 2 &&
    Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]) > 2
  assert(!overlap(label, button) && !overlap(label, link) && !overlap(button, link))
  await page.screenshot({ path: output + '-' + name + '.jpg', quality: 91, type: 'jpeg' })
  shots.push({ name, width, height, rects })
}
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = 'http://127.0.0.1:' + server.address().port + '/demo/'
const { browser, page } = await start({ viewport: { width: 1280, height: 720 } })
const errors = []
const watch = (p) => {
  p.setDefaultTimeout(130000)
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 150)))
  p.on('request', (r) => {
    if (r.url().startsWith('http') && !r.url().startsWith(origin)) errors.push('unexpected origin')
  })
}
const shotGame = async (p, name) => {
  await p.waitForSelector('body[data-ok="1"]', { state: 'attached' })
  await p.waitForSelector('#boot', { state: 'detached' })
  await p.locator('#game').waitFor({ state: 'visible' })
  const out = await p.evaluate(() => ({
    scripts: [...document.scripts].filter((s) => s.textContent.length > 1000000).length,
    canvas: document.querySelector('#game').width,
    tour: document.getElementById('tourSheet')?.naturalWidth || 0,
    location: location.hash,
    editor: document.getElementById('jitRig')?.getAttribute('aria-label'),
    repair: !!document.querySelector('.netRepair'),
  }))
  console.log(name, out)
  assert.equal(out.scripts, 1)
  assert(out.canvas > 0 && out.tour > 0 && !out.repair)
  await p.screenshot({ path: output + '-' + name + '.jpg', type: 'jpeg', quality: 92 })
  return out
}
try {
  watch(page)
  const url = origin + 'play/?from=smoke#desk'
  await page.goto(url)
  const resume = page.getByRole('button', { name: '继续下载' })
  await resume.waitFor()
  assert.equal(await page.locator('#load').textContent(), '剩余 2 份素材未能载入')
  assert.equal(await page.locator('.netRepair a').getAttribute('href'), origin + '?from=smoke#desk')
  assert.deepEqual(
    counts,
    counts.map((_, i) => (i === 1 || i === 3 ? 3 : i === 4 ? 2 : 1)),
  )
  assert.equal(await page.locator('body').getAttribute('data-ok'), null)
  assert.equal(single, 0)
  for (const [width, height] of [
    [1280, 720],
    [320, 568],
    [390, 844],
    [844, 390],
    [667, 320],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height })
    await capture(page, 'partial-' + width)
  }
  fault = 'ok'
  await resume.evaluate((button) => {
    button.click()
    button.click()
  })
  const first = await shotGame(page, 'desk')
  assert.equal(first.location, '#desk')
  assert.equal(first.editor, '剪辑室抓拍')
  assert.deepEqual(
    counts,
    counts.map((_, i) => (i === 1 || i === 3 ? 4 : i === 4 ? 2 : 1)),
  )
  const after = [...counts]
  assert.equal(single, 0)
  await page.goto('about:blank')
  // Another deep link should use the same cached parts.
  await page.goto(origin + 'play/?from=again#spot-28')
  await page.waitForSelector('body[data-ok="1"]', { state: 'attached' })
  assert.deepEqual(counts, after, 'Repeat visits should reuse the cached content')
  assert.equal(page.url(), origin + 'play/?from=again#spot-28')
  await page.goto('about:blank')
  console.log('bad length + wrong digest + resume + repeat', after)
  // Keep the first two downloads in memory. Interrupt the remaining ones,
  // reconnect and verify the same button resumes on a touch-only viewport.
  fault = 'cut'
  counts.fill(0)
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  watch(phone)
  await phone.goto(origin + 'play/#spot-28')
  const floor = Math.floor(((manifest.map[0][1] + manifest.map[1][1]) / manifest.length) * 100)
  await phone.waitForFunction(
    (goal) => Number(document.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')) >= goal,
    floor,
  )
  await phone.context().setOffline(true)
  for (const response of held) response.destroy()
  const carry = phone.getByRole('button', { name: '继续下载' })
  await carry.waitFor()
  assert((await phone.locator('#load').textContent()).includes('网络已断开'))
  assert.equal(await phone.locator('body').getAttribute('data-ok'), null)
  await capture(phone, 'offline')
  fault = 'ok'
  await phone.context().setOffline(false)
  await carry.tap()
  const phoneView = await shotGame(phone, 'touch')
  assert.equal(phoneView.location, '#spot-28')
  assert.equal(counts[0], 1)
  assert.equal(counts[1], 1)
  assert.equal(single, 0)
  await phone.close()
  // Without streaming gzip or Web Crypto, continue to the offline document.
  const complete = [...counts]
  for (const missing of ['DecompressionStream', 'crypto']) {
    const simple = await browser.newPage()
    watch(simple)
    await simple.addInitScript((key) => Object.defineProperty(window, key, { value: undefined }), missing)
    await simple.goto(origin + 'play/index.html?t=2#spot-24', { waitUntil: 'commit' })
    await simple.locator('#backup').waitFor()
    assert.equal(simple.url(), origin + '?t=2#spot-24')
    await simple.close()
  }
  assert.equal(single, 2)
  assert.deepEqual(counts, complete)
  assert.deepEqual(errors, [])
  const report = {
    parts: names.length,
    first,
    phoneView,
    after,
    complete,
    shared,
    hash: manifest.hash,
    shots,
    errors,
  }
  fs.writeFileSync(output + '.json', JSON.stringify(report, null, 2))
  console.log('Interruption, corrupt part, retry, reuse, fallback & touch passed')
} finally {
  for (const response of held) response.destroy()
  await browser.close()
  server.closeAllConnections?.()
  server.close()
}
