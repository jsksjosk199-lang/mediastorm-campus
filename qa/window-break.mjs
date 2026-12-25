import { Session, base, opts } from './session.mjs'
import assert from 'node:assert/strict'

const device = opts()
const s = new Session({ device, url: base + '?manual#spot-28' })
await s.execute(async (t) => {
  const click = async (key, selector) => {
    if (!device.hasTouch) return t.hit(key)
    await t.page
      .locator(selector === '#interact' ? selector : '[data-act="' + selector + '"]:visible')
      .first()
      .tap()
    await t.tick()
    return t.eval(() => game.mode)
  }
  const check = async () => {
    const v = await t.eval(() => {
      const g = game,
        h = g.rest
      const player = h.player
      const head = player.b.head.getWorldPosition(debugGame.V())
      const visible = g.space.trace(g.camera.position, head, 0.036)
      head.project(g.camera)
      const inside = [...document.querySelectorAll('.restActions button')].every((btn) => {
        const r = btn.getBoundingClientRect()
        return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.height > 39
      })
      return {
        inside,
        visible,
        shot: h.shot,
        head: head.toArray(),
        weight: g.world.windowSeat.morphTargetInfluences[0],
        stow:
          !player.look.equipment ||
          (player.mesh.userData.stowed &&
            player.mesh.userData.packedCounts.includes(player.mesh.geometry.drawRange.count)),
      }
    })
    assert(v.inside)
    assert.ok(v.visible > 0.99 && Math.abs(v.head[0]) < 0.72 && Math.abs(v.head[1]) < 0.77)
    assert(v.stow)
    return v
  }
  assert.equal(await t.eval(() => game.stopNo), 27)
  assert.equal(await t.tap('stopEnter'), 'play')
  assert.equal(await t.eval(() => game.nearPin()?.action), 'rest')
  assert.equal(await click('KeyE', '#interact'), 'rest')
  const open = await check()
  assert(open.weight < 0.01)
  await t.tick(0.89)
  const press = await check()
  assert(press.weight > 0.05 && press.weight < 0.99)
  await t.tick(0.83)
  const seated = await check()
  assert(seated.weight > 0.95)
  const before = await t.eval(() => game.p.album.length)
  for (let i = 0; i < 3; i++) {
    assert.equal((await check()).shot, i)
    assert.equal(await click('KeyF', 'restPhoto'), 'rest')
    const album = await t.eval(() => {
      const { p } = game
      const { area, target, thumb } = p.album[0]
      return { area, target, thumb: thumb.length, count: p.album.length }
    })
    assert.equal(album.area, 11)
    assert.equal(album.target, -1)
    assert(album.thumb > 4096)
    assert.equal(album.count, before + i + 1)
    assert.equal(await click('KeyV', 'restView'), 'rest')
  }
  assert.equal(await click('KeyE', 'restRise'), 'rest')
  await t.tick(0.69)
  assert.ok((await t.eval(() => game.world.windowSeat.morphTargetInfluences[0])) < 0.62)
  await t.tick(0.67)
  const free = async () => {
    const v = await t.eval(() => {
      const g = game,
        a = g.state
      return [
        g.mode,
        !!g.rest,
        !!g.population.player[a.role].mesh.userData.stowed,
        g.world.windowSeat.morphTargetInfluences[0],
        g.space.canStand(a.x, a.z, a.y, 0.293, 0.31),
      ]
    })
    assert.deepEqual(v, ['play', false, false, 0, true])
  }
  await free()
  if (!device.hasTouch) {
    for (let i = 1; i < 6; i++) {
      await t.hit('Digit' + (i + 1))
      assert.equal(await click('KeyE', '#interact'), 'rest')
      await t.tick(1.45)
      assert.equal(await t.eval(() => game.state.role), i)
      await check()
      await t.hit('Escape')
      await free()
    }
  }
  await t.eval(() => {
    game.p.settings.reduce = true
  })
  assert.equal(await click('KeyE', '#interact'), 'rest')
  assert((await check()).weight > 0.95)
  await click('KeyE', 'restRise')
  await free()
  // Follow a real route from the lounge through the sliding partition to
  // the gym, past the tables and back. No warps after the chair.
  const routes = await t.eval(() => {
    const g = game,
      pin = (key) => g.pins.find((v) => v.action === key)
    const log = []
    for (const target of [{ x: -31.763, z: 38.516, y: 4.5 }, pin('pool'), pin('rest')]) {
      let there = false
      const path = g.routeTo(target, () => {
        there = true
      })
      const a = g.state
      const frame = 1 / 60
      let length = 0,
        n = 0,
        worst = 0
      for (; g.path && n < 2400; n++) {
        const x = a.x,
          z = a.z
        g.update(frame, { fw: 0, rt: 0 })
        const d = Math.hypot(a.x - x, a.z - z)
        worst = Math.max(worst, d)
        length += d
      }
      log.push({
        path,
        there,
        length,
        frames: n,
        worst,
        delta: Math.hypot(a.x - target.x, a.z - target.z),
        y: a.y,
      })
    }
    return log
  })
  console.log(routes)
  assert(
    routes.every(
      (v) =>
        v.path && v.there && v.delta < 0.057 && Math.abs(v.y - 4.5) < 0.02 && v.length > 6 && v.worst < 0.1,
    ),
  )
  await t.tick()
  assert.equal(await t.eval(() => game.nearPin()?.action), 'rest')
})
