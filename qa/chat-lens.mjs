import { Session, opts } from './session.mjs'
const t = new Session({ prefix: process.env.PREFIX || 'talk', device: opts() })
const ids = process.argv.slice(2)
await t.execute(async () => {
  for (const id of ids.length ? ids : ['he', 'lin', 'miao', 'qiu']) {
    const data = await t.eval(
      ([id, q]) => {
        const g = game
        g.close()
        g.setQuality(q)
        const p = g.staff.find((k) => k.id === id)
        const a = p.baseAngle
        Object.assign(g.state, { x: p.x + Math.sin(a) * 1.85, y: p.y, z: p.z + Math.cos(a) * 1.85, yaw: a })
        p.angle = a
        p.wait = 15
        g.t = 4.195
        g.talk(p)
        for (let j = 0; j < 23; j++) g.frame(1 / 30)
        g.draw(0.016)
        g.draw(0.016)
        const eyes = p.actor.focus().project(g.camera)
        return { id, mode: g.mode, focus: [eyes.x, eyes.y], fov: g.camera.fov, lens: !!g.depthPass }
      },
      [id, Number(process.env.Q || 2)],
    )
    console.log(
      data.id,
      data.mode,
      data.focus.map((v) => +v.toFixed(2)),
      data.fov,
      data.lens,
    )
    await t.shot(id, 180)
  }
})
