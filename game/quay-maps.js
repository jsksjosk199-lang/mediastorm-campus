import { T } from './kit.js'
import field from './art/quaylight.json'
import pack from './art/masonry.json'

// Put four scans in one mip chain, with four more layers for the tangent
// normal and relief. An array avoids the bleed between repeating tiles
// that would occur in a conventional texture atlas with anisotropy.
export async function quayField() {
  const loader = new T.TextureLoader()
  const [rgb, ao] = await Promise.all(
    [field.diffuse, field.sky].map(async (src) => {
      const t = await loader.loadAsync(src)
      t.flipY = false
      t.generateMipmaps = false
      t.minFilter = t.magFilter = T.LinearFilter
      t.name = '潮生里 · 预计算照明'
      return t
    }),
  )
  return { quayMap: { value: rgb }, quayAO: { value: ao }, quayTag: { value: field.tag } }
}
export async function masonry() {
  const n = pack.size
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = n
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const data = new Uint8Array(8 * n * n * 4)
  const load = async (src) => {
    const im = new Image()
    im.src = src
    await im.decode()
    return im
  }
  const read = (im) => {
    ctx.drawImage(im, 0, 0, n, n)
    return ctx.getImageData(0, 0, n, n).data
  }
  await Promise.all(
    pack.layers.map(async ({ col, bump, rm }, i) => {
      const [a, b, c] = await Promise.all([load(col), load(bump), load(rm)])
      const sector = n * n * 4
      data.set(read(a), sector * i)
      data.set(read(b), sector * (i + 4))
      const values = read(c)
      for (let j = 3; j < sector; j += 4) {
        data[i * sector + j] = values[j - 3]
        data[(i + 4) * sector + j] = values[j - 2]
      }
    }),
  )
  const t = new T.DataArrayTexture(data, n, n, 8)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  t.anisotropy = 4
  t.generateMipmaps = true
  t.name = '潮生里 · 砖石与金属'
  t.needsUpdate = true
  return t
}

// The small field is also used for moving receivers. RGB is the square
// root of irradiance. Work lamp by lamp, visiting only intersecting cells.
export const GRID = { x: 106, z: 80, width: 104, height: 148, rows: 9, dh: 1.54 }
export function falloff(book) {
  const { x, z, width: w, height: h, rows, dh } = GRID
  const f = new Float32Array(w * h * rows * 4)
  for (let light of book.lights) {
    const { pos: p, rgb, reach: r, nh } = light
    const l = Math.max(0, Math.floor(p.x - r - x)),
      a = Math.min(w, Math.ceil(p.x + r - x))
    const b = Math.max(0, Math.floor(p.z - r - z)),
      d = Math.min(h, Math.ceil(p.z + r - z))
    const directional = nh.lengthSq() > 0.01
    for (let v = 0; v < rows; v++) {
      const y = v * dh + 0.43
      const dy = y - p.y
      if (Math.abs(dy) >= r) continue
      for (let j = b; j < d; j++)
        for (let i = l; i < a; i++) {
          const dx = i + x + 0.5 - p.x,
            dz = j + z + 0.5 - p.z
          const sq = dx * dx + dy * dy + dz * dz
          if (sq >= r * r) continue
          let u = 1 - sq / (r * r)
          let v0 = (u * u * 0.721) / (sq + 0.652)
          if (directional) v0 *= Math.max(0.09, (dx * nh.x + dy * nh.y + dz * nh.z) / Math.sqrt(0.054 + sq))
          const k = 4 * ((v * h + j) * w + i)
          f[k] += rgb.r * v0
          f[k + 1] += rgb.g * v0
          f[k + 2] += rgb.b * v0
        }
    }
  }
  const pixels = new Uint8Array(f.length)
  for (let i = 0; i < pixels.length; i++)
    pixels[i] = i % 4 === 3 ? 255 : Math.min(255, Math.round(Math.sqrt(f[i]) * 78))
  const t = new T.Data3DTexture(pixels, w, h, rows)
  t.format = T.RGBAFormat
  t.minFilter = t.magFilter = T.LinearFilter
  t.name = '潮生里 · 行人照明'
  t.needsUpdate = true
  return t
}
export const spillLight = `
uniform highp sampler3D quayLights;
vec3 spill(vec3 p){
 vec3 coord=vec3((p.x-${GRID.x}.0)/${GRID.width}.0,(p.z-${GRID.z}.0)/${GRID.height}.0,((p.y-.43)/${GRID.dh}+.5)/${GRID.rows}.0);
 vec3 q=texture(quayLights,coord).rgb*3.26923;
 return q*q;
}
`
