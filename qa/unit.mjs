// Plays the road film through the normal keyboard and HUD controls.
// All progress belongs to a disposable browser profile.
import { strict as assert } from 'node:assert'
import { Session, dims } from './session.mjs'
const s = new Session({ prefix: 'unit', device: dims(1280, 720) })
await s.execute(async (t) => {
  const { page } = t
  const held = async (key, dt) => {
    await page.keyboard.down(key)
    await t.tick(dt)
    await page.keyboard.up(key)
  }
  const pose = () =>
    t.eval(() => {
      const { x, y, z, pitch, yaw, role, mode, day } = game.state
      return { x, y, z, pitch, yaw, role, mode, day }
    })
  const drive = () =>
    t.eval(() => {
      const g = game,
        h = g.chassis
      return {
        s: h.s,
        side: h.side,
        speed: h.speed,
        gear: h.gear,
        cruise: h.cruise,
        rig: g.drive.chase.mode,
        paused: g.drive.paused,
        auto: g.drive.panel.shown,
        day: g.state.day,
        kph: Number(document.getElementById('unitKM').textContent),
        driver: g.vehicle.driverRig.reverse.active,
        coat: g.vehicle.paint.uniforms.probeWeight.value,
      }
    })
  assert.equal(await t.hit('5'), 'play')
  await t.hit('q')
  const high = await t.eval(() => game.flight.y)
  await held('j', 0.25)
  assert.ok((await t.eval(() => game.flight.y)) < high)
  assert.equal(await t.hit('x'), 'play')
  assert.equal(await t.hit('3'), 'play')
  await t.hit('n')
  const origin = await pose()
  assert.equal(origin.role, 2)
  assert.equal(origin.day, 1)
  assert.equal(await t.tap('drive'), 'drive')
  const first = await drive()
  assert.ok(first.cruise && first.gear > 0)
  assert.equal(first.day, 2)
  assert.ok(first.s > 421 && first.s < 510)
  assert.equal(first.kph, Math.round(first.speed * 3.6))
  assert.equal(await t.hit('Enter'), 'drive')
  const still = await drive()
  await t.tick(0.35)
  assert.ok(still.paused)
  assert.equal((await drive()).s, still.s)
  await t.hit('Enter')
  await held('w', 0.45)
  const over = await drive()
  assert.ok(!over.cruise && over.speed > first.speed)
  await held('d', 0.38)
  assert.ok((await drive()).side > over.side + 0.12)
  await held('Space', 2.45)
  assert.equal((await drive()).speed, 0)
  await held('s', 0.617)
  assert.equal((await drive()).gear, -1)
  assert.ok((await drive()).speed < -0.6)
  await t.hit('r')
  assert.ok((await drive()).cruise)
  for (const key of ['2', '3', '4', '5', '1']) {
    await t.hit(key)
    const item = await drive()
    assert.equal(item.rig, +key - 1)
    assert.equal(item.driver, key === '2')
  }
  await t.hit('h')
  assert.equal(await page.locator('#unitUI').isVisible(), false)
  await t.hit('h')
  const fov = await t.eval(() => game.camera.fov)
  await page.mouse.move(571, 280)
  await page.mouse.wheel(0, -182)
  await page.waitForTimeout(120)
  await t.tick(0.04)
  assert.ok((await t.eval(() => game.camera.fov)) < fov)
  await page.mouse.down()
  await page.mouse.move(717, 361, { steps: 4 })
  await t.tick(0.06)
  await page.mouse.up()
  assert.ok(Math.abs(await t.eval(() => game.drive.chase.pan)) > 0.1)
  assert.equal(await t.hit('j'), 'play')
  assert.deepEqual(await pose(), origin)
  assert.equal(await t.hit('j'), 'drive')
  await t.hit('n')
  assert.equal((await drive()).day, 0)
  await t.hit('n')
  await t.hit('n')
  for (let j = 0; j < 3; j++) {
    await t.hit('m')
    assert.ok((await drive()).paused)
    await t.tap('unit:take' + j)
    const q = await drive()
    assert.equal(q.rig, [0, 1, 4][j])
    assert.ok(!q.paused)
    await t.hit('f')
    assert.equal(await t.eval(() => game.p.album.length), j + 1)
    assert.equal(await t.eval((i) => !!game.drive.have[i], j), true)
  }
  const album = await t.eval(() =>
    game.p.album.map(({ unit, rig, take, thumb }) => [unit, rig, take, thumb.length]),
  )
  assert.deepEqual(
    album.map((x) => x.slice(0, 3)),
    [
      [7, 4, true],
      [5, 1, true],
      [2, 0, true],
    ],
  )
  assert.ok(album.every((x) => x[3] > 2400))
  const saved = await t.eval(() => JSON.parse(localStorage.getItem('open-film-campus-v2')))
  assert.deepEqual(saved.last, origin)
  await t.hit('m')
  assert.equal(await t.tap('unit:edit'), 'edit')
  assert.deepEqual(await pose(), origin)
  assert.equal(await t.tap('cut'), 'cut')
  assert.equal(await t.eval(() => game.gallery.filmName(game.p.films[0])), '江岸追光')
  await page.waitForFunction(() => !game.gallery.pending.size)
  const result = await t.eval(async () => {
    const [film] = game.p.films
    const imgs = await game.gallery.frames(film)
    return {
      widths: imgs.map((x) => x.naturalWidth),
      roles: game.p.album.map((x) => x.role),
      fail: game.gallery.memory.size,
    }
  })
  assert.deepEqual(result, { widths: [1600, 1600, 1600], roles: [2, 2, 2], fail: 0 })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.tick()
  assert.deepEqual(await pose(), origin)
  assert.equal(await t.eval(() => game.gallery.filmName(game.p.films[0])), '江岸追光')
  await t.hit('j')
  assert.equal(await t.eval(() => game.drive.have.filter(Boolean).length), 3)
  await t.hit('Escape')
  assert.deepEqual(await pose(), origin)
  await t.fire('preview:' + (await t.eval(() => game.p.films[0].id)))
  assert.equal(await t.eval(() => !!game.screening), true)
  await t.tick(0.823)
  assert.equal(await t.hit('Escape'), 'play')
  console.log(
    'Road unit: driving, braking, switching, five rigs, three photographs, IDB, editing, reload and screening passed',
  )
})
