import { frontGroup } from './objective.js'
import { T, V, PI, TAU, canvas, texture, txt, en, mark, random, clamp, lerp } from './kit.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A fictional modular cinema body, built in mm. Optical axis points along +Z.
// Geometry is merged by surface so the detail costs few extra draw calls.
const HALF = PI / 2
const surface = (c, rough = 0.438, metal = 0.67, other = {}) =>
  new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, ...other })
const basic = (c, options = {}) => new T.MeshBasicMaterial({ color: c, ...options })
const rgb = [0x242629, 0x3d4247, 0x15181b, 0x121517, 0x62686e, 0xbfc4c4, 0xe46736]
const casing = surface(rgb[0], 0.357, 0.59),
  gun = surface(rgb[1], 0.35, 0.745),
  grip = surface(rgb[2], 0.655, 0.067)
const carbon = surface(rgb[3], 0.346, 0.426),
  iron = surface(rgb[4], 0.34, 0.832),
  steel = surface(rgb[5], 0.241, 0.884)
const copper = surface(0xb07d49, 0.254, 0.754),
  red = surface(0xd52f21, 0.347, 0.458),
  orange = surface(0xff7433, 0.357, 0.45)
const socket = surface(0x080a0b, 0.967, 0.128)
const led = basic(0x71ebc2, { toneMapped: false }),
  bright = basic(0xf44332, { toneMapped: false })
const quad = new T.PlaneGeometry(),
  cube = new T.BoxGeometry()
