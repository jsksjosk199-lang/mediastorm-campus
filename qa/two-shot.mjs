// Compare live framing with the actual camera used by Gallery.frame(). The
// observer reads the matrices at render time without changing their values.
import { Session, opts } from './session.mjs'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const device = opts()
const mobile = !!device.hasTouch
const s = new Session({ device, prefix: process.env.PREFIX || 'two-shot' })
await s.execute(async (t) => {
  const action = async (id, key) => {
    if (!mobile && key) return t.hit(key)
    const button = t.page.locator('[data-act="' + id + '"]:visible').first()
    if (mobile) await button.tap()
    else await button.click()
    await t.tick()
    return t.eval(() => game.mode)
  }
  await t.fire('people')
  assert.equal(await action('find:0'), 'chat')
  await t.tick(0.51)
  assert.equal(await action('invite'), 'company')
  assert.equal(await action('together'), 'groupPhoto')
  await t.eval(() => {
    const g = game
    window.pairGeometry = () => {
      const c = g.camera,
        a = c.aspect
      const points = [g.state, g.buddy]
      const faces = points.map((o) => {
        const p = g.project(o.x, o.y + (o.actor?.eyes || g.eyeHeight()), o.z)
        return [
          0.5 + (p.x / innerWidth - 0.5) * Math.max(1, (a * 9) / 16),
          0.5 + (p.y / innerHeight - 0.5) * Math.max(1, 16 / (a * 9)),
          p.behind,
        ]
      })
      const heads =
        g.mode === 'groupPhoto'
          ? [g.population.player[g.state.role], g.buddy.actor].flatMap((actor) =>
              actor.b.head.quaternion.toArray(),
            )
          : []
      return { a, faces, heads, time: g.t, view: [c.position.x, c.position.y, c.position.z] }
    }
    const draw = g.composite.bind(g)
    window.pairRenders = []
    g.composite = (...args) => {
      pairRenders.push(pairGeometry())
      return draw(...args)
    }
  })
  const stage = async (index, tag) => {
    await t.tick()
    const state = await t.eval(() => {
      const bar = document.querySelector('#pairFrame')
      const hits = [
        bar,
        ...document.querySelectorAll('[data-act^="pairAngle:"],.pairFoot button,[data-act="pairShot"]'),
      ]
      const missed = hits
        .filter((button) => {
          const r = button.getBoundingClientRect()
          if (r.x < 0 || r.y < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) return true
          return !button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        })
        .map((b) => b.dataset.act)
      return { ...pairGeometry(), side: +bar.dataset.side, lens: game.photoLens, missed }
    })
    assert.equal(state.side, index)
    assert.deepEqual(state.missed, [], tag)
    const centre = (state.faces[0][0] + state.faces[1][0]) * 0.5
    assert.ok(Math.abs(centre - [0.5, 2 / 3, 1 / 3][index]) < 0.025, JSON.stringify(state))
    for (const [x, y, behind] of state.faces)
      assert.ok(!behind && x > 0.06 && x < 0.94 && y > 0.04 && y < 0.84)
    await t.shot(tag, 80)
    return state
  }
  const original = await stage(0, 'centre')
  const toggle = () => action('pairFrame', 'g')
  await toggle()
  const right = await stage(1, 'right')
  assert.ok(right.lens < original.lens)
  assert.deepEqual(original.view, right.view)
  await action('pairPose', 'v')
  const starting = await t.eval(() => [game.poseWave, game.buddy.poseWave, game.p.settings.reduce])
  if (!starting[2]) assert.ok(starting[0] > 0 && starting[0] < 1 && starting[1] === 0)
  await t.tick(0.7)
  assert.ok(await t.eval(() => game.poseWave === 1 && game.buddy.poseWave === 1))
  await stage(1, 'wave')
  await t.eval(() => {
    pairRenders.length = 0
  })
  assert.equal(await action('pairShot', 'Space'), 'groupPhoto')
  const saved = await t.eval(async () => {
    const top = game.p.album[0]
    const img = new Image()
    img.src = await game.gallery.imageUrl(top.id)
    await img.decode()
    return {
      lens: top.lens,
      pair: top.pair,
      w: img.width,
      h: img.height,
      jpeg: img.src,
      frames: pairRenders,
    }
  })
  assert.equal(saved.lens, right.lens)
  assert.ok(saved.w >= 1280 && saved.w * 9 === saved.h * 16 && saved.pair === 'he')
  assert.ok(saved.frames.length >= 3 && saved.frames.some((t) => t.a === 16 / 9))
  for (const frame of saved.frames) {
    for (const i of [0, 1])
      for (const j of [0, 1]) {
        assert.ok(
          Math.abs(frame.faces[i][j] - right.faces[i][j]) < 1e-5,
          `${i},${j} changed during shutter`,
        )
      }
  }
  if (saved.jpeg.startsWith('data:image/jpeg'))
    writeFileSync('visuals/' + s.prefix + '-photo.jpg', Buffer.from(saved.jpeg.split(',')[1], 'base64'))
  await toggle()
  await stage(2, 'left')
  await action('pairPose', 'v')
  await t.tick(0.89)
  assert.ok(
    await t.eval(
      () =>
        game.portraitAim.yaw * game.buddy.portraitAim.yaw < -0.7 && !game.poseWave && !game.buddy.poseWave,
    ),
  )
  await stage(2, 'together')
  await t.eval(() => {
    pairRenders.length = 0
  })
  assert.equal(await action('pairShot', 'Space'), 'groupPhoto')
  const held = await t.eval(async () => {
    const top = game.p.album[0]
    const img = new Image()
    img.src = await game.gallery.imageUrl(top.id)
    await img.decode()
    return {
      file: img.src,
      photos: game.p.album.length,
      frames: pairRenders.filter((f) => f.time === pairRenders[0].time),
    }
  })
  assert.equal(held.photos, 2)
  assert.ok(held.frames.length >= 3)
  assert.ok(held.frames.some((f) => f.a === 16 / 9))
  for (const r of held.frames) {
    assert.equal(r.heads.length, 8)
    for (let i = 0; i < 8; i++)
      assert.ok(Math.abs(r.heads[i] - held.frames[0].heads[i]) < 1e-6, 'repeat shutter pose')
  }
  if (held.file.startsWith('data:image/jpeg'))
    writeFileSync('visuals/' + s.prefix + '-held.jpg', Buffer.from(held.file.split(',')[1], 'base64'))
  if (mobile) {
    await t.page.setViewportSize({ width: 844, height: 390 })
    await t.page.waitForTimeout(370)
    await stage(2, 'landscape')
  }
  await action('pairAngle:1', 'ArrowRight')
  await stage(2, 'next')
  await action('pairAngle:-1', 'ArrowLeft')
  await toggle()
  const end = await stage(0, 'again')
  assert.equal(original.lens, end.lens)
  assert.deepEqual(original.view, end.view)
  assert.equal(await t.hit('Escape'), 'play')
  assert.ok(await t.eval(() => !game.camera.view?.enabled && !game.pairScene))
  console.log(
    'Both thirds, pose, camera position, saved 16:9 crop and controls verified',
    right.lens,
    saved.w,
    saved.h,
  )
})
