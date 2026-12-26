// Use the public deep link and the running reel. Never set a clock,
// choose a frame, inject a camera matrix or force an award from here.
import { Session, opts, base } from './session.mjs'
import { createHash } from 'node:crypto'
import { statSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const device = opts()
const mobile = !!device.hasTouch
const q = new Session({
  device,
  manual: false,
  url: base + '#glint',
  prefix: process.env.PREFIX || 'glint',
})
await q.execute(async (t) => {
  const p = t.page
  const wait = (fn, timeout = 52000) => p.waitForFunction(fn, null, { timeout })
  const tap = async (key, shortcut) => {
    if (shortcut && !mobile) return p.keyboard.press(shortcut)
    const b = p.locator('#jitRig [data-act="' + key + '"]:visible')
    assert.equal(await b.count(), 1, key)
    if (mobile) await b.tap({ timeout: 7000 })
    else await b.click({ timeout: 7000 })
  }
  const check = async (label) => {
    const bad = await t.eval(() =>
      Array.from(document.querySelectorAll('#jitRig button,#jitRig input,#glassRead,.jitNote,.jitProof'))
        .filter((el) => {
          if (!el.offsetWidth) return false
          const r = el.getBoundingClientRect()
          return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1
        })
        .map((e) => e.id || e.dataset.act || e.className),
    )
    assert.deepEqual(bad, [], label)
    await t.shot(label, 40)
  }
  const pose = () =>
    t.eval(() => {
      const s = game.editShot,
        b = s.glass,
        u = b.surface.material.uniforms
      return [
        u.frame.value === s.take.frame,
        b.active,
        b.dimmer.value,
        b.room.value,
        u.insert.value,
        s.take.aimed,
        s.take.hold,
      ]
    })
  const go = () =>
    wait(
      () =>
        game.mode === 'desk' &&
        game.world.bayReady &&
        !document.querySelector('#boot') &&
        game.editShot.glass?.active,
    )
  await go()
  assert.deepEqual(await pose(), [true, true, 1, 1, 0, false, false])
  await check('enter')
  await wait(() => game.world.lighting.uniforms.bayPupil.value > 0.72)
  await tap('deskLamp', 'l')
  await wait(() => game.world.lighting.uniforms.bayPupil.value < 0.13)
  assert.deepEqual(await pose(), [true, true, 0, 0, 0, false, false])
  await check('lit')
  await tap('deskLamp', 'l')
  const pad = await p.locator('#jitView').boundingBox()
  if (mobile) {
    const c = await p.context().newCDPSession(p)
    const send = (type, ...fractions) =>
      c.send('Input.dispatchTouchEvent', {
        type: 'touch' + type,
        touchPoints: fractions.map((x, i) => ({
          x: pad.x + pad.width * x,
          y: pad.y + pad.height * 0.49,
          id: i + 2,
        })),
      })
    await send('Start', 0.39, 0.61)
    await send('Move', 0.35, 0.65)
    await send('Move', 0.26, 0.74)
    await send('End')
    await wait(() => !game.editShot.drag && game.editShot.zoom > 0.8, 5000)
    await send('Start', 0.75)
    for (const f of [0.64, 0.52, 0.35, 0.2]) await send('Move', f)
    await send('End')
    await c.detach()
  } else {
    await p.keyboard.press('ArrowUp')
    await wait(() => game.editShot.zoom > 0.54, 5000)
    const y = pad.y + pad.height * 0.52
    await p.mouse.move(pad.x + pad.width * 0.76, y)
    await p.mouse.down()
    await p.mouse.move(pad.x + pad.width * 0.18, y, { steps: 5 })
    await p.mouse.up()
  }
  await wait(() => game.editShot.progress < -0.94 && !game.editShot.drag)
  assert.equal(await t.eval(() => game.editShot.stage), 'live')
  await wait(
    () =>
      game.editShot.take.frame >= 96 && game.editShot.take.frame < 116 && game.editShot.glass.mask !== 7,
  )
  await tap('shoot', 'Space')
  await wait(() => game.editShot.proof)
  assert.deepEqual(await t.eval(() => [game.editShot.proof.glass, game.editShot.proof.hit]), [true, false])
  await check('cropped')
  await tap('retry')
  await tap('pan:0', 'w')
  await wait(() => Math.abs(game.editShot.progress) < 0.015)
  await wait(() => game.editShot.take.frame < 60)
  assert.equal(await t.eval(() => document.querySelector('#glassRead').textContent), '0 / 3')
  await tap('shoot', 'e')
  await wait(() => game.editShot.proof)
  assert.deepEqual(
    await t.eval(() => [game.editShot.proof.mask, game.editShot.proof.hit, game.editShot.proof.stamp < 96]),
    [0, false, true],
  )
  await tap('retry')
  await wait(() => game.editShot.glass.lock && game.editShot.take.frame < 117)
  assert.deepEqual(
    await t.eval(() => [
      game.editShot.glass.mask,
      document.querySelectorAll('#glassRead .on').length,
      document.querySelector('#glassRead').textContent,
      document.querySelector('#jitFire').classList.contains('ready'),
    ]),
    [7, 3, '3 / 3', true],
  )
  await tap('shoot', 'Enter')
  await wait(() => game.editShot.proof)
  const proof = await t.eval(() => {
    const { hit, mask, glass, frame, stamp } = game.editShot.proof
    const image = game.editShot.glass.surface.material.uniforms.rush.value.image
    return {
      hit,
      mask,
      glass,
      w: frame.width,
      h: frame.height,
      stamp,
      rawW: image.naturalWidth / 12,
      rawH: image.naturalHeight / 12,
    }
  })
  console.log('glass photo', proof)
  assert.ok(
    proof.glass && proof.hit && proof.mask === 7 && proof.w >= 960 && proof.h >= 540 && proof.stamp >= 96,
  )
  await check('sharp')
  const compare = async (preview) => {
    assert.deepEqual(
      await t.eval(() => {
        const s = game.editShot
        const still = document.querySelector('#jitStill')
        const button = still.querySelector('#matchGlass')
        const raw = [...still.querySelectorAll('canvas')].find((c) => c !== s.proof.frame)
        const sheet = s.glass.surface.material.uniforms.rush.value.image
        const tile = document.createElement('canvas')
        tile.width = sheet.naturalWidth / 12
        tile.height = sheet.naturalHeight / 12
        const index = s.proof.stamp
        tile
          .getContext('2d')
          .drawImage(sheet, (-index % 12) * tile.width, -Math.floor(index / 12) * tile.height)
        return [
          still.firstElementChild === raw,
          button.firstElementChild === s.proof.frame,
          button.getAttribute('aria-pressed'),
          raw.toDataURL() === tile.toDataURL(),
          tile.width,
          tile.height,
          s.proof.stamp,
        ]
      }),
      [preview, preview, String(preview), true, proof.rawW, proof.rawH, proof.stamp],
    )
  }
  await compare(false)
  await tap('matchGlass', 'v')
  await compare(true)
  await check('compare')
  await tap('matchGlass')
  await compare(false)
  await tap('matchGlass', 'v')
  await compare(true)
  const expected = await t.eval(async () => {
    const c = game.editShot.proof.frame
    const blob = await new Promise((resolve) => c.toBlob(resolve, 'image/jpeg', 0.962))
    const hash = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())
    return Array.from(new Uint8Array(hash))
  })
  const [download] = await Promise.all([p.waitForEvent('download', { timeout: 11000 }), tap('savePrint')])
  assert.match(download.suggestedFilename(), /镜片/)
  assert.ok(statSync(await download.path()).size > 30000)
  assert.deepEqual(
    [
      ...createHash('sha256')
        .update(readFileSync(await download.path()))
        .digest(),
    ],
    expected,
  )
  await tap('screen')
  await wait(
    () =>
      game.editShot.stage === 'screen' &&
      game.editShot.progress < -0.83 &&
      game.editShot.glass.surface.material.uniforms.insert.value === 1,
  )
  assert.deepEqual(await pose(), [true, false, 0, 0, 1, false, false])
  assert.equal(await t.eval(() => game.world.lighting.uniforms.bayPupil.value), 0)
  assert.equal(await t.eval(() => game.editShot.take.clip === game.editShot.proof.frame), true)
  await check('on-screen')
  const countBeforeReplay = await t.eval(() => game.p.album.length)
  await tap('echo', 'v')
  await wait(
    () =>
      game.editShot.glass.active &&
      document.querySelector('#glassEcho').getAttribute('aria-pressed') === 'true',
  )
  assert.deepEqual(await pose(), [true, true, 1, 1, 1, false, false])
  assert.ok(
    await t.eval(() => {
      const s = game.editShot,
        u = s.glass.surface.material.uniforms
      return (
        s.stage === 'screen' &&
        s.take.clip === s.proof.frame &&
        u.clip.value.image === s.proof.frame &&
        s.glass.active &&
        !document.querySelector('#glassTools').offsetWidth
      )
    }),
  )
  await check('glass-in-glass')
  await tap('echo', 'v')
  await wait(() => !game.editShot.glass.active)
  assert.deepEqual(await pose(), [true, false, 0, 0, 1, false, false])
  assert.equal(await t.eval(() => game.p.album.length), countBeforeReplay)
  await tap('echo', 'v')
  await wait(() => game.editShot.glass.active)
  await tap('nextTake')
  await wait(
    () => game.editShot.glass.active && game.editShot.glass.surface.material.uniforms.insert.value === 0,
  )
  assert.deepEqual(await pose(), [true, true, 1, 1, 0, false, false])
  await tap('glint', 'g')
  await wait(() => !game.editShot.glass.active)
  assert.deepEqual(await pose(), [true, false, 0, 0, 0, false, false])
  await tap('pan:1', 'd')
  await wait(() => game.editShot.take.aimed && game.editShot.take.hold)
  await tap('glint', 'g')
  await wait(() => game.editShot.glass.active && !game.editShot.take.hold && !game.editShot.take.aimed)
  assert.deepEqual(await pose(), [true, true, 1, 1, 0, false, false])
  await tap('close', 'Escape')
  await wait(
    () => game.mode === 'play' && !game.gallery.pending.size && !document.querySelector('.jitLeaving'),
    75000,
  )
  const clean = () =>
    t.eval(() => [
      game.world.lighting.uniforms.bayBlackout.value,
      game.world.lighting.uniforms.bayPupil.value,
      !!game.editShot,
    ])
  assert.deepEqual(await clean(), [0, 0, false])
  const photo = () =>
    t.eval(() => {
      const a = game.p.album[0]
      return [a.id, a.glass, a.caught, a.editFrame, game.gallery.title(a)]
    })
  const stored = await photo()
  assert.deepEqual(stored.slice(1), [true, true, proof.stamp, '5 号楼 · 镜片里的三支镜头'])
  await p.goto(base + '?restore=1#desk')
  await t.ready()
  await wait(() => game.mode === 'desk' && game.world.bayReady && !document.querySelector('#boot'))
  assert.deepEqual(await photo(), stored)
  assert.deepEqual(await pose(), [true, false, 0, 0, 0, false, false])
  assert.ok(await t.eval(async () => (await game.gallery.imageUrl(game.p.album[0].id)).length > 30000))
  await tap('glint', 'g')
  await wait(() => game.editShot.glass.active)
  await tap('walkIn')
  await wait(() => game.mode === 'play' && !document.querySelector('.jitLeaving'), 75000)
  assert.deepEqual(await clean(), [0, 0, false])
  console.log(
    mobile ? 'phone' : 'desktop',
    'reel, gesture, cropped / early / hit, pixel-exact preview, download, exposure, album, re-entry and exit passed',
  )
})
