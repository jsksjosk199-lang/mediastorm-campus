import { clamp, lerp, T } from './kit.js'
import { bytes } from './rig.js'
import mesh from './art/crew.json'
import ensemble from './art/ensemble.json'

// Thirty-one original fictional skin sources. Anatomical landmarks map colour
// onto the *rest mesh*, never onto a screen quad. The eyes are holes in the
// mesh. Their globes, limbal rings, pupils, lid edges and catchlights are 3D.
// Tile centres, left/right eye, nasal wing and vermilion seam, in texels.
export const baseColors = [
  [199, 150, 127],
  [209, 161, 137],
  [190, 139, 112],
  [204, 155, 130],
  [202, 156, 138],
  [202, 154, 139],
  [186, 134, 112],
  [200, 151, 130],
  [207, 160, 145],
  [194, 142, 119],
  [196, 150, 132],
  [188, 133, 114],
  [208, 161, 141],
  ...ensemble.tones,
]
const credited = {
  he: 1,
  lin: 0,
  gao: 2,
  li: 3,
  miao: 4,
  qiu: 5,
  yan: 6,
  bo: 7,
  ran: 8,
  ke: 9,
  zhi: 10,
  su: 11,
}
const roleProfile = [12, 24, 23, 28, 27, 30]
export const deskProfiles = [13, 14, 15, 17, 22, 18, 16, 20, 19, 25, 21, 29, 26]
const extra = [
  [211, 116, 102, 304, 102, 214, 227, 215, 314, 2.75, 43, 12, 14],
  [214, 124, 109, 301, 109, 216, 240, 219, 318, 2.73, 44, 14, 16],
  [219, 128, 93, 309, 93, 223, 216, 225, 305, 2.71, 43, 10, 12],
  [213, 120, 98, 301, 98, 216, 221, 216, 307, 2.74, 41, 13, 14],
  [213, 125, 103, 305, 102, 218, 239, 216, 313, 2.72, 43, 14, 14],
  [216, 126, 98, 313, 98, 219, 226, 224, 305, 2.76, 44, 11, 14],
  [211, 118, 100, 303, 100, 217, 234, 218, 318, 2.75, 42, 13, 14],
  [211, 124, 99, 303, 99, 213, 222, 214, 305, 2.73, 42, 10, 12],
  [218, 128, 111, 309, 111, 220, 241, 223, 317, 2.81, 44, 16, 18],
]
const chart = [
  [315, 189, 172, 443, 175, 316, 352, 318, 475, 4.03, 66, 19, 18],
  [315, 188, 194, 441, 194, 316, 370, 316, 484, 3.99, 62, 21, 20],
  [320, 194, 169, 450, 169, 320, 354, 323, 478, 3.94, 62, 17, 17],
  [322, 197, 183, 449, 182, 326, 370, 326, 488, 4.06, 61, 20, 21],
  ...extra.map((row) => row.map((v) => v * 1.5)),
  ...ensemble.chart.map((row) => row.map((v) => v * 1.5)),
]
const fall = (x, a, b) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const scale = 627
const cache = new Map()
function coordinates(doc) {
  if (cache.has(doc)) return cache.get(doc)
  const f = [1, 3, 5, 8, 12, 13, 16, 19, 21, 30].includes(doc)
  const count = doc < 4 ? 2 : 3
  const tile = doc < 4 ? doc : (doc - 4) % 9
  const raw = new Int16Array(bytes(mesh[f ? 'female' : 'male'].head[0]))
  const coords = new Uint16Array(raw.length)
  const [cx, lx, ly, rx, ry, nx, ny, mx, my, k, r, hi, lo] = chart[doc]
  const ex = f ? 32.6 : 33.1
  const lip = f ? 73 : 81
  const nose = f ? 47.5 : 51
  const mean = (ly + ry) * 0.5
  const portrait = doc >= 13
  const rise = portrait ? k * 1.09 : 4.04,
    drop = portrait ? k * 0.968 : 3.79
  for (let j = 0; j < raw.length; j += 3) {
    const x = raw[j] * 0.01,
      y = raw[j + 1] * 0.01,
      z = raw[j + 2] * 0.01
    const u = Math.abs(x)
    const left = x < 0
    const gx = left ? lx : rx,
      gy = left ? ly : ry
    const n = fall(-y, 0, nose)
    const m = fall(-y, nose, lip)
    const d = left ? -1 : 1
    const side = x * (1 - 0.042 * fall(u, 45, 69))
    const mouth = 1 - fall(u, 21, 38)
    const center = lerp(lerp(cx, nx, n), mx, m)
    let a = center + side * (k + 0.25 * m * mouth - 0.16 * n * (1 - m))
    let b =
      y >= -1
        ? mean - (y + 1) * rise
        : -y < nose
          ? lerp(mean, ny, (-1 - y) / (nose - 1))
          : -y < lip
            ? lerp(ny, my, (-y - nose) / (lip - nose))
            : my + (-y - lip) * drop
    const delta = (u - ex) / (f ? 12.06 : 11.65)
    const around = (1 - fall(Math.abs(delta), 1.04, 1.93)) * (1 - fall(Math.abs(y + 1), 6.3, 18.6))
    const eyeY = y + (f ? 0.65 : 1.27)
    const ey = eyeY > 0 ? hi / (f ? 3.82 : 3.25) : lo / (f ? 3.53 : 3.07)
    const p = fall(u, 4, 17) * (1 - fall(u, 57, 68)) * (1 - fall(Math.abs(y), 7, 18))
    const at = gy - eyeY * ey + (left ? -1 : 1) * delta * 0.62
    a = lerp(a, gx + d * delta * (r + 2.7), around)
    b = lerp(b, at, p)
    let cover =
      fall(z, -13, 7) * (1 - fall(u, 49, 69)) * (1 - fall(y, 28, 46)) * (1 - fall(-y, 97, f ? 106 : 116))
    cover *= fall(Math.min(a, b, scale - a, scale - b), 6, 39)
    // Exclude the centre of the eye opening including all the internal faces.
    const arc = 1 - Math.pow((a - gx) / (r + 1), 2)
    const safe = fall(Math.abs(b - gy) - Math.max(0, arc) * (b < gy ? hi : lo), -0.3, 1.7)
    if (Math.abs(a - gx) < r + 2) cover *= safe
    coords[j] = Math.round((65535 / count) * ((tile % count) + clamp(a / scale, 0.001, 0.999)))
    coords[j + 1] = Math.round(
      (65535 / count) * (Math.floor(tile / count) + clamp(b / scale, 0.001, 0.999)),
    )
    coords[j + 2] = Math.round(65535 * cover)
  }
  cache.set(doc, coords)
  return coords
}
export function setFace(doc, range, buf) {
  const [first, last] = range
  const src = coordinates(doc)
  if (src.length !== 3 * (last - first)) throw Error('Face and vertex profile mismatch')
  for (let i = 0, j = first * 4; i < src.length; i += 3, j += 4) {
    buf[j] = src[i]
    buf[j + 1] = src[i + 1]
    buf[j + 2] = src[i + 2]
    buf[j + 3] = doc * 2048
  }
}
export function atlasUV(m, mesh, a) {
  const doc = credited[a.id] ?? roleProfile[a.style] ?? Number(a.f)
  const buf = new Uint16Array(4 * m.n)
  mesh.userData.faceRange = [m.cheeks, m.headEnd]
  mesh.userData.skinProfile = doc
  setFace(doc, mesh.userData.faceRange, buf)
  mesh.geometry.setAttribute('follicle', new T.Uint16BufferAttribute(buf, 4, true))
}