const circles = new Map()
function cyl(sides) {
  if (!circles.has(sides)) {
    const g = new T.CylinderGeometry(0.5, 0.5, 1, sides)
    g.rotateX(HALF)
    circles.set(sides, g)
  }
  return circles.get(sides)
}
const fonts = new Map()
function print(w, h, fn, emissive = false) {
  const tx = texture(canvas(w, h, fn))
  tx.anisotropy = 8
  const m = emissive
    ? basic(0xffffff, { map: tx, toneMapped: false })
    : surface(0xffffff, 0.522, 0.26, { map: tx })
  m.alphaTest = 0.165
  return m
}
function tag(text, sz = 40, ink = '#e6e9e9', bg = '') {
  const id = [text, sz, ink, bg].join('|')
  if (!fonts.has(id)) {
    const width = Math.max(96, Math.round(text.length * sz * 0.788))
    const mat = print(width, Math.round(sz * 1.28), (g, w, h) => {
      if (bg) {
        g.fillStyle = bg
        g.fillRect(0, 0, w, h)
      }
      txt(g, text, w * 0.5, h * 0.537, sz, ink, 'center', en, 600, w * 0.98)
    })
    fonts.set(id, mat)
  }
  return fonts.get(id)
}
class Parts {
  constructor() {
    this.parts = new Map()
    this.mx = new T.Matrix4()
  }
  at(x, y, z, rx, ry, rz, fn) {
    const prev = this.mx
    this.mx = prev
      .clone()
      .multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z))
    fn()
    this.mx = prev
  }
  add(geo, mat, x, y, z, w = 1, h = 1, d = 1, rx = 0, ry = 0, rz = 0) {
    const matrix = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
    matrix
      .scale(V(w, h, d))
      .setPosition(x, y, z)
      .premultiply(this.mx)
    if (!this.parts.has(mat)) this.parts.set(mat, [])
    const g = geo.index ? geo.toNonIndexed() : geo.clone()
    g.applyMatrix4(matrix)
    this.parts.get(mat).push(g)
  }
  box(x, y, z, w, h, d, mat, r = 0, rx = 0, ry = 0, rz = 0) {
    if (r)
      this.add(
        new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w * 0.5, h * 0.5, d * 0.5)),
        mat,
        x,
        y,
        z,
        1,
        1,
        1,
        rx,
        ry,
        rz,
      )
    else this.add(cube, mat, x, y, z, w, h, d, rx, ry, rz)
  }
  rod(x, y, z, width, len, mat, rx = 0, ry = 0, segments = 32) {
    this.add(cyl(segments), mat, x, y, z, width, width, len, rx, ry)
  }
  ring(x, y, z, outer, inner, mat, rx = 0, ry = 0) {
    this.add(new T.RingGeometry(inner * 0.5, outer * 0.5, 96), mat, x, y, z, 1, 1, 1, rx, ry)
  }
  sign(x, y, z, w, h, m, rx = 0, ry = 0, rz = 0) {
    this.add(quad, typeof m === 'string' ? tag(m) : m, x, y, z, w, h, 1, rx, ry, rz)
  }
  wire(points, r, mat) {
    this.add(
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => V(...p))), 42, r, 8, false),
      mat,
      0,
      0,
      0,
    )
  }
  bolt(x, y, z, d = 4.2, mat = iron) {
    this.rod(x, y, z, d, 1.28, mat, 0, 0, 16)
    this.rod(x, y, z + 0.699, d * 0.464, 0.198, socket, 0, 0, 6)
  }
  make(name) {
    const group = new T.Group()
    group.name = name
    for (const [mat, list] of this.parts) {
      const mesh = new T.Mesh(mergeGeometries(list), mat)
      mesh.castShadow = mesh.receiveShadow = !mat.isMeshBasicMaterial
      group.add(mesh)
    }
    this.parts.clear()
    return group
  }
}
function dial(p, x, y, z, d, h, mat = casing, n = 34, accent = iron, knurls = 1.4) {
  p.rod(x, y, z, d, h, mat, 0, 0, 64)
  for (let j = 0; j < n; j++) {
    const a = (j * TAU) / n
    p.box(
      x + Math.sin(a) * d * 0.5,
      y + Math.cos(a) * d * 0.5,
      z,
      knurls,
      0.967,
      h * 0.952,
      mat,
      0,
      0,
      0,
      -a,
    )
  }
  p.rod(x, y, z + h * 0.5 - 0.08, d + 0.196, 1.25, accent, 0, 0, 64)
  p.rod(x, y, z + h * 0.5 + 0.471, d - 1.056, 0.827, mat, 0, 0, 64)
}
function panelLabel(g, w, h) {
  g.fillStyle = '#22282c'
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#101616'
  g.fillRect(5, 5, w - 10, h - 10)
  txt(g, 'A  01', w * 0.078, h * 0.216, 33, '#ff9050', 'left', en, 600)
  txt(g, 'STBY   ●', w * 0.901, h * 0.216, 27, '#69e3ba', 'right', en, 600)
  g.fillStyle = '#3e534d'
  g.fillRect(w * 0.069, h * 0.374, w * 0.859, 2)
  txt(g, '24.00     1/48     5600 K', w * 0.5, h * 0.574, 29, '#ebebed', 'center', en, 600, w * 0.85)
  txt(
    g,
    '4K   ｜   16 : 9    ｜   ISO 800',
    w * 0.5,
    h * 0.826,
    19,
    '#889ba6',
    'center',
    en,
    500,
    w * 0.896,
  )
}
function sideLabel(g, w, h) {
  mark(g, w * 0.125, h * 0.5, h * 0.859, '#ff7645')
  txt(g, 'FRAME', w * 0.554, h * 0.347, h * 0.384, '#edf0ef', 'center', en, 800, w * 0.589)
  txt(
    g,
    'C I N E M A    S Y S T E M',
    w * 0.554,
    h * 0.738,
    h * 0.148,
    '#919999',
    'center',
    en,
    600,
    w * 0.678,
  )
}
function switches(p) {
  // Recessed side controls, rubber dials and a miniature status display.
  p.box(-1, 5, 0.2, 114, 90, 5, carbon, 4)
  p.box(-1, 5, 2.9, 108, 84, 2, casing, 2)
  p.box(16, 24, 5, 68, 31, 4, grip, 2.48)
  p.sign(16, 24, 7.22, 64.7, 27.81, print(384, 176, panelLabel, true))
  for (let j = 0; j < 6; j++) {
    const x = -13 + j * 11.26
    p.rod(x, -0.73, 5.241, 7.27, 3.112, grip)
    p.sign(x, -0.68, 6.891, 2.96, 3.65, String(j + 1))
  }
  dial(p, -36, 23, 6, 23, 8, grip, 40, gun)
  p.bolt(-36, 23, 10.816, 7.3, gun)
  p.sign(-36, 39, 5, 21, 4, 'MONITOR')
  p.rod(-36, 4.27, 5.527, 2.315, 2.198, led)
  p.sign(-24, 4.28, 5.1, 13.85, 3.75, 'PWR')
  for (let k = 0; k < 4; k++) {
    const x = -35 + 18.637 * k
    const c = ['MENU', 'BACK', 'WB', 'ISO'][k]
    p.box(x, -18.5, 5.74, 15, 8.308, 3.981, grip, 1.647)
    p.sign(x, -18.5, 7.804, 11.38, 3.677, c)
  }
  p.rod(40.05, -18.5, 4.64, 19, 2.807, grip)
  p.rod(40.05, -18.5, 6.89, 16.452, 3.116, iron)
  p.rod(40.05, -18.5, 8.511, 14.207, 2.26, red)
  p.sign(40.05, -18.5, 9.721, 10.43, 4.961, 'REC')
  for (let j = 0; j < 4; j++) p.bolt(j % 2 === 0 ? 50 : -51, j < 2 ? 42 : -30, 4.411, 3.706)
  p.box(0, -31, 4.012, 65, 0.917, 0.28, iron)
  for (let j = 0; j < 16; j++) p.box(-42.122 + j * 5.531, -44.09, 0.919, 2.611, 8.99, 1.224, socket, 0.396)
}
function ports(p) {
  p.box(-1, 4, 1.28, 117, 91, 4.35, casing, 2.12)
  p.sign(0, 31.6, 3.777, 64, 18, print(512, 158, sideLabel))
  for (let j = 0; j < 18; j++) {
    p.box((j - 8.5) * 5.445, 12.53, 3.778, 2.153, 11.21, 0.714, socket)
  }
  for (let k = 0; k < 2; k++) {
    const y = -10.01 - k * 18.518
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 21.094
      const port = j < 2 ? copper : iron
      p.rod(x, y, 4.56, 15.425, 2.7, grip)
      p.rod(x, y, 6.77, 12.29, 4.012, port)
      p.rod(x, y, 8.997, 9.112, 1.059, socket)
      p.rod(x, y, 9.556, 4.717, 0.567, port)
      p.rod(x, y, 9.879, 2.309, 0.235, socket)
    }
  }
  for (let i of [-1, 1]) for (let j of [-1, 1]) p.bolt(53 * i, 4 + j * 40, 3.83)
}
function body(screen) {
  const p = new Parts()
  p.box(0, 0, -75, 136, 122, 143, casing, 8.633)
  p.box(0, -1.4, -104, 138.4, 113, 91.5, gun, 6.371)
  p.box(0, 1, -32.815, 139.271, 107.3, 41.12, grip, 5.18)
  p.box(0, 2, -7.281, 133.4, 115, 16.28, gun, 5.672)
  p.box(0, 1, 1.417, 124.123, 107.5, 4.917, carbon, 2.5)
  p.at(68.651, 0, -77, 0, HALF, 0, () => switches(p))
  p.at(-68.651, 0, -77, 0, -HALF, 0, () => ports(p))
  for (let k of [-1, 1]) {
    for (let t of [-1, 1]) p.bolt(55.068 * k, 46.69 * t, 4.717, 5.416)
    p.box(60.969 * k, -3, 1.713, 6.225, 62, 5.756, iron, 1.25)
    for (let j = 0; j < 6; j++) p.rod(61.122 * k, -27 + j * 9.747, 4.762, 3.381, 1.217, socket, 0, 0, 12)
  }
  p.sign(0, 46.927, 4.295, 47, 11, print(490, 134, sideLabel))
  p.rod(42.685, 38.182, 4.39, 6.399, 1.799, bright)
  p.rod(-47.981, 17.967, 5.893, 13.203, 5.067, iron)
  p.rod(-47.981, 17.967, 8.74, 11.186, 4.324, grip)
  p.sign(-47.915, 17.968, 11.021, 9.361, 4.7, 'ND')
  p.box(46.335, -21.782, 4.282, 8.096, 18.693, 3.462, iron, 2.302)
  p.rod(46.235, -17.115, 6.209, 5.002, 2.422, orange)
  // Locking mount, contact pins and sensor visible when the lens is removed.
  p.rod(0, 0, 5.836, 80.923, 5.187, casing, 0, 0, 96)
  p.rod(0, 0, 8.219, 77.858, 3.592, steel, 0, 0, 96)
  p.rod(0, 0, 9.786, 66.174, 2.225, iron, 0, 0, 96)
  p.rod(0, 0, 10.697, 60.53, 1.7, socket, 0, 0, 96)
  p.box(0, 0, 11.77, 42.43, 28.818, 0.937, gun, 0.244)
  p.box(0, 0, 12.351, 36, 20.25, 0.5, surface(0x47605a, 0.166, 0.636))
  p.rod(0, 36.28, 10.211, 2.817, 1.21, red)
  for (let j = 0; j < 8; j++) {
    const a = (TAU * (j + 0.5)) / 8
    p.bolt(Math.sin(a) * 35.851, Math.cos(a) * 35.851, 10.074, 3.855, iron)
  }
  for (let j = -5; j <= 5; j++)
    p.rod(Math.sin(j * 0.092) * 26.8, -Math.cos(j * 0.092) * 26.8, 11.907, 1.461, 1.22, copper)

  // Rear power pack and dovetail plate.
  p.box(0, 0, -153, 124, 104, 16, carbon, 3.18)
  p.box(0, -1.372, -166, 82.7, 97, 12, gun, 2.73)
  p.box(0, -0.634, -189.05, 87.369, 113.5, 53.4, grip, 7.28)
  p.box(0, -0.634, -190, 88.7, 114, 19.8, carbon, 4.519)
  p.box(0, -0.634, -216.552, 72.2, 89, 4.671, casing, 1.373)
  p.at(0, -1, -219, 0, PI, 0, () => {
    p.sign(0, 24, 0, 55.2, 19.138, print(490, 164, sideLabel))
    p.sign(0, 2, 0, 45.415, 14.908, '98 Wh')
    p.sign(0, -20, 0, 53.1, 6, '14.8 V   Li-ion')
    for (let j = 0; j < 5; j++) p.box(-15 + j * 7.58, -32, 0, 4.15, 2.889, 1, j === 4 ? gun : led)
  })
  for (let i of [-1, 1]) {
    p.box(55.593 * i, -1.412, -157.735, 10.496, 88.951, 10.44, casing, 2.31)
    p.box(59.867 * i, -0.068, -74.014, 10.5, 127, 128.153, carbon, 3.75)
    for (let j = 0; j < 9; j++) {
      const z = -130 + j * 14
      p.rod(59.817 * i, 63.45, z, 5.19, 1.14, socket, -HALF)
      p.rod(59.817 * i, 64.03, z, 3.39, 0.761, iron, -HALF)
    }
    p.box(41.342 * i, 61.124, -77.72, 16.27, 6.122, 121.071, grip, 1.613)
    for (let j = 0; j < 12; j++) p.box(41.342 * i, 64.422, -126.7 + j * 9.305, 13.251, 0.68, 3.107, socket)
  }
  p.box(0, -62.428, -62.788, 114.7, 11.561, 152, carbon, 2.268)
  p.box(0, -69.472, -63, 96.37, 5.871, 144, iron, 1.225)
  p.box(0, -79.192, -61, 102.382, 22.379, 143.911, gun, 4.077)
  p.box(0, -92.294, -66, 112.8, 9.438, 166.87, casing, 2.818)
  p.box(0, -97.461, -66, 87.84, 4.67, 163.8, grip, 1.388)
  for (let i of [-1, 1]) {
    p.rod(34 * i, -79, -21, 20.923, 80, carbon)
    p.rod(34 * i, -79, 5, 15.282, 240, iron)
    p.rod(34 * i, -79, 125.356, 12.8, 1.441, socket)
    p.rod(34 * i, -79, 126.14, 8.9, 0.636, grip)
    p.box(44 * i, -69.817, 11, 9.736, 4.643, 9.613, orange, 0.858)
    p.rod(51.844 * i, -79, -3.095, 13.06, 8.3, iron, 0, HALF)
    p.rod(56.993 * i, -79, -3.095, 11.21, 3.47, casing, 0, HALF)
    p.box(61 * i, -79, -12.278, 6.252, 8.956, 23.354, grip, 2.6)
    p.rod(64 * i, -79, -3.097, 4.1, 0.7, iron, 0, HALF)
  }
  // Machined top grip and accessory shoe.
  p.box(0, 65.912, -76.14, 44.147, 11.686, 125, gun, 2.719)
  for (let i of [-1, 1]) {
    const z = -74.785 + i * 47.671
    p.box(0, 82, z, 29.558, 35.757, 17.176, casing, 3.25)
    p.rod(0, 88.155, z, 8.327, 30.633, iron, 0, HALF)
    p.rod(0, 88.155, z, 5.347, 31.779, socket, 0, HALF)
    p.box(0, 100, z, 35.44, 23.707, 28.534, gun, 4.583)
  }
  p.box(0, 103.763, -76, 35.197, 23.29, 86.134, grip, 8.768)
  for (let i = 0; i < 19; i++) {
    const a = -112.247 + 4.143 * i
    p.box(0, 103.714, a, 35.939, 23.46, 1.716, carbon, 0.594)
  }
  p.box(0, 101.811, -142.612, 31.014, 12.33, 20.448, iron, 1.78)
  p.rod(0, 110.543, -140.11, 15.986, 6.296, carbon, -HALF)
  p.rod(0, 110, -140.11, 9.851, 10.476, socket, -HALF)
  p.box(0, 97.41, -6.637, 27.53, 10.79, 25.341, casing, 1.636)
  p.rod(0, 104.246, 1.378, 19.417, 9.27, iron, -HALF)
  p.rod(0, 119.815, 1.378, 12.24, 24.978, carbon, -HALF)
  p.rod(0, 129, 1.378, 24.818, 47.153, casing, 0, HALF)
  p.rod(0, 129, 1.378, 16.48, 50.7, iron, 0, HALF)
  p.rod(0, 129, 1.378, 13.177, 52.897, grip, 0, HALF)
  // A tilting field monitor faces the operator behind the camera.
  p.at(0, 166.966, 5.842, 0.255, -0.152, 0, () => {
    p.box(0, 0, 0, 142.15, 85.598, 21.826, grip, 6.994)
    p.box(0, 0, -9.56, 144.355, 87.105, 8.531, carbon, 2.964)
    p.box(0, 0, 9.66, 130, 70.172, 6.618, gun, 2.696)
    for (let i of [-1, 1]) {
      p.box(66.258 * i, 0, 1.371, 11.938, 74.897, 22.018, casing, 3.921)
      for (let j = 0; j < 5; j++) p.bolt(66.257 * i, 32 - j * 16, 12.647, 3.219, iron)
      for (let j = 0; j < 8; j++) p.box((j - 3.5) * 11.098, 21 * i, 13.129, 8.025, 3.725, 0.676, socket)
      p.rod(69 * i, -13, 2.846, 13.789, 16.718, iron, 0, HALF)
    }
    p.sign(0, 0, 13.298, 64.327, 17.663, print(522, 149, sideLabel))
    p.box(0, 32.124, 13.271, 20.183, 3.506, 1.607, grip, 0.35)
    p.box(0, 32.124, 14.076, 14.018, 1.947, 1.109, bright, 0.329)
    p.sign(0, 0, -13.962, 128, 72, screen, 0, PI)
    for (let i = -2; i <= 2; i++) p.box(i * 16.2, 43, -5.55, 9.567, 3.53, 5.86, i === 2 ? red : gun, 1.049)
  })
  p.rod(-76.741, -9, -71.784, 11.807, 21.036, iron, 0, HALF)
  p.wire(
    [
      [-82, -9, -72],
      [-103, -6, -71],
      [-113.214, 21, -66],
      [-119.487, 103, -35],
      [-102.331, 145, -23],
      [-74, 154, -8],
    ],
    2.623,
    carbon,
  )
  p.rod(-80, 154, -8, 10.234, 18.33, iron, 0, HALF)
  p.wire(
    [
      [-59, -34, -157],
      [-63, -43, -190],
      [-51, -30, -220],
      [-42, 18, -237],
      [-62, 59, -226],
      [-67, 63, -174],
      [-43, 45, -153],
    ],
    2.998,
    grip,
  )
  p.rod(60, -31.6, -148, 6.889, 12.723, iron)
  p.rod(44.6, 65.542, -49, 7.309, 8.157, casing, -HALF)
  p.wire(
    [
      [59, -32, -143],
      [83, -40, -154],
      [89, 14, -110],
      [84, 57, -93],
      [64, 71, -67],
      [44, 66, -49],
    ],
    1.42,
    orange,
  )
  return p.make('电影摄影机  ·  机身')
}

