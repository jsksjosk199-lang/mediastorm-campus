// The viewer must be usable without a GPU or a live connection. The game
// target is inspected, never followed. Test focus and the user's download.
import { strict as assert } from 'node:assert'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import fs from 'node:fs'
import { start } from './browser.mjs'
import { readWalk } from '../game/walk-link.js'
import { sofa } from '../site/panorama/build.mjs'

const hosted = !process.argv.includes('--portable')
const cpu = process.argv.includes('--canvas')
const mobile = !!process.env.MOBILE
const prefix =
  'visuals/' +
  (process.env.PREFIX || 'pose') +
  '-' +
  [hosted ? 'web' : 'offline', cpu ? 'canvas' : 'gl', mobile ? 'phone' : 'desk'].join('-')
const entry = pathToFileURL(resolve(hosted ? 'docs/turn/index.html' : 'dist/开机日-选景单.html')).href
const online = 'https://jsksjosk199-lang.github.io/mediastorm-campus/play/'
const game = hosted ? online : pathToFileURL(resolve('dist/影视飓风·开机日.html')).href
const browserTest = await start({
  viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 },
  isMobile: mobile,
  hasTouch: mobile,
  acceptDownloads: true,
  reducedMotion: 'reduce',
})
const { browser, page } = browserTest
fs.mkdirSync('visuals', { recursive: true })
const errors = [],
  outbound = []
page.setDefaultTimeout(20000)
page.on('pageerror', (e) => errors.push(e.message))
page.on('request', (r) => {
  if (/^https?:/.test(r.url())) outbound.push(r.url())
})
const tap = async (s) => {
  const v = page.locator(s).first()
  await (mobile ? v.tap() : v.click())
}
const show = async () => page.waitForFunction(() => document.getElementById('stage').dataset.ready === '1')
const active = async () =>
  page.evaluate(() => ({
    view: document.getElementById('go').href,
    fragment: location.hash,
    motion: document.getElementById('stage').dataset.paint,
    current: document.getElementById('heading').textContent,
    copy: window.taken || '',
  }))
const same = async () => {
  const r = await active(),
    p = readWalk(new URL(r.view).hash)
  assert.ok(r.view.startsWith(game))
  assert.ok(p.room.id === 'lounge' && p.mode === 1 && !p.cast && p.day === 0)
  assert.deepEqual([p.pose.x, p.pose.y, p.pose.z], [-18.578, -0.39, 39.065])
  if (r.fragment) assert.ok(r.view.endsWith(r.fragment.slice(6)))
  return r
}
const image = () =>
  page.waitForFunction(() => {
    const a = document.getElementById('storePair')
    const pic = document.getElementById('exportImg')
    return (
      pic.complete &&
      pic.naturalWidth === 1600 &&
      pic.naturalHeight === 1760 &&
      a.getAttribute('aria-disabled') === 'false' &&
      pic.src === a.href
    )
  })
try {
  await page.context().setOffline(true)
  await page.addInitScript((cpu) => {
    if (cpu) {
      const orig = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...options) {
        return type === 'webgl2' ? null : orig.call(this, type, ...options)
      }
    }
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (s) => {
          if (window.denied) throw Error('test')
          window.taken = s
        },
      },
    })
  }, cpu)
  await page.goto(entry)
  await show()
  const home = await same()
  assert.equal(home.view, game + sofa)
  assert.equal(home.motion, cpu ? 'canvas' : 'webgl')
  const length = await page.evaluate(() => history.length)
  const labels = ['白沙发', '吧台', '门厅', '长窗']
  for (let i = 0; i < 4; i++) {
    await tap('#angles button:nth-child(' + (i + 1) + ')')
    await page.waitForFunction(
      (label) => document.getElementById('heading').textContent === label,
      labels[i],
    )
    const q = await same()
    assert.equal(q.current, labels[i])
    if (i === 1) await page.screenshot({ path: prefix + '-counter.jpg', type: 'jpeg', quality: 96 })
  }
  assert.equal(await page.evaluate(() => history.length), length)
  await page.keyboard.press('1')
  await page.keyboard.press('ArrowLeft')
  const tilted = await same()
  assert.notEqual(tilted.view, home.view)
  await page.reload()
  await show()
  assert.equal((await same()).view, tilted.view)
  await tap('#copy')
  const copied = await same()
  const shared = hosted
    ? 'https://jsksjosk199-lang.github.io/mediastorm-campus/turn/' + copied.fragment
    : online + new URL(copied.view).hash
  assert.ok(!shared.includes('file:') && new URL(shared).protocol === 'https:')
  assert.equal(copied.copy, shared)
  await page.evaluate(() => (window.denied = true))
  await tap('#copy')
  const field = page.locator('#manual input:visible')
  assert.equal(await field.inputValue(), shared)
  assert.ok(await field.evaluate((e) => e.selectionStart === 0 && e.selectionEnd === e.value.length))
  await tap('#back')
  await page.waitForFunction(() => document.activeElement.id === 'copy')
  await page.keyboard.press('1')
  await tap('#sheet')
  await image()
  const history = []
  for (const side of [1, 2, -1]) {
    await tap('[data-dir="' + side + '"]')
    await image()
    const download = page.waitForEvent('download')
    await tap('#storePair')
    const f = await download
    assert.match(f.suggestedFilename(), /开机日.*\.jpg$/)
    const path = prefix + '-' + side + '.jpg'
    await f.saveAs(path)
    const jpg = fs.readFileSync(path)
    assert.ok(jpg.length > 85000 && jpg.readUInt16BE(0) === 0xffd8)
    history.push(jpg.length)
  }
  assert.equal(new Set(history).size, 3)
  await page.screenshot({ path: prefix + '-dialog.jpg', type: 'jpeg', quality: 95 })
  await tap('#dismiss')
  await page.waitForFunction(() => document.activeElement.id === 'sheet')
  assert.equal(await page.locator('#storePair').getAttribute('href'), null)
  await tap('#sheet')
  await image()
  await page.evaluate(() => {
    location.hash = '#look-0_1580'
  })
  await page.waitForFunction(
    () => !document.getElementById('board').open && document.getElementById('go').href.endsWith('_0_1580'),
  )
  assert.equal(await page.locator('#storePair').getAttribute('href'), null)
  const shifted = await same()
  assert.equal(shifted.current, '吧台')
  assert.deepEqual(errors, [])
  assert.deepEqual(outbound, [])
  console.log('Lounge preview, four directions, copy, recovery and three saved sheets', prefix, history)
} finally {
  await browser.close()
}
