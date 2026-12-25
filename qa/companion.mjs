// Regression for each cast member, both roles of the portrait camera, stairs
// and crowded rooms. Uses the real scene, controls and save store.
import { Session } from './session.mjs'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
const s = new Session({ prefix: process.env.PREFIX || 'friends' })
const fast = !!process.env.ROUTES
const capture = !!process.env.SHOTS
const ids = []
const stamp = async (t, a) => {
  if (capture) await t.shot(a, 80)
}
await s.execute(async (t) => {
  await t.eval(() => {
    game.hud.sync()
  })
  if (!fast) {
    for (let i = 0; i < 12; i++) {
      await t.fire('role:' + (i % 6))
      await t.fire('people')
      assert.equal(await t.tap('find:' + i), 'chat')
      await t.tick(0.689)
      assert.equal(await t.tap('invite'), 'company')
      const { label, id, goal } = await t.eval(() => ({
        label: game.buddy.name,
        id: game.buddy.id,
        goal: game.wish()[0],
      }))
      ids.push(id)
      assert.equal(await t.tap('buddyGo:warp'), 'play')
      await t.tick(0.951)
      const before = await t.eval(() => [game.buddy.x, game.buddy.z, ...game.p.shots])
      const anchor = await t.eval(() => [game.state.x, game.state.y, game.state.z])
      const mode = await t.hit('y')
      console.log(i, label, goal, mode)
      assert.equal(mode, 'groupPhoto')
      await t.hit('ArrowRight')
      await t.hit('ArrowLeft')
      if (i % 2 === 0) await t.hit('v')
      const info = await t.eval(() => {
        const G = game,
          { shots } = G.pairScene
        const player = G.population.player[G.state.role]
        let wrong = 0
        for (let i = 0; i < shots.length; i++) {
          G.pairView(1)
          for (let o of [G.state, G.buddy]) {
            const eye = o.actor?.eyes || G.eyeHeight(),
              p = G.project(o.x, o.y + eye + 0.125, o.z)
            if (
              !Number.isFinite(p.x) ||
              p.behind ||
              p.x < 0 ||
              p.x > innerWidth ||
              p.y < 0 ||
              p.y > innerHeight
            )
              wrong++
          }
        }
        return [G.state.role, shots.length, wrong, player.group.visible, G.buddy.actor.group.visible]
      })
      console.log('views', info)
      assert.equal(info[0], i % 6)
      assert(info[1] > 0)
      assert.deepEqual(info.slice(2), [0, true, true])
      await stamp(t, 'pose' + i)
      assert.equal(await t.hit('Space'), 'groupPhoto')
      const card = await t.eval(async () => {
        const G = game,
          p = G.p,
          top = p.album[0]
        const url = await G.gallery.imageUrl(top.id),
          img = new Image()
        img.src = url
        await img.decode()
        return [p.buddy, p.partners, top.pair, top.brief, top.target, img.width, img.height, top.area]
      })
      console.log(card[0], card.slice(2))
      assert.deepEqual(card.slice(0, 5), [id, ids, id, -1, -1])
      assert(card[5] >= 1280 && card[6] >= 720 && card[7] === goal)
      assert.equal(await t.hit('Escape'), 'play')
      const after = await t.eval(() => [game.buddy.x, game.buddy.z, ...game.p.shots])
      assert.deepEqual(after.slice(2), before.slice(2))
      assert.deepEqual(await t.eval(() => [game.state.x, game.state.y, game.state.z]), anchor)
      assert(Math.hypot(after[0] - before[0], after[1] - before[1]) < 0.15)
    }
    await t.fire('album')
    await stamp(t, 'all')
    const film = await t.eval(async () => {
      const G = game,
        p = G.p,
        f = G.gallery.commit(
          p.album.slice(0, 3).map((a) => a.id),
          0,
          -1,
        )
      const frames = await G.gallery.frames(f)
      G.keep()
      return frames.map((x) => x.width)
    })
    assert.equal(film.length, 3)
    await t.page.reload({ waitUntil: 'domcontentloaded' })
    await t.ready()
    await t.tick(0.12)
    const restored = await t.eval(() => [
      game.p.buddy,
      game.buddy.id,
      game.p.partners,
      game.p.album.map((a) => a.pair),
    ])
    assert.deepEqual(restored, [ids.at(-1), ids.at(-1), ids, ids.slice().reverse()])
    await t.fire('people')
    await stamp(t, 'completed')
    await t.tap('dismiss')
    assert.deepEqual(await t.eval(() => [game.buddy, game.p.buddy]), [null, null])
    console.log('Passed all 12 portraits, optional film and reload')
  }
  await t.fire('find:0')
  await t.fire('invite')
  await t.fire('close')
  await t.fire('view')
  const report = []
  for (let i of [0, 1, 5, 2, 3, 4, 6, 7, 8, 13, 9, 10, 11, 14, 12, 0]) {
    await t.fire('location:' + i)
    assert.equal(await t.fire('mapWalk'), 'play')
    const record = await t.eval(() => {
      const G = game,
        a = G.state,
        b = G.buddy
      const old = G.regroup.bind(G)
      let n = 0,
        max = 0,
        step = 0,
        bad = 0,
        cross = 0,
        jump = 0,
        at = null,
        dy = 0,
        ms = performance.now()
      G.regroup = () => {
        jump++
        old()
      }
      while ((G.path || step < 104) && n < 7200) {
        if (!G.path) step++
        const x = b.x,
          z = b.z
        G.update(1 / 60, { fw: 0, rt: 0, up: 0 })
        n++
        const d = Math.hypot(a.x - b.x, a.z - b.z)
        if (d > max) {
          max = d
          at = [a.x, a.z, b.x, b.z]
        }
        dy = Math.max(dy, Math.abs(a.y - b.y))
        if (!G.space.canStand(b.x, b.z, b.y, 0.239, 0.32)) bad++
        if (Math.hypot(b.x - x, b.z - z) > 0.185) cross++
      }
      G.regroup = old
      return {
        frames: n,
        ms: Math.round(performance.now() - ms),
        distance: +Math.hypot(b.x - a.x, b.z - a.z).toFixed(2),
        max: +max.toFixed(2),
        dy: +dy.toFixed(2),
        jump,
        bad,
        cross,
        final: [a.x, a.y, a.z, b.x, b.y, b.z].map((q) => +q.toFixed(2)),
        at: at.map((q) => +q.toFixed(2)),
      }
    })
    report.push({ i, ...record })
    if (record.jump || record.distance > 3.23 || record.cross || record.bad || record.frames >= 7200)
      console.log('Issue', i, record)
    if (i === 5 || i === 8 || i === 10) await stamp(t, 'follow' + i)
  }
  fs.writeFileSync('visuals/' + s.prefix + '-routes.json', JSON.stringify(report, null, 1))
  console.log(JSON.stringify(report.map((q) => [q.i, q.frames, q.distance, q.max, q.jump, q.bad, q.cross])))
  await t.fire('find:1')
  for (let i = 20; i < 22; i++) {
    if (i === 21) await t.fire('find:1')
    await t.tap('slideTop:' + i)
    await t.hit('e')
    assert(await t.eval(() => !!game.trip))
    await t.hit('Space')
    assert(
      await t.eval(
        () =>
          !!game.buddy &&
          game.buddy.y < 0.4 &&
          Math.hypot(game.buddy.x - game.state.x, game.buddy.z - game.state.z) < 2,
      ),
    )
  }
  const errors = report.filter((q) => q.distance > 3.23 || q.jump || q.bad || q.cross || q.frames >= 7200)
  assert.equal(errors.length, 0)
  console.log('Two slides and 16 walks passed')
})
