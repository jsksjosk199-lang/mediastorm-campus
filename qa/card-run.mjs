// Enter through the public link. Drive the actual controls and check that a
// borrowed job stays temporary even when a photo gets written to the album.
import { Session, opts, base } from './session.mjs'
import assert from 'node:assert/strict'

const device = opts(),
  touch = !!device.hasTouch
const session = new Session({
  device,
  url: base + '?manual#relay',
  manual: true,
  prefix: process.env.PREFIX || 'card-run',
})
await session.execute(async (t) => {
  const p = t.page
  const state = () =>
    t.eval(() => {
      const r = game.relay,
        f = r?.run
      const rect = (n) => document.getElementById(n).getBoundingClientRect()
      const buttons = [
        ...document.querySelectorAll(
          '#sButtons button,#sTouch:not([hidden]) #sTrack,#sRoll:not([hidden]) button,#sRig header button',
        ),
      ]
      const bounds = buttons.map((b) => b.getBoundingClientRect())
      const offset = (b) => [b.left, b.top, b.right, b.bottom].map(Math.round)
      const crossed = []
      for (let i = 0; i < bounds.length; i++) {
        const b = bounds[i]
        if (
          b.width < 28 ||
          b.height < 28 ||
          Math.round(b.left) < 0 ||
          Math.round(b.right) > innerWidth ||
          Math.round(b.top) < 0 ||
          Math.round(b.bottom) > innerHeight
        )
          crossed.push(['clip', i, ...offset(b)])
        for (let j = 0; j < i; j++) {
          const a = bounds[j]
          if (
            Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
          )
            crossed.push(['overlap', i, j, ...offset(b), ...offset(a)])
        }
      }
      return {
        mode: game.mode,
        key: f?.key,
        role: game.state.role,
        origin: r?.origin?.role,
        p: [game.state.x, game.state.y, game.state.z],
        slot: f?.slot,
        clip: !!(r?.clip && r?.clip === r?.photo),
        width: r?.photo?.width,
        win: f?.order.indexOf(f?.slot),
        tries: f?.tries,
        receipt: r?.saved?.id || null,
        last: game.p.album[0] && [game.p.album[0].role, game.p.album[0].id, game.p.album[0].scout],
        size: game.p.album.length,
        order: f?.order,
        job: JSON.stringify(game.p.episode || null),
        visible: !!game.mediaBench?.group.visible,
        roll: f?.move || 0,
        playing: f?.play || 0,
        crossed,
        notes: r ? [...offset(rect('sText'))] : null,
        remaining: r ? document.getElementById('sHint').innerText : null,
      }
    })
  const check = async (key) => {
    const s = await state()
    assert.equal(s.key, key)
    assert.deepEqual(s.crossed, [])
    assert.equal(s.role, ['find', 'done'].includes(key) ? 5 : 2)
    assert.equal(s.visible, !['photo', 'find', 'done'].includes(key))
    return s
  }
  const press = async (key, action) => {
    if (!touch) return t.hit(key)
    const b = p.locator('[data-act="' + action + '"]:visible').first()
    await b.tap({ timeout: 12000 })
    await t.tick(0.021)
  }
  const record = async (key) => t.shot(key, 100)
  const first = await check('photo')
  await record('mark')
  await press('ArrowRight', 'relay:right')
  assert.equal((await check('photo')).slot, 1)
  await record('upper')
  await press('ArrowRight', 'relay:right')
  assert.equal((await check('photo')).slot, 2)
  await record('tree')
  if (!touch) await press('ArrowRight', 'relay:right')
  await press('Space', 'relay:next')
  assert.ok((await check('eject')).width >= 1280)
  await record('eject0')
  const drag = async (to, expect) => {
    const b = await p.locator('#sTrack').boundingBox()
    const start = b.x + b.height / 2
    await p.mouse.move(start, b.y + b.height / 2)
    await p.mouse.down()
    await p.mouse.move(start + (b.width - b.height) * to, b.y + b.height / 2, { steps: 6 })
    await t.tick(0.04)
    const hold = await state()
    assert.ok(Math.abs(hold.roll - to) < 0.012, [hold.roll, to])
    assert.equal(hold.playing, 0)
    await record(expect)
    await p.mouse.up()
  }
  if (!touch) {
    await drag(0.64, 'extract')
    await t.tick(1.4)
    assert.equal((await check('eject')).roll, 0)
  }
  for (const [i, key] of ['eject', 'seal', 'box', 'scan', 'pass'].entries()) {
    const d = [2.28, 2.14, 2.24, 4.1, 2.49][i]
    await check(key)
    if (i) await record(key + '0')
    if (!touch && key === 'seal') {
      await drag(0.78, 'sticker')
      await t.tick(d * 0.31)
      continue
    }
    await press('KeyE', 'relay:next')
    if (key === 'scan') {
      const approach = async (longView) => {
        const read = await t.eval(() => {
          const b = game.relay.bench
          const person = game.population.player[game.state.role]
          const delta = (s, hand) => {
            const wrist = person.b['hand' + s].matrixWorld.elements
            const palm = hand.mesh.matrixWorld.elements
            return Math.hypot(...wrist.slice(12, 15).map((x, i) => x - palm[12 + i]))
          }
          return {
            body: person.group.visible,
            hand: b.right.mount.visible,
            inside: b.phone.visible,
            dx: delta(1, b.left),
            dy: delta(-1, b.right),
            z: person.group.position.z,
          }
        })
        assert.equal(read.body, longView)
        assert.equal(read.hand, !longView)
        assert.ok(read.inside)
        if (longView) assert.ok(read.dx < 0.001 && read.dy < 0.001, JSON.stringify(read))
        return read.z
      }
      const start = await approach(true)
      await t.tick(0.23 * d)
      await record('walk')
      assert.ok((await approach(true)) - start > 0.74)
      await t.tick(0.186 * d)
      await approach(true)
      await record('scan1')
      await t.tick(0.15 * d)
      await approach(false)
      await record('dial')
      await t.tick(0.16 * d)
      await approach(false)
      await record('scan2')
      await t.tick(0.195 * d)
      await record('gate')
      await t.tick(0.12 * d)
      continue
    }
    await t.tick(0.42 * d)
    await record(key + '1')
    await t.tick(0.34 * d)
    await record(key + '2')
    await t.tick(0.32 * d)
  }
  const desk = await check('find')
  assert.equal(desk.clip, false)
  assert.equal(desk.visible, false)
  await record('find')
  const wrong = (desk.win + 1) % 3
  await press('Digit' + (wrong + 1), 'relay:pick' + wrong)
  assert.equal((await check('find')).tries, 1)
  await press('KeyV', 'relay:angle')
  await record('inspect')
  await press('Digit' + (desk.win + 1), 'relay:pick' + desk.win)
  const good = await check('done')
  assert.equal(good.clip, true)
  assert.equal(good.tries, 2)
  await record('done')
  await press('KeyF', 'relay:save')
  const archive = await check('done')
  assert.equal(archive.size, first.size + 1)
  assert.deepEqual(archive.last, [2, archive.receipt, touch ? 7 : 2])
  if (touch) {
    await press('KeyE', 'relay:next')
    const stay = await state()
    assert.equal(stay.mode, 'play')
    assert.equal(stay.role, 5)
    assert.ok(stay.p[0] > 21)
    assert.equal(stay.job, first.job)
    await record('walk')
  } else {
    await press('KeyR', 'relay:again')
    await check('photo')
    await press('Escape', 'close')
    const end = await state()
    assert.equal(end.role, first.origin)
    assert.deepEqual(end.p, first.p)
    assert.equal(end.visible, false)
    assert.equal(end.mode, 'play')
    assert.equal(end.job, first.job)
    await p.goto(base + '?manual&return', { waitUntil: 'domcontentloaded' })
    await t.ready()
    await t.tick(0.2)
    const persisted = await state()
    assert.equal(persisted.role, first.origin)
    assert.equal(persisted.size, archive.size)
    assert.deepEqual(persisted.last, archive.last)
  }
  console.log(touch ? 'touch' : 'keyboard', 'shutter, scrub, handoff, two choices, save and exit passed')
})
