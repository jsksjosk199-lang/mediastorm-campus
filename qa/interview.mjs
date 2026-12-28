// Exercise taps, keyboard, swipe, the three-shot cut and the saved pictures.
import { start } from './browser.mjs'
import { strict as a } from 'node:assert'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
const portable = process.argv.includes('--portable')
const hand = !!process.env.MOBILE
const format = hand ? 'phone' : 'desk'
const run = (process.env.PREFIX || 'session') + '-' + (portable ? 'kit' : 'web')
a.match(run, /^[a-z0-9-]+$/)
const base = 'visuals/' + run + '-' + format
const file = portable ? 'dist/开机日-访谈试镜.html' : 'docs/interview/index.html'
const digest = (p) => createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const src = { html: digest(file), rooms: {} }
for (const [room, pose] of [
  ['sofa', '15708_1580'],
  ['bar', '0_1580'],
]) {
  src.rooms[room] = new URL(
    (portable ? './影视飓风·开机日.html' : 'https://jsksjosk199-lang.github.io/mediastorm-campus/play/') +
      '#space-lounge-f00_-18578_-390_39065_' +
      pose,
    pathToFileURL(resolve(file)),
  ).href
}
const sizes = hand
  ? [
      [320, 568],
      [344, 882],
      [360, 640],
      [375, 812],
      [390, 844],
      [430, 932],
      [568, 320],
      [844, 390],
    ]
  : [
      [1024, 768],
      [768, 1024],
      [940, 720],
      [1280, 720],
      [1440, 900],
      [1920, 1080],
      [760, 800],
      [761, 800],
    ]
const { browser, page } = await start(
  {
    viewport: { width: hand ? 390 : 1440, height: hand ? 844 : 900 },
    isMobile: hand,
    hasTouch: hand,
    reducedMotion: 'reduce',
    acceptDownloads: true,
  },
  ['--disable-gpu'],
)
fs.mkdirSync(base, { recursive: true })
page.setDefaultTimeout(9600)
const report = {
  check: digest(fileURLToPath(import.meta.url)),
  file: src.html,
  format,
  run,
  portable,
  layouts: [],
  saved: [],
  requests: [],
  errors: [],
  frames: [],
  passed: false,
}
const press = async (s) => {
  const b = page.locator(s).first()
  await (hand ? b.tap() : b.click())
}
const scene = async (room) => press('[data-scene="' + room + '"]')
const dir = async (type) => press('[data-frame="' + type + '"]')
const who = async (k) => press('[data-index="' + k + '"]')
const snap = async (id) => {
  const file = base + '/' + id + '.jpg'
  await page.screenshot({ type: 'jpeg', quality: 95, path: file, fullPage: true })
  report.frames.push([id, digest(file)])
}
const loaded = async () =>
  page.waitForFunction(() =>
    Array.from(document.querySelectorAll('img[src]:not(#print)')).every(
      (m) => m.complete && m.naturalWidth > 0,
    ),
  )
