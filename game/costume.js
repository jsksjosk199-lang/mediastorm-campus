import { knitHood, easeJacket } from './edit-jacket.js'
import { soleShape } from './stride.js'
import { T, clamp, lerp } from './kit.js'
import { color, bytes } from './rig.js'
import { accessories } from './accessories.js'
import { jacket, belt, harness, pass, buckle } from './webbing.js'
import { cameraBody, transmitter, casing, fixture } from './gearbox.js'
import { hand } from './hands.js'
import cuts from './art/textiles.json'
import cuffs from './art/wrists.json'
const jeans = [0x343d48, 0x495669, 0x303133, 0x4b463d, 0x44484c, 0x383439, 0x384452, 0x303438, 0x454a52]
const footwear = [
  0xac875d, 0x393a41, 0x424956, 0x645949, 0x364f61, 0xacaaa4, 0xc5c2b7, 0x5b584f, 0x6a5243, 0x696460,
  0x3c4747, 0x535354,
]
const stripe = [0xf5d9b0, 0xebb35c, 0xd27a48, 0xf0b558, 0x84b1c6, 0xcf9798, 0xd26648, 0x44786f, 0xdf984a]
const black = 0x232429,
  canvas = 0xefece3

const outfits = {
  he: 0,
  lin: 2,
  miao: 2,
  yan: 3,
  qiu: 3,
  bo: 0,
  li: 3,
  gao: 0,
  su: 1,
  ran: 1,
  ke: 3,
  zhi: 0,
}
const kit = [2, 0, 3, 3, 1, 2]
const t01 = (v) => clamp(v, 0, 1)
function* wear(m, a, pattern) {
  const { broad, f, style } = a
  const [positions, indices] = cuts.mesh[pattern]
  const src = new Int16Array(bytes(positions))
  const index = new Uint16Array(bytes(indices))
  const start = m.n
  const bones = cuts.bones.map((n) => m.b[n].userData.index)
  const dye = [
    style === 7 ? 0xe9ddc8 : a.coat,
    a.editingJacket ? 0x455263 : jeans[style],
    style === 2 ? 0x8d8077 : 0x716e69,
    style === 1 ? 0x817c72 : 0xd5d0c4,
    a.skin,
  ]
  const surface = typeof pattern === 'number'
  const shoe = new T.Color(footwear[(a.s + style) % footwear.length])
  const sole = new T.Color((a.s + style) % 3 === 2 ? 0x46433f : 0xc5bbaa)
  const heel = new T.Color(stripe[style])
  for (let i = 0; i < src.length; i += 8) {
    if (i && i % (8 * 1024) === 0) yield 'fabric'
    let x = src[i] / 16,
      y = src[i + 1] / 16,
      z = src[i + 2] / 16
    const panel = src[i + 7] >> 8
    const j = m.n * 4
    const u = Math.abs(x)
    const weights = src[i + 6]
    const bone = src[i + 5]
    let shade = 1,
      tint = dye[panel]
    if (panel === 4) {
      x *= broad
      shade = 0.925 + 0.06 * Math.cos(0.019 * y)
    } else {
      const arm = clamp((u - 153) / 33, 0, 1)
      const shoulder = t01((y - 1242) / 167) * t01((u - 72) / 94)
      y -= shoulder * (f ? 30 : 21)
      y -= t01((y - 1350) / 135) * t01((u - 166) / 69) * 12
      if (pattern === 0 || pattern === 1 || pattern === 2) {
        const cuff = arm * t01((1121 - y) / 153) * (1 - t01((833 - y) / 40))
        const depth = pattern === 0 ? 1.34 : 1.13
        if (
          (cuff > 0 || (pattern === 2 && y < 1030)) &&
          ((bone & 15) === 4 || (bone & 15) === 10 || (bone & 15) === 5 || (bone & 15) === 11)
        ) {
          const centre = 197 * Math.sign(x)
          x = lerp(x, centre + (x - centre) * 1.23, cuff)
          z = lerp(z, z * depth, cuff)
          if (pattern === 2) {
            const gather = t01((1014 - y) / 101)
            x = lerp(x, centre + (x - centre) * 0.702, gather)
            z *= 1 - 0.244 * gather
          }
        }
      }
      const trunk = t01((186 - u) / 67) * t01((y - 910) / 79)
      const accent = f ? 0.927 : 1
      x *= broad * (1 + trunk * (accent - 1) * 0.5)
      if (a.editingJacket && pattern === 0) [x, z] = easeJacket(x, y, z, arm, broad)
      if (f && panel !== 3) {
        const curved = Math.exp(-Math.pow((y - 1282) / 117, 2))
        z *= 1 - trunk * 0.079 + 0.08 * curved * trunk * t01(z / 68)
        z -= trunk * 8
      }
      if (panel === 3) {
        if (y > 105) {
          x = lerp(x, Math.sign(x) * 96 * a.broad, 0.164)
          z *= 0.84
        }
        z *= f ? 0.938 : 1
        const rubber = t01((31 - y + (z > 135 ? (z - 135) * 0.108 : 0)) / 13)
        const trim = t01((z - 50) / 24) * t01((137 - z) / 35) * t01((y - 44) / 19)
        const counter = t01((-z - 44) / 22) * t01((y - 37) / 22)
        tint = shoe
          .clone()
          .lerp(sole, rubber)
          .lerp(heel, 0.53 * counter)
          .lerp(sole, 0.47 * trim)
        shade = 0.862 + 0.077 * t01(y / 48)
      }
    }
    m.vert(x, y, z, shade === 1 ? tint : color(tint, shade))
    const w0 = weights & 255,
      w1 = (weights >> 8) & 255,
      w2 = src[i + 7] & 255
    for (let k = 0; k < 4; k++) m.skin[j + k] = bones[(bone >> (k * 4)) & 15]
    m.weights[j] = w0 / 255
    m.weights[j + 1] = w1 / 255
    m.weights[j + 2] = w2 / 255
    m.weights[j + 3] = (255 - w0 - w1 - w2) / 255
    if (panel === 3 && y < 104) {
      m.skin[j] = m.b['ankle' + Math.sign(x)].userData.index
      m.weights[j] = 1
      m.weights[j + 1] = m.weights[j + 2] = m.weights[j + 3] = 0
    }
  }
  if (pattern === 4) soleShape(m, a, start)
  if (!surface && pattern.startsWith('sleeve')) {
    // The visible forearms and hands have common source vertices. Strip
    // the doubled faces, retaining vertex numbers for the baked shadows.
    const table = a.f ? cuffs.female : cuffs.male
    const inHand = new Uint8Array(m.n - start)
    for (const [, left, right] of table.pairs) inHand[left] = inHand[right] = 1
    m.cuffs = { start, table, joints: [] }
    for (let i = 0; i < index.length; i += 3) {
      const x = index[i],
        y = index[i + 1],
        z = index[i + 2]
      if (inHand[x] && inHand[y] && inHand[z]) continue
      m.i.push(start + x, start + y, start + z)
    }
  } else for (const j of index) m.i.push(start + j)
  if (surface) m.patches.push({ start, src, type: 7, box: cuts.regions[pattern], slot: pattern })
  else m.surfaces.push([start, m.n, 1])
}
function apron(m) {
  const duck = 0x345c53,
    stitch = 0x55726b,
    tie = 0x815037
  for (let s of [-1, 1]) {
    const band = belt(
      m,
      [
        [s * 68, 1500, 24],
        [s * 81, 1450, 83],
        [s * 87, 1410, 127],
        [s * 98, 1343, 175],
      ],
      24,
      tie,
      0xae7855,
      0.73,
      true,
    )
    buckle(m, band(0.79), 22, 0x9c8664)
    m.rod([s * 98, 1343, 174], [s * 98, 1343, 180], 5, 0xb59871, 10)
  }
  m.use('spine', 'root')
  m.loft(
    [
      [779, 207, 184, 0, 14, 0.968],
      [788, 209, 186, 0, 14, 0.938],
      [886, 214, 183, 0, 13, 0.91],
      [967, 205, 182, 0, 8, 0.61],
      [1048, 201, 182, 0, 7, 0.13],
      [1117, 198, 180, 0, 10],
      [1198, 178, 167, 0, 19],
      [1254, 163, 139, 0, 46],
      [1353, 134, 75, 0, 104],
      [1359, 134, 75, 0, 104],
    ],
    duck,
    {
      n: 36,
      power: 0.705,
      flute: 0.016,
      close: false,
      warp: (x, y, z, t) => [
        x,
        y + 3.3 * Math.cos(4 * t + 0.79) + 2 * Math.cos(11 * t),
        z + 4 * Math.sin(t * 11 + y * 0.017),
      ],
      shade: (c, t, j) =>
        color(
          j === 1 || j === 9 ? stitch : c,
          0.91 + 0.13 * Math.cos(t * 10 + j * 0.38) + 0.06 * Math.sin(t * 4.98 + j * 0.8),
        ),
    },
  )
  m.use('spine')
  m.loft(
    [
      [1068, 211, 190, 0, 11],
      [1072, 211, 190, 0, 11],
      [1091, 211, 191, 0, 11],
      [1094, 211, 190, 0, 11],
    ],
    0x2c504a,
    { n: 32, power: 0.761, close: false },
  )
  casing(m, 0, 976, 197, 192, 124, 9, 4, 0x35574e)
  m.box(0, 1034, 201, 189, 4, 4, stitch)
  m.box(0, 975, 201, 2, 116, 4, stitch)
  for (let s of [-1, 1]) {
    m.box(s * 90, 974, 201, 2.5, 114, 3, stitch)
    m.rod([s * 87, 1029, 199], [s * 87, 1029, 205], 3.8, 0xc69d6b, 8)
  }
  m.box(0, 1292, 188, 92, 41, 4, 0xeee6d7)
  for (let j = 0; j < 3; j++) m.box(-22 + j * 7, 1293, 191, 4, 17, 2, 0x395a51, 0, 0, -0.156)
  m.box(14, 1296, 191, 30, 4, 2, duck)
  m.box(10, 1288, 191, 21, 3, 2, tie)
}
function props(m, a) {
  const style = a.style,
    w = a.broad,
    accent = stripe[style]
  m.use('spine')
  if (style === 7) {
    apron(m)
  } else if (a.id === 'zhi') {
    const h = m.front(0, 1084, 79) + 23
    const strap = belt(
      m,
      [
        [-131, 1489, -5],
        [-149, 1430, 91],
        [-132, 1330, 128],
        [-130, 1198, 167],
        [-64, 1121, h],
      ],
      23,
      black,
      0x464954,
      0.93,
    )
    buckle(m, strap(0.612), 19, 0x807a65)
    fixture(m, [0, 1084, h], [0.062, 0, 0.141], () => {
      casing(m, 0, 0, 0, 173, 96, 30, 11, 0x30333b, 3)
      m.box(-43, 24, 15, 32, 11, 4, canvas)
      m.box(48, 1, 17, 6, 88, 5, 0xc8a985)
      m.box(0, -20, 16, 149, 2, 3, 0x4b4d55)
      m.box(-59, -27, 18, 5, 14, 4, 0xa2a197)
    })
  } else if (style === 2 || style === 4) {
    // Lift the camera clear of the coat, and solve both wrists from the same offset.
    const shell = Math.max(...[1068, 1102, 1125, 1152, 1171].map((y) => m.front(0, y, 104)))
    a.mount = Math.max(0, shell - (style === 2 ? 121 : 137)) * 0.001
    const loop = m.n
    harness(m, a)
    const gear = m.n
    fixture(m, [0, 0, a.mount * 1000], [0, 0, 0], () => (style === 2 ? cameraBody(m) : transmitter(m)))
    a.equipment = { loop, gear, end: m.n }
  } else if (a.en !== 'LIGHTING') pass(m, accent, a)
  if (style === 6 || style === 0) {
    m.loft(
      [
        [906, 106, 33, 71 * w, -155],
        [925, 126, 56, 71 * w, -155],
        [1165, 126, 56, 71 * w, -155],
        [1198, 114, 43, 71 * w, -155],
      ],
      0x373a3c,
      { n: 16, power: 0.42 },
    )
    m.box(75 * w, 1031, -202, 235, 82, 23, 0x454648)
    m.box(9 * w, 1028, -217, 49, 16, 3, accent)
    const strap = belt(
      m,
      [
        [-124 * w, 1471, -17],
        [-132 * w, 1446, 61],
        [-139 * w, 1395, 91],
        [-141 * w, 1280, 102],
        [-144 * w, 1131, 126],
        [-168 * w, 1012, 121],
        [-191 * w, 984, 69],
      ],
      32,
      black,
      0x494741,
      1,
    )
    buckle(m, strap(0.643), 31, 0x6a655e)
    m.line(
      [
        [-124 * w, 1465, 4, 16],
        [-124 * w, 1450, -66, 16],
        [-119 * w, 1400, -126, 16],
        [-101 * w, 1261, -143, 16],
        [-42 * w, 1095, -164, 15],
      ],
      black,
      16,
      6,
      0.31,
    )
    m.line(
      [
        [-188 * w, 986, 114, 14],
        [-204 * w, 987, 26, 14],
        [-187 * w, 975, -70, 16],
        [-139 * w, 959, -151, 15],
        [-32 * w, 952, -154, 15],
      ],
      black,
      18,
      6,
      0.31,
    )
  }
  if ([3, 8].includes(style)) {
    const h = m.front(-142 * w, 1001, 42)
    fixture(m, [-142 * w, 989, h + 18], [0, -0.216, -0.08], () => {
      casing(m, 0, 0, 0, 74, 125, 43, 9, black, 4)
      casing(m, 0, 19, 20, 62, 50, 9, 4, 0x54565b, 2)
      m.box(0, 22, 25, 48, 27, 2, 0x9fae92)
      m.box(0, 23, 27, 34, 2, 1, 0x394035)
      m.box(-10, 15, 27, 14, 2, 1, 0x394035)
      for (let j = 0; j < 5; j++) m.box(0, -18 - j * 6, 22, 47, 3, 2, 0x0e1012)
      m.rod([-18, 58, 0], [-25, 127, 5], 4, black)
      m.rod([16, 57, 0], [16, 73, 0], 8, black, 10)
    })
  }
}

