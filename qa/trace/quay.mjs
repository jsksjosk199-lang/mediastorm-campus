// Compile the same metre-scaled geometry as the player sees. The output
// has no images, animation or browser dependency and is not shipped.
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { surveyQuay } from '../../game/quay-plan.js'
const dir = process.argv[2]
if (!dir) throw Error('Usage: node qa/trace/quay.mjs <output>')
mkdirSync(dir, { recursive: true })
const book = surveyQuay()
const { atlas, blocks, lights } = book
const { width, height, pad, tag, area } = atlas
const used = new Uint8Array(width * height)
const marks = []
const materials = []
const map = []
const panels = []
function write(file, data) {
  const a = data instanceof Float32Array ? data : Float32Array.from(data)
  for (let i = 0; i < a.length; i++)
    if (!Number.isFinite(a[i])) throw Error(file + ' contains invalid value at ' + i)
  writeFileSync(path.join(dir, file + '.f32'), new Uint8Array(a.buffer))
}
for (let b of blocks) {
  if (b.kind === 'glass') continue
  const q = b.vertices,
    arr = b.coords
  const xyz = (k) => q.subarray(k * 15, k * 15 + 3)
  const uv = (k) => {
    if (!arr || !arr[k * 2]) return [-1, -1]
    return [Math.floor((arr[k * 2] * width) / 65535), Math.floor((arr[2 * k + 1] * height) / 65535)]
  }
  for (const f of b.charts) {
    const { start: i, x, y, w, h, turn } = f
    const corners = [i, i + (turn ? 3 : 1), i + 2, i + (turn ? 1 : 3)]
    for (let t = y - pad; t < y + h + pad; t++) {
      for (let u = x - pad; u < x + w + pad; u++) {
        if (t < 0 || u < 0 || t >= height || u >= width || used[t * width + u])
          throw Error('Invalid UV allocation')
        used[t * width + u] = 1
      }
    }
    panels.push(
      ...corners.map((k) => [...xyz(k)]).flat(),
      ...q.subarray(15 * i + 3, 15 * i + 6),
      x,
      y,
      w,
      h,
    )
  }
  for (let t = 0; t < b.index.length; t += 3) {
    const a = b.index[t],
      c = b.index[t + 1],
      d = b.index[t + 2]
    const off = 15 * a
    const style = q[off + 11]
    if (style === 11 || style === 12) continue
    const scale = [1, 0.245, 0.113, 0.264, 0.521, 0.24, 0.193, 0.068, 0.54, 0.68, 0.571][style] ?? 0.476
    materials.push(
      ...xyz(a),
      ...xyz(c),
      ...xyz(d),
      q[off + 8] * scale,
      q[off + 9] * scale,
      q[off + 10] * scale,
      0,
    )
    map.push(...uv(a), ...uv(c), ...uv(d))
  }
}
for (let { pos, rgb, nh, right, high, reach } of lights)
  marks.push(
    ...pos.toArray(),
    ...rgb.toArray(),
    ...nh.toArray(),
    ...right.toArray(),
    ...high.toArray(),
    reach,
  )
const info = {
  width,
  height,
  tag,
  pad,
  area,
  panels: panels.length / 19,
  faces: materials.length / 13,
  lights: lights.length,
}
write('panels', panels)
write('faces', materials)
write('texels', map)
write('lights', marks)
console.log(info)
writeFileSync(path.join(dir, 'info.json'), JSON.stringify(info))
