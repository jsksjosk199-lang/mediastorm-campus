// Two hand-off perspectives with the ordinary keyboard and touch controls.
// Clipboard access is replaced by a local test double, preserving the host.
import { Session, base, opts } from './session.mjs'
import { readRelay } from '../game/turnover.js'
import assert from 'node:assert/strict'
const mobile = !!process.env.MOBILE
const hash = mobile ? '#relay-16' : '#relay-09'
const session = new Session({
  url: base + '?manual' + hash,
  device: opts(),
  prefix: process.env.PREFIX || 'editor-recipe',
  init: () => {
    window.copied = []
    window.copyPermission = true
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (value) => {
          if (!window.copyPermission) throw Error('Not available')
          window.copied.push(value)
        },
      },
    })
  },
})
await session.execute(async (t) => {
  const p = t.page,
    dimensions = p.viewportSize()
  const spot = readRelay(hash),
    right = spot.order.indexOf(spot.slot),
    wrong = (right + 1) % 3
  const expectedURL = 'https://jsksjosk199-lang.github.io/mediastorm-campus/play/' + hash
  const hit = async (s) => {
    const el = p.locator(s + ':visible').first()
    if (mobile) await el.tap({ timeout: 18000 })
    else await el.click({ timeout: 18000 })
    await t.tick(0.028)
  }
  const button = (n) => hit('[data-act="relay:' + n + '"]')
  const key = async (code) => {
    await p.keyboard.press(code)
    await t.tick(0.04)
  }
  const state = () =>
    t.eval(() => {
      const g = game,
        r = g.relay,
        f = r?.run
      return {
        rolled: f?.order,
        at: f?.slot,
        tries: f?.tries,
        answered: f?.selected,
        stage: f?.key,
        role: g.state.role,
        tab: r?.dialog?.open === true,
        visible: document.querySelectorAll('dialog[open]').length,
        copies: window.copied,
        origin: r?.origin.role,
        player: [g.state.x, g.state.z],
        photos: g.p.album.length,
        got: r?.received,
        active: document.activeElement?.className,
        mode: g.mode,
      }
    })
  async function fit(title) {
    const d = await t.eval(() => {
      let b = (el) => el.getBoundingClientRect(),
        sheet = document.querySelector('dialog[open]')
      const selectors = sheet ? 'button,input' : '#sRig header button,#sButtons button,#sRoll button'
      const list = Array.from((sheet || document).querySelectorAll(selectors)).filter((x) => x.offsetWidth)
      const crossed = []
      for (const [j, x] of list.entries()) {
        const r = b(x),
          point = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
        if (
          !x.contains(point) ||
          r.width < 28 ||
          r.height < 28 ||
          r.top < -0.5 ||
          r.left < -0.5 ||
          r.bottom > innerHeight + 0.5 ||
          r.right > innerWidth + 0.5 ||
          (x.tagName === 'BUTTON' && x.scrollWidth > x.clientWidth + 2)
        )
          crossed.push([x.innerText, x.className, [r.left, r.top, r.width, r.height]])
        for (const y of list.slice(j + 1)) {
          const a = b(y)
          if (
            Math.min(r.bottom, a.bottom) - Math.max(r.top, a.top) > 1 &&
            Math.min(r.right, a.right) - Math.max(r.left, a.left) > 1
          )
            crossed.push(['overlap', x.innerText, y.innerText])
        }
      }
      return {
        crossed,
        views: list.length,
        w: innerWidth,
        h: innerHeight,
        spill: sheet && [sheet.scrollWidth - sheet.clientWidth, sheet.scrollHeight - sheet.clientHeight],
      }
    })
    assert.ok(d.views > 0)
    if (d.crossed.length || d.spill?.some((z) => z > 2)) throw Error(title + ' ' + JSON.stringify(d))
    return d
  }
  const variants = mobile
    ? [
        [320, 568],
        [360, 740],
        [390, 844],
        [430, 932],
        [568, 320],
        [667, 375],
        [812, 375],
        [844, 390],
      ]
    : [
        [1024, 576],
        [1280, 720],
        [1440, 900],
        [942, 784],
        [738, 915],
        [820, 474],
      ]
  const sizes = async (title) => {
    for (const [width, height] of variants) {
      await p.setViewportSize({ width, height })
      await t.tick(0.01)
      await fit(title)
    }
    await p.setViewportSize(dimensions)
    await t.tick(0.01)
  }
  const start = await state()
  assert.equal(start.stage, 'find')
  assert.equal(start.role, 5)
  assert.equal(start.at, spot.slot)
  assert.deepEqual(start.rolled, spot.order)
  assert.ok(start.tab && start.got && start.visible === 1)
  assert.equal(start.tries, 0)
  assert.deepEqual(start.copies, [])
  assert.equal(start.photos, 0)
  const same = await t.eval(() => {
    const shot = game.relay.photo,
      cv = document.querySelector('dialog canvas')
    const test = document.createElement('canvas')
    test.width = cv.width
    test.height = cv.height
    test.getContext('2d').drawImage(shot, 0, 0, test.width, test.height)
    return test.toDataURL() === cv.toDataURL() && cv.toDataURL().length > 43000
  })
  assert.ok(same, 'receipt shows the actual rebaked negative')
  await t.shot('note', 64)
  await key('1')
  await key('r')
  await key('ArrowRight')
  assert.deepEqual(await state(), start)
  await sizes('preview')
  await hit('.ticketGo')
  await fit('contact sheet')
  await t.shot('choices', 57)
  if (mobile) await button('pick' + wrong)
  else await key(String(wrong + 1))
  const missed = await state()
  assert.equal(missed.tries, 1)
  assert.equal(missed.answered, wrong)
  if (mobile) await button('again')
  else await key('r')
  assert.ok((await state()).tab)
  await key('Escape')
  assert.equal((await state()).stage, 'find')
  assert.deepEqual((await state()).rolled, spot.order)
  await button('share')
  const input = p.locator('#deliveryURL')
  assert.equal(await input.inputValue(), expectedURL)
  await sizes('sharing')
  await t.shot('send', 65)
  await t.eval(() => (window.copyPermission = false))
  await hit('.ticketGo')
  assert.deepEqual((await state()).copies, [])
  assert.ok(await input.evaluate((el) => el.selectionStart === 0 && el.selectionEnd === el.value.length))
  assert.match(await p.locator('.ticketResult').innerText(), /选中/)
  await t.eval(() => (window.copyPermission = true))
  await hit('.ticketGo')
  assert.equal(await p.locator('.ticketGo').innerText(), '已复制')
  assert.deepEqual((await state()).copies, [expectedURL])
  await hit('.ticketBack')
  await sizes('find')
  if (mobile) await button('pick' + right)
  else await key(String(right + 1))
  const done = await state()
  assert.equal(done.stage, 'done')
  assert.equal(done.tries, 2)
  assert.equal(done.answered, right)
  assert.ok(await t.eval(() => game.relay.photo === game.relay.clip))
  await sizes('done')
  await t.shot('answer', 61)
  if (mobile) await button('share')
  else await key('c')
  assert.equal(await input.inputValue(), expectedURL)
  await key('Escape')
  assert.equal((await state()).visible, 0)
  await button('again')
  const fresh = await state()
  assert.equal(fresh.stage, 'photo')
  assert.ok(!fresh.got)
  assert.equal(fresh.role, 2)
  assert.equal(await p.locator('.passShift').count(), 0)
  await button('next')
  for (let i = 0; i < 5; i++) {
    await button('next')
    const stage = await t.eval(() => game.relay.run.index)
    for (let tick = 0; tick < 42; tick++) {
      await t.eval(() => {
        let g = game
        const axes = { fw: 0, rt: 0, up: 0, run: false, looking: false }
        for (let j = 0; j < 8; j++) g.update(1 / 60, axes)
      })
      if ((await t.eval(() => game.relay.run.index)) !== stage) break
    }
    await t.tick(0.01)
  }
  const newDesk = await state()
  assert.equal(newDesk.stage, 'find')
  assert.ok(!newDesk.got)
  await button('share')
  assert.deepEqual(readRelay((await input.inputValue()).slice(-9)), {
    slot: newDesk.at,
    order: newDesk.rolled,
  })
  await key('Escape')
  await key('Escape')
  const end = await state()
  assert.equal(end.mode, 'play')
  assert.equal(end.visible, 0)
  assert.equal(end.photos, start.photos)
  assert.equal(end.role, start.origin)
  assert.deepEqual(end.player, start.player)
  assert.deepEqual(end.copies, [expectedURL])
  assert.deepEqual(t.errors, [])
  console.log(
    'Shared shift: preview, wrong pick, same order, clipboard fallback, answer, retake, clean exit passed',
    variants.length,
  )
})
