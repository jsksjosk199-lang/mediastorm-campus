// Offline packing for two CC0 material scans. The first two channels
// encode the normal perturbation, the last carries local diffuse variation.
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { start } from '../browser.mjs'
const folder = process.argv[2]
if (!folder) throw Error('Usage: node qa/trace/trims.mjs scans')
const pack = { sources: [] }
const raw = (name) => {
  const b = fs.readFileSync(path.join(folder, name))
  pack.sources.push({ name, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') })
  return 'data:image/jpeg;base64,' + b.toString('base64')
}
const { page, browser } = await start({ viewport: { width: 640, height: 360 } })
try {
  for (const [field, name] of [
    ['calf', 'brown_leather'],
    ['nap', 'scuba_suede'],
  ]) {
    const out = await page.evaluate(
      async ({ diff, nor }) => {
        const n = 512
        const c = document.createElement('canvas')
        c.width = c.height = n
        const p = c.getContext('2d', { willReadFrequently: true })
        p.imageSmoothingQuality = 'high'
        async function capture(url) {
          const im = new Image()
          im.src = url
          await im.decode()
          p.drawImage(im, 0, 0, n, n)
          return p.getImageData(0, 0, n, n)
        }
        const col = (await capture(diff)).data,
          img = await capture(nor)
        const data = img.data
        let total = 0,
          norm = 0
        for (let i = 0; i < col.length; i += 4) {
          total += col[i] + col[i + 1] + col[i + 2]
          norm += Math.abs(data[i] - 128) + Math.abs(data[i + 1] - 128)
        }
        total /= 3 * n * n
        const scale = Math.min(8, 19 / Math.max(1, norm / (2 * n * n)))
        for (let i = 0; i < col.length; i += 4) {
          const grey = (col[i] + col[i + 1] + col[i + 2]) / 3
          data[i] = 128 + (data[i] - 128) * scale
          data[i + 1] = 128 + (data[i + 1] - 128) * scale
          data[i + 2] = 128 + (grey - total) * (467 / total)
        }
        p.putImageData(img, 0, 0)
        return { url: c.toDataURL('image/webp', 0.925), total, scale }
      },
      {
        diff: raw(name + (field === 'calf' ? '_albedo' : '_diff') + '_1k.jpg'),
        nor: raw(name + '_nor_gl_1k.jpg'),
      },
    )
    console.log(field, out.url.length, out.total, out.scale)
    pack[field] = out.url
  }
  fs.writeFileSync(process.argv[3] || 'game/art/trims.json', JSON.stringify(pack) + '\n')
} finally {
  await browser.close()
}
