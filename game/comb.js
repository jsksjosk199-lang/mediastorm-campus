import { T } from './kit.js'

// Structure tensor of a strand atlas. Averaging angles directly would turn
// neighbouring 1° and 179° threads sideways. Average their double angles
// instead. Store confidence in the vector length, mean and contrast in B/A.
// One 4x4 block per sample. The source is already decoded for the skin pass.
export function comb(texture, image) {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = image.width),
    h = (canvas.height = image.height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(image, 0, 0)
  const p = ctx.getImageData(0, 0, w, h).data
  canvas.width = canvas.height = 1
  const nx = w >> 2,
    ny = h >> 2
  const size = nx * ny
  const raw = new Float32Array(6 * size)
  const out = new Uint8Array(4 * size)
  const step = w * 4
  for (let y = 1; y < h - 1; y++) {
    let k = 4 * y * w + 4
    const row = nx * (y >> 2)
    for (let x = 1; x < w - 1; x++, k += 4) {
      if (p[k + 3] < 50) continue
      const f = 6 * (row + (x >> 2))
      const l = p[k + 1]
      const gx = p[k + 5] - p[k - 3],
        gy = p[k + 1 + step] - p[k + 1 - step]
      raw[f] += gy * gy - gx * gx
      raw[f + 1] -= 2 * gx * gy
      raw[f + 2] += gx * gx + gy * gy
      raw[f + 3] += l
      raw[f + 4] += l * l
      raw[f + 5]++
    }
  }
  for (let j = 0; j < size; j++) {
    if (!raw[6 * j + 5]) {
      out.set([128, 128, 124, 12], 4 * j)
      continue
    }
    let a = 0,
      b = 0,
      e = 0,
      sum = 0,
      sq = 0,
      n = 0
    for (let r = -1; r <= 1; r++)
      for (let c = -1; c <= 1; c++) {
        const k = 6 * (j + nx * r + c)
        if (k < 0 || k >= raw.length || !raw[k + 5]) continue
        const f = (r ? 1 : 2) * (c ? 1 : 2)
        a += f * raw[k]
        b += f * raw[k + 1]
        e += f * raw[k + 2]
        sum += f * raw[k + 3]
        sq += f * raw[k + 4]
        n += f * raw[k + 5]
      }
    const mul = 126.95 / (e + 28 * n)
    const mean = sum / n
    out[4 * j] = Math.round(128 + mul * a)
    out[4 * j + 1] = Math.round(128 + mul * b)
    out[4 * j + 2] = Math.round(mean)
    out[4 * j + 3] = Math.min(255, Math.round(4 * Math.sqrt(Math.max(0, sq / n - mean * mean))))
  }
  texture.image = { width: nx, height: ny, data: out }
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
}
