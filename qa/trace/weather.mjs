// Optional compiler for the offline sky and wet asphalt textures. Pass a
// directory containing the CC0 sources listed in NOTICE.md. No network.
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { FloatType } from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { start } from '../browser.mjs'
import assert from 'node:assert/strict'
const sources = process.argv[2]
if (!sources) throw Error('Usage: node qa/trace/weather.mjs path/to/CC0/sources')
const out = process.argv[3] || 'game/art/weather.json'
const log = []
function raw(name) {
  const a = fs.readFileSync(path.join(sources, name))
  log.push({ name, bytes: a.byteLength, sha256: createHash('sha256').update(a).digest('hex') })
  return a
}
function dome(id) {
  const bytes = raw(id + '_puresky_4k.hdr')
  const parsed = new HDRLoader()
    .setDataType(FloatType)
    .parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
  const { width: w, height: h, data } = parsed
  const n = (w * h) / 2,
    buffer = Buffer.alloc(n * 4)
  let peak = 0,
    index = 0,
    probe = []
  for (let i = 0; i < n; i++) {
    const a = 4 * i,
      br = data[a] * 0.2126 + data[a + 1] * 0.7152 + data[a + 2] * 0.0722
    if (i % 149 === 0) probe.push(br)
    if (br > peak) {
      peak = br
      index = i
    }
  }
  probe.sort((a, b) => a - b)
  const baseline = probe[Math.floor(probe.length * 0.5)]
  // RGB is inverse logarithmic: 50% encodes median sky radiance. Clipping
  // the disc avoids speckles at a distance. The sun is evaluated separately.
  for (let i = 0; i < buffer.length; i += 4) {
    for (let c = 0; c < 3; c++)
      buffer[i + c] = Math.min(
        255,
        Math.max(0, Math.round(255 * (0.52 + Math.log2(Math.max(0.006, data[i + c] / baseline)) * 0.104))),
      )
    buffer[i + 3] = 255
  }
  console.log(
    id,
    'median',
    baseline.toFixed(4),
    'sun u',
    ((0.5 + (index % w)) / w).toFixed(4),
    'elevation',
    (90 - (180 * (Math.floor(index / w) + 0.5)) / h).toFixed(2),
  )
  return { buffer, w, h: h / 2 }
}
const { browser, page } = await start({ viewport: { width: 800, height: 600 } })
try {
  const result = {}
  for (const [name, id, width] of [
    ['clear', 'kloofendal_48d_partly_cloudy', 3072],
    ['evening', process.env.EVENING || 'wasteland_clouds', 4096],
    ['rain', 'belfast_sunset', 3072],
  ]) {
    const { buffer, w, h } = dome(id)
    const png = await page.evaluate(
      ({ bytes, w, h, width }) => {
        const input = document.createElement('canvas')
        input.width = w
        input.height = h
        const c = input.getContext('2d'),
          im = new ImageData(w, h)
        im.data.set(Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0)))
        c.putImageData(im, 0, 0)
        const sky = document.createElement('canvas')
        sky.width = width
        sky.height = width / 4
        const p = sky.getContext('2d')
        p.imageSmoothingQuality = 'high'
        p.drawImage(input, 0, 0, width, width / 4)
        return sky.toDataURL('image/webp', 0.946)
      },
      { bytes: buffer.toString('base64'), w, h, width },
    )
    result[name] = png
  }
  const channel = (fn) => 'data:image/jpeg;base64,' + raw('asphalt_02_' + fn + '_2k.jpg').toString('base64')
  const detail = await page.evaluate(
    async ({ diff, norm, arm }) => {
      const n = 1536,
        c = document.createElement('canvas')
      c.width = n
      c.height = n
      const ctx = c.getContext('2d', { willReadFrequently: true })
      async function read(src) {
        const im = new Image()
        im.src = src
        await im.decode()
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(im, 0, 0, n, n)
        return ctx.getImageData(0, 0, n, n)
      }
      const out = await read(norm),
        a = (await read(diff)).data,
        b = (await read(arm)).data
      let mean = 0,
        r = 0
      for (let i = 0; i < a.length; i += 4) {
        mean += a[i + 1]
        r += b[i + 1]
      }
      mean /= n * n
      r /= n * n
      // Pack two tangent-space components + pore/albedo relief in one fetch.
      // Use luma for albedo because AV1/WebP subsamples colour differences.
      for (let i = 0; i < a.length; i += 4) {
        const x = out.data[i] - 128,
          y = out.data[i + 1] - 128
        const value = 133 + (a[i + 1] - mean) * 1.94 - 0.24 * (b[i + 1] - r)
        out.data[i] = value + x * 0.95
        out.data[i + 1] = value - y * 0.65
        out.data[i + 2] = value - 0.33 * x + 0.78 * y
      }
      ctx.putImageData(out, 0, 0)
      return c.toDataURL('image/webp', 0.912)
    },
    { diff: channel('diff'), norm: channel('nor_gl'), arm: channel('arm') },
  )
  result.asphalt = detail
  for (const [k, v] of Object.entries(result)) {
    assert(v.startsWith('data:image/webp;base64,'))
    console.log(k, v.length)
  }
  result.sources = log
  fs.writeFileSync(out, JSON.stringify(result) + '\n')
} finally {
  await browser.close()
}
