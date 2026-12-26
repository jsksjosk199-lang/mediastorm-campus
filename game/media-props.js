// Full-size camera, cartridge and clamshell at the equipment bench.
// Millimetres below match the prop seen through the door of locker 037.
import { T, V, PI, TAU, canvas, texture, Batch, txt, en, cn } from './kit.js'
import { glazing } from './materials.js'
import {
  palmBase,
  closeBox,
  thumbRelease,
  holdPhone,
  selectPhone,
  thumbPoses,
  pressTag,
  tagTimes,
} from './carry-fit.js'
import { gripHand } from './pinch.js'
import { progress, walkEnd, tapTime, shelfApproach } from './turnover.js'
import { radiansPerMetre } from './stride.js'
import { meetWrist } from './stretch-pose.js'

const black = 0x17191d,
  charcoal = 0x2a2d34,
  ash = 0x444952,
  trim = 0x71757d,
  steel = 0xa4aeb8
const glass = glazing(0xc4edff, 0.143, 1.6)
const half = PI / 2
function build(parent, name, fn) {
  const b = new Batch(parent, '器材 · ' + name)
  b.at(0, 0, 0, 0, fn, 0.001)
  const root = b.finish()
  root.userData.noBake = true
  return root
}
function decal(b, x, y, z, w, h, ink, font = cn, size = 0.67, col = '#e7e8ed', bg = '#191c22', rz = 0) {
  b.sign(
    x,
    y,
    z,
    w,
    h,
    0,
    (g, W, H) => {
      g.fillStyle = bg
      g.fillRect(0, 0, W, H)
      txt(g, ink, 0.5 * W, 0.516 * H, H * size, col, 'center', font, 700, W * 0.935)
    },
    { res: 386, alpha: false, rz },
  )
}
function rivet(b, x, y, z, r = 4) {
  b.cyl(x, y, z, r * 1.18, 0.52, r * 1.18, black, 0, half)
  b.metal(() => b.cyl(x, y, z + 0.314, r, 0.4, r, trim, 0, half))
  b.pole(x, y, z + 0.58, r * 0.52, 0.26, r * 0.52, black, 0, half)
  b.box(x, y, z + 0.717, r * 0.49, 0.32, 0.13, 0x4a4f5a, 0, 0, 0.671)
}
// A small dark flat, storage cases, practical lens lamp and flag. Mounted
// behind the tripod. The same stage is visible when the player scrubs.
function backdrop(b) {
  b.box(0, 80, -1078, 3860, 2980, 30, 0x09101b)
  for (let i = -4; i <= 4; i++) {
    const x = i * 310
    b.box(x, 30, -1008, 306, 2240, 104, i % 2 === 0 ? 0x18293a : 0x142334)
    b.box(x - 147, 30, -946, 10, 2240, 9, 0x263849)
  }
  b.box(0, 296, -844, 2252, 42, 53, 0x0e1b27)
  b.box(0, -213, -802, 2192, 65, 422, 0x101d2d)
  for (let n = -3; n < 3; n++) {
    const x = n * 342
    b.round(x, -60, -738, 321, 255, 308, n % 2 ? 0x222d39 : 0x17202c)
    b.box(x, -17, -573, 313, 5, 2, 0x435463)
    for (const d of [-117, 117]) b.round(x + d, -17, -572, 23, 37, 7, 0x2f4150)
    b.box(x, -58, -573, 58, 16, 3, n === -1 ? 0x1b3851 : 0x2c4357)
  }
  b.lit(-473, 298, -754, 983, 5, 4, 0x527faf)
  b.rod(-493, -1205, -463, -493, 128, -463, 7, 0x2a394b)
  b.rod(-493, 128, -463, -313, 101, -421, 6, 0x344452)
  b.rod(-302, 11, -421, -302, 137, -421, 6, 0x17283b)
  b.cyl(-291, 47, -413, 110, 137, 110, 0x111d2a, 0, half)
  b.cyl(-291, 47, -340, 106, 16, 106, 0x576877, 0, half)
  b.put('cyl', -291, 47, -330, 94, 13, 94, 0xe7f3ff, 0, half, 0, true)
  for (let n = 0; n < 3; n++) {
    b.rod(296 + n * 85, -1265, -335, 296 + n * 85, 588, -335, 4.7, 0x213649)
    b.rod(301 + n * 85, -1265, -339, 301 + n * 85, 588, -339, 1.7, 0x5279b2)
  }
  b.rod(-629, -288, -359, 608, -288, -359, 7.4, 0x091321)
  b.lit(-220, -341, -941, 744, 13, 18, 0x255587)
}
function cameraCase(b) {
  // Lens to the left, card access and audio inputs on the operator side.
  b.round(0, 0, -53, 149, 112, 100, 0x22272d)
  b.round(2, 4, -22, 144, 102, 28, 0x383b42)
  b.round(-18, -19, -6, 107, 58, 12, 0x32363b)
  b.round(-47, 23, -5, 43, 41, 11, 0x252b30)
  b.round(-39, -2, 0, 39, 59, 8, black)
  b.round(-2, 49, -39, 139, 15, 92, 0x262a30)
  b.box(12, -40, -3, 62, 8, 6, 0x0a0c10)
  b.round(18, -1, -3, 56, 72, 8, 0x14151a)
  b.round(18, -1, 1.13, 49, 66, 1.22, 0x53575e)
  b.round(18, -1, 1.732, 45, 59, 1.12, 0x0e0f14)
  // Reinforced top handle and knurled cold shoe.
  b.round(-32, 69, -52, 32, 29, 49, black)
  b.round(16, 85, -51, 152, 20, 36, 0x24282e)
  b.round(85, 82, -51, 16, 22, 39, black)
  b.box(18, 91, -49, 149, 2.7, 42, ash)
  b.round(-11, 94, -52, 67, 3.33, 35, 0x13171a)
  b.metal(() => {
    b.round(-41, 57, -51, 46, 4.62, 59, trim)
    b.box(-33, 99, -52, 20, 4, 33, 0x6b757b)
  })
  for (let i = 0; i < 11; i++) rivet(b, -51 + i * 12.87, 84, -33, 6.3)
  for (let i = 0; i < 7; i++) b.round(-5 + i * 12, 75, -49, 6.9, 7, 22, black)
  // Rear battery, raised vent panel, isolated side latches and rails.
  b.round(67, -1, -38, 37, 97, 76, black)
  b.round(78, -1, -42, 19, 87, 80, charcoal)
  b.round(116, -2, -42, 65, 95, 74, 0x1d2126)
  b.round(117, -4, -20, 63, 82, 39, 0x272b30)
  b.round(124, -1, -4, 47, 54, 12, 0x101216)
  for (let i = 0; i < 13; i++) {
    b.round(122, -24 + i * 3.88, 3.03, 43, 1.4, 1.8, 0x3b4149)
    b.round(66, -26 + i * 4.03, 1.168, 24, 2.12, 2.27, 0x111319)
  }
  b.round(81, -9, 2, 5, 59, 6, ash)
  b.round(54, 33, 1, 8, 15, 5, 0x22272c)
  decal(b, 68, 35, 3.7, 17, 7, '14.8 V', en, 0.738)
  decal(b, 115, 35, 3.8, 37, 9, 'CINE  150', en, 0.706)
  for (let i = 0; i < 4; i++) b.lit(104 + i * 5, 27, 3.4, 3, 1.35, 0.5, i < 3 ? 0xb2ea87 : 0x363a3b)
  for (const [x, y] of [
    [-59, 37],
    [-27, 37],
    [48, 41],
    [-60, -36],
    [-29, -32],
    [46, -38],
    [76, -38],
    [76, 39],
    [94, -38],
    [143, 42],
  ])
    rivet(b, x, y, 3.6)
  for (let i = 0; i < 4; i++) {
    b.cyl(-55 + i * 11, 32, 4.2, 7.4, 4, 7.4, 0x363d45, 0, half)
    decal(b, -55 + i * 11, 32, 6.46, 4.3, 4.7, String(i + 1), en, 0.9)
  }
  b.round(-46, 19, 3.1, 23, 9, 2, black)
  decal(b, -46, 19, 4.36, 22, 7, 'ND FILTER', en, 0.63)
  for (let i = 0; i < 7; i++) b.box(-10 + i * 8.2, 41, -0.47, 5.4, 2, 2, 0x27292b)
  for (const x of [-53, -33]) {
    b.cyl(x, -14, 4.9, 16, 5.8, 16, 0x1a1a1e, 0, half)
    b.cyl(x, -14, 7.98, 12.5, 4, 12.5, 0x494b4f, 0, half)
    b.box(x, -10, 10.141, 1.7, 4, 0.4, 0xdadbd4)
    for (let i = -6; i <= 6; i++) {
      const a = i * 0.373
      b.box(x + Math.sin(a) * 9, -14 + Math.cos(a) * 9, 6.6, 0.4, 1.7, 0.3, steel, 0, 0, -a)
    }
  }
  b.cyl(-40, 4, 4, 10, 6, 10, black, 0, half)
  b.cyl(-40, 4, 7.22, 6, 1, 6, 0xb93127, 0, half)
  decal(b, -17.9, 4, 3.94, 21, 9, 'REC', en, 0.8)
  decal(b, 15, 43, 2.73, 43, 9, 'A   /   037', en, 0.77, '#171911', '#f4d731')
  // Barrel bands, assist gears and engraved stops.
  for (const [x, r, w, c] of [
    [-78, 85, 16, ash],
    [-88, 79, 9, steel],
    [-94, 84, 4, 0xb9342d],
    [-111, 81, 31, charcoal],
    [-128, 83, 8, trim],
    [-148, 88, 37, black],
    [-170, 83, 7, 0x383e43],
    [-183, 94, 19, 0x1b1c20],
  ]) {
    b.cyl(x, 0, -51, r, w, r, c, 0, 0, half)
  }
  for (let k = 0; k < 86; k++) {
    const t = (TAU * k) / 86
    b.box(-151, Math.sin(t) * 44.61, -51 + Math.cos(t) * 44.61, 24, 1.941, 2.36, 0x33353a, 0, -t)
  }
  for (let i = 0; i < 21; i++) {
    const t = (i - 10) * 0.112
    b.box(-101, Math.sin(t) * 40.6, -51 + Math.cos(t) * 40.6, i % 4 ? 4 : 7, 0.383, 0.96, 0xe4d8ac, 0, -t)
  }
  for (let [j, s] of [
    [-23, '2.8'],
    [-10, '4'],
    [7, '5.6'],
    [23, '8'],
  ])
    decal(b, -113, j, -8.6, 10, 7, s, en, 0.72, '#ffe7a2', '#22252b', -half)
  b.round(-201, 0, -51, 28, 126, 124, black)
  b.round(-214, 0, -51, 8, 134, 129, 0x272a2d)
  b.rod(-211, 69, -51, -260, 93, -51, 3, black)
  b.box(-237, 80, -51, 58, 2.7, 124, 0x1c2124, 0, 0, -0.41)
  // Shoulder base and the two 15 mm support rods.
  b.round(-18, -62, -56, 165, 18, 94, black)
  for (const z of [-24, -84]) {
    b.metal(() => b.rod(-207, -73, z, 93, -73, z, 7.5, trim, 'cyl'))
    b.round(-88, -72, z, 13, 22, 24, black)
  }
  b.round(-33, -84, -46, 149, 13, 97, charcoal)
  b.cyl(-23, -96, -56, 88, 15, 78, black)
  b.cyl(-23, -120, -56, 63, 38, 65, 0x24282e)
  for (let dx of [-90, 0, 90]) b.rod(-23, -126, -56, -23 + dx * 4, -794, -56 + (dx ? 114 : -213), 9, black)
  for (const [x, y] of [
    [-58, -62],
    [47, -62],
    [-82, -62],
  ])
    rivet(b, x, y, -7, 6)
  // A short secured lead from the viewfinder bracket into the body.
  const line = new T.CatmullRomCurve3(
    [
      [-47, 69, -29],
      [-59, 66, 14],
      [-79, 56, 35],
      [-88, 28, 32],
      [-85, -5, 28],
      [-66, -21, 18],
      [-59, -23, 5],
    ].map((p) => V(...p)),
  )
  const path = line.getPoints(39)
  for (let i = 0; i < path.length - 1; i++)
    b.rod(...path[i].toArray(), ...path[i + 1].toArray(), 1.929, black)
}
function slotCap(b) {
  b.round(-24, 0, 3, 49.891, 68.97, 5, 0x272b31)
  b.round(-24, 0, 5.8, 44, 59, 1.045, 0x35393e)
  b.round(-42, 0, 9.01, 8, 33, 6, 0x464c50)
  for (let j = 0; j < 8; j++) b.box(-42, -10 + j * 2.74, 11.95, 6, 0.879, 1.2, black)
  decal(b, -22, 17, 6.523, 22, 6.33, 'MEDIA', en, 0.801)
  decal(b, -22, 6, 6.534, 18, 11, 'A', en, 0.796)
  for (let x of [-9, -35]) for (let y of [-28, 28]) rivet(b, x, y, 6.25, 3)
}

