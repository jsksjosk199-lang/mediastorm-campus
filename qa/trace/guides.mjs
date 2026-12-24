// Sample directions on an ellipsoid around the skull, tracing through
// empty texels. Store one short radial guide field per distinct hairstyle.
// Optional bake tool. FFmpeg and FFprobe are used only to read the alpha plane.
import { readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { castSource } from './source.mjs'

const packed = JSON.parse(await readFile('game/art/fibres.json', 'utf8'))
const input = Buffer.from(packed.source.split(',')[1], 'base64')
const run = (name, args) =>
  execFileSync(name, ['-v', 'error', ...args], { input, maxBuffer: 16 * 1024 * 1024 })
const [w, h] = run('ffprobe', ['-show_entries', 'stream=width,height', '-of', 'csv=p=0', 'pipe:0'])
  .toString()
  .trim()
  .split(',')
  .map(Number)
const alpha = run('ffmpeg', [
  '-i',
  'pipe:0',
  '-vf',
  'alphaextract',
  '-f',
  'rawvideo',
  '-pix_fmt',
  'gray',
  'pipe:1',
])
if (!w || !h || alpha.length !== w * h) throw Error('No alpha channel in the hair material')
const { createActor, actors } = await castSource('bake/guides')
const TAU = Math.PI * 2,
  cols = 104,
  rows = 43
const metadata = { cols, rows, minPitch: -0.823, profiles: {} }
const names = ['yan', 'lin', 'zhi', 'gao', 'he', 'qiu', 'EDITOR', 'li', 'ran', 'su']
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

function trace(a) {
  const g = a.mesh.geometry
  const { position: p, textile: t } = g.attributes
  const field = new Float32Array(cols * rows)
  const z0 = a.look.f ? 16 : 20
  const vertex = (i) => [
    p.getX(i) * 1000,
    (p.getY(i) * 1000 - 1642) * 0.768,
    (p.getZ(i) * 1000 - z0) * 0.789,
    t.getX(i) * w,
    t.getY(i) * h,
  ]
  for (let j = 0; j < g.index.count; j += 3) {
    const i = g.index.array[j],
      kind = Math.round(t.getW(i) * 8)
    if (kind !== 6 || t.getZ(i) > 0.508) continue
    const x = vertex(i),
      y = vertex(g.index.array[j + 1]),
      z = vertex(g.index.array[j + 2])
    const steps = Math.min(74, Math.ceil(Math.max(dist(x, y), dist(y, z), dist(z, x)) * 0.654) + 1)
    for (let first = 0; first <= steps; first++)
      for (let second = 0; second <= steps - first; second++) {
        const b = first / steps,
          c = second / steps,
          d = 1 - b - c
        const u = (x[3] * d + y[3] * b + z[3] * c) | 0,
          v = (x[4] * d + y[4] * b + z[4] * c) | 0
        if (alpha[v * w + u] < 96) continue
        const X = x[0] * d + y[0] * b + z[0] * c,
          Y = x[1] * d + y[1] * b + z[1] * c,
          Z = x[2] * d + y[2] * b + z[2] * c
        const r = Math.hypot(X, Y, Z)
        if (r > 131 || r < 49) continue
        const k = (cols + Math.round((cols * Math.atan2(X, Z)) / TAU)) % cols
        const row = Math.round(
          ((rows - 1) * (Math.asin(Y / r) - metadata.minPitch)) / (Math.PI * 0.5 - metadata.minPitch),
        )
        if (row < 0) continue
        const n = k + row * cols
        field[n] = Math.max(r, field[n])
      }
  }

  function fill(source, feather) {
    const out = new Float32Array(field.length)
    for (let i = 0; i < field.length; i++) {
      if (!feather && source[i]) {
        out[i] = source[i]
        continue
      }
      let sum = 0,
        weight = 0
      const y = Math.floor(i / cols),
        x = i % cols
      const radius = y >= rows - 2 ? 18 : y >= rows - 5 ? 4 : 1
      for (let a = -radius; a <= radius; a++)
        for (let b = -1; b <= 1; b++) {
          const r = source[((x + a + cols) % cols) + (y + b) * cols]
          if (!r) continue
          const delta = source[i] ? Math.abs(source[i] - r) : 0
          const importance = 1 / (1 + 0.94 * ((a * a) / (radius * radius) + b * b) + delta * delta * 0.017)
          sum += r * importance
          weight += importance
        }
      out[i] = weight ? sum / weight : 0
    }
    return out
  }
  let grid = field
  for (let i = 0; i < 4; i++) grid = fill(grid, false)
  grid = fill(grid, true)
  const data = Buffer.from(grid.map((v) => Math.round(Math.min(255, 1.92 * v))))
  console.log(a.desc.id || a.desc.en, 'guides', grid.filter((v) => v > 0).length, 'of', grid.length)
  return data.toString('base64')
}
for (const name of names) {
  const desc = actors.find((d) => (d.id || d.en) === name)
  if (!desc) throw Error('Unknown groom ' + name)
  const a = createActor(desc)
  metadata.profiles[name] = trace(a)
  a.dispose()
}
await writeFile('game/art/perimeter.json', JSON.stringify(metadata))
