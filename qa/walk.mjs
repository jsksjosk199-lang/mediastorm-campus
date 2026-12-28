// Space tours must have independent camera and cast states, with real movement,
// correct shadow passes and an explicit opt-in to changing the player's save.
import { strict as assert } from 'node:assert'
import { Session, base, dims } from './session.mjs'
import { readWalk, walkRooms } from '../game/walk-link.js'
const mobile = !!process.env.MOBILE
const click = mobile ? 'tap' : 'click'
const t = new Session({
  url: base + '?manual&walk-preview#space',
  device: mobile
    ? { ...dims(390, 844), hasTouch: true, isMobile: true, deviceScaleFactor: 1.3 }
    : dims(1440, 900),
  prefix: process.env.PREFIX || 'walk-' + (mobile ? 'phone' : 'desk'),
})
await t.execute(async (t) => {
  const p = t.page
  const hit = async (act) => {
    await p
      .locator('[data-act="' + act + '"]:visible')
      .first()
      [click]()
    await t.tick(0.05)
  }
  const snap = () =>
    t.eval(() => {
      const g = game,
        a = g.state,
        b = g.wander
      const root = g.population.root
      const visible = []
      root.traverseVisible((o) => {
        if (o.isMesh) visible.push(o.id)
      })
      const broken = [...document.querySelectorAll('.walkShow button,.vtEmpty')]
        .filter((el) => {
          if (!el.offsetWidth || !el.offsetHeight || el.closest('[inert]')) return false
          const r = el.getBoundingClientRect()
          return (
            r.left < -0.4 ||
            r.top < -0.4 ||
            r.bottom > innerHeight + 0.5 ||
            r.right > innerWidth + 0.5 ||
            el.scrollWidth > el.clientWidth + 2 ||
            !el.contains(document.elementFromPoint(r.left + r.width * 0.5, r.top + r.height * 0.5))
          )
        })
        .map((el) => [el.dataset.act, el.clientWidth, el.scrollWidth])
      return {
        broken,
        play: g.mode === 'play',
        active: !!b,
        hash: location.hash,
        camera: [...g.camera.position.toArray(), ...g.camera.quaternion.toArray(), g.camera.fov],
        mode: a.mode,
        day: a.day,
        cast: b?.cast,
        room: b?.room?.id,
        person: root.visible && g.population.player[a.role].group.visible,
        visible: visible.length,
        root: root.visible,
        overlays: ['hud', 'labels', 'interact'].filter((id) => document.getElementById(id).offsetWidth),
        eq: JSON.stringify(g.p.visits),
        pose: [a.x, a.y, a.z, a.yaw, a.pitch],
        save: JSON.stringify(g.p.last),
        origin: b ? { ...b.origin } : null,
        hints: g.nearPin()?.name,
        quiet: b?.bare,
        notice: b?.place.textContent,
        qr: b?.panel.hidden,
      }
    })
  const a = await snap()
  console.log('Entry', a.mode, a.notice, a.room)
  assert.ok(a.play && a.active && !a.cast && a.mode === 1 && !a.root)
  assert.equal(a.visible, 0)
  assert.deepEqual(a.overlays, [])
  assert.deepEqual(a.broken, [])
  assert.equal(a.room, 'main')
  await t.shot('first')
  const original = await snap()
  await hit('walkCast')
  const first = await snap()
  assert.ok(first.cast && first.root && !first.person)
  assert.deepEqual(first.camera, original.camera)
  await hit('view')
  const third = await snap()
  assert.ok(third.mode === 0 && third.person && third.visible > 0)
  assert.notDeepEqual(third.camera, first.camera)
  await t.shot('third')
  await hit('walkCast')
  const clear = await snap()
  assert.equal(clear.visible, 0)
  assert.deepEqual(clear.camera, third.camera)
  assert.equal(clear.hints, undefined)
  await t.shot('tracking-empty')
  await t.hit('v')
  assert.equal((await snap()).mode, 2)
  assert.equal((await snap()).visible, 0)
  await t.hit('k')
  assert.ok((await snap()).person)
  await t.hit('1')
  assert.equal((await snap()).mode, 1)
  await t.hit('k')
  assert.equal((await snap()).visible, 0)
  for (const id of ['5', '3', 'kit']) {
    await hit('walkRoom:' + id)
    const here = await snap()
    assert.equal(here.room, id)
    assert.equal(here.mode, 1)
    assert.deepEqual(here.broken, [])
    assert.equal(here.visible, 0)
    await t.shot(id)
    await t.hit('2')
    const locked = await snap()
    assert.equal(locked.visible, 0)
    assert.notDeepEqual(locked.camera, here.camera, id + ' should have room for a dolly')
    await t.hit('k')
    const cast = await snap()
    assert.ok(cast.person, id + ' must keep the player in frame')
    assert.deepEqual(cast.camera, locked.camera)
    await t.shot(id + '-cast')
    await t.hit('k')
    await t.hit('1')
  }
  if (mobile) {
    for (const [width, height] of [
      [320, 568],
      [360, 780],
      [568, 320],
      [667, 375],
      [844, 390],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height })
      await t.tick(0.05)
      assert.deepEqual((await snap()).broken, [], width + ' x ' + height)
      if (width === 320 || height === 375) await t.shot('layout-' + width)
    }
  }
  await hit('quiet')
  assert.ok((await snap()).quiet)
  if (mobile) await p.touchscreen.tap(228, 330)
  else await p.mouse.click(712, 385)
  await t.tick()
  assert.ok(!(await snap()).quiet)
  await hit('walkRoom:main')
  const start = (await snap()).pose
  const startLink = new URL(p.url()).hash
  const historyLength = await t.eval(() => history.length)
  if (mobile) {
    const pad = await p.locator('#joy').boundingBox()
    assert.ok(pad && pad.y > 0)
    const cdp = await p.context().newCDPSession(p)
    const padAt = async (type, x, y) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 23 }],
      })
    await padAt('touchStart', pad.x + pad.width / 2, pad.y + pad.height / 2)
    await padAt('touchMove', pad.x + pad.width / 2, pad.y + 5)
    await t.tick(0.22)
    await padAt('touchEnd')
    await cdp.detach()
  } else {
    await p.keyboard.down('w')
    await t.tick(0.22)
    await p.keyboard.up('w')
    await p.mouse.move(684, 466)
    await p.mouse.down()
    await p.mouse.move(774, 476, { steps: 4 })
    await p.mouse.up()
  }
  await t.tick()
  await p.waitForFunction(() => game.wander.mark() === location.hash, undefined, { timeout: 3000 })
  const moved = await snap()
  assert.notEqual(moved.hash, startLink)
  assert.equal(historyLength, await t.eval(() => history.length))
  assert.equal(moved.hash, await t.eval(() => game.wander.mark()))
  assert.ok(
    Math.hypot(start[0] - moved.pose[0], start[2] - moved.pose[2]) > 0.12,
    JSON.stringify(moved.pose),
  )
  if (!mobile) assert.ok(Math.abs(start[3] - moved.pose[3]) > 0.02)
  await hit('day')
  assert.equal((await snap()).day, 1)
  await hit('walkCast')
  await hit('view')
  const b = await snap()
  const poseLink = readWalk(b.hash)
  assert.ok(poseLink && poseLink.cast && poseLink.day === 1 && poseLink.mode === 0)
  await t.eval(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async () => {
          throw new Error('no access')
        },
      },
    })
  })
  await hit('walkShare')
  assert.equal((await snap()).qr, false)
  const lens = p.locator('[data-act=walkLens]')
  const focusInside = () => p.evaluate(() => document.activeElement.closest('[role=dialog]')?.className)
  assert.ok(await lens.evaluate((e) => e.inert))
  assert.equal(await focusInside(), 'wsShare')
  assert.ok(
    await p
      .locator('.wsShare input')
      .evaluate((e) => e.selectionStart === 0 && e.selectionEnd === e.value.length),
  )
  await p.keyboard.press('Tab')
  assert.equal(await p.locator('[data-act=walkDismiss]:focus').count(), 1)
  await p.keyboard.press('Shift+Tab')
  assert.equal(await p.locator('.wsShare input:focus').count(), 1)
  const value = await p.locator('.wsShare input').inputValue()
  assert.ok(
    value.endsWith(b.hash) &&
      value.startsWith('https://jsksjosk199-lang.github.io/mediastorm-campus/play/'),
  )
  await hit('walkDismiss')
  assert.equal(await lens.evaluate((e) => e.inert), false)
  await t.eval(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (v) => {
          window.walked = v
        },
      },
    })
  })
  await hit('walkShare')
  assert.equal(await t.eval(() => window.walked), value)
  assert.equal(await p.locator('[data-act=walkContact]:visible').count(), 1)
  assert.equal(await p.locator('a[href="https://x.com/yangshuvvw2"]:visible').count(), 0)
  // A delayed permission decision must never cover a newer view.
  await t.eval(() => {
    window.acceptCopy = navigator.clipboard.writeText
    navigator.clipboard.writeText = () =>
      new Promise((resolve, reject) => {
        window.denyCopy = reject
      })
  })
  const deny = async () => {
    await t.eval(() => {
      window.denyCopy(new Error('late denial'))
      window.denyCopy = null
    })
    await t.tick()
    assert.ok((await snap()).qr)
  }
  await hit('walkShare')
  await hit('walkLens')
  await deny()
  assert.ok(await t.eval(() => !!game.wander.finder))
  await hit('finderShare')
  await t.hit('Escape')
  await deny()
  assert.equal(await t.eval(() => !!game.wander.finder), false)
  await hit('walkShare')
  await hit('walkContact')
  await deny()
  await t.eval(() => {
    navigator.clipboard.writeText = window.acceptCopy
  })
  await t.tick()
  assert.ok((await snap()).qr)
  assert.ok(await lens.evaluate((e) => e.inert))
  assert.equal(await focusInside(), 'wsContact')
  await p.keyboard.press('Shift+Tab')
  assert.equal(await p.locator('.wsContact a:focus').count(), 1)
  await p.keyboard.press('Tab')
  assert.equal(await p.locator('[data-act=walkCancel]:focus').count(), 1)
  await t.hit('g')
  assert.equal(await t.eval(() => !!game.wander.finder), false)
  const aLink = p.locator('.wsContact a:visible')
  assert.equal(await aLink.getAttribute('href'), 'https://x.com/yangshuvvw2')
  assert.equal(await aLink.getAttribute('target'), '_blank')
  assert.equal(await aLink.getAttribute('referrerpolicy'), 'no-referrer')
  assert.equal(await p.locator('.wsContact :is(input,form,textarea)').count(), 0)
  assert.equal(await p.locator('.wsCases button').count(), 4)
  await hit('walkUse:3')
  assert.deepEqual((await snap()).broken, [])
  await hit('walkCopyBrief')
  const scout = await t.eval(() => window.walked)
  assert.ok(scout.includes('影棚') && scout.includes('机位'))
  assert.equal(scout, await p.locator('.wsContact p').innerText())
  assert.equal(await p.context().pages().length, 1)
  await hit('walkUse:1')
  assert.equal(await p.locator('[data-act="walkUse:1"]:focus').count(), 1)
  assert.deepEqual((await snap()).broken, [])
  await t.shot('cooperate')
  await hit('walkCopyBrief')
  assert.equal(await p.locator('[data-act=walkCopyBrief]:focus').count(), 1)
  assert.equal(await t.eval(() => window.walked), await p.locator('.wsContact p').innerText())
  assert.ok((await t.eval(() => window.walked)).includes('接待室'))
  assert.equal(await p.context().pages().length, 1)
  await t.hit('Escape')
  assert.equal(await p.locator('.wsContact:visible').count(), 0)
  assert.equal(await lens.evaluate((e) => e.inert), false)
  assert.equal(await p.locator('[data-act=walkContact]:focus').count(), 1)
  await hit('walkLens')
  assert.equal(await t.eval(() => !!game.wander.finder), true)
  await t.hit('Escape')
  assert.equal(await t.eval(() => !!game.wander.finder), false)
  assert.equal(await lens.evaluate((e) => e.inert), false)
  console.log('Contact, manual copy and lens focus stay separate after delayed clipboard denial')
  assert.deepEqual((await snap()).pose, b.pose)
  const [file] = await Promise.all([p.waitForEvent('download'), hit('screenShot')])
  assert.match(file.suggestedFilename(), /实机画面-\d+\.jpg$/)
  const bytes = await file.createReadStream()
  let size = 0
  for await (const b of bytes) size += b.length
  assert.ok(size > 20000)
  await hit('walkRoom:kit')
  await t.eval((hash) => {
    location.hash = hash
  }, b.hash)
  await p.waitForFunction(() => game.wander?.room.id === 'main')
  await t.tick()
  const again = await snap()
  assert.ok(again.cast && again.mode === 0 && again.day === 1)
  for (let k = 0; k < 3; k++) assert.ok(Math.abs(again.pose[k] - b.pose[k]) < 0.0012)
  assert.ok(Math.abs(Math.sin(again.pose[3]) - Math.sin(b.pose[3])) < 0.000061)
  assert.equal(again.save, a.save)
  assert.equal(again.eq, a.eq)
  await t.eval(() => game.keep())
  assert.equal((await snap()).save, a.save)
  await hit('walkBack')
  const back = await snap()
  assert.ok(back.play && !back.active && back.root)
  assert.deepEqual(back.pose, [a.origin.x, a.origin.y, a.origin.z, a.origin.yaw, a.origin.pitch])
  assert.equal(back.day, a.origin.day)
  assert.equal(back.mode, a.origin.mode)
  assert.equal(back.save, a.save)
  await t.hit('F4')
  await hit('selectHouse:2')
  await hit('visitRoom:2')
  await hit('visitLight')
  assert.deepEqual((await snap()).broken, [])
  await hit('walkSpace')
  assert.equal((await snap()).room, 'edit')
  assert.equal((await snap()).day, (a.origin.day + 1) % 3)
  await hit('walkBack')
  assert.equal(await t.eval(() => game.mode), 'visit')
  await t.hit('Escape')
  assert.equal((await snap()).day, a.origin.day)
  await t.hit('Escape')
  await hit('walkSpace')
  const c = await snap()
  assert.deepEqual(c.pose, back.pose)
  await hit('walkRoom:kit')
  const gameStart = (await snap()).pose
  await hit('walkGame')
  const play = await snap()
  assert.ok(play.play && !play.active && play.root)
  assert.deepEqual(play.pose, gameStart)
  assert.ok(play.overlays.includes('hud'))
  assert.equal(
    await p.locator('.wsContact,[data-act=walkContact],a[href="https://x.com/yangshuvvw2"]').count(),
    0,
  )
  assert.equal(JSON.parse(play.save).x, gameStart[0])
  assert.equal(JSON.parse(play.save).z, gameStart[2])
  assert.equal(play.hash, '')
  console.log(
    'Space tour: walking, camera x cast, 4 doors, clear image, link, clipboard, overview and opt-in save OK',
  )
})
