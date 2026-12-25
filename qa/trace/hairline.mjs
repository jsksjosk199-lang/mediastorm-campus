// Trace the actual hairstyle after the hat fitting and brow trim. The
// runtime only needs a sparse band around the tips in head coordinates.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { castSource } from './source.mjs'
const dir = process.argv[2] || 'bake/hairline'
mkdirSync(dir, { recursive: true })
const { actors, createActor } = await castSource(dir)
const atlas = JSON.parse(readFileSync('game/art/fibres.json'))
const image = Buffer.from(atlas.source.split(',')[1], 'base64')
const width = 1536,
  height = 1792
const alpha = execFileSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-threads',
    '1',
    '-i',
    'pipe:0',
    '-vf',
    'alphaextract',
    '-pix_fmt',
    'gray',
    '-f',
    'rawvideo',
    'pipe:1',
  ],
  { input: image, maxBuffer: width * height * 2 },
)
if (alpha.length !== width * height) throw Error('Hair atlas dimensions changed')
const min = -460,
  max = 166,
  nx = 360,
  ny = max - min + 1
const scale = nx / (Math.PI * 2)
const clamp = (n, x, y) => Math.max(x, Math.min(y, n))
const wrap = (x) => (x + 2 * nx) % nx
const arrays = () => new Float32Array(nx * ny)
function field(a) {
  const g = a.mesh.geometry
  const { position: p, textile: uv } = g.attributes
  const index = g.index.array,
    base = g.userData.faceOffset
  const skin = arrays(),
    r = arrays(),
    back = arrays()
  const pts = []
  const shift = (a.look.f ? 98 : 102) - 82
  let shape = null
  for (let i = base; i < p.count; i++) {
    const type = Math.round(uv.getW(i) * 8)
    if (type !== 6 && type !== 1) continue
    const x = p.getX(i) * 1e3,
      y = p.getY(i) * 1e3 - 1642,
      z = (p.getZ(i) * 1e3 - shift) * 0.782
    if (type === 6) shape = Math.round(uv.getZ(i) * 16)
    pts[i] = {
      type,
      x: Math.atan2(x, z) * scale + nx / 2,
      y: y - min,
      r: Math.hypot(x, z),
      u: uv.getX(i),
      v: uv.getY(i),
    }
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = pts[index[i]],
      b = pts[index[i + 1]],
      c = pts[index[i + 2]]
    if (!a || !b || !c) continue
    const xa = a.x,
      xb = b.x - nx * Math.round((b.x - xa) / nx),
      xc = c.x - nx * Math.round((c.x - xa) / nx)
    const dx = xb - xa,
      dy = b.y - a.y,
      du = xc - xa,
      dv = c.y - a.y
    const det = dx * dv - dy * du
    if (Math.abs(det) < 0.0001) continue
    const l = Math.ceil(Math.min(xa, xb, xc)),
      h = Math.floor(Math.max(xa, xb, xc))
    const ground = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y))),
      cap = Math.min(ny - 1, Math.floor(Math.max(a.y, b.y, c.y)))
    for (let y = ground; y <= cap; y++)
      for (let x = l; x <= h; x++) {
        const tx = x - xa,
          ty = y - a.y
        const q = (tx * dv - ty * du) / det,
          t = (ty * dx - tx * dy) / det,
          k = 1 - q - t
        if (Math.min(q, t, k) < -1e-5) continue
        const j = nx * y + wrap(x),
          z = k * a.r + q * b.r + t * c.r
        if (a.type === 1) {
          skin[j] = Math.max(z, skin[j])
          continue
        }
        const col = clamp(Math.floor((k * a.u + q * b.u + t * c.u) * width), 0, width - 1)
        const row = clamp(Math.floor((k * a.v + q * b.v + t * c.v) * height), 0, height - 1)
        if (alpha[row * width + col] < 83) continue
        r[j] = Math.max(z, r[j])
        back[j] = back[j] ? Math.min(z, back[j]) : z
      }
  }
  return { skin, r, back, shape, shift }
}

function envelope({ r, skin }) {
  const edge = new Int16Array(nx)
  const low = new Int16Array(nx)
  const upper = new Int16Array(nx)
  for (let i = 0; i < nx; i++) {
    const front = Math.abs(i - nx / 2) < 57
    for (let y = 0; y < ny; y++) {
      const k = nx * y + i
      if (r[k] > 32) {
        if (!low[i]) low[i] = y
        upper[i] = y
      }
      if (edge[i] || r[k] < 34 || r[k] < skin[k] - 2) continue
      if (y + min < -130) continue
      if (front && y + min < Math.max(-32, 23 - Math.abs(i - nx / 2) * 1.01)) continue
      let votes = 0
      for (let j = 0; j < 9; j++) if (r[k + nx * j] > 35) votes++
      if (votes >= 6) edge[i] = y
    }
  }
  return { edge, low, upper }
}
const count = 144
const levels = [0, 4, 9, 16, 24, 33, 47, 65, 86]
const store = {}
const median = (a) => a.sort((x, y) => x - y)[a.length >> 1] || 0
function pack(raw, edge) {
  const { r, skin } = raw
  const output = []
  for (let j = 0; j < count; j++) {
    const x = Math.round((nx * j) / count) % nx
    const around = Array.from({ length: 5 }, (_, i) => wrap(x - 2 + i))
    const y = median(around.map((u) => edge[u]))
    const radius = (d, sig = 0) => {
      let values = []
      for (const u of around) {
        for (let t = -2; t <= 2; t++) {
          const k = (y + d + t) * nx + u
          const rad = sig ? skin[k] : r[k]
          if (rad > 24) values.push(rad)
        }
      }
      return median(values)
    }
    const encode = (x) => clamp(Math.round(x * 1.5), 0, 255)
    let last = radius(0, 1) || radius(0)
    output.push(clamp(y + min + 145, 0, 255), encode(last))
    for (const h of levels) {
      last = radius(h) || last
      output.push(encode(last))
    }
  }
  return Buffer.from(output).toString('base64')
}
for (const desc of actors) {
  const a = createActor(desc)
  const id = desc.id || desc.en
  const raw = field(a)
  const { shape } = raw
  const line = envelope(raw)
  const { edge, low, upper } = line
  const key = id === 'su' ? 'su' : shape === 3 && (a.look.cap || a.look.beanie) ? 'cover' : shape
  store[key] = pack(raw, edge)
  const samples = Array.from({ length: 18 }, (_, k) => edge[k * 20] + min)
  console.log(
    id,
    a.look.f ? 'f' : 'm',
    a.look.beanie ? 'knit' : a.look.cap ? 'cap' : '-',
    shape,
    Math.min(...low) + min,
    Math.max(...upper) + min,
    samples.join(','),
  )
  if (process.argv.includes('--raw')) {
    const pack = new Uint8Array(nx * ny * 3)
    for (let i = 0; i < raw.r.length; i++) {
      pack[i] = Math.round(raw.r[i])
      pack[i + nx * ny] = Math.round(raw.skin[i])
      pack[i + nx * ny * 2] = Math.round(raw.back[i])
    }
    writeFileSync(dir + '/' + id + '.shape', pack)
  }
  a.dispose()
}
const result = JSON.stringify({ count, levels, store })
writeFileSync(dir + '/hairline.json', result)
console.log(result.length, 'bytes', Object.keys(store).length, 'profiles')
