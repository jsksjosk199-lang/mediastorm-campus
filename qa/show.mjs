// Keyboard / pointer smoke through the live night performance and editor.
import { strict as assert } from 'node:assert'
import { Session, dims, base } from './session.mjs'
const s = new Session({ prefix: 'show', url: base + '?manual#show', device: dims(1240, 698) })
await s.execute(async (t) => {
  const { page } = t
  const info = () =>
    t.eval(() => {
      const d = game.drive
      return {
        mode: game.mode,
        day: game.state.day,
        scene: !!game.district.show.mesh?.parent.visible,
        wash: game.world.air.uniforms.nightWash.value.w,
        count: game.district.show.mesh?.geometry.instanceCount,
        shot: d?.exposed,
        book: d?.night.map(Boolean),
        road: d?.have.map(Boolean),
        air: d?.air?.subject,
        mirror: game.vehicle?.driverRig.reverse.active,
        rain: game.district.rain.layers.some((b) => b.mesh.visible),
        clear: game.vehicle?.wetGlass.enabled === false,
      }
    })
  const first = await info()
  assert.equal(first.mode, 'drive')
  assert.ok(first.shot === 0 && first.scene && first.wash === 1 && first.count === 2148 && !first.rain)
  await t.hit('g')
  await t.hit('2')
  const car = await info()
  assert.ok(car.mirror && car.clear && car.scene)
  await t.hit('g')
  await t.hit('l')
  const rain = await info()
  assert.ok(!rain.scene && !rain.wash && rain.rain && !rain.clear)
  await t.hit('l')
  await t.hit('n')
  const day = await info()
  assert.ok(!day.scene && !day.wash && !day.rain && day.day === 0)
  await t.tap('unit:gala')
  await t.hit('p')
  await page.mouse.move(560, 335)
  await page.mouse.down()
  await page.mouse.move(945, 352, { steps: 4 })
  await page.mouse.up()
  await t.tick(0.36)
  assert.equal((await info()).shot, -1)
  await t.hit('f')
  assert.ok(!(await info()).book.some(Boolean))
  await t.hit('m')
  await t.tap('unit:cue0')
  for (let i = 0; i < 3; i++) {
    const state = await info()
    assert.equal(state.shot, i)
    if (i === 1) {
      const m = await t.eval(() => {
        const q = game.camera.matrixWorldInverse.elements
        const { x, y, z } = game.camera.position
        const a = 0.88,
          b = 0.306,
          c = -0.395
        return {
          x: a * q[0] + b * q[4] + c * q[8],
          y: a * q[1] + b * q[5] + c * q[9],
          length: Math.hypot(x, y, z),
        }
      })
      assert.ok(Math.hypot(m.x, m.y) < 0.001)
    }
    if (i === 1) await t.tap('unit:shot')
    else await t.hit('f')
    assert.ok((await info()).book[i])
    if (i === 0) await t.hit('z')
    if (i === 1) await t.tap('unit:focus')
  }
  assert.deepEqual((await info()).road, [false, false, false])
  await page.waitForFunction(() => !game.gallery.pending.size)
  await t.tap('unit:edit')
  assert.equal((await info()).mode, 'edit')
  await t.tap('cut')
  const name = () => t.eval(() => game.gallery.filmName(game.p.films[0]))
  assert.equal(await name(), '天鲸夜航')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.tick()
  assert.equal(await name(), '天鲸夜航')
  assert.ok((await info()).book.every(Boolean))
  assert.deepEqual(
    await t.eval(() => game.p.films[0].ids.map((id) => game.gallery.find(id).gala)),
    [0, 1, 2],
  )
  await t.hit('j')
  const walk = await info()
  assert.equal(walk.mode, 'play')
  assert.ok(!walk.wash && !walk.scene)
  console.log(
    'Three acts, moon alignment, off-axis rejection, rain, dashboard, roll, title and IDB reload passed',
  )
})
