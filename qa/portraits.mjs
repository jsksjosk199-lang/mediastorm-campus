// Repeatable lighting / clipping checks with live in-world meshes and the
// production camera. This is also a source of stills for release notes.
import { writeFileSync } from 'node:fs'
import { Session, opts } from './session.mjs'
const t = new Session({ prefix: process.env.PREFIX || 'portraits', device: opts() })
const ids = process.argv.slice(2)
await t.execute(async () => {
  const results = []
  const roster = await t.eval(() => game.staff.map((p) => p.id))
  for (const id of ids.length ? ids : roster) {
    const data = await t.eval(
      ([id, quality, phase, framing, aspect]) => {
        const g = game
        if (g.quality !== quality) g.setQuality(quality)
        if (g.state.day !== phase) g.changeDay(phase)
        g.close()
        g.p.settings.show = false
        const p = g.staff.find((o) => o.id === id)
        const angle = p.baseAngle
        const gap = framing === 'full' ? 3.05 : framing === 'action' ? 1.92 : 1.274
        const eyes = p.y + p.actor.eyes
        const x = p.x + Math.sin(angle) * gap,
          z = p.z + Math.cos(angle) * gap
        Object.assign(g.state, { x, y: p.y, z })
        p.angle = angle
        p.wait = 12
        p.portraitAim = { yaw: 0.063, tilt: 0.024 }
        g.t = 4.552
        const offset = framing === 'full' ? 0.578 : framing === 'action' ? 0.275 : 0.075
        const fov = framing === 'full' ? 39 : framing === 'action' ? 30 : 24
        const a = angle + (aspect > 1.18 ? 0.086 : 0.02)
        g.scriptView = {
          x: p.x + Math.sin(a) * gap,
          y: eyes - offset * 0.38,
          z: p.z + Math.cos(a) * gap,
          yaw: a,
          pitch: Math.atan2(offset * 0.62, gap),
          fov,
        }
        g.frame(0.016)
        g.draw(0)
        const info = g.renderer.info
        info.autoReset = false
        info.reset()
        g.draw(0)
        const stat = info.render
        info.autoReset = true
        return {
          id,
          view: g.scriptView,
          day: phase,
          visible: p.actor.group.visible,
          render: [stat.calls, stat.triangles],
          size: [g.el.width, g.el.height],
          image: g.el.toDataURL('image/jpeg', 0.965).split(',')[1],
        }
      },
      [
        id,
        Number(process.env.Q || 2),
        Number(process.env.PHASE || 0),
        process.env.FRAME || 'portrait',
        opts().viewport.width / opts().viewport.height,
      ],
    )
    const { image, ...result } = data
    writeFileSync('visuals/' + t.prefix + '-' + id + '.jpg', Buffer.from(image, 'base64'))
    results.push(result)
    console.log(id, result.visible, result.render.join('/'))
  }
  writeFileSync('visuals/' + t.prefix + '-frames.json', JSON.stringify(results, null, 2))
})