// A fitted jersey under open collars. The upper ring rolls inward to
// meet the base of the neck. The wider lower rows sit inside the shirt.
function collar(m, a, cut) {
  const tee = cut === 3
  const dye = tee ? a.coat : cut === 2 ? 0x303033 : 0x37383a
  const size = a.f ? 0.926 : 1
  const rows = tee
    ? [
        [1440, 87, 73],
        [1479, 84, 69],
        [1492, 81, 67],
        [1493.5, 81, 66],
        [1496, 79, 65],
        [1498, 75, 63],
        [1500, 72, 60],
        [1501, 70, 59],
        [1502, 68, 58],
        [1502, 64, 56],
        [1497, 50, 46],
      ]
    : [
        [1358, 102, 89],
        [1455, 95, 82],
        [1464, 87, 74],
        [1466, 86, 73],
        [1470, 82, 68],
        [1471, 79, 66],
        [1472, 74, 62],
        [1472, 69, 60],
        [1469, 58, 50],
        [1462, 48, 43],
      ]
  m.loft(rows, dye, {
    n: 64,
    close: false,
    warp: (x, y, z, t) => {
      const front = Math.max(0, Math.cos(t))
      const nape = Math.max(0, -Math.cos(t))
      return [
        x * size,
        y -
          (tee ? 38 : cut === 1 ? 42 : 28) * front ** 1.64 -
          (tee ? 4 : 14) * nape -
          1.34 * Math.cos(t * 3),
        z * size + 5 + 5 * nape - (cut === 1 ? 6 : 0) * front,
      ]
    },
    shade: (col, t, j) =>
      color(
        col,
        (j === 2 ? 0.61 : j === 3 ? 1.039 : j === rows.length - 1 ? 0.519 : 0.839) +
          0.053 * Math.cos(t * 2.784),
      ),
  })
}

