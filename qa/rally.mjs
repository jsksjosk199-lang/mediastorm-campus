// Use real keys or touch. Advance only the manual clock, never the score,
// the physics or the poses. Reload from disk to verify the personal best.
import { Session, base, opts } from './session.mjs'
import assert from 'node:assert/strict'
const device = opts()
const mobile = !!device.hasTouch
const session = new Session({
  device,
  manual: true,
  url: base + '?manual#spot-26',
  prefix: process.env.PREFIX || 'rally',
})
await session.execute(async (t) => {
  const p = t.page
  const mode = () => t.eval(() => game.mode)
  const state = () =>
    t.eval(() => {
      const s = game.gameBall
      return {
        active: s.active,
        clock: s.clock,
        won: s.won,
        fail: s.fail,
        streak: s.streak,
        returning: s.returning,
        time: s.time,
        dur: s.dur,
        review: s.review,
        score: game.p.best,
        moving: game.tableMatch.actors.map((m) => m.group.visible),
        surface: game.world.ping.shade.visible,
        label: document.querySelector('#arcHint').textContent,
      }
    })
  const tap = async (act) => {
    const selector = act.startsWith('#') ? act : '[data-act="' + act + '"]'
    const b = p.locator(selector + ':visible').first()
    if (mobile) await b.tap({ timeout: 9000 })
    else await b.click({ timeout: 9000 })
  }
  const command = async (key, act) => {
    if (mobile) await tap(act)
    else await p.keyboard.press(key)
    await t.tick(0.00001)
  }
  const press = () => command('Space', 'returnBall')
  const reverse = () => command('v', 'rallyReverse')
  const review = () => command('r', 'pingReview')
  const check = async (label, requireBoth = false) => {
    const data = await t.eval(() => {
      const g = game,
        { actors } = g.tableMatch,
        c = g.camera
      const p = (v) => {
        const q = v.clone().project(c)
        return [
          Number((0.5 + 0.5 * q.x).toFixed(4)),
          Number((0.5 - 0.5 * q.y).toFixed(4)),
          q.z < 1 && q.z > -1,
        ]
      }
      const heads = actors.map((a) => p(a.b.head.getWorldPosition(a.group.position.clone())))
      const pads = g.world.ping.pads.map((a) => p(a.position))
      const ui = Array.from(document.querySelectorAll('.arcade button,.arcPanel,.arcScore,.timing'))
        .filter((el) => el.offsetWidth)
        .map((el) => {
          const a = el.getBoundingClientRect()
          return [el.dataset.act || el.className, ...[a.left, a.top, a.right, a.bottom].map(Math.round)]
        })
      return {
        heads,
        pads,
        ball: p(g.world.ping.ball.position),
        ui,
        width: innerWidth,
        height: innerHeight,
      }
    })
    for (const [id, x, y, r, b] of data.ui)
      assert.ok(
        x >= -1 && r <= data.width + 1 && y >= -1 && b <= data.height + 1,
        label + ' ' + id + ' ' + [x, y, r, b],
      )
    const buttons = data.ui.filter((a) =>
      ['pingReview', 'close', 'rallyReverse', 'returnBall'].includes(a[0]),
    )
    for (const a of buttons)
      for (const b of buttons)
        if (a !== b) {
          assert.ok(
            a[3] <= b[1] || a[4] <= b[2] || b[3] <= a[1] || b[4] <= a[2],
            label + ' overlap ' + a[0] + ' ' + b[0],
          )
        }
    console.log(label, JSON.stringify([data.heads, data.pads, data.ball]))
    await p.screenshot({
      path: 'visuals/' + session.prefix + '-' + label + '.jpg',
      type: 'jpeg',
      quality: 95,
    })
    if (requireBoth) {
      assert.deepEqual((await state()).moving, [true, true])
      for (const [x, y, ok] of [...data.heads, ...data.pads, data.ball])
        assert.ok(ok && x > 0.005 && x < 0.995 && y > 0.013 && y < 0.987, label + ' clipped ' + [x, y])
    }
  }
  const open = async (arrival = false) => {
    await p.waitForFunction(() => !document.querySelector('#boot') && game.mode === 'stops', null, {
      timeout: 35000,
    })
    if (arrival) {
      const pair = async (delay, label) => {
        await t.tick(delay)
        await check(label)
        const state = await t.eval(() => {
          const { actors, entrance } = game.tableMatch
          const at = actors.map((a) => {
            const h = a.b.head.getWorldPosition(a.group.position.clone())
            h.y += 0.12
            h.project(game.camera)
            return [0.5 + 0.5 * h.x, 0.5 - 0.5 * h.y, a.group.visible, !!a.mesh.userData.court]
          })
          return {
            running: entrance.running,
            at,
            far: actors[0].group.position.distanceTo(actors[1].group.position),
            score: game.gameBall?.streak ?? 0,
          }
        })
        assert.equal(state.score, 0)
        for (const [x, y, visible, kit] of state.at) {
          assert.ok(visible && kit, label + ' actor hidden')
          assert.ok(
            x > 0.014 && x < 0.986 && y > 0.045 && y < 0.862,
            label + ' head ' + JSON.stringify(state.at),
          )
        }
        return state
      }
      const first = await pair(0.12, 'entrance')
      assert.ok(first.running)
      const side = await pair(2.72, 'conversation')
      assert.ok(side.far > 0.68 && side.far < 1.15)
      const ends = await pair(5.54, 'both-ends')
      assert.ok(!ends.running && ends.far > 3.64)
      await t.eval(() => {
        game.p.settings.reduce = true
        game.stop(25)
      })
      const still = await pair(0.11, 'reduced')
      assert.equal(still.running, false)
      assert.ok(Math.abs(still.far - ends.far) < 0.001)
      await t.eval(() => {
        game.p.settings.reduce = false
        game.stop(25)
      })
      await t.tick(0.05)
    }
    await tap('stopEnter')
    await t.tick(0.13)
    assert.equal(await mode(), 'play')
    assert.deepEqual(await t.eval(() => [game.nearPin()?.action, game.tableMatch, !!game.gameBall]), [
      'arcade',
      null,
      false,
    ])
    await command('e', '#interact')
    assert.equal(await mode(), 'arcade')
    await t.tick(0.1)
  }
  await open(true)
  await check('ready', true)
  const role = await t.eval(() => game.state.role)
  await reverse()
  await t.tick(0.77)
  await check('reverse', true)
  await reverse()
  await press()
  await t.tick(0.33)
  await press()
  assert.equal((await state()).fail, true)
  assert.match((await state()).label, /按早/)
  await t.tick(1.82)
  await check('early')
  await review()
  assert.ok((await state()).review)
  await t.tick(1.099)
  await check('miss-review')
  await review()
  assert.equal((await state()).review, null)
  await press()
  await t.tick(1.613)
  assert.ok((await state()).fail)
  await press()
  const hold = async (seconds) => {
    const u = await state()
    assert.ok(seconds >= u.time)
    await t.tick(seconds - u.time)
  }
  for (const [i, frames] of [78, 67, 56].entries()) {
    const d = (await state()).dur
    await hold(frames / 60)
    const from = await t.eval(() => game.world.ping.ball.position.toArray())
    await press()
    const to = await t.eval(() => game.world.ping.ball.position.toArray())
    assert.ok(Math.hypot(...to.map((x, k) => x - from[k])) < 0.001)
    assert.equal((await state()).streak, i)
    await hold(d - frames / 60 + 0.0003)
    const at = await state()
    assert.equal(at.streak, i + 1)
    await check('impact' + i, true)
    await hold(0.779)
    await t.tick(0.008)
  }
  const won = await state()
  assert.ok(won.won && !won.active)
  assert.equal(won.score, 3)
  await t.tick(1.5)
  await check('won')
  await review()
  await t.tick(3.51995)
  await check('contact-review')
  assert.equal((await state()).review.leg, 4)
  assert.equal((await state()).score, 3)
  await t.tick(2.173)
  assert.equal((await state()).review, null)
  assert.equal((await state()).score, 3)
  if (mobile) {
    const dims = await p.viewportSize()
    await p.setViewportSize({ width: dims.height, height: dims.width })
    await t.tick(0.31)
    await check('rotated')
    await p.setViewportSize(dims)
    await t.tick(0.34)
  }
  await command('Escape', 'close')
  assert.equal(await mode(), 'play')
  assert.deepEqual(
    await t.eval(() => [
      game.tableMatch,
      game.gameBall,
      game.state.role,
      game.world.ping.shade.visible,
      game.world.ping.pads[0].scale.x,
    ]),
    [null, null, role, false, 1],
  )
  await t.tick(0.32)
  await p.goto(base + '?manual&again#spot-26', { waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.tick(0.41)
  await open()
  assert.equal((await state()).score, 3)
  assert.equal((await state()).streak, 0)
  await command('Escape', 'close')
  console.log(
    mobile ? 'touch' : 'keyboard',
    'two players, early + late + three contact frames, reverse view, slow motion, high score and exit passed',
  )
})
