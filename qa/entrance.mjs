import { strict as assert } from 'node:assert'
import { writeFileSync } from 'node:fs'
import { Session, base } from './session.mjs'
const phone = !!process.env.MOBILE
const s = new Session()
await s.execute(async (t) => {
  const g = (fn, arg) => t.eval(fn, arg)
  const p = t.page
  const interact = async (act, code) => {
    if (!phone && code) return t.hit(code)
    const control = p.locator('[data-act="' + act + '"]:visible').first()
    if (phone) await control.tap()
    else await control.click()
    await t.tick()
    return g(() => game.mode)
  }
  const status = () =>
    g(() => {
      const f = game.fit,
        s = f?.take
      return s ? [s.cast, s.frame, s.paused, s.side, game.p.outfits] : null
    })
  const move = async (frame) => {
    await g((frame) => {
      const cursor = document.getElementById('fourCursor')
      cursor.value = String(frame)
      cursor.dispatchEvent(new Event('input', { bubbles: true }))
      cursor.blur()
    }, frame)
    await t.tick(0.01)
    const v = await status()
    assert.deepEqual(v.slice(1, 3), [frame, true])
  }
  const wardrobe = () =>
    g(() =>
      game.population.player.map((o) => {
        let key = 1
        const a = o.mesh.geometry.attributes.color.array
        for (let i = 0; i < a.length; i++) key = (Math.imul(key, 31) + Math.round(a[i] * 1e6)) | 0
        return key
      }),
    )
  const check = async () => {
    const issues = await g(() => {
      const sk = [...document.querySelectorAll('#four button,#fourCursor')]
      const issues = []
      const cast = game.fit.take.cast
      for (const btn of sk) {
        const r = btn.getBoundingClientRect()
        if (
          r.left < -0.5 ||
          r.right > innerWidth + 0.5 ||
          r.top < 0 ||
          r.bottom > innerHeight + 0.5 ||
          r.height < 20 ||
          btn.scrollWidth > r.width + 1 ||
          !btn.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        )
          issues.push([btn.dataset.act || btn.id, r.toJSON(), btn.scrollWidth])
      }
      for (const n of cast) {
        const actor = game.population.player[n]
        const neck = actor.b.head
        const pos = neck.getWorldPosition(game.camera.position.clone())
        const pt = game.project(pos.x, pos.y + 0.094, pos.z)
        if (
          !actor.group.visible ||
          pt.x < 4 ||
          pt.x > innerWidth - 4 ||
          pt.y < 10 ||
          pt.y > innerHeight - 10 ||
          !Number.isFinite(pt.x + pt.y)
        )
          issues.push(['performer', n, pt.x, pt.y, game.fit.take.frame, innerWidth, innerHeight])
      }
      return issues
    })
    assert.deepEqual(issues, [])
  }
  const old = await wardrobe()
  const before = await g(() => [game.state.x, game.state.z, game.state.role, game.p.outfits])
  await t.fire('tourPick:37')
  await t.tap('stopEnter')
  assert.equal(await g(() => game.nearPin()?.action), 'board')
  await t.hit('e')
  await t.hit('2')
  await interact('outfit:' + 0xe7ded1)
  await t.shot('before')
  assert.equal(await interact('fitGroup', 'g'), 'board')
  const first = await status()
  assert.deepEqual(first[0], [4, 3, 1, 5])
  assert.equal(first[2], false)
  assert.equal(await g(() => game.world.curtains.cloth.length), 4)
  const costumes = await wardrobe()
  for (let i = 0; i < old.length; i++) assert.equal(old[i] !== costumes[i], first[0].includes(i))
  await t.shot('start')
  await interact('fitRun', 'Space')
  const paused = await status()
  await t.tick(0.128)
  assert.deepEqual(await status(), paused)
  await interact('fitRun', 'Space')
  await t.tick(0.077)
  assert.ok((await status())[1] > paused[1])
  const samples = phone ? [30, 147, 268] : [14, 24, 34, 49, 63, 81, 102, 131, 158, 181, 205, 246, 279, 297]
  for (const n of samples) {
    await move(n)
    await check()
    await t.shot('at' + n, 55)
  }
  await move(151)
  await interact('fitSide', 'v')
  assert.equal((await status())[3], true)
  await t.shot('side')
  const layouts = phone
    ? [
        [414, 896],
        [320, 540],
        [844, 390],
        [667, 375],
        [390, 844],
      ]
    : [
        [1280, 720],
        [1920, 830],
        [1024, 768],
        [768, 1024],
        [540, 320],
        [480, 295],
        [1376, 774],
      ]
  for (const [width, height] of layouts) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(140)
    await t.tick(0.04)
    await check()
    await interact('fitSide', 'v')
    await check()
    if (width <= 540) await t.shot('layout' + width)
    await interact('fitSide', 'v')
  }
  await interact('fitSide', 'v')
  await t.hit('ArrowLeft')
  assert.equal((await status())[1], 150)
  // The copy control should work without clipboard permission, and the
  // original tab should still have an unsaved preview.
  await g(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async () => {
          throw new Error('manual copy')
        },
      },
    }),
  )
  await interact('fitLink')
  const url = await p.locator('#fourAddress').inputValue()
  assert.ok(url.endsWith('#four-21A150'), url)
  await t.shot('copy')
  await move(149)
  assert.equal(await p.locator('#fourAddress').isVisible(), false)
  await interact('fitPhoto', 'f')
  const [pic, im, width, height] = await g(async () => {
    const a = game.p.album[0]
    const url = await game.gallery.imageUrl(a.id)
    const decoded = new Image()
    decoded.src = url
    await decoded.decode()
    return [
      { lens: a.lens, area: a.area, role: a.role, entrance: a.entrance },
      url,
      decoded.naturalWidth,
      decoded.naturalHeight,
    ]
  })
  // At the front mark a full-frame 36 mm negative covers 6.711 m of
  // curtain, 8.05 m away, regardless of the shape of the viewfinder.
  const distance = await g(() => game.camera.position.z + 23.476)
  assert.ok(Math.abs(distance - 8.05) < 0.001, 'the camera must stay on its front mark')
  const fieldWidth = (36 * distance) / pic.lens
  assert.ok(Math.abs(fieldWidth - 6.711) < 0.001, JSON.stringify({ pic, distance, fieldWidth }))
  assert.equal(pic.entrance, '#four-21A149')
  assert.equal(pic.area, 8)
  assert.equal(pic.role, 1)
  assert.match(im, /^data:image\/jpeg;base64,/)
  assert.ok(width >= 1280 && width * 9 === height * 16, 'expected a full-size album photo')
  writeFileSync('visuals/' + t.prefix + '-plate.jpg', Buffer.from(im.split(',')[1], 'base64'))
  await interact('fitGroup', 'Escape')
  assert.equal(await status(), null)
  const preview = await wardrobe()
  assert.deepEqual(
    preview,
    old.map((v, i) => (i === 1 ? costumes[i] : v)),
  )
  await t.hit('Escape')
  assert.deepEqual(await wardrobe(), old)
  assert.deepEqual(await g(() => game.p.outfits), before[3])
  await t.hit('p')
  const photoID = await g(() => game.p.album[0].id)
  await interact('still:' + photoID)
  assert.equal(await g(() => game.mode), 'still')
  const footerCheck = async () => {
    const errors = await g(() => {
      const buttons = [...document.querySelectorAll('.takePlate .panel > footer button')]
      return [
        buttons.length,
        buttons
          .filter((b) => {
            const q = b.getBoundingClientRect()
            return (
              q.width < 28 ||
              q.height < 26 ||
              q.left < 0 ||
              q.right > innerWidth + 1 ||
              q.top < 0 ||
              q.bottom > innerHeight + 1 ||
              b.scrollWidth > q.width + 2 ||
              !b.contains(document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2))
            )
          })
          .map((b) => b.dataset.act),
        document.getElementById('stillPreview').getBoundingClientRect().height > 37,
      ]
    })
    assert.deepEqual(errors, [6, [], true], JSON.stringify({ errors, viewport: p.viewportSize() }))
  }
  for (const [width, height] of layouts) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(135)
    await t.tick(0.11)
    await footerCheck()
    if (width === 320 || width === 480 || width === 1376) await t.shot('return' + width)
  }
  await interact('reopenFour:' + photoID)
  assert.deepEqual(await status(), [[4, 3, 1, 5], 149, true, false, before[3]])
  assert.deepEqual(await wardrobe(), costumes)
  assert.equal(await g(() => game.p.album.length), 1)
  await t.shot('retake')
  await t.fire('close')
  assert.deepEqual(await wardrobe(), old)
  assert.deepEqual(await g(() => game.p.outfits), before[3])
  await g(() => {
    game.p.settings.reduce = true
  })
  await t.hit('r')
  await t.tap('board')
  await interact('fitGroup', 'g')
  assert.deepEqual((await status()).slice(1, 3), [297, true])
  await interact('fitRun', 'Space')
  await t.tick(0.05)
  assert.ok((await status())[1] < 17)
  await t.fire('close')
  await t.tick(0.18)
  const saved = await g(() => [game.p.outfits, game.state.role, game.p.album.map((a) => a.entrance)])
  assert.equal(saved[2][0], '#four-21A149')
  await p.goto(base + '?manual#four-21B149')
  await p.waitForFunction(() => game.fit?.take?.side === true, null, { timeout: 4000 })
  assert.deepEqual(await status(), [[4, 3, 1, 5], 149, true, true, {}])
  await p.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.tick(0.118)
  const again = await status()
  assert.deepEqual(again, [[4, 3, 1, 5], 149, true, true, {}])
  assert.deepEqual(await wardrobe(), costumes)
  assert.equal(await g(() => game.p.album[0]?.entrance), '#four-21A149')
  await t.shot('shared')
  await interact('wear', 'e')
  assert.deepEqual(await g(() => [game.mode, game.state.role, game.p.outfits]), [
    'play',
    1,
    { 1: 0xe7ded1 },
  ])
  assert.deepEqual(await wardrobe(), preview)
  console.log(
    'Four roles, curtain controls, accessible layouts, frame link, saved photograph, rollback and wearing verified',
    pic.lens,
  )
})