// Match garment bind positions and roles. Movement is applied above these
// neutral transforms so swaps, riding the slide and seated work all share it.
export function* costume(m, a) {
  m.bone('root', null, 0, 916, 0)
  m.bone('spine', 'root', 0, 1033, 0)
  m.bone('head', 'spine', 0, 1584, -4)
  for (const s of [-1, 1]) {
    const x = s * 96 * a.broad,
      y = s * 197 * a.broad
    m.bone('hip' + s, 'root', x, 916, 0)
    m.bone('knee' + s, 'hip' + s, x, 505, 9)
    m.bone('ankle' + s, 'knee' + s, x, 93, -7)
    m.bone('arm' + s, 'spine', y, 1425, -2)
    m.bone('elbow' + s, 'arm' + s, y, 1116, -3)
    m.bone('hand' + s, 'elbow' + s, y, 863, 1)
  }
  const cut = a.editingJacket ? 0 : (outfits[a.id] ?? kit[a.style] ?? 0)
  const sex = a.f ? 'f' : 'm'
  yield* wear(m, a, cut)
  yield 'coat'
  jacket(m)
  yield* wear(m, a, 4)
  yield 'soles'
  m.use('spine')
  const neck = m.n
  collar(m, a, cut)
  const collarEnd = m.n
  if (a.editingJacket) knitHood(m, a)
  if (cut === 3) yield* wear(m, a, 'sleeve' + sex)
  const hands = m.n
  let watch = Infinity
  for (const s of [-1, 1]) {
    const x = s * 197 * a.broad
    hand(m, a, s, x, 865, 0)
    yield 'hand'
    if (s === 1 && cut === 3) {
      watch = m.n
      m.use('elbow' + s)
      const start = m.n
      const band = a.f ? 26 : 29
      const rim = a.f ? 28 : 30
      const y = 907
      m.loft(
        [
          [y - 11, band - 1, rim - 1, x - 1, 1],
          [y - 10, band, rim, x - 1, 1],
          [y + 10, band + 1, rim + 1, x - 1, 1],
          [y + 11, band, rim, x - 1, 1],
        ],
        0x1b2027,
        { n: 24, power: 0.89 },
      )
      const bezel = x + band + 7
      m.rod([bezel - 10, y, 1], [bezel, y, 1], 20.7, 0x686760, 32)
      m.rod([bezel, y, 1], [bezel + 0.9, y, 1], 18.8, 0x171e24, 32)
      m.rod([bezel - 5, y, 20], [bezel - 5, y, 24], 2.81, 0x90918c, 9)
      for (let j = 0; j < 12; j++) {
        const phi = (j * Math.PI) / 6
        m.box(
          bezel + 1.2,
          y + Math.cos(phi) * 16,
          1 + Math.sin(phi) * 16,
          0.55,
          j % 3 ? 2.45 : 3.97,
          1.07,
          0xf9ebcf,
          phi,
        )
      }
      for (let k = 0; k < 2; k++) {
        const phi = k ? 0.921 : -1.155,
          length = k ? 10 : 14
        m.rod(
          [bezel + 1.43, y, 1],
          [bezel + 1.43, y + Math.cos(phi) * length, 1 + Math.sin(phi) * length],
          0.927,
          0xfaf6de,
          6,
        )
      }
      m.rod([bezel + 1.9, y, 1], [bezel + 1.9, y - 12, -5], 0.495, 0xda7243, 5)
      m.surfaces.push([start, m.n, 5])
    }
  }
  const start = m.n
  if (!a.editingJacket) {
    props(m, a)
    accessories(m, a)
    a.uniform = { cut, neck, hands, watch, collar: collarEnd, from: start, to: m.n }
  }
  m.surfaces.push([start, m.n, 5])
}