// The same geometry carries focus witness marks, serrated gearing and a bayonet.
const scales = new Map()
function engraved(scale) {
  if (scales.has(scale)) return scales.get(scale)
  const mat = print(2048, 100, (g, w, h) => {
    g.fillStyle = '#13171a'
    g.fillRect(0, 0, w, h)
    const labels =
      scale === 1
        ? [
            '∞',
            '60',
            '30',
            '15',
            '12',
            '10',
            '8',
            '6',
            '5',
            '4',
            '3',
            '2.5',
            '2.0',
            '1.7',
            '1.5',
            '1.2',
            '1.0',
            '0.8',
            '0.7',
            '0.65',
            '0.6',
            '0.55',
            '0.5',
          ]
        : [...Array(2).fill(['ƒ 1.4', '2', '2.8', '4', '5.6', '8', '11', '16'])].flat()
    const u = w / labels.length
    for (let i = 0; i < labels.length; i++) {
      const x = u * i + u * 0.5
      txt(g, labels[i], x, h * 0.363, 34, i % 8 === 0 ? '#ff9a3f' : '#e6e7df', 'center', en, 500, u * 0.881)
      for (let j = -2; j <= 2; j++) {
        const dz = j === 0 ? 38 : 19
        g.fillStyle = j % 2 === 0 ? '#e8e9e6' : '#878f91'
        g.fillRect(x + (j * u) / 5 - 1, h - dz, j === 0 ? 4 : 2.2, dz)
      }
    }
  })
  mat.side = T.DoubleSide
  scales.set(scale, mat)
  return mat
}
function prime(mm) {
  const p = new Parts()
  const tele = mm >= 70,
    wide = mm <= 24
  const front = mm < 24 ? 117 : tele ? 104 : 95
  const l = mm === 14 ? 134 : tele ? 143 + (mm - 70) * 0.98 : 106 + mm * 0.281
  const t = l - 28.747
  p.rod(0, 0, 7.11, 55.169, 12.61, iron, 0, 0, 72)
  p.rod(0, 0, 1.32, 56.731, 3.3, steel, 0, 0, 72)
  p.rod(0, 0, 0.564, 42.318, 2.7, carbon)
  const frontGlass = frontGroup(mm),
    rearGlass = frontGroup(mm, true)
  p.rod(0, 0, 0.229, 36.002, 3.171, socket, 0, 0, 64)
  p.add(new T.CircleGeometry(17.752, 80), rearGlass, 0, 0, -1.441, 1, 1, 1, 0, PI)
  p.rod(0, 0, 13.13, 73.214, 10.911, carbon, 0, 0, 80)
  p.rod(0, 0, 15.574, 75.519, 3.12, orange, 0, 0, 80)
  p.rod(0, 0, 37, 82.24, 38, casing, 0, 0, 80)
  const apertureRing = new Parts()
  dial(apertureRing, 0, 0, 26.4, 86.179, 12.76, grip, 104, iron, 1.284)
  const stripe = (z, d, h, mat, carrier = p) => {
    const g = new T.CylinderGeometry(d / 2, d / 2, h, 128, 1, true)
    g.rotateX(-HALF)
    carrier.add(g, mat, 0, 0, z, 1, 1, 1, 0, 0, -HALF)
  }
  stripe(39.157, 82.728, 11.875, engraved(0), apertureRing)
  for (const dir of [-1, 1]) {
    p.box(dir * 42.26, 0, 47.58, 0.58, 0.76, 3.52, orange)
    p.rod(dir * 42.71, 0, 46.42, 1.61, 0.6, orange, 0, HALF, 24)
  }
  p.rod(0, 0, 46, 82.8, 1.241, iron, 0, 0, 80)
  p.rod(0, 0, 48.279, 84.515, 3.668, grip, 0, 0, 80)
  if (t > 65) p.rod(0, 0, (t + 46.9) / 2, 83.8, t - 46.9, carbon, 0, 0, 96)
  const span = t - 55
  const nose = Math.min(96.119, front - 1.319)
  const focus = t - Math.max(21, span * 0.439)
  p.rod(0, 0, 56.477, 87.046, 15.075, casing, 0, 0, 96)
  stripe(57.731, 87.281, 13.91, engraved(1))
  p.rod(0, 0, 50.421, 87.16, 2.511, carbon, 0, 0, 96)
  if (focus - 64 > 6.21) {
    p.rod(0, 0, (focus + 64) * 0.5, 86.111, focus - 62, casing, 0, 0, 96)
    for (let j = 0; j < Math.floor((focus - 67) / 4.27); j++)
      p.rod(0, 0, 67 + j * 4.27, 87.302, 1.538, grip, 0, 0, 96)
  }
  dial(p, 0, 0, (focus + t) / 2, nose, t - focus, grip, 122, iron, 1.42)
  p.rod(0, 0, t + 8.616, front - 0.71, 17.15, casing, 0, 0, 112)
  p.rod(0, 0, t + 17.93, front, 2.118, orange, 0, 0, 112)
  p.rod(0, 0, t + 23.327, front, 8.721, carbon, 0, 0, 112)
  p.rod(0, 0, l - 0.981, front + 0.81, 1.83, iron, 0, 0, 112)
  const clear = front * (wide ? 0.779 : 0.736)
  const outside = front - 1
  p.rod(0, 0, l - 0.31, outside, 1.851, socket, 0, 0, 112)
  p.ring(0, 0, l + 0.997, outside, clear, casing)
  for (let i = 0; i < 4; i++)
    p.ring(0, 0, l + 1.166 + i * 0.039, clear + 5.397 - 1.3 * i, clear + 4.672 - 1.3 * i, grip)
  for (let i = 0; i < 4; i++) {
    const a = i * HALF
    p.at(0, 0, t + 8.067, 0, 0, a, () => {
      p.sign(0, front * 0.5 + 0.18, 0, 20.461, 8.66, tag(String(mm), 60, '#ffd166'), -HALF)
      p.box(0, 43.789, 52 - t - 8.067, 1.124, 0.979, 4.786, orange)
    })
  }
  const name = print(1024, 1024, (g, w, h) => {
    g.save()
    g.translate(0.5 * w, 0.5 * h)
    g.scale(4 / 3, 4 / 3)
    const letters = (word, a, step, r, style) => {
      for (let j = 0; j < word.length; j++) {
        g.save()
        g.rotate(a + (j - (word.length - 1) * 0.5) * step)
        if (a === PI) g.rotate(PI)
        txt(g, word[j], 0, a === PI ? r : -r, 27.858, style, 'center', en, 600)
        g.restore()
      }
    }
    letters('FRAME   •   CINEMA PRIME', 0, 0.0833, 333, '#c2c5c3')
    letters(mm + ' mm  •  FF  /  Ø' + front, PI, -0.093, 333, '#f4c276')
    for (let a of [HALF, -HALF]) {
      g.rotate(a)
      g.fillStyle = '#adaeaf'
      g.fillRect(-3, -350, 6, 23)
      g.rotate(-a)
    }
    g.restore()
  })
  p.sign(0, 0, l + 1.595, front, front, name)
  p.add(new T.CircleGeometry(clear * 0.5, 128), frontGlass, 0, 0, l + 1.511)
  for (const s of [-1, 1])
    p.at(0, 0, l + 1.638, 0, 0, s * 1.238, () => {
      p.rod(0, outside * 0.442, 0, 2.35, 0.34, iron, 0, 0, 24)
      p.rod(0, outside * 0.442, 0.18, 1.166, 0.04, socket, 0, 0, 6)
    })
  const root = p.make(String(mm) + ' mm')
  const wheel = apertureRing.make('光圈环')
  root.add(wheel)
  root.userData.wheel = wheel
  root.userData.length = l
  root.userData.optics = [frontGlass, rearGlass]
  root.userData.front = front
  return root
}

