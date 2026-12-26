// Load the shipping page as a guest on a page from another origin. The
// visitor uses only visible controls. No host access to the game is needed.
import { start } from './browser.mjs'
import http from 'node:http'
import fs from 'node:fs'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const live = process.argv.includes('--public')
const mobile = !!process.env.MOBILE
async function serve(handler) {
  const s = http.createServer(handler)
  s.listen(0, '127.0.0.1')
  await once(s, 'listening')
  return { base: 'http://127.0.0.1:' + s.address().port, s }
}
const files = new Set(fs.readdirSync('docs/play').filter((n) => /^[0-9a-f]{64}\.bin$/.test(n)))
const viewed = new Set()
const site = live
  ? null
  : await serve((req, res) => {
      const path = new URL(req.url, 'http://127.0.0.1').pathname
      const leaf = path.slice(6)
      if (path === '/play/' || path === '/') {
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(fs.readFileSync(path === '/' ? 'docs/index.html' : 'docs/play/index.html'))
      } else if (path.startsWith('/play/') && files.has(leaf)) {
        res.setHeader('Content-Type', 'application/octet-stream')
        viewed.add(leaf)
        res.end(fs.readFileSync('docs/play/' + leaf))
      } else res.writeHead(404).end()
    })
const preview = live ? 'https://jsksjosk199-lang.github.io/mediastorm-campus/play/' : site.base + '/play/'
const embed = fs
  .readFileSync('docs/visit.md', 'utf8')
  .split('```html')[1]
  .split('```')[0]
  .replaceAll('https://jsksjosk199-lang.github.io/mediastorm-campus/play/', preview)
const host = await serve((req, res) => {
  if (req.url !== '/') {
    res.writeHead(204).end()
    return
  }
  res.setHeader('Content-Type', 'text/html; charset=UTF-8')
  res.end(
    '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px system-ui;background:#fff;color:#1b2021;margin:1.6vw auto;width:94vw;max-width:1200px}p{margin:.6em 0}a{display:inline-block;margin-top:12px;color:#873d24}</style><main><p>关于我们　/　互动导览</p>' +
      embed +
      '</main>',
  )
})
const { browser, page } = await start({
  viewport: mobile ? { width: 390, height: 844 } : { width: 1376, height: 850 },
  isMobile: mobile,
  hasTouch: mobile,
  deviceScaleFactor: mobile ? 1.3 : 1,
})
const errors = []
const prefix = 'visuals/embed-' + (live ? 'web' : 'local') + (mobile ? '-touch' : '')
page.on('pageerror', (e) => errors.push(e.message.slice(0, 125)))
try {
  await page.goto(host.base, { waitUntil: 'domcontentloaded' })
  const title = page.getByText('关于我们', { exact: false })
  await title.waitFor()
  const iframe = page.frameLocator('iframe')
  const walk = iframe.locator('.vtGo')
  await walk.waitFor({ timeout: live ? 230000 : 95000 })
  assert.notEqual(new URL(page.url()).origin, new URL(preview).origin)
  if (!live) assert.equal(viewed.size, files.size)
  const draw = async (key) => {
    await page.waitForTimeout(310)
    await page.screenshot({ path: prefix + '-' + key + '.jpg', type: 'jpeg', quality: 94, timeout: 60000 })
  }
  const tap = async (p) => {
    if (mobile) await p.tap({ timeout: 18500 })
    else await p.click({ timeout: 18500 })
  }
  const click = async (key) => tap(iframe.locator('[data-act="' + key + '"]:visible').first())
  const home = iframe.locator('#visitBack:visible')
  if (await iframe.getByRole('button', { name: '暂停环绕' }).isVisible()) await click('visitSpin')
  await draw('index')
  for (const [building, room, label, zone, id] of [
    [0, 2, '镜头与机身', '器材', 4],
    [1, 1, '下沉客厅', '下沉客厅', 10],
    [2, 1, '皮卡与圆镜', '前厅', 7],
  ]) {
    await click('selectHouse:' + building)
    await click('visitRoom:' + room)
    assert.equal(await iframe.locator('.vtZone').innerText(), label)
    await tap(walk)
    await home.waitFor()
    // The back control mounts during the input event. The location is
    // refreshed on the first playable frame, which may come later.
    const zoneOutput = iframe.locator('#zone')
    await zoneOutput.filter({ hasText: zone }).waitFor({ state: 'attached', timeout: 17000 })
    const place = await zoneOutput.innerText()
    assert.ok(place.includes(zone), JSON.stringify({ id, label, place, zone }))
    await draw('walk-' + id)
    await tap(home)
    await walk.waitFor()
    assert.equal(await iframe.locator('.vtZone').innerText(), label)
    assert.equal(page.url(), host.base + '/')
    console.log(id, place, 'ready in frame')
  }
  const jump = page.getByRole('link', { name: '单独打开导览' })
  assert.equal(await jump.getAttribute('href'), preview + '#visit')
  assert.deepEqual(errors, [])
  console.log(
    'Cross-origin embedded model: 3 rooms, back, host navigation and fallback passed.',
    live ? 'Pages' : 'local',
    mobile ? 'mobile' : 'desktop',
  )
} finally {
  await browser.close()
  host.s.close()
  site?.s.close()
}
