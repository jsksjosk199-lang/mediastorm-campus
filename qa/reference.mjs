import { Session } from './session.mjs'
import fs from 'node:fs'
import { strict as assert } from 'node:assert'
const session = new Session()
await session.execute(async (t) => {
  const ids = process.argv.slice(2).map(Number)
  const gl = await t.eval(
    (q) => {
      if (q !== undefined) game.setQuality(q)
      const gl = game.renderer.getContext()
      return {
        canvas: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        quality: game.quality,
        baked: !!game.world.lighting,
      }
    },
    process.env.Q ? Number(process.env.Q) : undefined,
  )
  console.log(JSON.stringify(gl))
  const stops = ids.length ? ids : await t.eval(() => debugGame.stops.map((_, i) => i))
  for (const id of stops) {
    const { name, position, valid, frame } = await t.eval((id) => {
      game.stop(id)
      game.frame(0.016)
      game.draw(0)
      game.draw(0)
      const cam = game.camera,
        pos = cam.position
      const card = debugGame.stops[id]
      return {
        name: card.name,
        position: [pos.x, pos.y, pos.z],
        valid: card.sky || game.space.canStand(pos.x, pos.z, card.view.y || 0, 0.29, 0.21),
        frame: game.el.toDataURL('image/jpeg', 0.96).split(',')[1],
      }
    }, id)
    assert.ok(frame && frame.length > 6000)
    const filename = 'visuals/' + t.prefix + '-' + String(id).padStart(2, '0') + '.jpg'
    fs.writeFileSync(filename, Buffer.from(frame, 'base64'))
    console.log(name, position, valid, filename)
  }
  console.log('Warnings', JSON.stringify(t.warnings.slice(0, 2)))
})
