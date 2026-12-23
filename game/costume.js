import { clamp } from './kit.js'
import { color } from './rig.js'
import { accessories } from './accessories.js'
import { hand } from './portrait.js'

const jeans = [0x343d48, 0x495669, 0x303133, 0x4b463d, 0x44484c, 0x383439, 0x384452, 0x303438, 0x454a52]
const stripe = [0xf5d9b0, 0xebb35c, 0xd27a48, 0xf0b558, 0x84b1c6, 0xcf9798, 0xd26648, 0x44786f, 0xdf984a]
const black = 0x232429,
  zipper = 0x777978,
  canvas = 0xefece3,
  sole = 0xe6e1d6
function shadow(c, a, j, y) {
  return color(c, 1 + Math.sin(6 * a + y * 0.012) * 0.042 + Math.cos(8 * a - y * 0.035) * 0.057)
}
function sneakers(m, a, s, x) {
  const { f, style } = a
  const k = f ? 0.94 : 1,
    accent = stripe[style]
  const upper = style === 2 || style === 4 ? 0x363c42 : 0xeeeae5
  const opt = { n: 16, power: 0.704 }
  m.use('ankle' + s)
  m.loft(
    [
      [3, 55 * k, 131 * k, x, 41],
      [10, 60 * k, 137 * k, x, 41],
      [27, 61 * k, 138 * k, x, 43],
      [32, 58 * k, 135 * k, x, 42],
    ],
    sole,
    opt,
  )
  m.loft(
    [
      [6, 59 * k, 135 * k, x, 41],
      [10, 59.4 * k, 137.4 * k, x, 41],
    ],
    0x6a6257,
    { ...opt, close: false },
  )
  m.loft(
    [
      [26, 59 * k, 135 * k, x, 42],
      [43, 59 * k, 133 * k, x, 42],
      [56, 56 * k, 126 * k, x, 40],
      [67, 53 * k, 102 * k, x, 21],
      [91, 51 * k, 85 * k, x, 2],
      [111, 54 * k, 71 * k, x, -10],
      [113, 43 * k, 61 * k, x, -10],
    ],
    upper,
    opt,
  )
  for (let t = 0; t < 4; t++) {
    m.rod([x - 26, 70 + t * 8, 113 - t * 14], [x + 26, 70 + t * 8, 113 - t * 14], 2.35, canvas, 6)
  }
  m.box(x + 56 * k * s, 48, 11, 4, 13, 67, accent, -0.4)
  m.box(x, 71, -81 * k, 34, 36, 7, accent)
  m.loft(
    [
      [86, 44, 53, x, -5],
      [170, 43, 54, x, -2],
    ],
    canvas,
    { n: 12 },
  )
}
function leg(m, a, s) {
  const { style, broad } = a
  const x = s * 96 * broad,
    c = jeans[style],
    tint = color(c, 1.07)
  m.bone('hip' + s, 'root', x, 916, 0)
  m.bone('knee' + s, 'hip' + s, x, 505, 9)
  m.bone('ankle' + s, 'knee' + s, x, 93, -7)
  m.use('hip' + s, 'knee' + s)
  const room = style === 0 || style === 5 || style === 6 ? 1.06 : 1
  m.loft(
    [
      [93, 59, 66, x, -2, 1, color(c, 0.82)],
      [112, 67, 68, x, -1, 1, c],
      [130, 69, 72, x, 0, 1, tint],
      [159, 62, 67, x, -4, 1],
      [195, 67, 72, x, -4, 1],
      [336, 76, 84, x, -4, 1],
      [410, 72, 82, x, -1, 1],
      [446, 69, 79, x, 3, 1],
      [470, 74, 82, x, 8, 0.884, tint],
      [493, 72, 82, x, 9, 0.643],
      [509, 75, 85, x, 8, 0.36],
      [530, 75, 90, x, 6, 0.08],
      [564, 75, 87, x, 7, 0],
      [651, 82, 95, x, 6, 0],
      [762, 92, 118, x, 4],
      [829, 97, 123, x * 0.92, -6],
      [861, 95, 119, x * 0.86, -6],
      [913, 75, 91, x * 0.76, -3],
    ].map(([y, w, d, x, z, k, c]) => [y, w * room * broad, d * room, x, z, k, c]),
    c,
    { n: 16, flute: 0.018, power: 0.88, shade: shadow },
  )
  m.use('hip' + s)
  if ([2, 3, 4, 8].includes(style)) {
    m.box(x + s * 88, 714, -9, 21, 119, 124, tint)
    m.box(x + s * 101, 761, -9, 9, 34, 134, color(tint, 0.82), -0.027)
    m.box(x + s * 108, 761, 10, 3, 15, 31, stripe[style])
  }
  m.use('knee' + s)
  m.rod([x + s * 62, 150, 7], [x + s * 76, 393, 3], 2.2, color(c, 1.29))
  sneakers(m, a, s, x)
}
function arm(m, a, s) {
  const { skin, style, f, broad } = a
  const tee = [3, 7].includes(style)
  const c = style === 7 ? 0xe0d3bd : a.coat
  const x = s * 197 * broad,
    w = f ? 0.882 : 0.949
  m.bone('arm' + s, 'spine', x, 1425, -2)
  m.bone('elbow' + s, 'arm' + s, x, 1116, -3)
  m.bone('hand' + s, 'elbow' + s, x, 863, 1)
  m.use('arm' + s, 'elbow' + s)
  const rows = [
    [849, 36, 39, x, 0, 1, color(skin, 0.84)],
    [889, 39, 43, x, 0, 1],
    [977, 51, 55, x, 1, 1],
    [1045, 55, 62, x, 1, 1],
    [1101, 51, 52, x, -3, 0.74],
    [1132, 54, 58, x, -4, 0.23],
    [1199, 60, 69, x, 0],
    [1320, 69, 78, x, 0],
    [1407, 71, 82, x, 0],
    [1462, 59, 59, x * 0.96, -3],
  ]
  const sizes = (rows) => rows.map(([y, dx, dz, ...p]) => [y, dx * w, dz * w, ...p])
  if (tee) m.loft(sizes(rows.slice(0, 8)), skin, { n: 13 })
  let cuff = color(c, 0.734),
    tint = color(c, 1.079)
  const sleeves = tee
    ? [
        [1196, 82, 88, x, 2, 0, cuff],
        [1207, 82, 90, x, 2],
        [1231, 79, 88, x, 1],
      ]
    : [
        [873, 47, 47, x, 0, 1, cuff],
        [909, 48, 50, x, 0, 1, cuff],
        [918, 57, 64, x, 0, 1],
        [936, 59, 66, x, 2, 1],
        [959, 58, 62, x, 1, 1],
        [994, 64, 69, x, -2, 1],
        [1055, 67, 72, x, 0, 1],
        [1098, 70, 74, x, -3, 0.827, tint],
        [1111, 69, 76, x, -1, 0.56],
        [1131, 71, 79, x, -4, 0.33],
        [1158, 73, 82, x, -2, 0.06],
        [1201, 70, 82, x, 0],
      ]
  sleeves.push(
    [1280, 71, 80, x, 0],
    [1348, 72, 83, x, 0],
    [1398, 72, 84, x * 0.995, 0],
    [1424, 64, 75, x * 0.941, 0],
    [1449, 52, 61, x * 0.84, -4],
    [1467, 26, 39, x * 0.707, -4],
  )
  m.loft(sizes(sleeves), c, { n: 14, flute: 0.022, shade: shadow })
  m.use('arm' + s)
  if (s === 1 && style !== 7) {
    m.box(x + s * 72 * w, 1320, 0, 5, 46, 73, color(c, 0.63))
    m.box(x + s * 76 * w, 1328, 4, 3, 8, 42, stripe[style])
    m.box(x + s * 76 * w, 1313, 15, 3, 5, 20, canvas)
  }
  m.use('elbow' + s)
  if (s === 1 && [0, 2, 3, 4, 6].includes(style)) {
    m.loft(
      [
        [862, 45, 46, x, 0],
        [890, 45, 46, x, 0],
      ],
      black,
      { n: 12 },
    )
    m.box(x + 43, 876, 0, 12, 37, 36, 0x1a1d20)
    m.box(x + 50, 879, 0, 1, 17, 23, 0x747b7c)
  }
  hand(m, a, s, x, 865, 0)
}
function clothes(m, a) {
  const { style, skin, broad } = a,
    c = a.coat
  const tee = [3, 7].includes(style)
  const down = [0, 2, 4, 6, 8].includes(style)
  const shirt =
    a.id === 'he' ? 0xad6c43 : a.id === 'ran' ? 0xd2bcb0 : style === 7 ? 0xe0d3bd : down ? 0xd8d5ca : c
  const dark = color(c, 0.745),
    light = color(c, 1.175),
    accent = stripe[style]
  const w = broad
  m.use('root')
  m.loft(
    [
      [796, 113 * w, 95, 0, -4],
      [821, 151 * w, 113, 0, -7],
      [858, 168 * w, 126, 0, -6],
      [905, 164 * w, 122, 0, -4],
      [957, 146 * w, 105, 0, -4],
    ],
    jeans[style],
    { n: 20, flute: 0.008 },
  )
  m.use('spine', 'head')
  const neck = a.f ? 0.827 : 0.92
  m.loft(
    [
      [1442, 72, 67, 0, -6],
      [1471, 70, 61, 0, -4, 0, color(skin, 0.79)],
      [1499, 65, 57, 0, -2, 0.023, color(skin, 0.69)],
      [1512, 59, 57, 0, -1, 0.048, color(skin, 0.76)],
      [1529, 54, 56, 0, 1, 0.159, color(skin, 0.654)],
      [1558, 55, 59, 0, 1, 0.358, color(skin, 0.56)],
      [1594, 56, 59, 0, 3, 0.61, color(skin, 0.633)],
      [1634, 62, 61, 0, -12, 0.95, color(skin, 0.67)],
    ].map(([y, w, d, ...t]) => [y, w * neck, d * neck, ...t]),
    skin,
    {
      n: 21,
      shade: (c, angle) => color(c, 0.942 + 0.071 * Math.cos(4 * angle) - 0.068 * Math.cos(6 * angle)),
    },
  )
  const body = [
    [882, 201, 144, 0, -4, 1, dark],
    [903, 205, 147, 0, -4, 1, dark],
    [925, 207, 146, 0, -2, 1],
    [957, 212, 146, 0, -3, 0.9],
    [990, 208, 142, 0, -4, 0.77],
    [1022, 201, 142, 0, -1, 0.59],
    [1100, 193, 133, 0, 3, 0.18],
    [1195, 195, 137, 0, 4],
    [1315, 205, 141, 0, 6],
    [1410, 210, 124, 0, 0],
    [1439, 191, 107, 0, -4],
    [1472, 141, 86, 0, -6],
    [1491, 98, 71, 0, -3],
    [1499, 68, 66, 0, 0],
  ].map(([y, x, z, ...t]) => [y, x * w, z, ...t])
  m.use('spine', 'root')
  m.loft(body, c, { n: 28, flute: 0.015, power: 0.866, shade: shadow })
  m.use('spine')
  // The ribbed neckband curves down over the chest and folds into the shirt.
  m.loft(
    [
      [1485, 80, 63, 0, -6],
      [1493, 79, 66],
      [1503, 74, 69],
      [1509, 72, 67],
      [1510, 70, 66],
      [1503, 68, 59],
      [1500, 54 * neck, 52 * neck],
    ],
    shirt,
    {
      n: 30,
      close: false,
      warp: (x, y, z) => [x, y - Math.max(0, z - 12) * 0.082, z + Math.max(0, z - 20) * 0.062],
      shade: (c, u, j) =>
        color(c, [0.71, 0.86, 0.937, 0.98, 0.79, 0.652, 0.481][j] * (0.967 + 0.041 * Math.cos(10 * u))),
    },
  )
  if (tee) {
    m.box(83 * w, 1360, 132, 58, 15, 4, accent, 0, 0.29)
    m.box(69 * w, 1344, 138, 29, 6, 4, 0xe0e0d7, 0, 0.29)
  } else if (down) {
    const zipperWidth = style === 0 ? 49 : style === 6 ? 35 : 9
    // Split placket, contrasting undershirt and stitched pocket panels.
    m.use('spine', 'root')
    const size = body.length
    const steps = 5
    for (let j = 0; j < size; j++) {
      const [y, rx, rz, , z, k = 0] = body[j],
        q = clamp((y - 1249) / 250, 0, 1)
      const open = (zipperWidth + q * (style === 6 ? 34 : 26)) * (j === size - 1 ? 0.699 : 1)
      const p = m.n
      for (let i = -steps; i <= steps; i++) {
        const t = i / steps
        const dx = t * (open + 10)
        const depth =
          z + rz * Math.sqrt(1 - Math.pow(Math.min(0.99, Math.abs(dx / rx)), 2.49)) + (y > 1450 ? 8 : 0)
        const weave = 1 - 0.082 * Math.pow(Math.abs(t), 2) - 0.161 * q + 0.03 * Math.sin(8 * t + 1.49 * q)
        m.vert(
          dx,
          y - (j === size - 1 ? 2.2 * (1 - t * t) : 0),
          depth + (Math.abs(i) === steps ? 11 : 6),
          Math.abs(i) === steps ? light : Math.abs(i) === steps - 1 ? dark : color(shirt, weave),
          k,
        )
        if (i > -steps && j) {
          const h = p + i + steps,
            b = h - (2 * steps + 1)
          m.i.push(b - 1, b, h - 1, h - 1, b, h)
        }
      }
    }
    m.use('spine')
    for (let s of [-1, 1]) {
      if (style === 0 || style === 6) {
        const f = style === 6 ? 1 : 1.133
        m.line(
          [
            [s * 106, 1434, 97, 2],
            [s * 99, 1458, 87, 4.4],
            [s * 82 * f, 1483, 63, 5.2],
            [s * 72 * f, 1499, 21, 5.8],
            [s * 73, 1498, -11, 3.9],
          ],
          light,
          12,
          6,
        )
        m.rod([s * 42, 1321, 149], [s * 59 * f, 1410, 122], 1.42, zipper)
      }
      m.line(
        [
          [s * 78, 1410, 122, 9],
          [s * 97, 1452, 74, 16],
          [s * 92, 1482, -6, 18],
          [s * 56, 1502, -61, 19],
          [0, 1501, -84, 21],
        ],
        dark,
        10,
        7,
      )
      m.box(s * 109 * w, 1302, 131, 94 * w, 89, 8, color(c, 0.96), -0.005, s * 0.3)
      m.box(s * 110 * w, 1340, 132, 95 * w, 23, 11, light, 0, s * 0.32)
      m.box(s * 106 * w, 1341, 139, 31, 8, 5, s === 1 ? accent : dark, 0, s * 0.31)
      m.rod([s * 91 * w, 1056, 128], [s * 163 * w, 1161, 88], 5.5, dark)
    }
  } else {
    m.ball(0, 1412, -106, 365 * w, 224, 174, dark, -0.2, 0, 0, 16)
    for (let s of [-1, 1]) {
      m.line(
        [
          [s * 29, 1484, 91, 21],
          [s * 95, 1491, 29, 40],
          [s * 109, 1492, -66, 40],
          [s * 87, 1497, -115, 36],
          [0, 1492, -125, 44],
        ],
        light,
        14,
        8,
      )
      m.rod([s * 37, 1489, 104], [s * 55, 1301, 157], 3, 0xb9b7ac)
      m.rod([s * 55, 1301, 157], [s * 55, 1279, 157], 4, black)
    }
    m.loft(
      [
        [975, 94 * w, 6, 0, 144],
        [991, 114 * w, 7, 0, 143],
        [1034, 99 * w, 8, 0, 144],
        [1109, 67 * w, 7, 0, 143],
      ],
      color(c, 1.084),
      { n: 10, power: 0.34 },
    )
    m.box(92 * w, 1369, 131, 55, 11, 5, canvas, 0, 0.3)
  }
  m.use('spine')
  if (style === 7) {
    for (let s of [-1, 1]) m.rod([s * 64, 1487, 67], [s * 91, 1337, 152], 13, 0x305047)
    m.loft(
      [
        [814, 218, 154, 0, -2],
        [1001, 214, 155, 0, 0],
        [1119, 211, 148, 0, 0],
        [1251, 212, 149, 0, 0],
        [1364, 168, 165, 0, -3],
      ],
      0x335c55,
      { n: 24, power: 0.75, flute: 0.012 },
    )
    m.box(37, 1307, 163, 81, 29, 5, 0xeee6d7)
    m.box(0, 1053, 158, 188, 123, 9, 0x2c544f)
  } else if (a.id === 'zhi') {
    m.box(0, 1084, 169, 157, 104, 12, 0x272935, 0.08)
    m.line(
      [
        [-79, 1098, 171, 8],
        [-176, 1319, 126, 10],
        [-161, 1442, 81, 12],
        [-122, 1488, -8, 9],
      ],
      black,
      14,
      6,
      0.57,
    )
    m.box(-47, 1119, 180, 36, 12, 4, canvas)
    m.box(54, 1084, 178, 9, 99, 5, 0xc8a985)
  } else if (style === 2 || style === 4) {
    for (let s of [-1, 1]) {
      m.line(
        [
          [s * 77, 1490, 48, 9],
          [s * 128, 1401, 135, 12],
          [s * 95, 1221, 164, 12],
          [s * 81, 1112, 183, 9],
        ],
        black,
        12,
        6,
        0.42,
      )
    }
    if (style === 2) {
      m.box(0, 1115, 193, 164, 93, 77, black)
      m.box(0, 1169, 189, 69, 29, 68, 0x2d3235)
      for (const [z0, z1, r, col] of [
        [224, 237, 44, zipper],
        [231, 310, 41, black],
        [287, 299, 43, 0x913e29],
        [310, 345, 49, 0x2c3032],
        [345, 347, 39, 0x1b2027],
        [347, 348, 29, 0x293b46],
      ])
        m.rod([0, 1114, z0], [0, 1114, z1], r, col, 16)
      for (const [z, d, r, col] of [
        [236, 2, 45, 0xba572a],
        [246, 13, 43, 0x17181b],
        [259, 1.8, 44, 0xeaa649],
        [271, 12, 44, 0x15181b],
        [295, 3, 44, 0x792e21],
        [310, 4, 44, 0x4c4f4f],
        [342, 4, 50, 0x15181a],
        [347.5, 1.1, 35, 0x485057],
        [348, 1, 31.5, 0x131820],
        [349, 1, 24, 0x263b41],
        [350, 1, 17, 0x092433],
        [351, 1, 11, 0x171c25],
      ]) {
        m.rod([0, 1114, z], [0, 1114, z + d], r, col, 24)
      }
      for (let k = -2; k <= 2; k++) m.rod([8 + k * 3, 1121, 352], [8 + k * 3, 1124, 352], 1.34, 0x47637d, 6)
      m.box(-72, 1129, 226, 37, 71, 45, 0x292c2f)
      m.box(0, 1175, 224, 41, 7, 3, 0xd4d5cb)
      m.box(54, 1134, 232, 16, 5, 3, 0xf6a05d)
      m.box(52, 1123, 233, 10, 4, 3, 0xc2c3bb)
      m.rod([59, 1161, 191], [59, 1170, 191], 14, 0x2b2f30, 12)
      m.rod([-72, 1137, 245], [-72, 1137, 251], 6, 0xd65f35, 10)
      m.rod([-67, 1160, 222], [-67, 1171, 222], 11, zipper, 10)
    } else {
      m.box(0, 1113, 207, 205, 116, 57, 0x9ca3a4, 0.21)
      m.box(0, 1117, 243, 109, 83, 9, black, 0.21)
      for (let s of [-1, 1]) {
        m.rod([s * 79, 1123, 233], [s * 79, 1128, 261], 8, black)
        m.rod([s * 79, 1153, 221], [s * 87, 1248, 184], 6, 0x45484b)
      }
    }
  } else {
    for (let s of [-1, 1])
      m.line(
        [
          [s * 71, 1488, 81, 6],
          [s * 67, 1407, 134, 6],
          [s * 26, 1268, 161, 6],
          [0, 1217, 156, 6],
        ],
        0x25272c,
        10,
        5,
        0.55,
      )
    m.box(0, 1208, 162, 16, 23, 9, zipper)
    m.box(0, 1159, 160, 68, 87, 7, 0xf0ece5)
    m.box(0, 1189, 165, 68, 21, 4, accent)
    m.box(-14, 1152, 165, 18, 22, 4, 0x64717a)
    for (let j = 0; j < 3; j++) m.box(12, 1161 - j * 9, 165, 21 - j * 3, 3, 5, 0x394349)
  }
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
    m.line(
      [
        [-119 * w, 1122, -94, 16],
        [-136 * w, 1390, -125, 16],
        [-136 * w, 1497, -19, 18],
        [-161 * w, 1434, 87, 17],
        [-164 * w, 1247, 119, 18],
        [-88 * w, 966, 135, 16],
      ],
      black,
      22,
      7,
      0.665,
    )
  }
  if ([3, 8].includes(style)) {
    m.box(-151 * w, 986, 119, 84, 147, 44, black)
    m.box(-151 * w, 1017, 146, 56, 43, 12, 0xaab899)
    m.rod([-176 * w, 1061, 134], [-171 * w, 1141, 133], 5, black)
  }
}
export function costume(m, a) {
  m.bone('root', null, 0, 916, 0)
  m.bone('spine', 'root', 0, 1033, 0)
  m.bone('head', 'spine', 0, 1584, -4)
  clothes(m, a)
  accessories(m, a)
  for (const s of [-1, 1]) {
    leg(m, a, s)
    arm(m, a, s)
  }
}
