import fs from 'node:fs'
// Enter through the No. 3 tour card and use the same shortcuts or touch
// targets as a visitor. Any stored data belongs to this temporary context.
import { strict as assert } from 'node:assert'
import { Session, base, opts } from './session.mjs'
import { benchSeat, benchMark } from '../game/south-walk.js'
import { craneSeconds } from '../game/bench-camera.js'

const device = opts(),
  touch = !!device.hasTouch
const s = new Session({ url: base + '?manual#spot-9', device, prefix: process.env.PREFIX || 'walk-seat' })
await s.execute(async (t) => {
  const p = t.page
  const push = async (act, key) => {
    if (key && !touch) return t.hit(key)
    const b = p.locator('[data-act="' + act + '"]:visible').first()
    if (touch) await b.tap()
    else await b.click()
    await t.tick(0.025)
  }
  const read = () =>
    t.eval(() => {
      const g = game,
        l = g.rest,
        c = g.camera
      const card = g.p.album[0]
      return {
        mode: g.mode,
        state: { ...g.state },
        route: !!g.path,
        id: g.nearPin()?.id,
        stop: g.stopNo,
        fov: c.fov,
        actor: g.population.player[g.state.role].group.visible,
        vertical: l?.vertical,
        garden: l?.outdoor,
        first: l?.first,
        high: l?.level,
        seated: l?.bend,
        eye: c.position.toArray(),
        captured: l?.eye ? [l.eye.x, l.eye.y, l.eye.z] : null,
        iris: l?.player.b.iris.getWorldPosition(c.position.clone()).toArray(),
        album: g.p.album.length,
        photo: card && [card.lens, card.day, card.role, card.thumb.length],
        clear: g.space.canStand(g.state.x, g.state.z, g.state.y),
        flight: !!g.flight,
      }
    })
  const inspect = async (selector) => {
    const moves = await t.eval((selector) => {
      const bad = []
      const nodes = [...document.querySelectorAll(selector)].filter((a) => a.offsetWidth && a.offsetHeight)
      for (const a of nodes) {
        const q = a.getBoundingClientRect(),
          d = a.dataset.act
        const hit = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2)
        const lifted =
          document.body.classList.contains('liftedTouch') &&
          matchMedia('(hover:none), (pointer:coarse)').matches
        const gap = parseFloat(getComputedStyle(document.body).getPropertyValue('--chrome-gap')) || 0
        if ((lifted && gap !== 56) || (!lifted && gap)) bad.push(['clearance', gap, lifted])
        if (
          !a.contains(hit) ||
          q.x < -0.5 ||
          q.y < -0.5 ||
          q.right > innerWidth + 0.5 ||
          q.bottom > innerHeight + 0.5 - (lifted ? 56 : 0) ||
          a.scrollWidth > a.clientWidth + 2
        )
          bad.push([d, [innerWidth, innerHeight, lifted], q.x, q.y, q.width, q.height, hit?.dataset.act])
      }
      const edge = document.querySelector('.southSeat .stillArea')?.getBoundingClientRect()
      const ratio = document.querySelector('.southSeat.upright') ? 9 / 16 : 16 / 9
      if (
        edge &&
        (Math.abs(edge.x + edge.width / 2 - innerWidth / 2) > 0.21 ||
          Math.abs(edge.y + edge.height / 2 - innerHeight / 2) > 0.21 ||
          Math.abs(edge.width - ratio * edge.height) > 0.21)
      )
        bad.push(['gate', edge.toJSON()])
      return { n: nodes.length, bad }
    }, selector)
    assert.ok(moves.n >= 5)
    assert.deepEqual(moves.bad, [])
  }
  let layouts = 0
  const measure = async (q) => {
    const views = touch
      ? [
          [320, 568],
          [344, 882],
          [360, 844],
          [390, 844],
          [430, 932],
          [568, 320],
          [667, 375],
          [844, 390],
          [768, 1024],
        ]
      : [
          [720, 440],
          [1024, 768],
          [1280, 720],
          [1680, 720],
        ]
    for (const [width, height] of views) {
      await p.setViewportSize({ width, height })
      await p.waitForTimeout(85)
      await t.tick(0.028)
      if (touch)
        for (const lift of [true, false]) {
          await t.eval((on) => document.body.classList.toggle('liftedTouch', on), lift)
          await inspect(q)
          layouts++
        }
      else {
        await inspect(q)
        layouts++
      }
    }
    await p.setViewportSize(device.viewport)
    await p.waitForTimeout(125)
    await t.tick(0.031)
  }
  const upright = async (tag) => {
    const start = await read()
    assert.ok(start.vertical)
    const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), push('restPhoto', 'f')])
    assert.match(d.suggestedFilename(), /^开机日-(园区上空|橙色长凳)-[0-9]+[.]jpg$/)
    const file = 'visuals/' + s.prefix + '-' + tag + '-portrait.jpg'
    await d.saveAs(file)
    assert.equal(await d.failure(), null)
    const buf = fs.readFileSync(file)
    const dimensions = await p.evaluate(async (data) => {
      const image = new Image()
      image.src = 'data:image/jpeg;base64,' + data
      await image.decode()
      return [image.naturalWidth, image.naturalHeight]
    }, buf.toString('base64'))
    assert.ok(dimensions[1] >= 1280 && dimensions[0] * 16 === dimensions[1] * 9)
    assert.ok(buf.length > 20000)
    const end = await read()
    assert.equal(start.album, end.album)
    assert.deepEqual(start.eye, end.eye)
    assert.equal(start.fov, end.fov)
    assert.equal(await t.eval(() => game.renderer.getContext().getError()), 0)
    console.log('Separate native 9:16 still', tag, dimensions, buf.length)
  }
  const init = await read()
  assert.equal(init.mode, 'stops')
  assert.equal(init.stop, 8)
  const extras = await t.eval(() => {
    const points = game.world.canopyPoints
    return game.district.trees.sites.filter(
      ({ x, z }) =>
        x >= -46.2 && x <= 44.2 && z >= -35.6 && z <= 65.79 && !points.some(([u, v]) => u === x && v === z),
    )
  })
  assert.deepEqual(extras, [])
  await measure('.station button:not(.seeFrame)')
  await t.shot('door')
  await push('benchRoute', 'g')
  assert.ok((await read()).route)
  await t.tick(3.29)
  await t.shot('turn')
  for (let i = 0; i < 16 && (await read()).mode === 'play'; i++) await t.tick(0.567)
  await t.tick(1.78)
  const low = await read()
  assert.ok(low.mode === 'rest' && low.garden && !low.first && low.seated === 1, JSON.stringify(low))
  assert.ok(low.clear && low.actor && !low.flight)
  assert.ok(Math.hypot(low.state.x - benchMark.x, low.state.z - benchMark.z) < 1e-4)
  await measure('.southSeat button')
  await t.shot('low')
  await push('cropVertical', 'b')
  assert.equal((await read()).vertical, true)
  await measure('.southSeat button')
  await t.tick(1.7)
  await t.shot('vertical-low')
  await upright('low')
  await push('cropWide', 'b')
  assert.equal((await read()).vertical, false)
  await push('restView', 'v')
  const pov = await read()
  assert.ok(pov.first && !pov.actor)
  assert.ok(pov.captured.every((d, i) => Math.abs(d - pov.eye[i]) < 1e-6))
  assert.ok(pov.iris.every((d, i) => Math.abs(d - pov.eye[i]) < 0.002))
  await t.shot('first')
  await push('restPhoto', 'f')
  assert.equal((await read()).photo[0], 17)
  await push('restView', 'v')
  await push('restCrane', 'g')
  await t.tick(craneSeconds / 3)
  const mid = await read()
  assert.ok(mid.eye[1] > 6 && mid.eye[1] < 13 && mid.high > 0 && mid.high < 0.4)
  await t.shot('cross')
  await push('restPhoto', 'f')
  await push('restCrane', 'g')
  await t.tick(0.51)
  assert.ok((await read()).high < mid.high)
  await push('restCrane', 'g')
  await t.tick(craneSeconds)
  const sky = await read()
  assert.equal(sky.high, 1)
  assert.ok(!sky.flight && Math.abs(sky.eye[1] - 82.406594) < 0.00001)
  assert.equal(sky.state.role, init.state.role)
  assert.equal(sky.state.day, init.state.day)
  await measure('.southSeat button')
  await t.shot('wide')
  await push('cropVertical')
  await t.tick(1.7)
  await t.shot('vertical-sky')
  await upright('wide')
  await push('cropWide')
  await push('restPhoto', 'f')
  const latest = await read()
  assert.equal(latest.album, init.album + 3)
  assert.deepEqual(latest.photo.slice(0, 3), [23, init.state.day, init.state.role])
  await push('restCrane', 'g')
  await t.tick(craneSeconds)
  assert.deepEqual((await read()).eye, low.eye)
  await push('restRise', 'e')
  await t.tick(1.6)
  const left = await read()
  assert.ok(left.mode === 'play' && left.clear && left.id && !left.flight)
  await push('near:' + left.id)
  await t.tick(0.44)
  await t.hit('Escape')
  assert.equal((await read()).mode, 'play')
  await t.eval(() => {
    game.p.settings.reduce = true
    game.stop(8)
  })
  await push('benchRoute')
  const immediate = await read()
  assert.ok(immediate.seated === 1 && !immediate.route)
  await push('restCrane')
  assert.equal((await read()).high, 1)
  await push('restView')
  await push('restRise')
  const end = await read()
  assert.ok(end.mode === 'play' && !end.flight && end.clear)
  assert.equal(await t.eval(() => game.renderer.getContext().getError()), 0)
  // Simulate an older, valid standing coordinate that the new turn occupies.
  // Write through the temporary game's own store, then start a fresh page.
  await t.eval(({ x, z }) => {
    Object.assign(game.state, { x, z, y: 0, role: 4, pitch: 0.071, yaw: -0.138, mode: 2, day: 1 })
    game.keep()
  }, benchSeat)
  await p.goto(base + '?manual&return=bench', { waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.tick(0.02)
  const saved = await read()
  assert.equal(saved.album, end.album)
  assert.equal(saved.state.role, 4)
  assert.equal(saved.state.day, 1)
  assert.ok(Math.abs(saved.state.yaw + 0.138) < 1e-5)
  assert.ok(saved.clear && Math.hypot(saved.state.x - benchSeat.x, saved.state.z - benchSeat.z) < 1.22)
  assert.deepEqual(s.errors, [])
  console.log('No. 3 to garden, two camera modes, mid-air reversal, three photos and recovery', {
    touch,
    layouts,
  })
})