// The label is a thin strip. Bend the free end around the moving contact
// line instead of stretching its printed texture.
function strip(parent) {
  const w = 0.0138,
    h = 0.0308
  const mat = new T.MeshStandardMaterial({ roughness: 0.524, side: T.DoubleSide })
  const plane = new T.PlaneGeometry(w, h, 1, 48)
  const sticker = new T.Mesh(plane, mat)
  sticker.frustumCulled = false
  sticker.name = '037 · 封卡签'
  parent.add(sticker)
  const image = canvas(176, 384)
  mat.map = texture(image)
  function print(tag) {
    const p = image.getContext('2d')
    p.fillStyle = '#ffe518'
    p.fillRect(0, 0, 176, 384)
    txt(p, 'A', 88, 56, 77, '#171715', 'center', en, 800)
    txt(p, '037', 88, 133, 74, '#171715', 'center', en, 800)
    p.fillStyle = '#151512'
    p.fillRect(13, 180, 150, 4)
    for (let i = 0; i < 2; i++) txt(p, tag[i], 88, 236 + 69 * i, 55, '#131311', 'center', cn, 700)
    p.fillStyle = '#181817'
    for (let j = 0; j < 27; j++) p.fillRect(18 + 5 * j, 349, j % 2 === 0 ? 1 : 3, 18)
    mat.map.needsUpdate = true
  }
  function lay(t) {
    // The lower edge lands first, then the pinch moves up and lets go.
    const start = -h * 0.5
    const touch = h * progress(t, 0.3, 0.945)
    const radius = 0.00988
    const angle = 1.139 * (1 - progress(t, 0.66, 1))
    const gap = 0.041 * (1 - progress(t, 0, 0.3))
    const at = (v) => {
      const far = Math.max(0, v - touch)
      const arc = Math.min(far / radius, angle)
      const tail = far - arc * radius
      return [
        start + v - far + radius * Math.sin(arc) + tail * Math.cos(arc),
        gap + radius * (1 - Math.cos(arc)) + tail * Math.sin(arc),
        arc,
      ]
    }
    const p = plane.attributes.position
    for (let i = 0; i <= 48; i++) {
      const [y, z] = at(h * (1 - i / 48))
      for (let j = i * 2; j < i * 2 + 2; j++) (p.setY(j, y), p.setZ(j, z))
    }
    p.needsUpdate = true
    plane.computeVertexNormals()
    return at(h - 0.0045)
  }
  return { sticker, print, lay }
}
function cartridge(b) {
  b.round(0, 0, 0, 41, 54, 5.06, 0x3a3c41)
  b.metal(() => {
    b.round(0, 0, 0.48, 39.3, 53.2, 4.146, 0x9ca1a8)
    for (const x of [-19.5, 19.5]) b.box(x, 0, 0.35, 1.9, 53.5, 2.9, 0x74787e)
  })
  b.sign(
    0,
    0.31,
    2.62,
    36.9,
    50.34,
    0,
    (g, w, h) => {
      g.fillStyle = '#30343a'
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#171b22'
      g.fillRect(0, 0, w, h * 0.18)
      txt(g, 'FILM   /   A', w * 0.5, h * 0.094, w * 0.134, '#f4f4eb', 'center', en, 700, w * 0.87)
      txt(g, '512', w * 0.5, h * 0.34, w * 0.333, '#c3c9cb', 'center', en, 700)
      txt(g, 'G B', w * 0.5, h * 0.532, w * 0.171, '#a4abb1', 'center', en, 800)
      g.fillStyle = '#d94b33'
      g.fillRect(w * 0.16, h * 0.655, w * 0.68, h * 0.017)
      txt(g, 'TYPE  B', w * 0.5, h * 0.731, w * 0.083, '#c2c9cf', 'center', en, 600)
      g.fillStyle = '#efe734'
      g.fillRect(0, h * 0.8, w, h * 0.2)
      txt(g, '512  GB', w * 0.5, h * 0.904, w * 0.153, '#12151a', 'center', en, 900)
    },
    { res: 428, basic: false, alpha: false },
  )
  for (let j = 0; j < 23; j++) b.box(-16.01 + j * 1.46, -26.78, -0.16, 0.915, 1.01, 1.78, 0xc5a274)
  for (let s of [-1, 1]) b.box(18.81 * s, 3, -2.47, 1.2, 28, 0.18, 0x1e2022)
}
// In the reference the thumbs are on opposite sides of the box.
// The latch and the upper panel rotate about the right edge. The
// coloured stock tag stays on the lower lip, outside the moving lid.
function shell(b, lid) {
  const x = lid ? -36 : 0
  const y = lid ? 13 : 0
  const h = lid ? 60 : 86
  const z = lid ? -0.18 : -4.94
  const edge = lid ? 0xbfc7cb : 0xb3bfc7
  b.plane(x, y, z, 72, h, 0, 0, glass)
  for (const j of [-1, 1]) {
    const side = x + 35.56 * j
    const cap = y + j * (h * 0.5 - 0.39)
    b.round(side, y, z + (lid ? -0.467 : 1.805), 0.85, h, lid ? 1.12 : 4.1, edge)
    b.round(x, cap, z + (lid ? -0.52 : 1.845), 71.42, 0.749, lid ? 1.1 : 4.18, edge)
    b.lit(side - j * 0.24, y + j * 3, z + 0.15, 0.174, h * 0.55, 0.136, 0xc3d4e6)
    b.round(side - j * 2.54, y, z + 0.09, 0.385, h - 6.15, 0.274, 0x96a8b5)
    for (const d of [-1, 1]) {
      b.cyl(side - j * 4.912, cap - d * 0.011 - j * 4.26, z + 0.13, 1.21, 0.078, 1.21, 0xb0bcc4, 0, half)
      b.round(side - j * 3.5, y + d * (h * 0.48 - 5), 0.03 + z, 0.73, 7, 0.81, 0xaec0ce)
    }
  }
  if (lid) {
    // Arc stop, finger tab, shallow catch.
    b.round(-71.15, 12.5, -1.07, 2.49, 15, 2.171, 0x96a8b2)
    for (let i = -4; i <= 4; i++) b.box(-70.66, 12.5 + i * 1.5, 0.046, 2.42, 0.47, 0.194, 0xd1d9e3)
    b.cyl(0, 13, -1.29, 1.326, 21.62, 1.326, steel)
    for (let y of [-5, 31]) b.lit(-0.39, y, -0.44, 0.168, 9, 0.146, 0xd5eaef)
  } else {
    for (const j of [-1, 1]) {
      b.cyl(35.96, 13 + 17 * j, 3.66, 1.39, 11.47, 1.39, 0xb7c2c8)
      b.round(22.315 * j, 10.92, -1.32, 1.39, 54.18, 5.27, 0x65737f)
      b.round(0, 10.98 + 27.8 * j, -2.68, 45.12, 0.94, 4.084, 0x96a1ae)
      for (let d of [-1, 1]) b.round(22.18 * j, 11 + 16.47 * d, -0.62, 2.032, 8.681, 6.37, 0xa8b2b9)
    }
    b.plane(0, -30.56, 3.35, 71.1, 24, 0, 0, glass)
    b.round(0, -18.94, 2.681, 70.311, 1.393, 1.58, 0xb3b9c1)
    b.round(0, -42.54, 0.81, 71.08, 0.88, 5.38, 0x84959e)
    decal(
      b,
      0.112,
      -29.534,
      3.596,
      61.33,
      11.188,
      '开机日   摄影组   /   037',
      cn,
      0.561,
      '#191908',
      '#ffe826',
    )
  }
}
function monitor(b) {
  b.round(0, 0, -4.03, 88, 169, 8, 0x13151b)
  b.round(0, 0, -1.14, 85.9, 166.6, 3.13, 0x222427)
  b.round(0, 0, 0.41, 82.7, 162, 1.02, 0x15181b)
  b.metal(() => {
    for (let s of [-1, 1]) b.box(s * 44, 29, -3, 1.54, 19, 3.2, ash)
  })
  b.cyl(0, 78, 1, 4.4, 0.732, 4.4, black, 0, half)
}
function setFace(parent, w, h, x, y, z, width, height) {
  const cv = canvas(width, height)
  const map = texture(cv)
  const face = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, toneMapped: false }))
  face.position.set(x, y, z)
  parent.add(face)
  const paint = (f) => {
    f(cv.getContext('2d'), cv, width, height)
    map.needsUpdate = true
  }
  return { paint, face, cv, map }
}
function ticket(p, w, h, tag, state) {
  p.fillStyle = '#f6f8f9'
  p.fillRect(0, 0, w, h)
  p.fillStyle = '#15232a'
  p.fillRect(0, 0, w, h * 0.118)
  txt(p, '存储卡借还', w * 0.5, h * 0.059, w * 0.073, '#fafafa', 'center', cn, 700)
  txt(p, 'CAM   A', w * 0.5, h * 0.178, w * 0.056, '#77838d', 'center', en, 700)
  txt(p, '037', w * 0.5, h * 0.295, w * 0.348, '#19252e', 'center', en, 700)
  // Give the operator a return receipt, never the answer to the
  // matching task. The selected photo reappears only in the edit bay.
  const rows = [
    ['卡号', tag],
    ['存储卡', '512 GB'],
    ['已写入', '1 张样片'],
  ]
  for (const [j, [label, value]] of rows.entries()) {
    const y = h * (0.474 + j * 0.112)
    p.fillStyle = '#dae1e5'
    p.fillRect(0.086 * w, y - 0.053 * h, 0.827 * w, 1.8)
    txt(p, label, w * 0.094, y, w * 0.061, '#5c6b74', 'left', cn, 500)
    txt(p, value, w * 0.908, y, w * 0.071, '#19252e', 'right', cn, 700)
  }
  p.fillStyle = state ? '#257556' : '#2a61e9'
  p.beginPath()
  p.roundRect(w * 0.087, h * 0.81, w * 0.826, h * 0.123, 17)
  p.fill()
  txt(p, state ? '柜门已开' : '开柜还卡', w * 0.5, h * 0.872, w * 0.079, '#fff', 'center', cn, 700)
}
function pin(hand, root, x, y, z, angle, i, loose = 0) {
  const a = hand.mount
  if (a.parent !== root) root.add(a)
  a.position.set(x, y, z)
  a.rotation.set(0, 0, angle)
  hand.pinch(i, loose)
  a.visible = true
}

