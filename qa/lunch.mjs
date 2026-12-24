import { Session } from './session.mjs'
import { strict as assert } from 'node:assert'
const s = new Session({ prefix: process.env.PREFIX || 'lunch' })
const ids = []
await s.execute(async (t) => {
  await t.eval(() => {
    game.hud.sync()
  })
  const done = await t.eval(() => {
    const g = game
    g.go(
      g.pins.find((o) => o.action === 'lunch'),
      'warp',
    )
    return g.nearPin().action
  })
  assert.equal(done, 'lunch')
  assert.equal(await t.hit('e'), 'lunch')
  assert.equal(await t.eval(() => game.lunch.o.name), '栗子')
  await t.shot('solo')
  assert.equal(await t.hit('Escape'), 'play')
  for (let i = 0; i < 12; i++) {
    await t.fire('role:' + (i % 6))
    assert.equal(await t.fire('find:' + i), 'chat')
    await t.tick(0.311)
    assert.equal(await t.tap('invite'), 'company')
    assert.equal(await t.tap('mealGo'), 'lunch')
    await t.tick(0.395)
    if (i % 2 === 0) await t.hit('e')
    else await t.tap('mealTopic:2')
    const id = await t.eval(() => {
      const g = game
      if (g.lunch.o !== g.buddy || g.p.meals.at(-1) !== g.buddy.id) throw Error('Bad guest')
      return g.buddy.id
    })
    ids.push(id)
    await t.shot('face' + i, 40)
    for (let j = 0; j < 3; j++) {
      const stats = await t.eval(() => {
        const g = game
        const feet = [],
          heads = [],
          hands = []
        for (let a of [g.population.player[g.state.role], g.buddy.actor]) {
          if (a.look.equipment) {
            const data = a.mesh.userData
            if (!data.stowed || !data.packedCounts.includes(a.mesh.geometry.drawRange.count))
              throw Error('Camera on the table')
            const neutral = a.gripLight.rest.array
            if (a.mesh.geometry.attributes.occlusion.array.some((v, k) => v !== neutral[k]))
              throw Error('Stale hand shading')
          }
          if (!a.group.visible) throw Error('invisible')
          for (const s of [-1, 1]) {
            const v = g.camera.position.clone()
            feet.push(a.b['ankle' + s].getWorldPosition(v).y)
            hands.push(a.b['hand' + s].getWorldPosition(v).y)
          }
          const v = a.b.head.getWorldPosition(g.camera.position.clone())
          const p = g.project(v.x, v.y + 0.08, v.z)
          heads.push([p.x / innerWidth, p.y / innerHeight])
        }
        return { feet, heads, hands }
      })
      if (!j)
        console.log(
          id,
          stats.feet[0].toFixed(3),
          stats.feet[2].toFixed(3),
          Math.min(...stats.hands).toFixed(3),
          Math.max(...stats.hands).toFixed(3),
        )
      assert(stats.feet.every((n) => n > 0.081 && n < 0.124))
      if (!j) assert(stats.heads.every((pair) => pair.every((n) => n > 0.064 && n < 0.936)))
      assert.equal(await t.hit('v'), 'lunch')
      if (i === 2 || i === 3) await t.shot('cam' + i + '-' + j, 50)
    }
    assert.equal(await t.hit('f'), 'lunch')
    const p = await t.eval(async () => {
      const g = game,
        photo = g.p.album[0]
      const img = new Image()
      img.src = await g.gallery.imageUrl(photo.id)
      await img.decode()
      return [photo.area, photo.pair, img.width, photo.brief, game.p.meals.length]
    })
    assert.equal(p[0], 10)
    assert.equal(p[1], id)
    assert(p[2] >= 1280)
    assert.equal(p[3], -1)
    assert.equal(p[4], i + 1)
    if (i === 10) await t.shot('smile')
    assert.equal(await t.hit('Escape'), 'play')
    await t.tick(0.179)
    assert.equal(
      await t.eval(() => {
        const g = game
        return [g.population.player[g.state.role], g.buddy.actor].every(
          (a) =>
            !a.look.equipment ||
            (!a.mesh.userData.stowed && a.mesh.userData.ranges.includes(a.mesh.geometry.drawRange.count)),
        )
      }),
      true,
      'equipment returned',
    )
  }
  await t.fire('album')
  await t.shot('album')
  await t.page.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.tick(0.131)
  assert.deepEqual(await t.eval(() => [game.p.meals, game.p.album.map((p) => p.pair)]), [
    ids,
    ids.slice().reverse(),
  ])
  await t.fire('company')
  assert.equal(await t.tap('mealGo'), 'lunch')
  for (const [width, height] of [
    [393, 852],
    [320, 568],
    [844, 390],
    [667, 375],
    [568, 320],
    [768, 1024],
  ]) {
    await t.page.setViewportSize({ width, height })
    await t.page.waitForTimeout(154)
    await t.tick()
    await t.fire('mealTopic:0')
    for (let j = 0; j < 2; j++) {
      const result = await t.eval(() => {
        const bad = []
        for (const el of document.querySelectorAll('#overlay button')) {
          const r = el.getBoundingClientRect()
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
          if (
            r.x < -0.3 ||
            r.right > innerWidth + 0.3 ||
            r.y < 0 ||
            r.bottom > innerHeight + 0.3 ||
            !el.contains(hit)
          )
            bad.push(el.dataset.act)
        }
        return bad
      })
      await t.shot(width + '-' + j, 40)
      assert.deepEqual(result, [], width + '-' + j)
      if (j === 0) await t.tap('mealTopic:2')
    }
  }
  console.log('12 seated portraits • all roles, three cameras, reload, six sizes')
})
