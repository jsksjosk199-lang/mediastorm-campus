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
  const begin = async () => {
    assert.equal(await t.tap('stopEnter'), 'play')
    assert.equal(await t.eval(() => game.nearPin()?.action), 'rest')
    assert.equal(await click('KeyE', '#interact'), 'rest')
    await t.tick(1.52)
    assert.equal(await click('KeyG', 'restGym'), 'rest')
    await t.tick(1.61)
    const row = await t.eval(() => [
      game.mode,
      game.path?.target?.action,
      game.world.gymScreen.visible,
      game.world.windowSeat.morphTargetInfluences[0],
      game.stroll?.guest.id,
      game.p.buddy ?? null,
    ])
    assert.deepEqual(row, ['play', 'stretch', false, 0, 'zhi', null])
  }
  if (!device.hasTouch) {
    await begin()
    // Take control before arriving. This should also dismiss the follow camera.
    await t.eval(() => game.update(0.016, { fw: 0, rt: 1 }))
    assert(
      await t.eval(
        () => !game.path && !game.stroll && !game.stretch && !game.rest && !game.world.gymScreen.visible,
      ),
    )
    await t.eval(() => game.stop(27))
    await t.tick()
  }
  await begin()
  const route = await t.eval(() => {
    const g = game,
      a = g.state
    let max = 0,
      frames = 0,
      wall = 0,
      slow = 0,
      seen = 1,
      separation = Infinity,
      pace = 0,
      spin = 0
    const camera = g.camera,
      last = camera.position.clone(),
      angle = camera.quaternion.clone()
    for (; g.path && frames < 2100; frames++) {
      const x = a.x,
        z = a.z
      g.update(1 / 60, { fw: 0, rt: 0 })
      max = Math.max(max, Math.hypot(x - a.x, z - a.z))
      if (g.path && g.world.gymScreen.visible) wall++
      if (g.path) {
        const guest = g.stroll.guest
        separation = Math.min(separation, Math.hypot(guest.x - a.x, guest.z - a.z))
        for (const member of [a, guest]) {
          const aim = debugGame.V(member.x, member.y + 1.57, member.z)
          seen = Math.min(seen, g.space.trace(camera.position, aim, false, 0.05))
        }
        pace = Math.max(pace, camera.position.distanceTo(last) * 60)
        spin = Math.max(spin, angle.angleTo(camera.quaternion) * 60)
        last.copy(camera.position)
        angle.copy(camera.quaternion)
      }
      if (g.path && g.speed < 0.01) slow++
    }
    return {
      mode: g.mode,
      frames,
      max,
      wall,
      slow,
      role: a.role,
      seen,
      pace,
      spin,
      separation,
      detached: !g.stroll,
    }
  })
  console.log('walk', route)
  assert(
    route.mode === 'stretch' &&
      route.detached &&
      route.seen > 0.999 &&
      route.pace < 4.5 &&
      route.spin < 2.22 &&
      route.separation > 0.65 &&
      route.frames > 240 &&
      route.frames < 1800 &&
      route.wall === 0 &&
      route.max < 0.063,
  )
  await t.tick()
  const inspect = () =>
    t.eval(() => {
      const g = game,
        l = g.stretch
      const cast = [l.members[0].actor, l.player, ...l.members.slice(1).map((o) => o.actor)].map((a) => {
        const q = a.b.head.getWorldPosition(debugGame.V())
        const trace = g.space.trace(g.camera.position, q, false, 0.03)
        const [x, y] = q.project(g.camera).toArray()
        const packed = a.mesh.userData.court?.includes(a.mesh.geometry.drawRange.count)
        return { trace, x, y, packed, visible: a.group.visible, tilt: a.b.head.rotation.z }
      })
      const fits = [...document.querySelectorAll('.windowRest button')].every((btn) => {
        const rect = btn.getBoundingClientRect()
        const inside = [btn, ...btn.querySelectorAll('kbd,svg')].every((n) => {
          const r = n.getBoundingClientRect()
          return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight
        })
        return inside && rect.width >= 40 && rect.height >= 40
      })
      return { cast, fits, shot: l.shot, paused: l.pause !== undefined, blind: g.world.gymScreen.visible }
    })
  const empty = await inspect()
  assert.equal(empty.cast.filter((a) => a.visible).length, 3)
  assert(!empty.cast[1].visible && empty.fits && empty.blind)
  const before = await t.eval(() => game.p.album.length)
  assert.equal(await click('KeyE', 'joinCast'), 'stretch')
  await t.tick(1.49)
  assert((await inspect()).cast[1].visible)
  // Stop during the upward tilt, not on the static hold. Both the
  // optically framed view and the entire hand pose should stay frozen.
  await click('KeyV', 'castView')
  const near = await t.eval(() => game.stretch.start + 11.78 - game.t)
  await t.tick(near)
  await click('KeyE', 'joinCast')
  const position = () =>
    t.eval(() => [
      ...game.camera.matrixWorld.elements,
      ...game.stretch.player.b.hand1.matrixWorld.elements,
      ...game.stretch.members[0].actor.b.elbow1.matrixWorld.elements,
    ])
  const at = await position()
  await t.tick(0.693)
  assert.deepEqual(await position(), at)
  await click('KeyE', 'joinCast')
  await t.tick(0.21)
  const after = await position()
  assert.notDeepEqual(after.slice(0, 16), at.slice(0, 16))
  assert.notDeepEqual(after.slice(16), at.slice(16))
  for (let i = 0; i < 4; i++) await click('KeyV', 'castView')
  const wave = await t.eval(() => game.stretch.start + 13.311 - game.t)
  await t.tick(wave)
  assert(
    await t.eval(() => {
      const { player, members } = game.stretch
      return [player, ...members.map((o) => o.actor)].every(({ b }) => {
        const y = (bone) => b[bone].getWorldPosition(debugGame.V()).y
        return y('hand1') > y('head') + 0.24 && y('hand-1') > y('head') + 0.24
      })
    }),
  )
  const until = await t.eval(() => game.stretch.start + 18.377 - game.t)
  assert(until > 0)
  await t.tick(until)
  assert.equal(await click('KeyE', 'joinCast'), 'stretch')
  for (let shot = 0; shot < 5; shot++) {
    const snap = await inspect()
    assert.equal(snap.shot, shot)
    assert(snap.fits && snap.paused && snap.blind)
    for (const actor of snap.cast.slice(shot === 3 ? 2 : 0, shot === 1 ? 2 : 4)) {
      assert(actor.visible && actor.packed && actor.trace > 0.99)
      assert(Math.abs(actor.x) < 0.898 && Math.abs(actor.y) < 0.88)
      assert(actor.tilt < -0.25)
    }
    await t.tick(0.5)
    assert.deepEqual((await inspect()).cast, snap.cast)
    await click('KeyF', 'castPhoto')
    const record = await t.eval(() => [
      game.p.album.length,
      game.p.album[0].area,
      game.p.album[0].thumb.length,
    ])
    assert.equal(record[0], before + 1 + shot)
    assert.equal(record[1], 11)
    assert(record[2] > 4096)
    await click('KeyV', 'castView')
  }
  await click('KeyE', 'joinCast')
  await t.tick(5.54)
  assert((await inspect()).cast.every((a) => a.tilt > 0.25))
  await click('Escape', 'close')
  const out = async () => {
    const v = await t.eval(() => {
      const g = game
      const staff = [...g.population.player, ...g.staff.map((o) => o.actor)]
      return [
        g.mode,
        !!g.stretch,
        g.nearPin()?.action,
        g.world.gymScreen.visible,
        staff.some((a) => a.mesh.userData.court || a.mesh.userData.stowed),
      ]
    })
    assert.deepEqual(v, ['play', false, 'stretch', false, false])
  }
  await out()
  await t.eval(() => {
    game.p.settings.reduce = true
  })
  for (let role = 0; role < (device.hasTouch ? 1 : 6); role++) {
    if (!device.hasTouch) await t.hit('Digit' + (role + 1))
    assert.equal(await click('KeyE', '#interact'), 'stretch')
    await click('KeyE', 'joinCast')
    assert((await inspect()).cast.every((o) => o.visible && o.tilt < -0.25))
    await click('KeyE', 'joinCast')
    const snap = await inspect()
    assert(snap.cast.every((o) => o.visible && o.tilt > 0.25))
    await t.tick(0.721)
    assert.deepEqual((await inspect()).cast, snap.cast)
    await click('Escape', 'close')
    await out()
  }
  console.log('five angles, opposite beats, reduced motion, outfit and camera restored')
})