// Reuse the camera and articulated hands between runs. Only the marked
// image and the operator's current slot are transient.
export class MediaBench {
  constructor(g) {
    const scene = g.world.scene
    const group = new T.Group()
    group.name = '主楼 · 封卡台'
    group.userData.noBake = true
    scene.add(group)
    this.group = group
    this.table = new T.Group()
    group.add(this.table)
    this.table.position.set(-12.584, 1.294, -12.27)
    this.background = build(this.table, '封卡台挡光板', backdrop)
    this.camera = build(this.table, '摄影机', cameraCase)
    this.cover = build(this.table, '卡槽盖', slotCap)
    this.cover.position.set(0.043, -0.001, 0.012)
    this.card = build(this.table, '037', cartridge)
    this.label = strip(this.card)
    this.label.sticker.position.set(0.003, 0.004, 0.003)
    this.box = build(this.table, '透明卡盒', (b) => shell(b, false))
    this.lid = build(this.box, '活动盖', (b) => shell(b, true))
    this.lid.position.set(0.036, 0, 0.00505)
    this.phone = build(group, '器材登记', monitor)
    this.screen = setFace(this.phone, 0.078, 0.143, 0, 0, 0.00115, 480, 880)
    this.phone.position.set(-12.957, 1.596, 2.358)
    this.phone.rotation.set(-0.082, PI + 0.336, -0.119, 'YXZ')
    const skin = g.population.player[2].mesh.material
    // Actor faces the world and looks along -Z. Its left hand is the
    // positive local X mesh when the arm reaches out into the scene.
    this.left = gripHand(skin, 1)
    this.right = gripHand(skin, -1)
    this.torso = new T.Matrix4()
    this.wristTransform = new T.Matrix4()
    this.wrist = V()
    this.basis = new T.Quaternion()
    this.meter = V()
    this.pole = V()
    this.tall = g.population.player[2].look?.tall || 1
    this.lib = g.world.cardLibrary
    this.clear()
  }
  bind(photo, tag) {
    this.photo = photo
    this.tag = tag
    this.label.print(tag)
    this.state = null
    this.group.visible = true
  }
  clear() {
    this.group.visible = false
    this.photo = null
    this.state = null
    this.screen.paint((p, _, w, h) => p.clearRect(0, 0, w, h))
  }
  sync(kind, t) {
    const { group, card, box, table, cover, label, left, right, phone, lib } = this
    const ease = (a, b) => progress(t, a, b)
    const bench = ['eject', 'seal', 'box'].includes(kind)
    group.visible = bench || kind === 'pass' || kind === 'scan'
    if (!group.visible) return
    if (box.parent !== table) table.add(box)
    if (card.parent !== table) table.add(card)
    left.mount.visible = right.mount.visible = false
    table.visible = bench
    phone.visible = kind === 'scan'
    this.camera.visible = true
    cover.visible = true
    box.visible = kind === 'box'
    card.visible = true
    card.rotation.set(-0.06, 0.055, -0.042)
    card.position.set(0.014, -0.003, 0.115)
    label.sticker.visible = kind !== 'eject'
    if (kind === 'eject') {
      const pop = ease(0.216, 0.434),
        pull = ease(0.473, 0.922),
        approach = ease(0.226, 0.54)
      cover.rotation.y = 2.066 * ease(0.021, 0.234)
      card.position.set(0.018 - 0.004 * pull, -0.001 - 0.002 * pull, 0.0056 + 0.042 * pop + 0.0674 * pull)
      card.rotation.set(-0.06 * pull, 0.055 * pull, -0.042 * pull)
      if (approach > 0)
        pin(
          left,
          card,
          -0.011 - 0.022 * (1 - approach),
          -0.019 - 0.142 * (1 - approach),
          0,
          -0.067,
          1,
          1 - ease(0.4, 0.533),
        )
    } else if (bench) {
      cover.rotation.y = 2.066
      if (kind === 'seal') {
        pin(left, card, -0.011, -0.019, 0, -0.067, 1)
        label.lay(t)
        // The rear fingertip releases while the adhesive is still arced.
        // The thumb then travels down the strip before the hand withdraws.
        const leave = ease(0.857, 1)
        if (leave < 1) {
          let i = 0
          while (i < tagTimes.length - 2 && t > tagTimes[i + 1]) i++
          const u = Math.max(0, Math.min(1, (t - tagTimes[i]) / (tagTimes[i + 1] - tagTimes[i])))
          right.follow(card, pressTag[i], pressTag[i + 1], u)
          right.mount.position.set(0.177 * leave, 0.084 * leave, 0.041 * (1 - ease(0, 0.3)) + 0.059 * leave)
        }
      } else {
        label.lay(1)
        // A match cut onto the same marked card already in the recess.
        // One hand supports the bottom tab for the entire move.
        const press = ease(0.046, 0.723)
        const settle = ease(0.681, 0.812) - ease(0.812, 0.992)
        const angle = 1.83 * (1 - press)
        box.position.set(
          0.014 - 0.008 * press,
          -0.004 + 0.009 * press - 0.003 * settle,
          0.117 + 0.011 * press,
        )
        box.rotation.set(
          -0.196 + 0.091 * press + 0.027 * settle,
          0.291 - 0.41 * press,
          0.181 - 0.062 * press - 0.012 * settle,
          'YXZ',
        )
        this.lid.rotation.y = angle
        box.add(card)
        card.rotation.set(0, 0, 0)
        card.position.set(0, 0.011, 0)
        left.follow(box, palmBase)
        const k = (1 - press) * (closeBox.length - 1)
        const i = Math.min(closeBox.length - 2, Math.floor(k))
        const j = t < 0.803 ? 0 : t < 0.906 ? 1 : 2
        const breaks = [0.728, 0.803, 0.906, 0.991]
        if (t < breaks[0]) right.follow(box, closeBox[i], closeBox[i + 1], k - i)
        else
          right.follow(
            box,
            closeBox[0],
            closeBox[0],
            0,
            thumbRelease[j],
            thumbRelease[j + 1],
            ease(breaks[j], breaks[j + 1]),
          )
      }
      return
    }
    if (kind === 'scan') {
      const route = shelfApproach(t)
      const leading = t < walkEnd
      t = tapTime(t)
      const state = t > 0.483
      if (this.state !== state) {
        this.screen.paint((p, _, w, h) => ticket(p, w, h, this.tag, state))
        this.state = state
      }
      const show = 1 - ease(0.693, 1)
      phone.visible = show > 0
      phone.position.x = -12.957
      phone.rotation.set(-0.136, PI - 0.195, -0.12, 'YXZ')
      phone.scale.setScalar(1)
      phone.position.y = 1.317 + 0.279 * show - 0.00186 * (ease(0.419, 0.489) - ease(0.489, 0.566))
      phone.position.z = 2.369 + 0.037 * ease(0.193, 0.472)
      if (leading) {
        const { x, z, distance, speed, raise } = route
        phone.position.set(
          x - 0.089 - 0.015 * raise,
          (1.189 + 0.326 * raise) * this.tall + 0.008 * speed * Math.sin(distance * 8.78),
          z + 0.386 + 0.061 * raise,
        )
        phone.rotation.set(-0.362 + 0.235 * raise, PI - 0.15, -0.058 - 0.05 * raise, 'YXZ')
        phone.scale.setScalar(this.tall)
      }
      left.follow(phone, holdPhone)
      const step = t < 0.381 ? 0 : t < 0.483 ? 1 : t < 0.517 ? 2 : t < 0.576 ? 3 : 4
      const stops = [0.204, 0.381, 0.483, 0.517, 0.576, 0.764]
      const v = ease(stops[step], stops[step + 1])
      right.follow(phone, selectPhone, selectPhone, 0, thumbPoses[step], thumbPoses[step + 1], v)
      left.mount.visible = right.mount.visible = !leading
    } else if (kind === 'pass') {
      // Match the transform of the ordinary playable locker exactly.
      // The close-up shell occupies the regular slot until the door closes.
      const item = lib.item
      group.add(box)
      box.visible = true
      item.updateWorldMatrix(true, false)
      item.matrixWorld.decompose(box.position, box.quaternion, box.scale)
      box.rotateZ(-0.175 - 0.131 * ease(0, 0.3) - 1.265 * ease(0.26, 0.55))
      const drop = ease(0.012, 0.223)
      box.position.y -= 0.061 * (1 - drop)
      box.position.z -= 0.088 * (1 - drop)
      this.lid.rotation.y = 0
      box.add(card)
      card.position.set(0, 0.011, 0)
      card.rotation.set(0, 0, 0)
      label.lay(1)
      item.visible = false
      const free = ease(0.193, 0.394)
      if (free < 1) {
        pin(
          right,
          box,
          0.026 + 0.182 * free,
          -0.034 - 0.087 * free,
          -0.00068 + 0.072 * free,
          0.297,
          3,
          ease(0.179, 0.246),
        )
      }
    }
  }
  // Use the same phone, contacts and current camera operator in both
  // shots. Project the fitted wrist constraints into the upper torso.
  walk(actor, time) {
    const { b, group } = actor
    const { u, distance, speed, z, x, raise } = shelfApproach(time)
    const gait = distance * radiansPerMetre(1.18) + 0.17
    group.position.set(x, 0.012, z)
    group.rotation.set(0, -0.143 + 0.086 * raise, 0)
    actor.pose(u * 1.94 + 2.127, gait, speed, 0, 0, {
      handsFree: true,
      lookDown: 0.227 * (1 - raise) + 0.032,
    })
    b.spine.updateWorldMatrix(true, false)
    const inverse = this.torso.copy(b.spine.matrixWorld).invert()
    this.phone.updateWorldMatrix(true, true)
    for (const s of [1, -1]) {
      const hand = (s === 1 ? this.left : this.right).mesh
      const wp = this.wristTransform.multiplyMatrices(inverse, hand.matrixWorld)
      wp.decompose(this.wrist, this.basis, this.meter)
      const axis = this.pole.set(0.371 * s, -0.865, -0.842)
      meetWrist(b, s, this.wrist, this.basis, axis)
      for (let i = 0; i < 15; i++) {
        const bone = 'digit' + s + '_' + Math.floor(i / 3) + '_' + (i % 3)
        b[bone].quaternion.copy(hand.skeleton.bones[i + 2].quaternion)
      }
    }
  }
  // Match the live bounds on narrow screens. The empty bottom strip is
  // reserved for the scrubber. Focal lengths are vertical FOVs at 16:9.
  view(g, kind, t) {
    const r = g.camera.aspect
    const wide = 1 - progress(r, 0.42, 1.52)
    const lens = (a, b, f, grow = 1.22) => {
      const fov = Math.min(107, (360 / PI) * Math.atan(Math.tan((PI * f) / 360) * Math.max(1, grow / r)))
      const at = g.lookBetween(a, b, fov)
      at.pitch += Math.atan(Math.tan((fov * PI) / 360) * (0.069 + 0.16 * wide))
      return at
    }
    const local = (x, y, z) => V(x, y, z).add(this.table.position)
    if (kind === 'scan') {
      if (t < walkEnd) {
        const { u, x, z } = shelfApproach(t)
        const s = lens(
          V(x - 1.097 + 0.078 * u, 1.45 + 0.154 * u, z - 1.031 - 0.334 * u),
          V(x - 0.188, 1.324 + 0.075 * u, z + 0.575),
          41.667,
          1.038,
        )
        s.allowPlayer = true
        s.approach = t
        return s
      }
      t = tapTime(t)
      const u = progress(t, 0.585, 1)
      return lens(
        V(-12.744 + 0.184 * u, 1.629 - 0.219 * u, 1.966 + 0.083 * u),
        V(-12.938 + 0.323 * u, 1.597 - 0.472 * u, 2.396 + 0.711 * u),
        31.52 + 5.62 * u,
        1.05,
      )
    }
    if (kind === 'pass')
      return lens(
        V(-12.715 - 0.126 * t, 1.203 + 0.149 * t, 2.435 - 0.45 * t),
        V(-12.54, 0.974 + 0.119 * t, 2.957),
        30.4 + 11.681 * t,
        1.144,
      )
    const reach = kind === 'eject' ? progress(t, 0.25, 0.961) : 1
    const tight = kind === 'seal' ? progress(t, 0, 0.439) * (1 - progress(t, 0.78, 1)) : 0
    const box = kind === 'box' ? 1 : 0
    return lens(
      local(
        0.177 - 0.102 * reach - 0.111 * box,
        0.057 - 0.047 * reach + 0.032 * box,
        0.448 + 0.018 * reach - 0.012 * tight - 0.049 * box,
      ),
      local(-0.016 + 0.028 * reach - 0.004 * box, 0.008 - 0.009 * reach, 0.096 * reach),
      30.4 + 1.281 * reach - 1.665 * tight + 0.579 * box,
      1.525 - 0.552 * reach + 0.261 * box,
    )
  }
}