function studio(G) {
  const scene = new T.Scene()
  scene.background = texture(
    canvas(768, 512, (g, w, h) => {
      const grad = g.createRadialGradient(w * 0.312, h * 0.38, 0, w * 0.387, h * 0.557, w * 0.72)
      grad.addColorStop(0, '#596975')
      grad.addColorStop(0.386, '#34434d')
      grad.addColorStop(0.73, '#1b262f')
      grad.addColorStop(1, '#10181f')
      g.fillStyle = grad
      g.fillRect(0, 0, w, h)
      const r = random(58739)
      for (let j = 0; j < 72000; j++) {
        g.fillStyle = r() < 0.5 ? '#accadd09' : '#05111a15'
        g.fillRect(r() * w, r() * h, 1.134, 1.05)
      }
    }),
  )
  scene.environment = G.scene.environment
  scene.environmentIntensity = 1.029
  const cam = new T.PerspectiveCamera(28, 1, 169, 2252)
  const screen = texture(canvas(640, 360))
  const live = new T.MeshBasicMaterial({ map: screen, toneMapped: false })
  const chassis = body(live)
  scene.add(chassis)
  const light = (x, y, z, tint, power, shadow = false) => {
    const dir = new T.DirectionalLight(tint, power)
    dir.position.set(x, y, z)
    if (shadow) {
      dir.castShadow = true
      dir.shadow.autoUpdate = false
      dir.shadow.needsUpdate = true
      dir.shadow.mapSize.setScalar(G.quality === 0 ? 512 : 1024)
      const view = dir.shadow.camera
      view.left = -322
      view.right = 322
      view.top = 310
      view.bottom = -310
      view.near = 66
      view.far = 1760
      view.updateProjectionMatrix()
      dir.shadow.bias = -0.00021
      dir.shadow.normalBias = 0.376
    }
    scene.add(dir)
    return dir
  }
  const sun = light(512, 896, 315, 0xfff3e0, 3.224, true)
  light(-519, 274, 513, 0xbfe4ff, 2.13)
  light(-104, 424, -697, 0xc3dcff, 4.994)
  light(914, -153, -490, 0xff8f55, 1.554)
  scene.add(new T.HemisphereLight(0xe7f4ff, 0x6e5751, 1.85))
  const shadowTx = texture(
    canvas(256, 128, (g, w, h) => {
      g.translate(w * 0.5, h * 0.5)
      g.scale(1, 0.5)
      const grd = g.createRadialGradient(0, 0, 2, 0, 0, 128)
      grd.addColorStop(0, '#050a0ccf')
      grd.addColorStop(0.38, '#070c10a4')
      grd.addColorStop(0.701, '#040a0e49')
      grd.addColorStop(1, '#06090e00')
      g.fillStyle = grd
      g.fillRect(-128, -128, 256, 256)
    }),
  )
  const base = new T.Mesh(
    new T.PlaneGeometry(355, 634),
    basic(0xffffff, {
      transparent: true,
      map: shadowTx,
      depthWrite: false,
      side: T.DoubleSide,
      toneMapped: false,
    }),
  )
  base.position.set(0, -104, -40)
  base.rotation.x = -HALF
  scene.add(base)
  return { cam, scene, sun, screen, base }
}

