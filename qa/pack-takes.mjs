// Prepare three independent two-second camera moves from live geometry.
// In-game proxy reels contain only the project's own rendered pixels.
import { Session, dims } from './session.mjs'
import fs from 'node:fs'
const w = 240,
  h = 135
const q = new Session({ device: dims(w * 4, h * 4), prefix: 'edit-reel' })
await q.execute(async (t) => {
  const r = await t.eval(
    ({ w, h }) => {
      const g = game
      const sheet = document.createElement('canvas')
      sheet.width = 12 * w
      sheet.height = 12 * h
      const ctx = sheet.getContext('2d', { alpha: false })
      ctx.imageSmoothingQuality = 'high'
      g.setQuality(2)
      g.resize()
      const gl = g.renderer.getContext()
      const samples = []
      for (const [k, id] of [0, 3, 35].entries()) {
        g.stop(id)
        g.frame(0.016)
        const origin = { ...g.focus }
        samples.push(origin)
        for (let i = 0; i < 48; i++) {
          const index = k * 48 + i
          const u = (i + 0.5) / 48
          const v = u - 0.5
          const slide = [1.073, -0.938, 0.077][k] * v
          const forward = [0.59, 0.24, 0.038][k] * v
          const sin = Math.sin(origin.yaw),
            cos = Math.cos(origin.yaw)
          g.t = 9 + index / 24
          g.focus = {
            ...origin,
            x: origin.x + cos * slide - sin * forward,
            z: origin.z - sin * slide - cos * forward,
            y: origin.y + [-0.067, 0.124, -0.008][k] * v,
            yaw: origin.yaw + [0.105, -0.177, 0.045][k] * v,
            pitch: origin.pitch - [0.038, 0, 0][k] + [-0.028, 0.015, -0.013][k] * v,
            fov: origin.fov * [1.02, 0.898, 1.08][k],
          }
          g.cameraPose(1 / 24, true)
          g.draw(0)
          if (gl.isContextLost()) throw Error('WebGL context lost')
          ctx.drawImage(g.el, (index % 12) * w, Math.floor(index / 12) * h, w, h)
        }
      }
      return { samples, data: sheet.toDataURL('image/webp', 0.702) }
    },
    { w, h },
  )
  console.log(r.samples)
  if (!r.data.startsWith('data:image/webp;base64,')) throw Error('No WebP support')
  const bytes = Buffer.from(r.data.split(',')[1], 'base64')
  if (bytes.length < 77000) throw Error('Incomplete proxies')
  fs.writeFileSync('game/art/takes.webp', bytes)
  console.log('Edit 04 • 144 frame proxy,', bytes.length, 'bytes')
})
