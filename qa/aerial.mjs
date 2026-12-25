// Fly from a deep link, shoot stills, return to the car and reload the roll.
import { strict as assert } from 'node:assert'
import { Session, base, dims } from './session.mjs'
const s = new Session({ prefix: 'aerial', url: base + '?manual#river', device: dims(1152, 648) })
await s.execute(async (t) => {
  const { page } = t
  const held = async (key, dt) => {
    await page.keyboard.down(key)
    await t.tick(dt)
    await page.keyboard.up(key)
  }
  const locate = () =>
    t.eval(() => {
      const d = game.drive,
        a = d.air,
        eye = game.camera.position
      return {
        x: eye.x,
        z: eye.z,
        alt: a?.altitude,
        sub: a?.subject,
        locked: a?.locked,
        lens: a?.lens,
        day: game.state.day,
        auto: game.chassis.cruise,
        driver: game.chassis.driver,
        mirror: game.vehicle.driverRig.reverse.active,
        s: game.chassis.s,
        tagged: document.getElementById('unitUI').classList.contains('isAir'),
      }
    })
  const roll = () =>
    t.eval(() => game.p.album.map((v) => [v.rig, v.subject, v.take, game.gallery.title(v)]))
  assert.equal(await t.eval(() => game.mode), 'drive')
  const first = await locate()
  assert.ok(first.auto && first.day === 1 && first.locked && first.tagged)
  assert.equal(first.sub, 0)
  assert.ok(first.alt > 10 && first.alt < 12)
  await t.hit('f')
  await page.mouse.move(535, 299)
  await page.mouse.wheel(0, -170)
  await page.waitForFunction(() => game.drive.air.field < 45)
  await t.tick(0.2)
  assert.ok((await locate()).lens > first.lens + 1)
  await held('Space', 0.581)
  assert.ok((await locate()).alt > first.alt + 3)
  await held('c', 0.585)
  assert.ok((await locate()).alt < first.alt + 1)
  await t.hit('p')
  const free = await locate()
  assert.equal(free.locked, false)
  await held('w', 0.452)
  const moved = await locate()
  assert.ok(Math.hypot(moved.x - free.x, moved.z - free.z) > 3.5 && moved.auto && moved.s > first.s)
  await t.hit('Enter')
  const stopped = await locate()
  await t.tick(0.38)
  assert.deepEqual(await locate(), stopped)
  await t.hit('Enter')
  await t.hit('n')
  assert.equal((await locate()).day, 2)
  for (const key of ['1', '2', '3', '4', '5']) {
    await t.hit(key)
    const air = await locate()
    assert.ok(air.locked && air.sub === +key - 1 && !air.driver && !air.mirror)
  }
  await t.hit('f')
  const expected = [
    [5, 4, false, '江面航拍 · 逐光桥畔'],
    [5, 0, false, '江面航拍 · 白鹭号'],
  ]
  assert.deepEqual(await roll(), expected)
  assert.deepEqual(await t.eval(() => game.drive.have.map(Boolean)), [false, false, false])
  await page.waitForFunction(() => !game.gallery.pending.size)
  await t.hit('Escape')
  assert.equal((await locate()).tagged, false)
  await t.hit('2')
  assert.ok((await locate()).driver)
  await t.hit('g')
  assert.ok(!(await locate()).mirror)
  await t.hit('g')
  assert.ok((await locate()).driver)
  await t.hit('g')
  await t.hit('m')
  await t.tap('unit:take1')
  const car = await locate()
  assert.ok(!car.tagged && car.driver)
  await t.hit('j')
  assert.equal(await t.eval(() => game.mode), 'play')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.tick()
  assert.deepEqual(await roll(), expected)
  const image = await t.eval(async () => {
    const img = new Image()
    img.src = await game.gallery.imageUrl(game.p.album[0].id)
    await img.decode()
    return [img.naturalWidth, img.naturalHeight]
  })
  assert.deepEqual(image, [1600, 900])
  console.log(
    'River flight, manual takeover, all subjects, live camera car, no assignment leakage, IDB images and labels passed',
  )
})
