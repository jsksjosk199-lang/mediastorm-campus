// Enter by the public tour card, pull a wheeled stool, sit and ask the designer.
// The centre worktop, two stools and the two rest locations must stay independent.
import { Session, opts, base } from './session.mjs'
import { strict as assert } from 'node:assert'
const device = opts(),
  touch = !!device.hasTouch
const s = new Session({ url: base + '?manual#spot-8', device, prefix: process.env.PREFIX || 'island' })
await s.execute(async (t) => {
  const p = t.page
  const press = async (id) => {
    const b = p.locator('[data-act="' + id + '"]:visible').first()
    if (touch) await b.tap()
    else await b.click()
    await t.tick(0.025)
  }
  const check = async (selector) => {
    const clips = await t.eval(
      (query) =>
        [...document.querySelectorAll(query)].flatMap((b) => {
          const r = b.getBoundingClientRect()
          if (!r.width || !r.height) return []
          const q = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
          if (
            !b.contains(q) ||
            r.left < -0.35 ||
            r.top < -0.35 ||
            r.right > innerWidth + 0.35 ||
            r.bottom > innerHeight + 0.35 ||
            b.scrollWidth > b.clientWidth + 2
          )
            return [[b.dataset.act, r.left, r.top, r.width, r.height]]
          return []
        }),
      selector,
    )
    assert.deepEqual(clips, [])
  }
  const read = () =>
    t.eval(() => {
      const g = game,
        l = g.rest
      return {
        mode: g.mode,
        nr: g.nearPin()?.name,
        route: !!g.path,
        person: g.chatId,
        folded: g.p.tableFolded,
        pos: g.world.islandStools.map((b) => b.group.position.z),
        hands: g.scene.children.filter((o) => o.name === '方凳拉手').length,
        turn: g.world.patternTable.rotation.x,
        day: g.state.day,
        role: g.state.role,
        stage: l?.island && [
          l.motion.cut,
          l.hand.mount.visible,
          l.player.group.visible,
          l.completed,
          l.shot,
        ],
        current: l?.elapsed,
        album: g.p.album.length,
      }
    })
  const tucked = (state) => {
    assert.deepEqual(state.pos, [0.122, 0.122])
    assert.equal(state.hands, 0)
    assert.equal(state.turn, 0)
    assert.equal(state.folded, false)
  }
  const initial = await read()
  assert.equal(initial.mode, 'stops')
  tucked(initial)
  const sizes = touch
    ? [
        [320, 568],
        [360, 780],
        [390, 844],
        [768, 1024],
        [844, 390],
      ]
    : [
        [740, 420],
        [1280, 720],
        [1680, 720],
      ]
  const measure = async (q) => {
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height })
      await p.waitForTimeout(80)
      await t.tick(0.016)
      await check(q)
    }
    await p.setViewportSize(device.viewport)
    await p.waitForTimeout(120)
    await t.tick(0.025)
  }
  await measure('.station button:not(.seeFrame)')
  await t.shot('before')
  if (touch) await press('treeSit')
  else await t.hit('g')
  assert.ok((await read()).route)
  await t.tick(1.66)
  for (let j = 0; j < 30 && (await read()).mode === 'play'; j++) await t.tick(0.052)
  const start = await read()
  assert.equal(start.mode, 'rest', JSON.stringify(start))
  assert.deepEqual(start.stage, [false, true, false, false, 0])
  await t.tick(0.24)
  await t.shot('touch')
  await t.tick(0.431)
  const half = await read()
  assert.ok(half.pos[1] > 0.35 && half.pos[1] < 1.176 && half.pos[0] === 0.122)
  assert.equal(half.turn, 0)
  await t.shot('rolling')
  await t.tick(0.516)
  await t.shot('cross')
  await t.tick(1.65)
  const front = await read()
  assert.deepEqual(front.stage, [true, false, true, true, 0])
  assert.ok(Math.abs(front.pos[1] - 1.176) < 1e-6)
  await measure('.atIsland button')
  await t.shot('seat')
  if (touch) await press('restView')
  else await t.hit('v')
  assert.equal((await read()).stage[4], 1)
  await t.shot('guest')
  if (touch) await press('restPhoto')
  else await t.hit('f')
  assert.equal((await read()).album, initial.album + 1)
  await press('restView')
  assert.equal((await read()).stage[4], 2)
  await t.tick(1.6)
  await t.shot('whole')
  await press('restRise')
  await t.tick(1.856)
  const reverse = await read()
  assert.ok(reverse.pos[1] > 0.33 && reverse.pos[1] < 1.176)
  await t.tick(0.94)
  const out = await read()
  tucked(out)
  assert.equal(out.mode, 'play')
  // The right-hand hotspot remains available after a full cycle.
  assert.ok(out.nr.includes('右边'), JSON.stringify(out))
  await press('near:' + (await t.eval(() => game.nearPin().id)))
  await t.tick(0.5)
  assert.equal((await read()).mode, 'rest')
  await t.hit('Escape')
  const cancel = await read()
  assert.equal(cancel.mode, 'play')
  tucked(cancel)
  // Check the other end, including reduced motion and an actual conversation.
  await t.eval(() => {
    game.p.settings.reduce = true
    if (!game.warp({ x: 18.376, z: 2.66, y: 4.5, yaw: -0.15, pitch: 0.295 })) throw Error('no landing')
    game.hud.sync()
  })
  await t.tick(0.14)
  const second = await read()
  assert.ok(second.nr.includes('左边'))
  if (touch) await press('near:' + (await t.eval(() => game.nearPin().id)))
  else await t.hit('e')
  const left = await read()
  assert.deepEqual(left.stage, [true, false, true, true, 0])
  assert.ok(Math.abs(left.pos[0] - 1.176) < 1e-6 && left.pos[1] === 0.122)
  await t.shot('reverse')
  if (touch) await press('restGym')
  else await t.hit('g')
  for (let j = 0; j < 36 && (await read()).mode === 'play'; j++) await t.tick(0.189)
  const ask = await read()
  assert.equal(ask.mode, 'chat', JSON.stringify(ask))
  assert.equal(ask.person, 'ran')
  tucked(ask)
  await press('ask')
  assert.ok(await t.eval(() => game.replied && game.p.talk.includes('ran')))
  await t.shot('answer')
  await t.hit('Escape')
  const end = await read()
  assert.ok(end.mode === 'play' && end.album === 1 && end.day === initial.day && end.role === initial.role)
  tucked(end)
  assert.equal(await t.eval(() => game.renderer.getContext().getError()), 0)
  // On a tall phone, the expanded preview used to claim an 11–13 mm
  // lens. Check all three real files across a complete site reload.
  await t.eval(() => { game.p.settings.reduce = true; game.stop(7) })
  await press('treeSit')
  assert.deepEqual((await read()).stage, [true, false, true, true, 0])
  for (let i = 0; i < 3; i++) {
    if (i) await press('restView')
    await press('restPhoto')
  }
  await press('restRise')
  const saved = async () => {
    await p.waitForFunction(() => game.gallery.pending.size === 0)
    return t.eval(async () => {
      const photos = []
      for (const shot of game.p.album) {
        const img = new Image()
        img.src = await game.gallery.imageUrl(shot.id)
        await img.decode()
        photos.push([shot.id, shot.lens, img.naturalWidth, img.naturalHeight, img.src.length])
      }
      return photos
    })
  }
  const records = await saved()
  assert.equal(records.length, 4)
  assert.deepEqual(records.slice(0, 3).map((r) => r[1]), [20, 29, 25])
  assert.ok(records.every((p) => p[2] >= 1280 && p[2] * 9 === p[3] * 16))
  await p.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.tick()
  assert.deepEqual(await saved(), records)
  console.log('Saved photographs after reload', records.map((p) => p[1]), touch)
  assert.deepEqual(t.errors, [])
  console.log('Tree seat: both sides, photo, roll and return, cancel, designer, reduced motion', touch)
})
