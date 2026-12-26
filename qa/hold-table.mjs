// Compare the moving take against the still in the viewfinder, and then
// the still after swapping a lens. The preview is the reference frame.
import { Session, base, opts } from './session.mjs'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const phone = !!opts().hasTouch
const session = new Session({ manual: true, url: base + '?manual#spot-26' })
await session.execute(async (t) => {
  const p = t.page
  const press = async (code, act) => {
    if (code && !phone) await p.keyboard.press(code)
    else {
      const b = p.locator('[data-act="' + act + '"]:visible').first()
      if (phone) await b.tap({ timeout: 11000 })
      else await b.click({ timeout: 11000 })
    }
    await t.tick(0.0001)
  }
  const expose = () =>
    t.eval(() => {
      const g = game,
        a = g.tableMatch,
        c = g.camera
      if (!a?.entrance) return null
      c.updateMatrixWorld()
      const pos = (o) => o.getWorldPosition(c.position.clone()).toArray()
      const norm = (o, x = 0, z = 0) => {
        const v = o.localToWorld(c.position.clone().set(x, 0, z)).project(c)
        return [
          0.5 + 0.5 * v.x * Math.max(1, (c.aspect * 9) / 16),
          0.5 - 0.5 * v.y * Math.max(1, 16 / 9 / c.aspect),
        ]
      }
      const flags = a.actors.map((o) => o.group.visible && !!o.mesh.userData.court)
      const bodies = a.actors.flatMap((o) =>
        [o.b.root, o.b.head, o.b.hand1, o.b['hand-1'], o.b.knee1, o.b['knee-1']].flatMap(pos),
      )
      const table = g.world.ping.pads.flatMap((o) => [...pos(o), ...o.quaternion.toArray()])
      const camera = [
        ...c.position.toArray(),
        ...c.quaternion.toArray(),
        Math.tan((c.fov * Math.PI) / 360) * Math.min(1, (c.aspect * 9) / 16),
      ]
      return {
        bodies,
        table,
        camera,
        flags,
        heads: a.actors.map((o) => norm(o.b.head)),
        grip: g.world.ping.pads.map((o, i) => [
          norm(o, 0, -0.216),
          norm(o, 0, 0.077),
          norm(o, 0.081),
          norm(o, -0.081),
          norm(a.actors[i].b['hand-1']),
        ]),
        role: g.state.role,
        mode: g.mode,
        clock: a.entrance.exposure(),
        running: a.entrance.running,
        lens: g.photoLens,
      }
    })
  const delta = (a, b) => Math.max(...a.map((v, i) => Math.abs(b[i] - v)))
  function same(a, b, lens = true) {
    assert.ok(a && b)
    assert.equal(b.mode, 'photo')
    assert.deepEqual(a.clock, b.clock)
    assert.equal(b.running, false)
    assert.deepEqual(b.flags, [true, true])
    const errors = [
      delta(a.bodies, b.bodies),
      delta(a.table, b.table),
      delta(a.camera.slice(0, lens ? 8 : 7), b.camera),
    ]
    assert.ok(
      errors.every((n) => n < 0.00015),
      JSON.stringify({ errors, at: a.clock.at, lens: b.lens }),
    )
  }
  const poses = [0.031, 1.128, 2.714, 4.367, 6.379, 7.869, 8.37, 4.052, 4.772, 7.193]
  const rolls = []
  const first = await t.eval(() => game.p.outfits)
  for (let i = 0; i < poses.length; i++) {
    if (i > 0) {
      await t.hit('Digit' + ((i % 6) + 1))
      await t.fire('tourPick:25', 0.0001)
    }
    await t.tick(poses[i])
    const a = await expose()
    assert.equal(a.mode, 'stops')
    if (i > 0) assert.equal(a.role, i % 6)
    await press('f', 'atMark')
    const b = await expose()
    same(a, b)
    await t.tick(1.171)
    const after = await expose()
    same(a, after)
    assert.ok(b.lens >= 14 && b.lens <= 135)
    for (const [x, y] of b.heads)
      assert.ok(Math.min(x, 1 - x, y, 1 - y) > 0.012, JSON.stringify({ i, heads: b.heads }))
    if ([3, 5, 7, 8, 9].includes(i)) {
      for (const [x, y] of b.grip[poses[i] < 6 ? 0 : 1])
        assert.ok(Math.min(x, 1 - x, y, 1 - y) > 0.05, JSON.stringify({ i, x, y }))
    }
    if ([0, 2, 3, 6, 8, 9].includes(i)) {
      await t.shot('frame' + i)
      // Develop the currently visible scene with the same sensor and JPEG
      // settings as the album, without resetting the camera or the players.
      await t.eval(() => {
        window.heldPhoto = game.gallery.frame(game.photoLens).toDataURL('image/jpeg', 0.925)
      })
      await press('Space', 'shutter')
      const shot = await t.eval(async () => {
        const photo = game.p.album[0]
        const image = await game.gallery.imageUrl(photo.id)
        return { data: image, lens: photo.lens, exact: image === window.heldPhoto }
      })
      assert.equal(shot.lens, b.lens)
      const jpeg = Buffer.from(shot.data.split(',')[1], 'base64')
      assert.ok(jpeg.length > 40000)
      writeFileSync('visuals/' + t.prefix + '-still' + i + '.jpg', jpeg)
      assert.ok(shot.exact, 'Saved photograph changed the visible scene at pose ' + i)
      same(a, await expose())
    }
    if (i === 3) {
      await press(null, 'zoom:1')
      await t.tick(0.16)
      const next = await expose()
      assert.notEqual(next.lens, b.lens)
      same(a, next, false)
      const mark = await t.eval(() => game.scoutAngle?.mark)
      assert.equal(mark, 25)
      await press(null, 'lens')
      assert.equal(await t.eval(() => game.mode), 'lens')
      await press(null, 'lensEquip')
      assert.equal(await t.eval(() => game.scoutAngle?.mark), mark)
      same(a, await expose(), false)
    }
    rolls.push([a.role, a.clock.at, b.lens, b.heads])
    await press('Escape', 'close')
    assert.deepEqual(
      await t.eval(() => [
        game.mode,
        game.tableMatch,
        game.presetEye,
        game.p.outfits,
        game.population.player.some((o) => o.mesh.userData.court),
      ]),
      ['play', null, null, first, false],
    )
  }
  assert.equal(await t.eval(() => game.p.album.length), 6)
  console.log(
    'Preserved ten moving frames and six local photographs, including lens exchange.',
    JSON.stringify(rolls),
  )
})
