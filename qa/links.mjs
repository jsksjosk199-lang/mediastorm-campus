// Run the shared game as a player would. Never touch the system clipboard.
import { Session, fileUrl } from './session.mjs'
import assert from 'node:assert/strict'
const base = process.env.GAME_URL || fileUrl('dist/影视飓风·开机日.html')
const s = new Session({
  url: base + '#spot-39',
  manual: false,
  init: () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        async writeText(v) {
          window.mockLink = v
        },
      },
    })
  },
})
const canonical = 'https://jsksjosk199-lang.github.io/mediastorm-campus/'
await s.execute(async (t) => {
  const p = t.page
  const loaded = () => p.locator('#boot').waitFor({ state: 'hidden' })
  const spot = async (name) => assert.equal(await p.locator('.station h2').textContent(), name)
  const load = async (hash) => {
    await p.evaluate((h) => history.replaceState(null, '', h), hash)
    await p.reload({ waitUntil: 'domcontentloaded' })
    await t.ready()
    await loaded()
  }
  const position = () =>
    p.evaluate(() => {
      const { x, y, z, role, day } = JSON.parse(localStorage.getItem('open-film-campus-v2')).last
      return [x, y, z, role, day]
    })
  await loaded()
  await spot('快速滑梯起点')
  await t.tap('stopLink')
  assert.equal(await t.eval(() => window.mockLink), canonical + '#spot-39')
  await p.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined })
  })
  await t.hit('ArrowRight')
  await spot('弯道滑梯起点')
  await t.tap('stopLink')
  const fallback = p.locator('.stopUrl')
  assert.equal(await fallback.inputValue(), canonical + '#spot-40')
  assert.match(await fallback.inputValue(), /^https:\/\/[^?#]+\/#spot-40$/)
  await t.tap('stopLink')
  assert.equal(await fallback.count(), 0)
  for (const [w, h] of [
    [320, 568],
    [360, 800],
    [390, 844],
    [568, 320],
    [940, 690],
    [1280, 720],
  ]) {
    await p.setViewportSize({ width: w, height: h })
    const hits = await p.evaluate(() => {
      const rects = [...document.querySelectorAll('.stopHead > *')].map((x) => x.getBoundingClientRect())
      return rects.filter(
        (r, i) =>
          r.left < 0 || r.right > innerWidth || r.width < 20 || (i > 0 && r.left < rects[i - 1].right),
      ).length
    })
    assert.equal(hits, 0, 'header clipped at ' + w)
  }
  await t.hit('ArrowLeft')
  await t.hit('e')
  await t.hit('e')
  await p.locator('#rideMeter:visible').waitFor()
  await t.hit('v')
  await t.hit('Escape')
  await p.locator('#rideMeter:visible').waitFor({ state: 'hidden' })
  await t.hit('3')
  await p.waitForFunction(() => document.querySelector('#idcard').innerText.includes('摄影师'))
  const landing = await position()
  assert.equal(landing[3], 2)
  await load('#spot-36')
  await spot('定焦镜头的刻度')
  assert.deepEqual(await position(), landing)
  await t.hit('Escape')
  await p.locator('#task:visible').waitFor()
  assert.deepEqual(await position(), landing)
  await load('#spot-99')
  assert.equal(await p.locator('.station').count(), 0)
  assert.deepEqual(await position(), landing)
  console.log(
    'Shared views, copy fallback, six layouts, slide shortcuts, save protection and invalid URL passed',
  )
})