const initial = { heading: 0.757, angle: 0.207, zoom: 1, macro: 0 }
const damp = (a, b, dt) => lerp(a, b, 1 - Math.exp(-dt * 14.9))
export class Bench {
  constructor(G) {
    Object.assign(this, studio(G))
    this.game = G
    this.glass = new Map()
    this.draggers = new Map()
    this.ideal = { ...initial }
    this.phase = 0
    this.gap = 0
  }
  reset() {
    Object.assign(this, initial)
    Object.assign(this.ideal, initial)
    this.draggers.clear()
    this.removed = false
    this.phase = this.gap = 0
    this.aperture = 0
    this.opening = 0.5
  }
  choose(mm, animate) {
    if (!Number.isFinite(mm)) return
    if (!this.glass.has(mm)) this.glass.set(mm, prime(mm))
    const next = this.glass.get(mm)
    if (next !== this.lens) {
      if (this.lens) this.scene.remove(this.lens)
      this.lens = next
      this.scene.add(next)
      this.sun.shadow.needsUpdate = true
      this.phase = animate && !this.game.p.settings.reduce ? 0.315 : 0
    }
    this.removed = false
    this.game.redraw = true
  }
  view(id) {
    const { ideal: q } = this
    if (id === 'macro') {
      q.heading = 0.063 + Math.round((this.heading - 0.063) / TAU) * TAU
      q.angle = 0.029
      q.zoom = 1
      q.macro = 1
    } else if (id === 'detach') {
      q.macro = 0
      this.removed = !this.removed
      if (this.removed) {
        q.heading = 1.157
        q.angle = 0.264
        q.zoom = 0.934
      }
    } else {
      q.macro = 0
      const heading = { front: 0.071, side: HALF, rear: PI - 0.405, top: 1.409 }[id] ?? initial.heading
      q.heading = heading + Math.round((this.heading - heading) / TAU) * TAU
      q.angle = { front: 0.017, side: 0.062, rear: 0.22, top: 1.29 }[id] ?? initial.angle
      q.zoom = id === 'front' ? 1.28 : 1
    }
    this.game.redraw = true
  }
  zoomBy(delta) {
    this.ideal.zoom = clamp(
      this.ideal.zoom * delta,
      this.ideal.macro ? 0.5 : 0.642,
      this.ideal.macro ? 1.64 : 2.4,
    )
    this.game.redraw = true
  }
  mount(el) {
    const pointers = this.draggers
    const dist = () => {
      const [a, b] = [...pointers.values()]
      return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
    }
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      el.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      e.preventDefault()
    })
    el.addEventListener('pointermove', (e) => {
      const prev = pointers.get(e.pointerId)
      if (!prev) return
      const { clientX: x, clientY: y } = e
      const d = pointers.size === 2 ? dist() : 0
      pointers.set(e.pointerId, { x, y })
      if (pointers.size === 1) {
        this.ideal.heading -= (x - prev.x) * 0.008
        this.ideal.angle = clamp(this.ideal.angle + (y - prev.y) * 0.0071, -1.36, 1.51)
      } else if (d) this.zoomBy(dist() / d)
      this.game.redraw = true
    })
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'])
      el.addEventListener(t, (e) => pointers.delete(e.pointerId))
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        this.zoomBy(Math.exp(-clamp(e.deltaY, -120, 120) * 0.00168))
      },
      { passive: false },
    )
    el.ondblclick = () => this.game.benchView('home')
    this.field = el
  }
  // Re-render from the player's position with a full-width 36 mm virtual sensor.
  preview(mm, output) {
    const G = this.game,
      cam = G.camera
    const ar = cam.aspect,
      old = G.mode,
      focal = G.photoLens,
      iris = G.iris
    try {
      G.mode = 'photo'
      G.photoLens = mm
      G.iris = { f: this.aperture, focus: 0 }
      cam.aspect = 16 / 9
      G.cameraPose(0, true)
      cam.updateProjectionMatrix()
      G.draw(0)
      const q = output.getContext('2d')
      q.drawImage(G.el, 0, 0, output.width, output.height)
      const canvas = this.screen.image,
        g = canvas.getContext('2d')
      g.drawImage(output, 0, 0, canvas.width, canvas.height)
      g.fillStyle = '#142330bb'
      g.fillRect(0, 0, 640, 36)
      g.fillRect(0, 324, 640, 36)
      txt(g, 'A01   ●   STBY', 20, 19, 19, '#8ce9cb', 'left', en, 600)
      txt(g, mm + ' mm', 620, 19, 22, '#ffdfac', 'right', en, 600)
      txt(g, '1/48      ISO 800      5600K', 20, 343, 19, '#e8f0fa', 'left', en, 500)
      txt(g, '16 : 9    4K', 620, 343, 19, '#e8f0fa', 'right', en, 500)
      g.strokeStyle = '#eeeeee6f'
      g.strokeRect(33, 49, 574, 261)
      g.strokeStyle = '#fff'
      g.beginPath()
      g.moveTo(305, 180)
      g.lineTo(335, 180)
      g.moveTo(320, 165)
      g.lineTo(320, 195)
      g.stroke()
      this.screen.needsUpdate = true
    } finally {
      G.mode = old
      G.photoLens = focal
      G.iris = iris
      cam.aspect = ar
      G.cameraPose(0, true)
      cam.updateProjectionMatrix()
      G.redraw = true
    }
  }
  bladeTarget() {
    return 1.4 / (this.aperture || 2.8)
  }
  active() {
    return (
      this.phase > 0 ||
      Math.abs(this.opening - this.bladeTarget()) > 0.0002 ||
      Math.abs(this.gap - (this.removed ? 1 : 0)) > 0.00012 ||
      ['heading', 'angle', 'zoom', 'macro'].some((k) => Math.abs(this[k] - this.ideal[k]) > 0.00011)
    )
  }
  render(dt) {
    const { cam, scene, sun, lens, ideal: q, game: G, base } = this
    if (!lens || !this.field?.isConnected) return
    const r = this.field.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) return
    const reduce = G.p.settings.reduce
    const period = reduce ? 1 : clamp(dt, 0.004, 0.127)
    for (const k of ['heading', 'angle', 'zoom', 'macro'])
      this[k] = reduce ? q[k] : damp(this[k], q[k], period)
    this.phase = Math.max(0, this.phase - period)
    const prev = this.gap,
      open = this.removed ? 1 : 0
    this.gap = reduce ? open : damp(this.gap, open, period)
    const gap = this.gap + 0.853 * (this.phase / 0.315) ** 2
    lens.position.set(0, 0, 7.92 + gap * 107)
    lens.rotation.z = clamp(gap * 3.18, 0, 1) * 1.147
    if (Math.abs(prev - this.gap) > 0.0003 || this.phase > 0) sun.shadow.needsUpdate = true
    this.opening = reduce ? this.bladeTarget() : damp(this.opening, this.bladeTarget(), period)
    lens.userData.wheel.rotation.z = ((0.5 + 2 * Math.log2(1 / this.opening)) * PI) / 8
    for (const m of lens.userData.optics) m.uniforms.opening.value = this.opening
    const { heading: a, angle: e } = this
    const distance = 1217,
      hd = distance * Math.cos(e)
    const sceneH = Math.max(404, (591 * r.height) / r.width)
    const axis = Math.cos(e) * Math.cos(a)
    const detailH = Math.max(
      lens.userData.front * 1.24,
      ((lens.userData.length * Math.sqrt(1 - axis * axis) * r.height) / r.width) * 1.29,
      (lens.userData.front * 1.24 * r.height) / r.width,
    )
    const h = lerp(sceneH, detailH, this.macro) / this.zoom
    cam.fov = (2 * Math.atan((h * innerHeight) / (2 * distance * r.height)) * 180) / PI
    const center = V(0, 39 + (this.zoom - 1) * -43, (lens.userData.length + gap * 107 - 198) * 0.497)
    center.lerp(V(0, 0, lens.userData.length * (0.5 + 0.5 * axis) + 7.92 + gap * 107), this.macro)
    cam.position.set(hd * Math.sin(a), Math.sin(e) * distance, hd * Math.cos(a)).add(center)
    cam.lookAt(center)
    cam.setViewOffset(
      innerWidth,
      innerHeight,
      (innerWidth - r.width) * 0.5 - r.left,
      (innerHeight - r.height) * 0.5 - r.top,
      innerWidth,
      innerHeight,
    )
    base.material.opacity = clamp(e * 4.47 + 0.124, 0, 0.87)
    const prevExp = G.renderer.toneMappingExposure
    G.renderer.toneMappingExposure = 1.042
    try {
      G.renderer.render(scene, cam)
    } finally {
      G.renderer.toneMappingExposure = prevExp
    }
  }
}
