import { Session, opts } from './session.mjs'
import assert from 'node:assert/strict'
const t = new Session({ prefix: process.env.PREFIX || 'office', device: opts() })
await t.execute(async () => {
  const n = await t.eval(
    async (q) => {
      const g = game
      g.close()
      g.setQuality(q)
      const { seated, staff, player, faces, portraits } = g.population
      const list = player.concat(
        staff.map((o) => o.actor),
        seated.map((o) => o.actor),
      )
      const skins = list.map((o) => o.mesh.userData.skinProfile)
      const ids = portraits.concat(
        faces,
        seated.map((o) => o.face),
      )
      const images = await Promise.all(
        ids.map(async (src) => {
          const p = new Image()
          p.src = src
          await p.decode()
          return p
        }),
      )
      const cv = document.createElement('canvas')
      cv.width = 1080
      cv.height = 540
      const ctx = cv.getContext('2d')
      ctx.fillStyle = '#dee1e2'
      ctx.fillRect(0, 0, 1080, 540)
      images.forEach((img, i) => {
        ctx.drawImage(img, (i % 8) * 135, (i >> 3) * 135, 135, 135)
      })
      const stripped = seated.every((o) => {
        const g = o.actor.mesh.geometry
        return g.index.array.every((i) => Math.round(g.attributes.textile.getW(i) * 8) !== 5)
      })
      return {
        count: seated.length,
        uniqueFaces: new Set(ids).size,
        skinCount: new Set(skins).size,
        skins,
        stripped,
        pic: cv.toDataURL('image/jpeg', 0.946).split(',')[1],
      }
    },
    Number(process.env.Q || 2),
  )
  const { pic, ...counts } = n
  const { writeFileSync } = await import('node:fs')
  writeFileSync('visuals/' + t.prefix + '-faces.jpg', Buffer.from(pic, 'base64'))
  console.log(counts)
  assert.equal(n.count, 13)
  assert.equal(n.uniqueFaces, 31)
  assert.equal(n.skinCount, 31)
  assert.equal(n.stripped, true)
  const targets = process.argv.slice(2)
  const action = process.env.ACTION === '1'
  for (let i = 0; i < n.count; i++) {
    if (targets.length && !targets.includes(String(i))) continue
    const shot = await t.eval(
      async ([i, side, action]) => {
        const g = game,
          o = g.population.seated[i]
        g.close()
        const angle = o.yaw + (side || (i & 1 ? -1 : 1)) * (1.36 + ((0.18 * i) % 1.68))
        const x = o.x + 1.22 * Math.sin(angle),
          z = o.z + 1.22 * Math.cos(angle)
        Object.assign(g.state, { x, y: o.y, z, mode: 1, yaw: angle })
        g.t = 2.51
        if (action) {
          g.mode = 'stops'
          const at = (x, y, z) => o.actor.group.localToWorld(g.camera.position.clone().set(x, y, z))
          g.focus = g.lookBetween(at(0.71, 1.218, 0.101), at(0, 0.82, 0.37), 32)
          g.frame(0.05)
          o.time = -1
        } else {
          g.deskChat(o)
          for (let k = 0; k < 17; k++) {
            g.t += 0.05
            o.pose(g.t, true, 0.05, g.focus)
            o.time = g.t
          }
          g.frame(0.05)
        }
        g.draw(0.016)
        const heights = []
        for (const s of [1, -1]) {
          const f = o.actor.mesh.skeleton.getBoneByName('digit' + s + '_2_2')
          const pt = o.actor.group.worldToLocal(
            f.localToWorld(g.camera.position.clone().set(-0.01 * s, -0.024, 0)),
          )
          heights.push(Math.round((pt.y - o.keys.y) * 1e3))
        }
        const pos = o.actor.mesh.skeleton
          .getBoneByName('head')
          .localToWorld(g.camera.position.clone().set(0, 0.057, 0.117))
        pos.project(g.camera)
        return {
          id: o.id,
          heights,
          chat: g.mode,
          x: +pos.x.toFixed(2),
          y: +pos.y.toFixed(2),
          angle: +angle.toFixed(2),
          face: document.querySelector('.chatFace img')?.src === o.face,
          look: +o.turn.toFixed(1),
        }
      },
      [i, Number(process.env.SIDE || 0), action],
    )
    console.log(i, shot.x, shot.y, shot.look, shot.face, shot.heights)
    if (!action) {
      assert.equal(shot.face, true)
      assert.equal(shot.chat, 'deskChat')
      assert.ok(Math.abs(shot.x) < 0.41 && shot.y > -0.1 && shot.y < 0.71)
    }
    await t.shot(String(i), 110)
  }
  const errors = t.errors.concat(t.warnings.filter((x) => /WebGL|undefined|NaN|program error/i.test(x)))
  assert.deepEqual(errors, [])
})
