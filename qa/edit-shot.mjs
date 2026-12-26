// Real requestAnimationFrame, browser storage, touch, download and keyboard.
// Do not set a glance or a clock from the test.
import { Session, opts, base } from './session.mjs'
import { statSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const device = opts()
const mobile = !!device.hasTouch
const q = new Session({ device, manual: false, url: base + '#desk', prefix: process.env.PREFIX || 'bay' })
await q.execute(async (t) => {
  const p = t.page
  const mode = () => t.eval(() => game.mode)
  const at = () => t.eval(() => [game.state.x, game.state.y, game.state.z, game.state.role, game.state.day])
  const feed = () => t.eval(() => game.p.album.map((a) => [a.id, a.editFrame, a.caught]))
  const wait = (fn, timeout = 10500) => p.waitForFunction(fn, null, { timeout })
  const tap = async (key) => {
    const b = p.locator('[data-act="' + key + '"]:visible').first()
    if (mobile) await b.tap({ timeout: 5500 })
    else await b.click({ timeout: 5500 })
    if (['close', 'walkIn', 'album'].includes(key))
      await wait(() => !game.editShot && !document.querySelector('.jitLeaving'), 45000)
  }
  const check = async (label) => {
    const bad = await p.evaluate(() =>
      Array.from(document.querySelectorAll('#jitRig button,#jitRig input,.jitProof,.jitNote'))
        .filter((el) => {
          if (!el.offsetWidth) return false
          const r = el.getBoundingClientRect()
          return r.left < -1 || r.top < -1 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1
        })
        .map((el) => el.id || el.dataset.act),
    )
    assert.deepEqual(bad, [], label)
    await t.shot(label, 40)
  }
  await wait(() => !document.querySelector('#boot') && game.world.bayReady)
  assert.equal(await mode(), 'desk')
  const home = await at()
  await check('open')
  assert.equal(await t.eval(() => game.editShot.take.count), 0)
  // Observe canvas dimensions during a real shutter press. The full photo
  // must never be expanded again at the phone's display pixel ratio.
  await t.eval(() => {
    const original = game.gallery.frame
    game.gallery.frame = function (...args) {
      this.frame = original
      const el = game.el,
        rect = () => [el.width, el.height, game.renderer.getPixelRatio()]
      const programs = new Set(game.renderer.info.programs)
      const before = rect(),
        watch = new MutationObserver(() => {})
      watch.observe(el, { attributes: true, attributeOldValue: true, attributeFilter: ['width', 'height'] })
      const start = performance.now()
      try {
        const image = original.apply(this, args)
        const attributes = watch.takeRecords().map((r) => [r.attributeName, Number(r.oldValue)])
        window.shutterSize = {
          before,
          after: rect(),
          warm: !!game.renderer.extensions.has('KHR_parallel_shader_compile'),
          compiled: game.renderer.info.programs
            .filter((p) => !programs.has(p))
            .map((p) => p.name || p.type),
          attributes,
          width: image.width,
          height: image.height,
          ms: Math.round(performance.now() - start),
        }
        return image
      } finally {
        watch.disconnect()
      }
    }
  })
  await tap('shoot')
  assert.equal(await t.eval(() => game.editShot.proof?.hit), false)
  const measure = await t.eval(() => window.shutterSize)
  assert.deepEqual(measure.before, measure.after)
  if (measure.warm) assert.deepEqual(measure.compiled, [], 'unexpected cold shutter material')
  assert.ok(measure.width >= 1280 && measure.width * 9 === measure.height * 16)
  assert.ok(measure.attributes.length <= 4, JSON.stringify(measure))
  for (const [k, v] of measure.attributes)
    assert.ok(v <= Math.max(measure[k], measure.before[k === 'width' ? 0 : 1]))
  console.log('Shutter and display', JSON.stringify(measure))
  assert.deepEqual(await feed(), [])
  await tap('retry')
  await wait(() => game.editShot.progress < -0.774)
  const interval = await t.eval(() => game.t)
  if (mobile) {
    const pad = await p.locator('#jitView').boundingBox()
    const client = await p.context().newCDPSession(p)
    const pinch = (type, span) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          type === 'touchEnd'
            ? []
            : [-1, 1].map((s, i) => ({ x: pad.width * (0.5 + span * s), y: pad.height * 0.5, id: 9 + i })),
      })
    await pinch('touchStart', 0.119)
    await pinch('touchMove', 0.166)
    await pinch('touchMove', 0.212)
    await pinch('touchEnd')
    await wait(() => game.editShot.zoom > 0.56 && !game.editShot.drag)
    assert.ok(await t.eval(() => game.editShot.stage === 'live' && game.editShot.target < -0.59))
    await pinch('touchStart', 0.276)
    await pinch('touchMove', 0.081)
    await pinch('touchEnd')
    await wait(() => game.editShot.zoom < 0.01)
    const touch = (type, f) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: pad.width * f, y: pad.height * 0.51, id: 7 }],
      })
    await touch('touchStart', 0.1)
    for (const x of [0.25, 0.46, 0.65, 0.85]) await touch('touchMove', x)
    await touch('touchEnd')
  } else await p.keyboard.press('d')
  await wait(() => game.editShot.take.contact && game.editShot.take.aimed && game.editShot.take.hold)
  const held = await t.eval(() => [game.t, game.editShot.take.frame, game.editShot.take.holdFrame])
  assert.equal(held[1], held[2])
  await p.waitForTimeout(189)
  if (mobile) await tap('shoot')
  else await p.keyboard.press('Space')
  await wait(() => game.editShot.proof)
  const result = await t.eval(() => {
    const { frame, hit, stamp, ms } = game.editShot.proof
    return { hit, stamp, ms, w: frame.width, h: frame.height }
  })
  console.log('glance after', Math.round(1000 * (held[0] - interval)), 'ms', result)
  assert.equal(result.hit, true)
  assert.equal(result.stamp, held[1])
  assert.equal(result.w * 9, result.h * 16)
  assert.ok(result.w >= 1280)
  assert.deepEqual(await feed(), [])
  await check('proof')
  const [download] = await Promise.all([p.waitForEvent('download', { timeout: 6200 }), tap('savePrint')])
  const file = await download.path()
  assert.match(download.suggestedFilename(), /剪辑室/)
  assert.ok(statSync(file).size > 30000)
  assert.equal(readFileSync(file).readUInt16BE(0), 0xffd8)
  assert.equal(await t.eval(() => game.editShot.take.frame), held[1])
  await tap('screen')
  await wait(
    () => game.editShot?.stage === 'screen' && game.editShot.progress < -0.991 && !game.editShot.take.hold,
  )
  const saved = await feed()
  assert.equal(saved.length, 1)
  assert.deepEqual(saved[0].slice(1), [held[1], true])
  assert.equal(await t.eval(() => game.editShot.take.clip === game.editShot.proof.frame), true)
  await check('proof-on-screen')
  const resuming = await t.eval(() => game.editShot.take.frame)
  await p.waitForTimeout(211)
  assert.notEqual(await t.eval(() => game.editShot.take.frame), resuming)
  assert.equal(await t.eval(() => game.editShot.take.count), 1)
  if (mobile) {
    await tap('album')
    await wait(() => game.mode === 'album')
    assert.deepEqual(await feed(), saved)
    await p.keyboard.press('Escape')
    await wait(() => game.mode === 'play')
    await p.keyboard.press('F3')
    await wait(() => game.mode === 'desk' && game.editShot.stage === 'live')
  } else await tap('nextTake')
  await wait(() => !game.editShot.take.clip && game.editShot.stage === 'live')
  if (mobile) {
    const client = await p.context().newCDPSession(p)
    const input = (type, ...touchPoints) =>
      client.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints })
    const fire = await p.locator('#jitFire').boundingBox()
    const press = { x: fire.x + fire.width / 2, y: fire.y + fire.height / 2, id: 11 }
    const mark = (f) => ({ x: f * device.viewport.width, y: device.viewport.height / 2, id: 7 })
    await p.evaluate(() => {
      window.pressLog = []
      document.querySelector('#jitRig').addEventListener('click', (e) => {
        const button = e.target.closest('button[data-act]')
        if (button) window.pressLog.push(button.dataset.act)
      })
    })
    // No photo if the OS cancels, a second finger joins or we leave the button.
    await input('Start', press)
    await input('Cancel')
    await input('Start', press, mark(0.5))
    await input('End')
    await input('Start', press)
    await input('Move', { ...press, y: press.y - 118 })
    await input('Move', press)
    await input('End')
    assert.deepEqual(await t.eval(() => window.pressLog), [])
    assert.ok(await t.eval(() => game.editShot.stage === 'live'))
    // A fast swipe can swallow the next browser click well after the camera
    // has settled. The very first tap at this point must work exactly once.
    await input('Start', mark(0.85))
    for (const v of [0.65, 0.46, 0.25, 0.1]) await input('Move', mark(v))
    await input('End')
    await wait(() => game.editShot.progress < -0.95 && !game.editShot.drag)
    await p.waitForTimeout(940)
    await client.detach()
  }
  await tap('pan:1')
  if (mobile) assert.deepEqual(await t.eval(() => window.pressLog), ['pan:1'])
  await wait(() => game.editShot.take.count >= 1 && game.editShot.take.contact)
  await check('second')
  await wait(() => game.editShot.take.elapsed > 1.37)
  await tap('shoot')
  if (mobile) assert.deepEqual(await t.eval(() => window.pressLog), ['pan:1', 'shoot'])
  assert.equal(await t.eval(() => game.editShot.proof.hit), false)
  assert.equal(await p.locator('#jitGrade').textContent(), '按晚了')
  await tap('retry')
  await tap('close')
  assert.equal(await mode(), 'play')
  assert.deepEqual(await at(), home)
  assert.deepEqual(await feed(), saved)
  assert.equal(await t.eval(() => !!game.editShot), false)
  await p.keyboard.press('F3')
  await wait(() => game.mode === 'desk')
  await tap('walkIn')
  assert.equal(await mode(), 'play')
  assert.equal(await t.eval(() => game.state.x > 27 && game.state.z < -13), true)
  await t.shot('on-foot')
  await p.keyboard.press('f')
  await wait(() => game.mode === 'photo')
  await wait(() => game.population.seated[12].take.aimed && game.population.seated[12].take.hold)
  await t.shot('field')
  await p.keyboard.press('Escape')
  await wait(() => game.mode === 'play')
  await wait(() => !game.population.seated[12].take.hold)
  await p.keyboard.press('e')
  console.log(
    'visit',
    await mode(),
    await t.eval(() => [game.deskMate?.id, game.chatId, game.sound.errors, game.sound.played]),
  )
  assert.equal(await mode(), 'deskChat')
  await tap('workTip')
  await wait(() => game.mode === 'desk')
  await tap('close')
  await wait(() => !game.gallery.pending.size)
  const walk = await at()
  await p.goto(base + '?revisit=1#desk')
  await t.ready()
  await wait(() => game.mode === 'desk' && !document.querySelector('#boot'))
  assert.deepEqual(await feed(), saved)
  assert.equal(await t.eval(() => game.gallery.title(game.p.album[0])), '5 号楼 · 齐远的第一眼')
  assert.ok(await t.eval(async () => (await game.gallery.imageUrl(game.p.album[0].id)).length > 40000))
  await tap('close')
  assert.deepEqual(await at(), walk)
  console.log(mobile ? 'phone' : 'desktop', 'passed reload, controls, shot, field encounter')
})
