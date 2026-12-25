// The pin is anchored to the film, not to the canvas viewport or device pixels.
import assert from 'node:assert/strict'
import { Session, base, dims } from './session.mjs'
import { encodeCut, readMark, sampleCut } from '../game/ep-link.js'
import { startOf } from '../game/ep-splice.js'
const original = sampleCut(),
  seam = startOf(original.print, 2)
const init = () => {
  Object.defineProperty(navigator, 'clipboard', {
    value: {
      async writeText(text) {
        if (window.denied) throw Error('Test copy refusal')
        window.noteCopy = text
      },
    },
    configurable: true,
  })
}
const session = new Session({
  prefix: 'marker',
  url: base + '?manual#frame',
  device: { ...dims(1366, 768), hasTouch: true },
  init,
})
await session.execute(async (t) => {
  const p = t.page
  const data = () => t.eval(() => JSON.stringify(game.p.episode ?? null))
  const before = await data()
  const state = () => t.eval(() => [game.unit?.k, game.unit?.marker?.active, game.unit?.running])
  const check = async (w, h) => {
    await p.setViewportSize({ width: w, height: h })
    await t.tick()
    const lost = await t.eval(() => {
      const clipped = []
      const all = document.querySelectorAll(
        '.prArea button,.prArea output,.prArea input,.pinNote,.prPhoto,.filmHeader button,.filmHeader > b',
      )
      for (const el of all) {
        const r = el.getBoundingClientRect()
        if (!r.width || !r.height) continue
        if (
          r.left < -0.1 ||
          r.top < -0.1 ||
          r.bottom > innerHeight + 0.1 ||
          r.right > innerWidth + 0.1 ||
          (el.tagName === 'BUTTON' && el.scrollWidth > el.clientWidth + 2)
        ) {
          clipped.push([
            el.getAttribute('data-act') || el.className,
            r.toJSON(),
            el.scrollWidth,
            el.clientWidth,
          ])
        }
      }
      return clipped
    })
    assert.deepEqual(lost, [], w + 'x' + h + ' overflow ' + JSON.stringify(lost))
  }
  const mark = async (x, y, touch = false) => {
    const box = await p.locator('.prImage').boundingBox()
    const pos = [box.x + x * box.width, box.y + y * box.height]
    if (touch) await p.touchscreen.tap(...pos)
    else await p.mouse.click(...pos)
    await t.tick()
    assert.equal(await p.locator('.pinRing').isVisible(), true)
    const r = await p.locator('.pinRing').boundingBox()
    assert.ok(Math.abs(r.x + r.width / 2 - pos[0]) < 1.7 && Math.abs(r.y + r.height / 2 - pos[1]) < 1.7)
  }
  assert.deepEqual(await state(), [seam, true, false])
  const plate = () => t.eval(() => game.unit.ep.plate)
  const image = () =>
    t.eval(() => {
      const c = game.unit.negative.cv
      const rgb = c.getContext('2d').getImageData(c.width / 2 - 96, c.height / 2 - 96, 192, 192).data
      let h = 0
      for (let p = 0; p < rgb.length; p += 4) h = Math.imul(h ^ rgb[p], 16777619)
      return h
    })
  await t.shot('initial')
  const vintage = await image()
  assert.equal(await plate(), 1)
  await t.hit('h')
  const revised = await image()
  assert.notEqual(revised, vintage)
  assert.equal(await plate(), 2)
  await t.shot('second')
  await t.tap('cam:plate')
  assert.equal(await image(), vintage)
  assert.deepEqual(await state(), [seam, true, false])
  await t.hit('ArrowLeft')
  assert.deepEqual(await state(), [seam - 1, true, false])
  await mark(0.69, 0.294)
  await t.shot('before')
  await t.tap('cam:right')
  await mark(0.32, 0.61)
  await t.shot('after')
  await t.tap('cam:pinCopy')
  const url = await t.eval(() => window.noteCopy)
  const m = readMark(new URL(url).hash)
  assert.equal(m.point.frame, seam)
  assert.ok(Math.abs(m.point.x - 0.32 * 1023) < 2 && Math.abs(m.point.y - 0.61 * 1023) < 2)
  assert.equal(encodeCut(m.ep), encodeCut(original))
  assert.equal(await data(), before)
  await p.setViewportSize({ width: 390, height: 844 })
  await p.goto(base + '?manual&visit=pin' + new URL(url).hash, { waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.tick()
  assert.deepEqual(await state(), [seam, true, false])
  const delta = await t.eval(() => {
    const screen = document.querySelector('.prImage').getBoundingClientRect()
    const ring = document.querySelector('.pinRing').getBoundingClientRect()
    return [
      (ring.x + ring.width / 2 - screen.x) / screen.width,
      (ring.y + ring.height / 2 - screen.y) / screen.height,
    ]
  })
  assert.ok(Math.abs(delta[0] - 0.32) < 0.004 && Math.abs(delta[1] - 0.61) < 0.004, JSON.stringify(delta))
  assert.ok(await p.locator('.pinDuo').isVisible())
  assert.equal(await p.locator('.pinLoupe').isVisible(), false)
  assert.equal(
    await p.locator('.pinDuo .pinNow b').textContent(),
    await p.locator('.pinJog output').textContent(),
  )
  assert.equal(await t.eval(() => game.unit.marker.side), seam - 1)
  assert.ok(
    await t.eval(() => {
      const [a, b] = [...document.querySelectorAll('.pinDuo canvas')].map((c) => c.toDataURL())
      return a !== b && a.length > 8000 && b.length > 8000
    }),
  )
  await t.shot('received')
  await p.locator('.plateFlip').tap()
  await t.tick()
  assert.equal(await plate(), 2)
  assert.deepEqual(await t.eval(() => game.unit.marker.point), m.point)
  await t.tap('cam:pinCopy')
  const newer = await t.eval(() => window.noteCopy)
  assert.notEqual(newer, url)
  assert.equal(readMark(new URL(newer).hash).ep.plate, 2)
  assert.deepEqual(readMark(new URL(newer).hash).point, m.point)
  await t.shot('touch-flip')
  await t.tap('cam:right')
  assert.deepEqual(await state(), [seam + 1, true, false])
  await mark(0.63, 0.78, true)
  await t.shot('moved')
  await t.tap('cam:original')
  assert.deepEqual(await t.eval(() => game.unit.marker.point), m.point)
  assert.equal(await plate(), 1)
  await t.eval(() => (window.denied = true))
  await t.tap('cam:pinCopy')
  const link = p.locator('.pinBar input')
  assert.equal(await link.inputValue(), url)
  assert.equal(await link.evaluate((e) => e.selectionEnd - e.selectionStart), url.length)
  await t.shot('select')
  const sizes = [
    [320, 568],
    [443, 695],
    [467, 718],
    [721, 548],
    [701, 415],
    [360, 740],
    [430, 932],
    [568, 320],
    [844, 390],
    [780, 596],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ]
  for (const size of sizes) await check(...size)
  await t.tap('cam:edit')
  assert.equal(await t.eval(() => game.mode), 'epEdit')
  assert.equal(await t.eval(() => game.unit.k), seam)
  await t.hit('b')
  await t.hit('e')
  await t.hit('m')
  await t.hit('w')
  assert.equal(await t.eval(() => game.unit.marker.point.y), 500)
  await t.hit('Escape')
  assert.equal(await t.eval(() => game.unit.marker.active), false)
  for (const size of sizes) await check(...size)
  await t.hit('Escape')
  assert.equal(await data(), before)
  const change = async (v) =>
    t.eval(
      (hash) =>
        new Promise((resolve) => {
          window.addEventListener('hashchange', () => resolve(game.mode), { once: true })
          location.hash = hash
        }),
      v,
    )
  assert.equal(await change('#iris'), 'epShow')
  await t.tick()
  assert.equal(await plate(), 2)
  assert.deepEqual(await state(), [seam, true, false])
  await t.hit('Escape')
  assert.deepEqual(await state(), [seam, false, false])
  await t.hit('Escape')
  assert.equal(await change('#match'), 'epEdit')
  await t.hit('b')
  assert.equal(await change(new URL(url).hash), 'epEdit')
  assert.equal(await t.eval(() => game.unit.draft.join), 2)
  assert.equal(await p.locator('.screenInvite a').getAttribute('target'), '_blank')
  await p.locator('.screenInvite button').click()
  await t.hit('Escape')
  assert.equal(await change('#seat'), 'epShow')
  assert.ok(await t.eval(() => game.unit.prompt))
  await t.hit('Escape')
  assert.equal(await change(new URL(url).hash), 'epShow')
  await t.tick()
  assert.deepEqual(await t.eval(() => game.unit.marker.point), m.point)
  assert.equal(await data(), before)
  console.log(
    'Pin received on a phone, moved, restored, copied, remixed and closed.',
    sizes.length * 2,
    'layout checks. URL length',
    url.length,
  )
})
