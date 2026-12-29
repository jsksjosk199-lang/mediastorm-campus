// A campus flight is a round trip. Neither the waterfront car nor the
// temporary river camera may replace the place where the player is standing.
import { strict as assert } from 'node:assert'
import { Session, base } from './session.mjs'
const s = new Session({ url: base + '?manual#spot-11' })
await s.execute(async (t) => {
  const { page } = t
  const read = () =>
    t.eval(() => {
      const g = game,
        f = g.flight,
        a = g.state,
        d = g.drive
      const spot = (p) => p && [p.x, p.y, p.z, p.yaw, p.pitch]
      return {
        play: g.mode,
        ground: [...spot(a), a.role, a.day],
        flight: spot(f) || null,
        saved: spot(d?.campusCamera) || null,
        air: !!d?.air,
        river: !!document.body.classList.contains('motoring'),
        marked: document.querySelector('#riverFlight')?.classList.contains('atEdge'),
        orb: !!f?.orbit,
        ui: !document.querySelector('#droneUI').hidden,
        left: Boolean(g.input.keys.size || g.input.held.size),
      }
    })
  const click = async (action) => {
    const locator = page.locator('[data-act="' + action + '"]:visible').first()
    if (process.env.MOBILE) await locator.tap()
    else await locator.click()
    await t.tick(0.132)
  }
  assert.equal((await read()).play, 'stops')
  await click('stopEnter')
  const start = await read()
  assert.equal(start.play, 'play')
  assert.ok(start.flight && start.ui)
  // Push out past the west side of the original 11th camera, with real WASD.
  await page.keyboard.down('a')
  await t.tick(0.36)
  await page.keyboard.up('a')
  const edge = await read()
  assert.ok(edge.marked && edge.flight[0] < start.flight[0] && edge.flight[0] >= -67)
  assert.match(await page.locator('#toast').innerText(), /江面/)
  const buttons = await t.eval(() =>
    [...document.querySelectorAll('#droneUI button')].map((b) => {
      const r = b.getBoundingClientRect(),
        x = r.left + r.width * 0.5,
        y = r.top + r.height * 0.5
      return {
        name: b.dataset.act || b.dataset.held,
        inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight,
        hit: b.contains(document.elementFromPoint(x, y)),
        w: r.width,
        h: r.height,
      }
    }),
  )
  assert.ok(
    buttons.every((v) => v.inside && v.hit && v.w >= 30 && v.h >= 30),
    JSON.stringify(buttons),
  )
  await t.shot('edge')
  if (process.env.MOBILE) await click('riverFlight')
  else await t.hit('g')
  const river = await read()
  assert.equal(river.play, 'drive')
  assert.ok(river.air && river.river && !river.flight && !river.ui && !river.left)
  assert.deepEqual(river.saved, edge.flight)
  await t.tick(0.183)
  await t.shot('river')
  if (process.env.MOBILE) await click('unit:quit')
  else await t.hit('j')
  await t.tick(0.212)
  let home = await read()
  assert.equal(home.play, 'play')
  assert.deepEqual(home.flight, edge.flight)
  assert.deepEqual(home.ground, start.ground)
  assert.ok(!home.river && !home.left && !home.marked && home.ui)
  await t.shot('back')
  // Autopilot is parked, rather than jumping ahead by time spent at the river.
  await click('fly:orbit')
  await t.tick(0.36)
  let moving = await read()
  assert.ok(moving.orb)
  await click('riverFlight')
  assert.ok((await read()).air)
  await click('unit:quit')
  await t.tick(0.5)
  home = await read()
  assert.deepEqual(home.flight, moving.flight)
  assert.ok(!home.orb)
  if (process.env.MOBILE) await click('leaveDrone')
  else await t.hit('x')
  const foot = await read()
  assert.deepEqual(foot.ground, start.ground)
  assert.ok(!foot.flight && !foot.river && !foot.ui)
  await t.fire('riverFlight')
  assert.deepEqual((await read()).ground, start.ground)
  assert.equal((await read()).play, 'play')
  for (const [gate, air] of [
    ['carGate', false],
    ['boatGate', true],
  ]) {
    // Approach the physical opening on the user's side of the road.
    const ok = await t.eval((key) => {
      const p = game.pins.find((o) => o.action === key)
      game.state.mode = 1
      return game.warp({ x: p.x, z: p.z - 4.3, yaw: Math.PI, pitch: 0.026 })
    }, gate)
    assert.ok(ok)
    await t.tick(0.183)
    await t.shot(gate + '-arrival')
    await page.keyboard.down('w')
    await t.tick(0.84)
    await page.keyboard.up('w')
    await t.tick(0.15)
    assert.equal(await t.eval(() => game.nearPin()?.action), gate)
    const state = await read()
    const active = await t.eval(() => document.querySelector('#interact').dataset.act)
    await t.shot(gate + '-pickup')
    if (process.env.MOBILE) await click(active)
    else await t.hit('e')
    const drive = await read()
    assert.ok(drive.river && drive.play === 'drive')
    assert.equal(drive.air, air)
    assert.equal(drive.saved, null)
    if (!air) assert.equal(await t.eval(() => game.drive.zone), 0)
    await click('unit:quit')
    assert.deepEqual((await read()).ground, state.ground)
    assert.ok(!(await read()).flight)
  }
  // The east edge of the basin has no glass. Walk west into the water and turn back.
  assert.ok(await t.eval(() => game.warp({ x: 5.34, z: -8.74, yaw: Math.PI / 2, pitch: 0.17 })))
  await page.keyboard.down('w')
  await t.tick(0.182)
  assert.ok(!String(await t.eval(() => document.getElementById('toast').innerText)).includes('水院'))
  await t.tick(0.58)
  await page.keyboard.up('w')
  assert.match(await page.locator('#toast').innerText(), /池边/)
  assert.ok((await read()).ground[0] > 5)
  await t.shot('pool')
  assert.ok(await t.eval(() => game.warp({ x: -8.4, z: -10.55, yaw: Math.PI / 2, pitch: 0.12 })))
  await t.tick(6.2, false)
  await page.keyboard.down('w')
  await t.tick(0.94)
  await page.keyboard.up('w')
  assert.match(await page.locator('#toast').innerText(), /玻璃/)
  await t.shot('glass')
  console.log('Both gates, return on foot and labelled glass and basin boundaries passed')
  console.log(
    'Campus, river, matching camera, cancelled orbit and exact landing passed',
    JSON.stringify(buttons),
  )
})
