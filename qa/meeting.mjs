import { Session, dims } from './session.mjs'
import { strict as a } from 'node:assert'
import fs from 'node:fs'
const s = new Session({ device: dims(1366, 768) })
await s.execute(async (t) => {
  const g = (cb) => t.eval(cb)
  await g(() => {
    game.setQuality(2)
    game.hud.sync()
  })
  a.equal(await t.fire('tourPick:31'), 'stops')
  a.equal(await t.tap('stopEnter'), 'play')
  a.equal(await g(() => game.nearPin().action), 'meeting')
  a.equal(await t.hit('e'), 'meeting')
  const pos = () => g(() => game.staff.map(({ x, z, y }) => [x, z, y]))
  const orig = await pos()
  await t.shot('hall')
  // Measure the *rendered* signal at the head of each of the twelve
  // reviewers and the host. Projection and group.visible alone cannot
  // see the grey track that used to occlude the whole row.
  const faces = async () => {
    const sample = await g(() => {
      const G = game
      G.draw(0)
      const frame = document.createElement('canvas')
      const w = (frame.width = G.el.width)
      const h = (frame.height = G.el.height)
      const ctx = frame.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(G.el, 0, 0)
      const list = [...G.meet.team.map((o) => o.actor), G.population.player[G.state.role]]
      const levels = list.map((a) => {
        const point = a.b.head.getWorldPosition(G.camera.position.clone())
        point.y += 0.083
        const view = point.clone().applyMatrix4(G.camera.matrixWorldInverse)
        const r = Math.max(3, Math.ceil((0.15 * h * G.camera.projectionMatrix.elements[5]) / (-2 * view.z)))
        const ndc = point.project(G.camera)
        const x = Math.round((ndc.x + 1) * w * 0.5)
        const y = Math.round((1 - ndc.y) * h * 0.5)
        if (x < r || x >= w - r || y < r || y >= h - r) return -1
        const bytes = ctx.getImageData(x - r, y - r, 2 * r, 2 * r).data
        const grey = []
        for (let i = 0; i < bytes.length; i += 4)
          grey.push((bytes[i] + 2 * bytes[i + 1] + bytes[i + 2]) / 4)
        grey.sort((a, b) => a - b)
        return Math.round(grey[Math.floor(0.93 * grey.length)] - grey[Math.floor(0.07 * grey.length)])
      })
      return { levels, z: G.camera.position.z, size: [w, h] }
    })
    console.log('Head contrast', sample.size, Math.min(...sample.levels), sample.levels)
    a.ok(sample.levels.length === 13 && sample.levels.every((n) => n >= 14), JSON.stringify(sample))
    a.ok(sample.z > -14.196 + 0.07, 'live lens behind the rail')
  }
  await faces()
  for (let i = 0; i < 12; i++) {
    const result = await g(() => {
      const g = game
      const heads = [],
        feet = [],
        hands = [],
        visible = []
      for (let a of [...g.staff.map((o) => o.actor), g.population.player[g.state.role]]) {
        visible.push(a.group.visible)
        for (const k of [-1, 1]) {
          const v = g.camera.position.clone()
          feet.push(a.b['ankle' + k].getWorldPosition(v).y)
          hands.push(a.b['hand' + k].getWorldPosition(v).y)
        }
        const h = a.b.head.getWorldPosition(g.camera.position.clone())
        const p = g.project(h.x, h.y + 0.07, h.z)
        heads.push([p.x / innerWidth, p.y / innerHeight])
      }
      return { feet, hands, heads, visible }
    })
    a.ok(result.visible.every(Boolean), 'someone is missing')
    a.ok(
      result.feet.slice(0, 24).every((v) => v > 0.081 && v < 0.121),
      'unplanted feet ' + result.feet,
    )
    a.ok(
      result.heads.every((pair) => pair.every((v) => v > 0.045 && v < 0.955)),
      JSON.stringify(result.heads),
    )
    if (i === 0)
      console.log(
        'ankles',
        Math.min(...result.feet),
        Math.max(...result.feet),
        'hands',
        Math.min(...result.hands),
        Math.max(...result.hands),
      )
    a.equal(await t.hit('q'), 'meeting')
    a.equal(await g(() => game.p.met.length), i + 1)
    const v = await g(() => {
      const g = game,
        m = g.meet,
        o = m.team[m.cursor],
        p = o.actor.b.head.getWorldPosition(g.camera.position.clone())
      const r = g.project(p.x, p.y + 0.08, p.z)
      return [r.x / innerWidth, r.y / innerHeight]
    })
    a.ok(v[0] > 0.35 && v[0] < 0.65 && v[1] > 0.09 && v[1] < 0.61, 'bad head ' + i + ' ' + v)
    await t.shot('person' + i, 35)
    a.equal(await t.hit('e'), 'meeting')
  }
  a.equal(await t.tap('meetView'), 'meeting')
  await t.shot('material')
  a.equal(await t.hit('e'), 'meeting')
  await t.shot('cast')
  a.equal(await g(() => game.meet.page), 1)
  await g(() => {
    const G = game
    const raw = G.gallery.frame.bind(G.gallery)
    G.gallery.frame = (lens, ...args) => {
      const p = G.population.player[G.state.role].group
      const before = p.position.clone(),
        v = G.camera.fov
      G.composite()
      if (Math.abs(before.x + 17.218) > 0.01 || Math.abs(before.z + 9.158) > 0.01 || !p.visible)
        throw Error('Host moved before recording')
      const img = raw(lens, ...args)
      if (before.distanceTo(p.position) > 0.01 || Math.abs(G.camera.fov - v) > 0.001)
        throw Error('Lens or host moved')
      return img
    }
  })
  a.equal(await t.hit('f'), 'meeting')
  const photo = await g(async () => {
    const g = game,
      photo = g.p.album[0]
    const src = await g.gallery.imageUrl(photo.id)
    return {
      title: g.gallery.title(photo),
      jpeg: src.split(',')[1],
      area: photo.area,
      crew: photo.crew,
      brief: photo.brief,
    }
  })
  a.equal(photo.title, '剧组合影')
  a.equal(photo.area, 2)
  a.equal(photo.crew, true)
  a.equal(photo.brief, -1)
  fs.writeFileSync('visuals/' + t.prefix + '-print.jpg', Buffer.from(photo.jpeg, 'base64'))
  await t.tick(1.395)
  a.deepEqual(await g(() => [game.meet.page, game.meet.view]), [1, 1])
  await t.tap('meetView')
  a.equal(await t.hit('Escape'), 'play')
  a.deepEqual(await pos(), orig)
  for (const role of [1, 2, 3, 4, 5]) {
    await t.fire('role:' + role)
    await t.hit('e')
    a.equal(await t.hit('f'), 'meeting')
    a.equal(await g(() => game.p.album.length), role + 1)
    await t.hit('Escape')
  }
  a.equal(await t.hit('e'), 'meeting')
  for (const [width, height] of [
    [393, 852],
    [320, 568],
    [844, 390],
    [667, 375],
    [568, 320],
    [780, 1024],
    [1280, 720],
  ]) {
    await t.page.setViewportSize({ width, height })
    await t.page.waitForTimeout(194)
    await t.tick()
    for (const action of ['meetNext', 'meetChat', 'meetView', 'meetTab']) {
      a.equal(await t.tap(action), 'meeting')
      await t.shot(width + '-' + action, 71)
      if (action === 'meetNext') await faces()
      const issues = await g(() =>
        [...document.querySelectorAll('#overlay button')]
          .filter((b) => {
            const r = b.getBoundingClientRect()
            const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
            return (
              r.x < -0.3 ||
              r.right > innerWidth + 0.3 ||
              r.y < -0.3 ||
              r.bottom > innerHeight + 0.3 ||
              !b.contains(hit)
            )
          })
          .map((b) => b.dataset.act),
      )
      a.deepEqual(issues, [], 'clipped on ' + width + ' ' + action + ' ' + issues)
    }
    await t.tap('meetView')
  }
  a.equal(await t.hit('Escape'), 'play')
  await t.page.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.tick()
  a.deepEqual(await g(() => [game.p.met.length, game.p.album.filter((p) => p.crew).length]), [12, 6])
  await t.hit('e')
  await t.hit('v')
  await t.tick(0.138)
  await t.shot('loaded')
  console.log(
    '12 seats, 12 follow-ups, 2 live displays, 6 roles, 7 layouts, full group photo, return positions and reload passed',
  )
})
