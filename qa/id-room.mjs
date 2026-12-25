// Exercise the public controls, real rendering, save round trip and local undo.
import { Session, opts, base } from './session.mjs'
import { frameLink, readPose, firstPose } from '../game/sitting-spec.js'
import { statSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const device = opts()
const mobile = device.hasTouch
const q = new Session({
  device,
  manual: false,
  url: base + '#pass',
  prefix: process.env.PREFIX || 'sitting',
  init: () => {
    // Exercise the selectable-copy fallback without touching the OS clipboard.
    Object.defineProperty(navigator, 'clipboard', { value: undefined })
  },
})
await q.execute(async (t) => {
  const p = t.page
  const tap = async (s) => {
    const b = p.locator('[data-act="' + s + '"]:visible').first()
    if (mobile) await b.tap()
    else await b.click()
  }
  const ready = async () =>
    p.waitForFunction(() => game.mode === 'portrait' && !game.booth.needs && game.booth.set.count === 8)
  const state = async () => t.eval(() => [game.state.x, game.state.y, game.state.z, game.state.role])
  const id = async () => t.eval(() => game.booth.view.id)
  const plain = async () => t.eval(() => game.p.headshots)
  const atlas = async () => t.eval(() => window.debugGame.passes.image.toDataURL('image/png'))
  const take = async (label) => {
    const at = performance.now()
    await tap('expose')
    await p.waitForFunction(() => !!game.booth?.photo && !game.booth.busy)
    console.log(label, 'shutter', Math.round(performance.now() - at), 'ms')
    await t.shot(label, 50)
    return t.eval(() => [game.booth.photo.width, game.booth.photo.height])
  }
  const shoot = async () => t.eval(() => game.booth.view)
  const lay = async () => {
    const bad = await t.eval(() =>
      Array.from(document.querySelectorAll('.badgeRoom button,.idFoot,#idWindow'))
        .filter((b) => {
          const r = b.getBoundingClientRect()
          if (!r.width || !r.height || b.closest('#idGrid')) return false
          return (
            r.left < -1 ||
            r.top < -1 ||
            r.right > innerWidth + 1 ||
            r.bottom > innerHeight + 1 ||
            (b.matches('button') &&
              !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
          )
        })
        .map((b) => b.dataset.act || b.id || b.className),
    )
    assert.deepEqual(bad, [])
  }
  await ready()
  await p.waitForFunction(() => !document.getElementById('boot'))
  const init = await state()
  assert.deepEqual(await shoot(), firstPose())
  assert.deepEqual(await plain(), [])
  const unprinted = await atlas()
  await t.shot('open')
  await lay()
  const pane = await p.locator('#idWindow').boundingBox()
  const x = pane.x + pane.width * 0.4,
    y = pane.y + pane.height * 0.53
  const x1 = x + pane.width * 0.29,
    y1 = y - pane.height * 0.18
  if (mobile) {
    const c = await p.context().newCDPSession(p)
    const touch = (type, x, y) =>
      c.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }],
      })
    await touch('touchStart', x, y)
    await touch('touchMove', (x + x1) / 2, (y + y1) / 2)
    await touch('touchMove', x1, y1)
    await touch('touchEnd')
    await c.detach()
  } else {
    await p.mouse.move(x, y)
    await p.mouse.down()
    await p.mouse.move(x1, y1, { steps: 4 })
    await p.mouse.up()
  }
  const pose = await shoot()
  assert.ok(pose.pan >= 19 && pose.pan <= 23 && pose.elevation > 40, JSON.stringify(pose))
  await tap('gel:2')
  await tap('smile')
  await p.locator('#idTurn').focus()
  await p.keyboard.press('End')
  await p.locator('#idTurn').blur()
  await p.keyboard.press('Shift+ArrowRight')
  await ready()
  const adjusted = await shoot()
  assert.deepEqual(adjusted, { ...pose, pan: pose.pan + 6, turn: 24, smile: 0, gel: 2 })
  await t.shot('drag')
  assert.equal(await t.eval(() => typeof navigator.clipboard), 'undefined')
  await tap('shareLight')
  await p.locator('#idLink').waitFor({ state: 'visible', timeout: 5000 })
  const address = new URL(await p.locator('#idLink').inputValue())
  assert.equal(address.host, 'jsksjosk199-lang.github.io')
  assert.deepEqual(readPose(address.hash), adjusted)
  await lay()
  const [w, h] = await take('proof')
  assert.equal(w * 5, h * 4)
  assert.ok(w >= 960)
  assert.deepEqual(await plain(), [])
  await lay()
  const [file] = await Promise.all([p.waitForEvent('download'), tap('print')])
  assert.ok(file.suggestedFilename().includes('方川'))
  const jpg = await file.path()
  assert.ok(statSync(jpg).size > 45000)
  assert.equal(readFileSync(jpg).readUInt16BE(0), 0xffd8)
  await tap('wear')
  assert.deepEqual(await plain(), [frameLink(adjusted)])
  assert.ok(await t.eval(() => game.population.seated[5].face !== game.stockPhotos[17]))
  assert.equal((await atlas()) === unprinted, true, 'seated crew do not wear the roaming actors’ passes')
  await tap('again')
  await tap('pickId:23')
  assert.equal(await id(), 23)
  await tap('pick')
  assert.equal(await p.locator('#idGrid button').count(), 25)
  await t.shot('cast')
  await tap('pickId:1')
  await tap('lightZero')
  assert.deepEqual(await shoot(), firstPose(1))
  await take('staff')
  await tap('wear')
  const next = frameLink(firstPose(1))
  assert.deepEqual(await plain(), [frameLink(adjusted), next])
  assert.equal((await atlas()) === unprinted, false, 'portrait must be printed on live staff ID')
  await tap('close')
  assert.deepEqual(await state(), init)
  assert.ok(await t.eval(() => !game.booth && game.mode === 'play' && !game.portraitWarning))
  await t.eval(() => game.talk(game.population.staff[1], true))
  await tap('headshot')
  assert.equal(await id(), 1)
  await tap('close')
  assert.equal(
    await t.eval(
      () =>
        game.mode === 'chat' &&
        game.replied &&
        document.querySelector('.chatFace img').src === game.faces[1],
    ),
    true,
  )
  await p.goto(base + '?reopen=1' + address.hash)
  await t.ready()
  await ready()
  assert.deepEqual(await shoot(), adjusted)
  assert.deepEqual(await plain(), [frameLink(adjusted), next])
  assert.ok(
    await t.eval(
      () =>
        game.population.seated[5].face !== game.stockPhotos[17] && game.faces[1] !== game.stockPhotos[1],
    ),
  )
  await tap('idReset')
  await p.waitForFunction(() => game.p.headshots.length === 1)
  assert.deepEqual(await plain(), [next])
  await tap('pick')
  await tap('pickId:1')
  await tap('idReset')
  await p.waitForFunction(() => game.p.headshots.length === 0)
  assert.equal((await atlas()) === unprinted, true, 'reset must restore exact initial printed art')
  await tap('close')
  await t.eval(() => game.deskChat(game.population.seated[11]))
  await tap('headshot')
  assert.equal(await id(), 23)
  await tap('close')
  assert.ok(await t.eval(() => game.mode === 'deskChat' && game.chatId === 'worker11'))
  await t.shot('back')
  if (!mobile) {
    await p.keyboard.press('Escape')
    await p.keyboard.press('F2')
    assert.equal(await id(), 17)
    await p.keyboard.press('Escape')
  }
  console.log(mobile ? 'touch' : 'desktop', 'portrait round-trip passed', w, h)
})
