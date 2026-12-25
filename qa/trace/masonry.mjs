// Offline packing for the four CC0 exterior surface scans. Each name is
// the final component of https://polyhaven.com/a/<name>. Use the original
// 1K JPG variants of Diffuse, Arm, normal GL and Displacement.
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { start } from '../browser.mjs'
const folder = process.argv[2]
if (!folder) throw Error('Usage: node qa/trace/masonry.mjs scans')
const pack = { sources: [] }
const raw = (name) => {
  const b = fs.readFileSync(path.join(folder, name))
  pack.sources.push({ name, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') })
  return 'data:image/jpeg;base64,' + b.toString('base64')
}
const { page, browser } = await start({ viewport: { width: 640, height: 360 } })
try {
  const ids = ['brick_wall_006', 'pavement_04', 'rusty_metal_04', 'concrete_floor_worn_001']
  const size = Number(process.argv[4] || 768)
  pack.size = size
  pack.layers = []
  for (const id of ids) {
    const out = await page.evaluate(
      async ({ sources, size }) => {
        const cv = document.createElement('canvas')
        cv.width = cv.height = size
        const g = cv.getContext('2d', { willReadFrequently: true })
        g.imageSmoothingQuality = 'high'
        const read = async (url) => {
          const im = new Image()
          im.src = url
          await im.decode()
          g.drawImage(im, 0, 0, size, size)
          return g.getImageData(0, 0, size, size)
        }
        const [base, normal, arm, disp] = await Promise.all(sources.map(read))
        const a = base.data,
          b = normal.data,
          c = arm.data,
          d = disp.data
        let sum = 0,
          height = 0
        for (let i = 0; i < a.length; i += 4) {
          // Occlusion on diffuse only. Light direction and rain are evaluated
          // by the shader. Luminance stores relief when packing signed XY.
          const ao = 0.534 + (0.466 * c[i]) / 255
          for (let j = 0; j < 3; j++) a[i + j] *= ao
          sum += a[i] * 0.2126 + a[i + 1] * 0.7152 + a[i + 2] * 0.0722
          const x = b[i] - 128,
            y = b[i + 1] - 128
          b[i] = 128 + 1.47 * x
          b[i + 1] = 128 + 1.47 * y
          b[i + 2] = d[i]
          height += d[i]
          // Keep a low-frequency roughness and metal mask in two channels.
          d[i] = c[i + 1]
          d[i + 1] = c[i + 2]
          d[i + 2] = c[i + 1]
        }
        const save = (img, q) => {
          g.putImageData(img, 0, 0)
          return cv.toDataURL('image/webp', q)
        }
        const col = save(base, 0.878),
          bump = save(normal, 0.917)
        g.putImageData(disp, 0, 0)
        const small = document.createElement('canvas')
        small.width = small.height = size / 2
        small.getContext('2d').drawImage(cv, 0, 0, size / 2, size / 2)
        return {
          col,
          bump,
          rm: small.toDataURL('image/webp', 0.862),
          mean: sum / (255 * size * size),
          high: height / (255 * size * size),
        }
      },
      { size, sources: ['_diff', '_nor_gl', '_arm', '_disp'].map((t) => raw(id + t + '_1k.jpg')) },
    )
    console.log(id, JSON.stringify(out).length, out.mean, out.high)
    pack.layers.push({ id, ...out })
  }
  fs.writeFileSync(process.argv[3] || 'game/art/masonry.json', JSON.stringify(pack) + '\n')
} finally {
  await browser.close()
}
