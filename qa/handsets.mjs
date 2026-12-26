import assert from 'node:assert/strict'
import { Session, base } from './session.mjs'
import fs from 'node:fs'
const touch = !!process.env.MOBILE
await new Session({ url: base + '?manual#spot-29' }).execute(async (t) => {
  const p = t.page
  const tap = async (key) => {
    const button = p.locator('[data-act="' + key + '"]:visible').first()
    if (touch) await button.tap()
    else await button.click()
    await t.tick(0.02)
  }
  const pose = () =>
    t.eval(() => {
      const { camera: c } = game
      return [
        ...c.position.toArray(),
        ...c.quaternion.toArray(),
        Math.tan((c.fov * Math.PI) / 360) * Math.min(1, (c.aspect * 9) / 16),
      ]
    })
  const snap = async (name) => {
    const s = await t.eval(() => game.el.toDataURL('image/jpeg', 0.989))
    fs.writeFileSync('visuals/' + t.prefix + '-' + name + '.jpg', Buffer.from(s.split(',')[1], 'base64'))
  }
  const active = () =>
    t.eval(() => [
      game.mode,
      game.stopNo,
      game.focus?.handset,
      document.querySelector('.shelfStrip button[aria-pressed="true"]')?.dataset.act,
    ])
  assert.deepEqual(await active(), ['stops', 28, 0, 'shelf:0'])
  await t.eval(() => {
    game.setQuality(2)
    game.p.settings.reduce = false
    game.resolution = 1
    game.resize()
  })
  await t.tick(0.19)
  const home = await pose()
  await t.shot('first')
  await snap('full')
  const choose = async (n) => {
    await tap('shelf:' + n)
    await t.tick(0.88)
    assert.deepEqual(await active(), ['stops', 28, n, 'shelf:' + n])
  }
  const shutter = async (n) => {
    const before = await pose()
    const length = await t.eval(() => game.p.album.length)
    if (touch) await tap('atMark')
    else await t.hit('f')
    assert.equal(await t.eval(() => game.mode), 'photo')
    const after = await pose()
    assert.ok(
      Math.max(...before.map((v, i) => Math.abs(v - after[i]))) < 0.0002,
      JSON.stringify({ n, before, after }),
    )
    await tap('shutter')
    assert.equal(await t.eval(() => game.p.album.length), length + 1)
    const jpg = await t.eval(() => game.gallery.imageUrl(game.p.album[0].id))
    fs.writeFileSync(
      'visuals/' + t.prefix + '-photo-' + n + '.jpg',
      Buffer.from(jpg.split(',')[1], 'base64'),
    )
    assert.equal(await t.hit('f'), 'play')
    await t.fire('tourPick:28')
  }
  console.log(
    'registered',
    home.map((x) => +x.toFixed(4)),
  )
  for (const n of [7, 6, 5, 4, 3, 2, 1]) {
    await choose(n)
    const valid = await t.eval(() => {
      const v = game.focus.view
      return game.space.canStand(v.x, v.z, 0, 0.293, 0.31)
    })
    assert.ok(valid, 'occupied at ' + n)
    if (n === 1 || n === 7) await t.shot('inspect-' + n)
    await snap('glass-' + n)
    if (n === 1 || n === 7) await shutter(n)
  }
  await t.hit('v')
  await t.tick(0.9)
  assert.deepEqual(await active(), ['stops', 28, 1, 'shelf:1'])
  await t.hit('6')
  await t.tick(0.12)
  await t.hit('2')
  await t.tick(0.89)
  assert.deepEqual(await active(), ['stops', 28, 2, 'shelf:2'])
  await choose(0)
  assert.deepEqual(await pose(), home)
  await t.eval(() => (game.p.settings.reduce = true))
  await tap('shelf:7')
  const instant = await pose()
  await t.tick(0.83)
  assert.deepEqual(await pose(), instant)
  await tap('shelf:7')
  assert.deepEqual(await pose(), home)
  const dims = touch
    ? [
        [360, 780],
        [320, 602],
        [844, 390],
        [640, 360],
        [390, 844],
      ]
    : [
        [1024, 660],
        [1180, 654],
        [1280, 720],
      ]
  for (const [w, h] of dims) {
    await p.setViewportSize({ width: w, height: h })
    await t.eval(() => game.resize())
    await t.tick()
    const obscured = await t.eval(() => {
      const buttons = document.querySelectorAll('.station button:not(.seeFrame), .station a')
      return [...buttons]
        .filter((b) => b.offsetWidth)
        .filter((b) => {
          const r = b.getBoundingClientRect()
          return (
            r.x < -0.9 ||
            r.y < -0.9 ||
            r.right > innerWidth + 0.9 ||
            r.bottom > innerHeight + 0.9 ||
            !b.contains(document.elementFromPoint(r.x + r.width * 0.5, r.y + r.height * 0.5))
          )
        })
        .map((b) => b.dataset.act || b.textContent)
    })
    if (obscured.length || w === 320 || w === 844) await t.shot('layout' + w)
    assert.deepEqual(obscured, [], 'occlusion ' + w + ' ' + obscured)
  }
  await tap('stopEnter')
  assert.equal(await t.eval(() => game.mode), 'play')
  assert.ok(
    await t.eval(
      () =>
        Math.hypot(game.state.x - debugGame.stops[28].view.x, game.state.z - debugGame.stops[28].view.z) <
        0.01,
    ),
  )
  assert.equal(await t.eval(() => game.focus), null)
  const count = await t.eval(() => game.p.album.length)
  console.log(
    'All seven backs, photo lens, two gallery shots, reduced motion, controls, stance passed',
    count,
  )
})
