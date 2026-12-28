// No network. Hold the manifest parts in order to test real hash changes
// between invitations without allowing any game code to start.
import { start } from './browser.mjs'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
const site = 'https://studio.example.invalid/play/'
const html = fs.readFileSync('docs/play/index.html')
const bridge = '#space-slide-f00_-20627_4500_-4841_62732_-4814--ca17_35h255'
const sofa = '#space-lounge-f00_-18578_-390_39065_'
const names = [
  ['#scout', '六个机位', '拍摄', '下一处'],
  ['#spot-8', '树下见', '按 G', '树下坐坐'],
  ['#spot-39', '走滑梯', '再按 E', '坐快速滑梯'],
  [sofa + '15708_1580', '白沙发右边', '向右转', '向右划'],
  [sofa + '62498_-270', '站在吧台前', '向左转', '向左划'],
  [sofa + '0_1580', '整面墙', '向左转', '向左划'],
  [sofa + '62499_-270', '自己走一遍', 'WASD', '左侧移动'],
  ['#spot-29', '换多快', '按 G', '指一指'],
  ['#point-3', '第 3 台', '按 3', '再点 3'],
  ['#phone-7', '第 7 台', '按 G', '指一指'],
]
const mobile = !!process.env.MOBILE
const { browser, page } = await start({ reducedMotion: 'reduce', hasTouch: mobile, isMobile: mobile }, [
  '--disable-gpu',
])
const errors = []
let release,
  requests = 0,
  exiting = false
const gate = new Promise((ok) => {
  release = ok
})
page.on('pageerror', (e) => errors.push(e.message))
await page.route('**/*', async (route) => {
  const u = route.request().url().split('#')[0]
  if (u === site) return route.fulfill({ body: html, contentType: 'text/html;charset=utf-8' })
  if (u === new URL('/favicon.ico', site).href) return route.fulfill({ status: 204 })
  if (u.startsWith(site) && /^[0-9a-f]{64}\.bin$/.test(u.slice(site.length))) {
    requests++
    await gate
    assert.ok(exiting)
    return route.abort().catch(() => {})
  }
  errors.push(u)
  return route.abort()
})
page.setDefaultTimeout(8500)
fs.mkdirSync('visuals', { recursive: true })
const prefix = 'visuals/' + (process.env.PREFIX || 'entry') + (mobile ? '-touch-' : '-desk-')
const confirm = async (row) => {
  const [address, caption, key, touch] = row
  await page.evaluate((h) => {
    location.hash = h
  }, address)
  await page.waitForFunction(
    (x) => document.querySelector('#boot .sceneIntro small')?.textContent.includes(x),
    caption,
  )
  const flags = await page.evaluate(() => {
    const hint = [...document.querySelectorAll('#boot .bootGuide i')]
    const items = [...document.querySelectorAll('#boot .sceneIntro small,#boot .bootGuide i,#load')].filter(
      (x) => x.getClientRects().length && x.offsetWidth && x.offsetHeight,
    )
    const rects = items.map((x) => x.getBoundingClientRect())
    const issue = rects.filter(
      (r, i) =>
        r.left < -0.7 ||
        r.right > innerWidth + 0.7 ||
        r.top < -0.7 ||
        r.bottom > innerHeight + 0.7 ||
        items[i].scrollWidth > Math.ceil(r.width) + 2 ||
        rects
          .slice(i + 1)
          .some(
            (q) =>
              Math.min(q.right, r.right) - Math.max(q.left, r.left) > 1 &&
              Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top) > 1,
          ),
    )
    return {
      link: location.hash,
      fallback: new URL(document.querySelector('.netRepair a').href).hash,
      text: hint.map((s) => s.textContent),
      displayed: hint.map((s) => !!s.offsetWidth && !!s.offsetHeight),
      n: items.length,
      bad: issue.map((s) => s.toJSON()),
    }
  })
  assert.deepEqual(
    flags.text.map((t, i) => t.includes(i ? touch : key)),
    [true, true],
  )
  assert.equal(flags.link, address)
  if (flags.n === 3) assert.deepEqual(flags.displayed, [!mobile, mobile])
  assert.equal(flags.fallback, address)
  assert.deepEqual(flags.bad, [], JSON.stringify([address, page.viewportSize(), flags.bad]))
  assert.ok(flags.n >= 2)
}
try {
  await page.goto(site + names[0][0])
  await confirm(names[0])
  const layouts = [
    [320, 568],
    [344, 882],
    [360, 640],
    [390, 844],
    [428, 926],
    [568, 320],
    [640, 360],
    [667, 375],
    [812, 375],
    [844, 390],
    [768, 1024],
    [1280, 720],
    [1920, 1080],
  ]
  for (const [width, height] of layouts) {
    await page.setViewportSize({ width, height })
    for (const t of names) await confirm(t)
  }
  await page.evaluate((h) => {
    location.hash = h
  }, bridge)
  await page.locator('#boot[data-lens="0"]').waitFor()
  await confirm(names[4])
  await page.evaluate(() => {
    location.hash = '#pickup-rear'
  })
  await page.locator('#boot[data-pickup="2"]').waitFor()
  await confirm(names[1])
  await page.evaluate(() => {
    location.hash = '#visit'
  })
  await page.locator('#boot[data-room]').waitFor()
  await confirm(names[2])
  for (const [width, height, id] of [
    [390, 844, 3],
    [1280, 720, 0],
  ]) {
    await page.setViewportSize({ width, height })
    await confirm(names[id])
    await page.screenshot({ path: prefix + 'invite-' + width + '.jpg', type: 'jpeg', quality: 93 })
  }
  assert.ok(requests > 0)
  assert.deepEqual(errors, [])
  console.log('Before download, 10 routes,', layouts.length, 'layouts, 3 returns, manifest holds', requests)
} finally {
  exiting = true
  release()
  await browser.close()
}
