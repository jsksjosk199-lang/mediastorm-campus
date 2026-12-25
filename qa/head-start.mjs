// Exit on the first available frame. No idle work has run yet.
// The second input must not change the destination or consume the next shot.
import assert from 'node:assert/strict'
import { Session, opts, base } from './session.mjs'
const device = opts()
const q = new Session({ device, manual: true, url: base + '?manual#desk', prefix: 'head-start' })
await q.execute(async (t) => {
  const quick = await t.eval(() => {
    const g = game
    const list = [
      ...g.population.player,
      ...g.staff.map((o) => o.actor),
      ...g.population.seated.map((o) => o.actor),
    ]
    return [
      g.mode,
      g.dressing?.length,
      list.filter((a) => a.mesh).length,
      !!g.exteriorTask,
      !!g.population.seated[12].actor.mesh,
      g.p.album.length,
    ]
  })
  assert.deepEqual(quick, ['desk', 30, 1, true, true, 0])
  const begin = performance.now()
  const transition = await t.eval((walk) => {
    const g = game
    const shot = g.editShot
    const original = [g.state.x, g.state.z]
    shot.command(walk ? 'walkIn' : 'close')
    shot.command(walk ? 'close' : 'walkIn')
    shot.command('shoot')
    const status = document.querySelectorAll('.jitLeaving')
    return [
      original,
      shot.departing,
      document.getElementById('jitRig').inert,
      status.length,
      status[0]?.querySelector('strong').textContent,
    ]
  }, !!device.hasTouch)
  assert.deepEqual(transition.slice(1), [true, true, 1, device.hasTouch ? '走进剪辑室' : '回到园区'])
  await t.page.waitForFunction(
    () => game.mode === 'play' && !game.editShot && !document.querySelector('.jitLeaving'),
    null,
    { timeout: 45000 },
  )
  const ended = performance.now()
  await t.tick(0.05)
  const detail = await t.eval(() => {
    const g = game
    const list = [
      ...g.population.player,
      ...g.staff.map((o) => o.actor),
      ...g.population.seated.map((o) => o.actor),
    ]
    const ready = list.filter(
      (a) =>
        a.mesh?.skeleton?.getBoneByName('head') &&
        a.group.parent &&
        a.group.getObjectById(a.mesh.id) === a.mesh,
    ).length
    return [
      [g.state.x, g.state.z],
      g.mode,
      !!g.dressing,
      ready,
      !!g.exteriorTask,
      !!g.world.district?.parent?.visible,
      g.pendingExit || 0,
      g.p.album.length,
      document.getElementById('jitRig')?.inert ?? false,
    ]
  })
  console.log('First exit', Math.round(ended - begin), 'ms', detail)
  assert.deepEqual(detail.slice(1), ['play', false, 31, false, true, 0, 0, false])
  if (device.hasTouch) assert(detail[0][0] > 27 && detail[0][1] < -13)
  else assert.deepEqual(detail[0], transition[0])
  assert.equal(await t.hit('F3'), 'desk')
  assert.equal(await t.hit('Escape'), 'play')
  assert.equal(await t.eval(() => !!document.querySelector('.jitLeaving')), false)
})
