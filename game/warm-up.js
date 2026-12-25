import { T, lerp } from './kit.js'
import { Rig, color } from './rig.js'
import { windbreaker, relaxSleeve } from './windbreaker.js'

const swatches = [
  [0xe7ccd8, 0xe5e0e3],
  [0x2c292e, 0x2e2b31],
  [0x969b95, 0x24252a],
  [0x2b2b2d, 0x232429],
  [0x229bc5, 0x29384b],
  [0xc6c6c2, 0x344664],
  [0x8d958e, 0x324869],
]
const smooth = T.MathUtils.smoothstep
const sq = (x) => x * x
// The front row wears fitted warm-up jackets. The back row wears
// wide training tees and split shorts over tights. Coordinates are
// in millimetres in the same bind pose as the crew's everyday clothes.
// Blend both lower garments into a shared waistband. They must stay
// inside the shirt around the whole circumference, including the front
// edges of the two shorts legs during a lateral bend.
export function waistband(x, y, z, broad, shorts = false) {
  if (y < 726) return [x, y, z]
  const k = smooth(y, 726, 871)
  const span = shorts ? 169 : 150
  const r = Math.hypot(x / (span * broad), (z - 11) / (shorts ? 106 : 94))
  const inset = lerp(1, 1 / Math.max(1, r), k)
  return [x * inset, y, 11 + (z - 11) * inset]
}
function shirt(m, look, tee, c) {
  const f = look.f,
    b = look.broad
  const w = tee ? 1.073 : f ? 0.99 : 1.018
  const size = f ? 0.938 : 1
  const body = [
    [867, 163, 110, 0, 13],
    [866, 171, 119, 0, 12],
    [870, 173, 120, 0, 12],
    [874, 172, 120, 0, 12],
    [880, 173, 121, 0, 12],
    [891, 172, 120, 0, 12],
    [906, 171, 118, 0, 12],
    [917, 172, 118, 0, 12],
    [933, 174, 121, 0, 13],
    [954, 175, 126, 0, 13],
    [973, 172, 123, 0, 13],
    [994, 166, 118, 0, 12],
    [1017, 164, 114, 0, 11],
    [1041, 166, 116, 0, 12],
    [1064, 164, 114, 0, 13],
    [1098, 162, 112, 0, 12],
    [1122, 162, 113, 0, 10],
    [1156, 164, 115, 0, 9],
    [1185, 167, 118, 0, 8],
    [1217, 171, 122, 0, 7],
    [1245, 174, 123, 0, 6],
    [1271, 177, 125, 0, 6],
    [1306, 182, 124, 0, 5],
    [1337, 185, 121, 0, 4],
    [1366, 187, 116, 0, 3],
    [1390, 191, 112, 0, 2],
    [1412, 197, 103, 0, 1],
    [1433, 198, 98],
    [1454, 195, 93],
    [1472, 185, 89],
    [1486, 161, 85],
    [1498, 125, 81],
    [1508, 93, 78],
    [1511, 86, 76],
    [1512, 81, 73],
    [1514, 78, 71],
    [1512, 72, 68],
    [1509, 68, 63],
    [1498, 57, 54],
  ]
  m.use('root', 'spine')
  for (const row of body) {
    row[5] = smooth(row[0], 897, 1116)
    row[3] = 0
    row[4] ??= 0
  }
  m.loft(body, c, {
    n: 48,
    power: 0.881,
    close: false,
    warp: (x, y, z, a, j) => {
      const upper = smooth(y, 1409, 1504),
        collar = smooth(y, 1471, 1513)
      const front = Math.max(0, Math.cos(a))
      const rear = Math.max(0, -Math.cos(a))
      const side = Math.abs(Math.sin(a))
      const hem = 1 - smooth(y, 917, 1035)
      const waist = Math.exp(-sq((y - 1129) / 133))
      const chest = Math.exp(-sq((y - 1293) / 90)) * front
      const yoke = upper * side
      const wave = (0.73 * Math.sin(7 * a + 0.0137 * y) + 0.34 * Math.sin(11 * a - 0.009 * y)) * (1 - upper)
      const wrinkle = Math.cos(a * 4.9 + 0.036 * y) + 0.46 * Math.sin(0.083 * y - 7.2 * a)
      const drape = (wave * (tee ? 6.3 : 2.8) + wrinkle * (waist * 2.3 + hem * 2.39)) * (1 - collar)
      const fit = tee ? 0.061 : f ? -0.063 : -0.014
      const h =
        y +
        (tee ? 27 : 31) * (1 - smooth(y, 933, 1101)) -
        8 * hem * Math.cos(3 * a - 0.159) -
        4 * hem * Math.sin(a) -
        front ** 1.61 * collar * (tee ? 41 : 29) -
        (f ? 23 : 16) * yoke * (1 - collar) -
        4 * rear * collar +
        (tee ? 5 : 3) * Math.sin(2 * a + 0.011 * y) * (1 - upper)
      return [
        x * lerp(b * w * (1 + waist * fit), size, collar) + Math.sin(a) * drape,
        h + (tee ? 10 : 5) * hem * Math.sin(2 * a + 0.032 * y),
        z * lerp((1 + waist * fit) * (tee ? 1.11 : f ? 0.994 : 1.014), size, collar) +
          Math.cos(a) * drape +
          chest * (f ? 10 : 4) +
          6 * collar,
      ]
    },
    shade: (col, a, j, y) => {
      const mid = Math.abs(Math.cos(a)),
        shade = 0.905 + 0.09 * mid
      const hem = j === 2 ? 1.017 : j <= 1 ? 0.72 : j === 3 ? 0.843 : 1
      const seam = j >= 33 ? [0.76, 0.96, 1.086, 0.96, 0.82, 0.7][j - 33] : 1
      const line = Math.sin(a * 7 + 0.03 * y) * 0.043 + 0.025 * Math.cos(12 * a - 0.037 * y)
      return color(
        col,
        hem *
          seam *
          (shade + line - 0.19 * smooth(y, 1230, 1330) * (1 - smooth(y, 1390, 1450)) * (1 - mid)),
      )
    },
  })
}
// Round the cap as part of the sleeve. Raising the humerus now reveals
// the underside of the same fabric rather than the open bottom of a shell.
function sleeve(m, a, s, tee, c, jacket, rolled) {
  const x = s * 197 * a.broad
  const w = a.f ? 0.885 : 1
  const rows = tee
    ? [
        [1197, 55, 56],
        [1195, 64, 65],
        [1196, 68, 69],
        [1200, 69, 69],
        [1204, 68, 69],
        [1209, 68, 69],
        [1213, 68, 69],
        [1216, 68, 69],
        [1229, 67, 68],
        [1258, 66, 68],
        [1291, 67, 68],
        [1330, 69, 73],
        [1367, 71, 76],
      ]
    : [
        [851, 31, 32],
        [849, 35, 36],
        [853, 36, 37],
        [857, 35, 36],
        [863, 35, 36],
        [876, 36, 37],
        [889, 37, 38],
        [895, 38, 39],
        [901, 37, 38],
        [908, 38, 39],
        [927, 38, 39],
        [946, 40, 40],
        [967, 41, 42],
        [989, 44, 45],
        [1014, 49, 50],
        [1041, 51, 52],
        [1064, 54, 55],
        [1086, 53, 54],
        [1099, 52, 54],
        [1110, 54, 56],
        [1117, 55, 56],
        [1124, 54, 56],
        [1137, 53, 55],
        [1152, 51, 55],
        [1170, 53, 57],
        [1202, 56, 61],
        [1248, 57, 61],
        [1285, 58, 62],
        [1320, 60, 64],
        [1353, 63, 67],
        [1375, 66, 70],
      ]
  const cap = tee ? 1.028 : 0.946
  rows.push(
    [1398, 69 * cap, 73 * cap],
    [1422, 68 * cap, 74 * cap],
    [1442, 65 * cap, 70 * cap],
    [1459, 58 * cap, 61 * cap],
    [1475, 44 * cap, 47 * cap],
    [1486, 28 * cap, 31 * cap],
    [1492, 10 * cap, 11 * cap],
    [1493, 1, 1],
  )
  if (rolled) {
    const h = s > 0 ? 1037 : 1017
    rows.splice(
      0,
      rows.findIndex(([y]) => y >= 1195),
      [h + 6, 45, 47],
      [h, 52, 57],
      [h - 2, 57, 60],
      [h + 4, 60, 61],
      [h + 13, 60, 63],
      [h + 25, 59, 62],
      [h + 32, 58, 62],
      [h + 34, 62, 64],
      [h + 39, 66, 68],
      [h + 54, 65, 70],
      [h + 66, 61, 62],
      [h + 72, 62, 64],
      [h + 83, 68, 69],
      [h + 109, 66, 70],
      [h + 138, 59, 65],
      [h + 149, 61, 68],
    )
  }
  if (jacket) {
    rows.splice(rows.findIndex(([y]) => y >= 1202))
    for (const row of rows) {
      const extra = smooth(row[0], 897, 935) * (1 - smooth(row[0], 965, 1185))
      row[1] += 10 * extra
      row[2] += 11 * extra
    }
    // Carry the raglan line from the neck to the outer arm. The high rings
    // are centred on the trapezius, not over the humerus.
    rows.push(
      [1202, 60, 65, 198],
      [1248, 64, 67, 197],
      [1285, 65, 72, 196],
      [1320, 68, 75, 195],
      [1353, 71, 78, 194],
      [1375, 73, 79, 191],
      [1398, 75, 83, 185],
      [1422, 78, 87, 176],
      [1442, 85, 89, 160],
      [1459, 87, 84, 144],
      [1475, 77, 79, 120],
      [1486, 64, 73, 99],
      [1492, 48, 69, 80],
      [1504, 28, 54, 69],
      [1511, 4, 19, 44],
    )
  }
  const pattern = rows.map(([y, r, d, axis]) => [
    y,
    w * r,
    w * d,
    axis === undefined ? x - smooth(y, 1391, 1477) * s * 6 : axis * s * a.broad,
    -2,
    1 - smooth(y, 1070, 1161),
  ])
  m.use('arm' + s, 'elbow' + s)
  m.loft(pattern, c, {
    n: 26,
    power: 0.972,
    close: false,
    warp: (X, Y, Z, t, j) => {
      const wave = Math.sin(5 * t - 0.013 * Y) * 1.31 + Math.cos(3 * t + 0.04 * Y) * 1.15
      const k = smooth(j, 2, 9) * (1 - smooth(Y, 1385, 1492))
      const fold = (wave + 0.89 * Math.sin(7 * t - 0.091 * Y) + 0.942 * Math.sin(0.139 * Y + 1.97 * t)) * k
      const cap = jacket ? 0 : smooth(Y, 1350, 1444) * (1 - smooth(Y, 1455, 1492))
      return [
        X + fold * Math.sin(t),
        Y + (tee ? 8 : 2.5) * s * Math.sin(t) * (1 - smooth(j, 2, 18)) - 7 * cap * s * Math.sin(t),
        Z + fold * Math.cos(t),
      ]
    },
    shade: (col, t, j, y) =>
      color(
        col,
        (j === 2 ? 1.016 : j < 2 ? 0.69 : j === 3 ? 0.886 : 0.974) +
          0.042 * Math.sin(t * 6 + 0.029 * y) -
          0.093 * Math.exp(-sq((y - 1119) / 25)) -
          0.141 * Math.max(-s * Math.sin(t), 0) * smooth(y, 1203, 1371),
      ),
  })
}
function shorts(m, a, s, c) {
  m.use('root', 'hip' + s)
  const rows = [
    [602, 96, 109],
    [599, 103, 114],
    [602, 105, 115],
    [605, 105, 115],
    [610, 105, 115],
    [613, 105, 115],
    [631, 104, 114],
    [668, 102, 112],
    [712, 101, 113],
    [763, 101, 114],
    [796, 101, 113],
    [820, 103, 113],
    [843, 104, 115],
    [873, 103, 118],
    [904, 101, 117],
    [942, 96, 110],
    [972, 94, 105],
  ]
  m.loft(
    rows.map(([y, w, d]) => [
      y,
      w * 0.877 * a.broad,
      d * 0.92,
      (93 - 3 * smooth(y, 705, 837)) * s * a.broad,
      15,
      1 - smooth(y, 765, 883),
    ]),
    c,
    {
      n: 32,
      power: 0.812,
      close: false,
      warp: (x, y, z, t) => {
        const high = smooth(y, 682, 911)
        const u =
          2.3 * Math.sin(7 * t + 0.006 * y) +
          2.4 * Math.cos(5 * t - 0.009 * y) +
          0.8 * Math.sin(0.016 * y + 4 * t)
        const outer = s * Math.sin(t)
        const side = smooth(outer, 0.71, 1)
        const cuff = 1 - smooth(y, 670, 820)
        x += Math.sin(t) * u - 5 * high * s
        const rise = 8 * side + 3 * Math.sin(2 * t + 0.021 * y)
        return waistband(
          x,
          y + rise * cuff - (a.id === 'yan' ? 62 : 53) * (1 - smooth(y, 652, 812)),
          z + u * Math.cos(t) + (1 - Math.abs(Math.sin(t))) * 3,
          a.broad,
          true,
        )
      },
      shade: (col, t, j) =>
        color(
          col,
          (j === 2 ? 1.187 : j < 2 ? 0.61 : j === 5 ? 0.81 : 1) +
            0.056 * Math.cos(7 * t + j * 0.29) -
            0.188 * smooth(-s * Math.sin(t), 0.63, 1),
        ),
    },
  )
}
export function trainingClothes(actor, slot) {
  const a = actor.look,
    m = new Rig()
  const [shirtColor, pants] = swatches[slot]
  const jacket = slot === 4 || slot === 5
  const tee = slot === 2 || slot === 3 || slot === 6
  m.b = actor.b
  shirt(m, a, tee, shirtColor)
  const body = m.n
  for (const s of [-1, 1]) {
    const start = m.n
    sleeve(m, a, s, tee, shirtColor, jacket, slot === 5)
    if (jacket) relaxSleeve(m, start, s, a.broad)
  }
  if (jacket) windbreaker(m, a, body, shirtColor, slot === 4)
  const arms = m.n
  if (tee && slot !== 6) for (const s of [-1, 1]) shorts(m, a, s, pants)
  return { m, body, arms, tee, pants }
}
