// Optional preview atlas. Only game pixels, rendered at 3x before downsampling.
import { Session, dims } from './session.mjs'
import fs from 'node:fs'
const width = 288,
  height = 162,
  columns = 5,
  scale = 3
const t = new Session({ device: dims(width * scale, height * scale) })
await t.execute(async (s) => {
  const [url, count] = await s.eval(
    ({ width, height, columns }) => {
      game.setQuality(2)
      const stops = debugGame.stops
      const sheet = document.createElement('canvas')
      sheet.width = width * columns
      sheet.height = height * Math.ceil(stops.length / columns)
      const g = sheet.getContext('2d', { alpha: false })
      g.imageSmoothingQuality = 'high'
      const ctx = game.renderer.getContext()
      for (let i = 0; i < stops.length; i++) {
        game.stop(i)
        game.frame(0.016)
        game.draw(0)
        if (ctx.isContextLost()) throw Error('Lost GL context')
        g.drawImage(game.el, (i % columns) * width, Math.floor(i / columns) * height, width, height)
      }
      return [sheet.toDataURL('image/webp', 0.76), stops.length]
    },
    { width, height, columns },
  )
  if (!url.startsWith('data:image/webp;base64,')) throw Error('No WebP encoding support')
  const image = Buffer.from(url.split(',')[1], 'base64')
  if (image.length < 20000) throw Error('Preview sheet appears blank')
  fs.writeFileSync('game/art/tour.webp', image)
  console.log('Generated', count, 'previews in', image.byteLength, 'bytes')
})
