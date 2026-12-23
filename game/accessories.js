const graphite = 0x282b2c,
  slate = 0x343a40,
  rubber = 0x191c22,
  pale = 0xe5dfcf,
  cord = 0xad573c,
  alloy = 0x9ea3aa
// Small props use the same rig and draw call as their owner.
function radio(m, s) {
  const x = 128 * s
  m.box(x, 1327, 144, 59, 96, 41, rubber, 0.068, 0.2 * s)
  m.box(x, 1325, 165, 48, 77, 11, slate, 0.068, 0.2 * s)
  for (let j = 0; j < 5; j++) m.box(x, 1316 - 6 * j, 171, 36, 3, 3, graphite, 0, 0.2 * s)
  m.box(x, 1344, 170, 30, 16, 4, 0x778678)
  m.box(x - 11, 1344, 174, 3, 9, 2, rubber)
  m.rod([x + 13, 1369, 143], [x + 19, 1451, 122], 4, rubber, 8)
  m.rod([x - 15, 1372, 147], [x - 15, 1385, 147], 9, graphite, 10)
  m.box(x + 22, 1327, 168, 6, 9, 3, cord)
}
function mixer(m) {
  const base = 995
  for (let s of [-1, 1]) {
    m.line(
      [
        [s * 129, 1482, 26, 13],
        [s * 158, 1395, 110, 16],
        [s * 169, 1186, 118, 17],
        [s * 164, 1037, 179, 16],
      ],
      graphite,
      12,
      6,
      0.32,
    )
  }
  m.loft(
    [
      [base - 83, 153, 69, 0, 201],
      [base - 73, 169, 78, 0, 202],
      [base + 46, 171, 75, 0, 204],
      [base + 58, 166, 73, 0, 203],
    ],
    0x394247,
    { n: 20, power: 0.354 },
  )
  m.box(0, base + 59, 206, 285, 12, 109, rubber)
  m.box(0, base + 67, 206, 109, 4, 81, 0x7b9896)
  for (let k = -2; k <= 2; k++) m.box(0, base + 70, 206 + k * 12, 69 - 5 * k, 2, 7, 0x406456)
  for (let s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = s * (80 + 24 * j)
      m.rod([x, base + 66, 183], [x, base + 83, 183], 9.6, graphite, 9)
      m.rod([x, base + 64, 222], [x, base + 88, 222], 7.6, j === 1 ? cord : alloy, 9)
    }
    m.box(s * 125, base - 24, 279, 38, 73, 16, slate)
    m.box(s * 125, base - 4, 292, 34, 14, 12, graphite)
  }
  m.box(0, base - 17, 289, 161, 82, 18, 0x424a4b)
  m.box(0, base - 2, 301, 159, 9, 7, graphite)
  m.box(-41, base - 6, 308, 12, 33, 6, 0xc5714d)
  m.line(
    [
      [116, 1047, 168, 4],
      [146, 1133, 140, 5],
      [155, 1371, 114, 4],
      [127, 1474, 74, 4],
      [112, 1512, 2, 3],
      [98, 1591, -3, 3],
    ],
    rubber,
    32,
    5,
  )
}
function slateBag(m) {
  m.box(73, 1141, -206, 205, 156, 11, pale)
  for (let i = 0; i < 2; i++) {
    m.box(73, 1228 + 22 * i, -212, 211, 21, 22, rubber)
    for (let j = 0; j < 4; j++)
      m.box(-5 + 52 * j, 1228 + 22 * i, -225, 22, 20, 4, pale, 0, 0, 0.36 * (i ? 1 : -1))
  }
  for (let j = 0; j < 2; j++) m.box(73, 1212 - 15 * j, -216, 174, 2, 2, graphite)
  m.box(0, 1240, -228, 6, 6, 3, alloy)
}
function goggles(m) {
  m.use('head')
  m.loft(
    [
      [1687, 99, 133, 0, -8],
      [1719, 100, 133, 0, -9],
    ],
    0x414548,
    { n: 30 },
  )
  m.box(0, 1702, 114, 173, 75, 69, graphite, -0.105)
  m.box(0, 1705, 149, 148, 51, 16, slate, -0.105)
  for (let s of [-1, 1]) {
    m.ball(79 * s, 1703, 119, 43, 73, 73, graphite, 0, 0, 0, 12)
    m.rod([53 * s, 1701, 152], [53 * s, 1701, 162], 13, rubber, 12)
    m.rod([53 * s, 1701, 162], [53 * s, 1701, 164], 8, 0x34465a, 12)
    m.rod([61 * s, 1739, 106], [82 * s, 1779, 128], 6, graphite, 7)
    m.box(s * 25, 1714, 160, 14, 3, 3, pale)
  }
  m.box(0, 1688, 161, 15, 4, 4, cord)
  m.use('spine')
}
function tape(m) {
  for (let d of [-1, 1]) {
    const p = [
      [d * 84, 1496, -5, 10],
      [d * 84, 1468, 79, 10],
      [d * 94, 1392, 131, 10],
      [d * 104, 1274, 145, 10],
      [d * 103, 1102 - d * 56, 148, 10],
    ]
    m.line(p, 0xe5be74, 19, 6, 0.286)
    for (let i = 0; i < 14; i++) {
      const y = 1262 - i * 10 - d * 16
      m.box(104 * d, y, 151, 5 + 5 * (i % 5 === 0), 1.93, 2, graphite)
    }
  }
}
function rigging(m) {
  for (let d of [-1, 1]) {
    m.line(
      [
        [d * 151, 1469, 33, 19],
        [d * 164, 1390, 118, 20],
        [d * 155, 1190, 132, 20],
        [d * 121, 995, 155, 17],
      ],
      0x333830,
      14,
      6,
      0.42,
    )
    m.box(d * 153, 1279, 142, 49, 33, 12, graphite, 0, 0.137 * d)
    m.box(d * 153, 1278, 148, 37, 16, 7, alloy, 0, 0.137 * d)
  }
  m.box(0, 1082, 151, 221, 88, 34, 0x43463e)
  m.box(0, 1116, 176, 214, 23, 13, 0x555649)
  for (let i = 0; i < 4; i++) m.box(-73 + 48 * i, 1116, 182, 28, 14, 5, [cord, pale, 0x808f89, 0xb98958][i])
}
export function accessories(m, a) {
  m.use('spine')
  if (a.id === 'su') mixer(m)
  if (a.id === 'he') {
    radio(m, -1)
    // Notebook slipped into the production bag.
    m.box(73, 1136, -189, 175, 182, 22, 0x894429, 0, 0, 0.08)
    m.box(72, 1226, -188, 160, 5, 15, pale, 0, 0, 0.08)
    m.box(127, 1138, -201, 12, 182, 5, rubber, 0, 0, 0.08)
  }
  if (a.id === 'ran') tape(m)
  if (a.id === 'lin') radio(m, 1)
  if (a.id === 'ke') radio(m, -1)
  if (a.id === 'gao') {
    for (let j = 0; j < 3; j++) {
      const c = [0xad4e3a, 0x344244, 0xbda278][j]
      m.box(106 + j * 13, 1361, 142, 8, 42 + j * 6, 6, c, 0, 0.35)
    }
  }
  if (a.en === 'RUNNER') slateBag(m)
  if (a.en === 'PILOT') goggles(m)
  if (a.en === 'LIGHTING') rigging(m)
  if (a.en === 'DIRECTOR') {
    radio(m, 1)
    m.box(-104, 1247, 139, 106, 52, 15, slate, 0, -0.25, 0.085)
    for (let j = 0; j < 3; j++)
      m.box(-115, 1259 - j * 12, 148, 53 + 12 * j, 5, 4, j === 2 ? cord : pale, 0, -0.25, 0.085)
  }
  m.use('spine')
}