page.on('request', (r) => {
  if (/^https?:/.test(r.url())) report.requests.push(new URL(r.url()).origin)
})
page.on('pageerror', (err) => report.errors.push(err.message.slice(0, 178)))
page.on('console', (m) => {
  if (m.type() === 'error') report.errors.push(m.text().slice(0, 161))
})
async function check(st) {
  await loaded()
  const status = await page.evaluate(async () => {
    const $ = (s) => document.querySelector(s)
    const key = $('#monitor').dataset.current
    const [room, type, n] = key.split('-')
    const btn = [...document.querySelectorAll('button:not(dialog button),.baseview')]
    const issues = []
    const b = btn.map((t) => t.getBoundingClientRect())
    for (let [i, el] of btn.entries()) {
      const box = b[i]
      if (
        box.left < -0.6 ||
        box.right > innerWidth + 0.6 ||
        box.height < 32 ||
        box.width < 28 ||
        el.scrollWidth > Math.ceil(box.width) + 1
      )
        issues.push([i, 'overflow', el.innerText, box.x, box.width, el.scrollWidth])
      for (let j = i + 1; j < b.length; j++)
        if (
          Math.min(box.right, b[j].right) - Math.max(box.left, b[j].left) > 2 &&
          Math.min(box.bottom, b[j].bottom) - Math.max(box.top, b[j].top) > 2
        )
          issues.push([i, 'overlap', j])
    }
    if (document.documentElement.scrollWidth > innerWidth)
      issues.push(['page', document.documentElement.scrollWidth, innerWidth])
    const img = $('#hero')
    if (img.src !== $('nav [aria-pressed=true] img').src || img.src !== window.__SET.items[key].url)
      issues.push(['stale'])
    if (Math.abs(img.naturalWidth / img.naturalHeight - (type === 'wide' ? 16 / 9 : 9 / 16)) > 0.001)
      issues.push(['shape'])
    if (
      $('nav [aria-pressed=true]').dataset.index !== n ||
      $('#rooms [aria-pressed=true]').dataset.scene !== room ||
      $('#ratio [aria-pressed=true]').dataset.frame !== type
    )
      issues.push(['pressed'])
    const rect = $('#monitor').getBoundingClientRect(),
      hero = img.getBoundingClientRect()
    if (
      hero.left < rect.left - 0.5 ||
      hero.top < rect.top - 0.5 ||
      hero.bottom > rect.bottom + 0.5 ||
      hero.right > rect.right + 0.5 ||
      getComputedStyle(img).objectFit !== 'contain'
    )
      issues.push(['image'])
    return {
      key,
      route: $('#back').href,
      issues,
      screen: [innerWidth, innerHeight],
      stage: [rect.width, rect.height],
    }
  })
  a.equal(status.key, st)
  a.equal(status.route, src.rooms[st.split('-')[0]])
  report.layouts.push(status)
  return status
}
try {
  await page.context().setOffline(true)
  await page.addInitScript(() => {
    window.received = []
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (s) => {
          if (window.delayed)
            await new Promise((ok, err) => {
              window.rejectCopy = () => err(Error('simulated waiting'))
            })
          if (window.refuse) throw Error('simulated denial')
          window.received.push(s)
        },
      },
    })
  })
  await page.goto(pathToFileURL(resolve(file)).href)
  await loaded()
  for (const [w, h] of sizes) {
    await page.setViewportSize({ width: w, height: h })
    await page.evaluate(() => window.scrollTo(0, 0))
    for (const type of ['wide', 'vertical']) {
      await dir(type)
      for (let i = 0; i < 3; i++) {
        const room = i === 1 ? 'sofa' : 'bar'
        await scene(room)
        await who(i)
        await check(room + '-' + type + '-' + i)
      }
      if ([320, 390, 568, 768, 1440].includes(w)) await snap(type + '-' + w)
    }
  }
  await page.setViewportSize({ width: hand ? 390 : 1440, height: hand ? 844 : 900 })
  for (const s of ['sofa', 'bar']) {
    await scene(s)
    for (const f of ['wide', 'vertical']) {
      await dir(f)
      await who(0)
      await check(s + '-' + f + '-0')
      await page.evaluate(() => scrollTo(0, 0))
      await snap(s + '-' + f)
      await press('#save')
      await page.locator('#dialog[open]').waitFor({ timeout: 6000 })
      await page.waitForFunction(() => document.getElementById('print').complete)
      const dim = await page.locator('#print').evaluate((a) => [a.naturalWidth, a.naturalHeight])
      a.deepEqual(dim, [1920, f === 'wide' ? 1808 : 1910])
      const dl = page.waitForEvent('download')
      await press('#download')
      const download = await dl
      const path = base + '/card-' + s + '-' + f + '.jpg'
      await download.saveAs(path)
      const size = fs.statSync(path).size
      a.ok(size > 100000)
      report.saved.push([s, f, digest(path), size, download.suggestedFilename()])
      await press('#dismiss')
      await page.waitForFunction(() => !document.querySelector('dialog').open)
      await page.keyboard.press('3')
      await check(s + '-' + f + '-2')
      await page.keyboard.press('ArrowRight')
      await check(s + '-' + f + '-0')
    }
  }
  const drag = async () => {
    await page.evaluate(() => scrollTo(0, 0))
    const b = await page.locator('#monitor').boundingBox()
    const g = await page.context().newCDPSession(page)
    for (let [type, u] of [
      ['touchStart', 0.81],
      ['touchMove', 0.66],
      ['touchMove', 0.3],
      ['touchEnd', 0],
    ]) {
      await g.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: u ? [{ x: b.x + b.width * u, y: b.y + b.height * 0.42, id: 42 }] : [],
      })
    }
    await g.detach()
  }
  if (hand) {
    await drag()
    await check('bar-vertical-1')
  }
  await press('#sequence')
  for (const i of [0, 1, 2]) {
    await page.waitForFunction(
      (n) => document.querySelector('#monitor').dataset.current === 'bar-vertical-' + n,
      i,
    )
    await check('bar-vertical-' + i)
  }
  await page.waitForFunction(() => document.querySelector('#sequence span').textContent === '切一遍')
  await press('#sequence')
  await scene('sofa')
  await page.waitForFunction(() => document.querySelector('#sequence span').textContent === '切一遍')
  await check('sofa-vertical-0')
  const share = 'https://jsksjosk199-lang.github.io/mediastorm-campus/interview/'
  const history = await page.evaluate(() => window.history.length)
  await who(1)
  await press('#copyLink')
  a.deepEqual(await page.evaluate(() => window.received), [share + '#sofa-vertical-2'])
  await page.reload()
  await loaded()
  await check('sofa-vertical-1')
  await scene('bar')
  await page.evaluate(() => {
    window.refuse = true
  })
  await press('#copyLink')
  const box = page.locator('#textLink[open] input')
  a.equal(await box.inputValue(), share + '#bar-vertical-2')
  a.ok(await box.evaluate((e) => e.selectionStart === 0 && e.selectionEnd === e.value.length))
  await press('#dismissLink')
  await page.evaluate(() => {
    window.delayed = true
  })
  await press('#copyLink')
  await page.waitForFunction(() => typeof window.rejectCopy === 'function')
  await dir('wide')
  await who(2)
  await page.evaluate(() => window.rejectCopy())
  await page.waitForTimeout(145)
  a.equal(await page.locator('dialog[open]').count(), 0)
  a.equal(await page.evaluate(() => window.history.length), history)
  await check('bar-wide-2')
  a.equal(new URL(page.url()).hash, '#bar-wide-3')
  await page.evaluate(() => {
    location.hash = '#sofa-vertical-1'
  })
  await page.waitForFunction(() => document.querySelector('#monitor').dataset.current === 'sofa-vertical-0')
  await check('sofa-vertical-0')
  await page.evaluate(() => {
    location.hash = '#bar-vertical-3-junk'
  })
  await page.waitForFunction(() => !location.hash.includes('junk'))
  const current = new URL(page.url()).hash
  a.match(current, /^#sofa-(vertical|wide)-1$/)
  report.shared = true
  a.ok(report.saved.length === 4 && new Set(report.saved.map((row) => row[2])).size === 4)
  a.deepEqual(report.requests, [])
  a.deepEqual(report.errors, [])
  const problems = report.layouts.filter((row) => row.issues.length > 0)
  a.equal(problems.length, 0, JSON.stringify(problems.slice(0, 2)))
  report.passed = true
  console.log(
    'Checked',
    format,
    report.layouts.length,
    'states including sequence and four exported pictures',
  )
} finally {
  fs.writeFileSync(base + '/report.json', JSON.stringify(report, null, 2))
  await browser.close()
}
