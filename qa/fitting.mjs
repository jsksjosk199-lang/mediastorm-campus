import fs from 'node:fs'
import assert from 'node:assert/strict'
import { Session } from './session.mjs'
await new Session().execute(async (s) => {
  const g = (fn) => s.eval(fn),
    p = s.page
  const now = () =>
    g(() => [
      game.mode,
      game.state.role,
      game.state.x,
      game.state.z,
      game.light.hemi.intensity,
      game.scene.environmentIntensity,
      !!game.camera.view?.enabled,
    ])
  const dye = async (hex) => await s.tap('outfit:' + hex)
  const current = () => g(() => game.p.outfits)
  const portrait = () => g(() => game.portraits[2])
  const a = await now(),
    before = await portrait()
  const signatures = () => g(() => game.portraits.slice())
  const originals = await signatures()
  assert.equal(await s.hit('r'), 'roles')
  assert.equal(await s.tap('board'), 'board')
  await s.hit('3')
  await dye(0x35527a)
  await s.hit('ArrowLeft')
  await s.hit('v')
  await s.tick(0.76)
  assert.deepEqual(await current(), {})
  assert.equal(await s.hit('Escape'), 'play')
  assert.deepEqual(await now(), a)
  assert.equal(await portrait(), before)
  assert.ok((await signatures()).every((image, i) => image === originals[i]), 'Cancel changed a badge')
  assert.ok(await g(() => game.warp({ x: 14.416, z: -16.626, y: 4.5, yaw: -0.364 })))
  await s.tick()
  assert.equal(await g(() => game.nearPin()?.name), '翻看产品样衣')
  assert.equal(await s.hit('e'), 'board')
  assert.equal(await s.hit('Escape'), 'play')
  await s.fire('tourPick:37')
  await s.tap('stopEnter')
  assert.equal(await g(() => game.nearPin()?.action), 'board')
  assert.equal(await g(() => game.nearPin()?.name), '进门试穿工作服')
  assert.equal(await s.hit('e'), 'board')
  const swatches = [0xe7ded1, 0x4b6558, 0x35527a, 0xaa5b3e, 0x837592, 0xf2764c, 0x35383b, 0]
  for (let k = 0; k < 6; k++) {
    await s.hit(String(k + 1))
    await dye(swatches[k])
    assert.equal(await g(() => game.fit.role), k)
    assert.deepEqual(await current(), {})
    await s.tap('fitZoom')
    await s.tick(0.55)
    if (k === 2) await s.shot('camera')
    await s.hit('f')
    assert.ok(await g(() => document.querySelector('.fitSaved') !== null))
    const room = await g(() => {
      const f = game.fit,
        actor = game.population.player[f.role]
      const { x, y, z } = actor.group.position
      const world = game.project(x, y + actor.look.height + 0.025, z)
      const b = f.view
      return (world.y - b.y) / b.height
    })
    assert.ok(room > 0.019, 'headroom ' + k + ' ' + room)
    const im = await g(async () => {
      const pic = game.p.album[0],
        im = await game.gallery.imageUrl(pic.id)
      return { fitting: pic.fitting, role: pic.role, lens: pic.lens, area: pic.area, im }
    })
    assert.ok(im.fitting && im.role === k && im.lens >= 14 && im.lens <= 135 && im.area === 8)
    fs.writeFileSync(
      'visuals/' + s.prefix + '-look' + k + '.jpg',
      Buffer.from(im.im.split(',')[1], 'base64'),
    )
    const rect = await p.locator('#turnModel').boundingBox()
    const x = rect.x + rect.width * 0.3,
      y = rect.y + rect.height * 0.47
    await p.mouse.move(x, y)
    await p.mouse.down()
    await p.mouse.move(x + rect.width * 0.36, y, { steps: 4 })
    await p.mouse.up()
    assert.ok(await g(() => Math.abs(game.fit.angle) > 0.6))
  }
  for (const c of swatches) await dye(c)
  await s.hit('3')
  const conflicts = []
  for (let [w, h] of [
    [1366, 768],
    [1024, 769],
    [859, 390],
    [600, 348],
    [540, 320],
    [320, 540],
    [375, 625],
    [390, 844],
    [430, 933],
    [680, 749],
    [769, 735],
    [768, 1024],
  ]) {
    await p.setViewportSize({ width: w, height: h })
    await p.waitForTimeout(155)
    await s.tick(0.075)
    const info = await g(() => {
      const pane = document.querySelector('.fitPanel')
      const blocked = [...document.querySelectorAll('#overlay button')]
        .map((b) => {
          const r = b.getBoundingClientRect()
          return !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
            ? b.dataset.act
            : null
        })
        .filter(Boolean)
      const top = game.project(13.876, 4.5 + 1.8, -20.23)
      const foot = game.project(13.876, 4.5, -20.23)
      const rect = document.querySelector('#turnModel').getBoundingClientRect()
      return [
        blocked,
        Math.max(0, pane.scrollHeight - pane.clientHeight),
        Math.min(top.y - rect.y, rect.bottom - foot.y),
      ]
    })
    if (info[0].length || info[1] > 1 || info[2] < -1) conflicts.push([w, h, info])
    if ([1366, 390, 540, 375].includes(w) || conflicts.at(-1)?.[0] === w) await s.shot('layout' + w)
  }
  console.log('Layout exceptions', JSON.stringify(conflicts))
  await dye(0x35527a)
  assert.equal(await s.tap('wear'), 'play')
  assert.equal(await g(() => game.state.role), 2)
  assert.deepEqual(await current(), { 2: 0x35527a })
  assert.equal((await now()).at(-1), false)
  assert.notEqual(await portrait(), before)
  const after = await portrait()
  const saved = await signatures()
  assert.ok(await g(() => document.querySelector('#idcard img').src === game.portraits[2]))
  await p.reload()
  await s.ready()
  await s.tick()
  assert.deepEqual(await current(), { 2: 0x35527a })
  assert.equal(await g(() => game.p.album.filter((x) => x.fitting).length), 6)
  assert.equal(await g(() => game.portraits[2].length), after.length)
  const restored = await signatures()
  assert.equal(restored.length, saved.length)
  for (let i = 0; i < saved.length; i++) {
    assert.ok(restored[i] === saved[i], 'Portrait changed after reload for role ' + i)
  }
  console.log('6 roles, 8 colors, 6 saved looks, rotation, cancel, commit, updated portrait, reload')
  assert.deepEqual(conflicts, [])
})
