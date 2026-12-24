import { fixture, casing } from './gearbox.js'
import { belt, buckle } from './webbing.js'
const graphite = 0x282b2c,
  slate = 0x343a40,
  rubber = 0x191c22,
  pale = 0xe5dfcf,
  cord = 0xad573c,
  alloy = 0x9ea3aa
// Small props use the same rig and draw call as their owner.
function radio(m, s) {
  const x = 132 * s,
    y = 1324,
    z = Math.max(...[1286, 1314, 1340, 1366].map((w) => m.front(x, w, 26))) + 16
  fixture(m, [x, y, z], [0.123, 0.268 * s, 0.016 * s], () => {
    casing(m, 0, 0, 0, 58, 99, 35, 7, rubber, 4)
    casing(m, 0, 1, 15, 53, 87, 12, 5, 0x3a4044, 2)
    m.box(0, 16, 21, 42, 25, 2, 0x22232a)
    m.box(0, 16, 22, 36, 19, 2, 0x85917e)
    for (let j = 0; j < 6; j++) m.box(0, -10 - 5 * j, 21, 36 - 1.6 * Math.abs(2 - j), 2.9, 2, 0x17181e)
    for (let j = 0; j < 3; j++) m.box(-13 + j * 4, 12 + j * 2, 23, 2, 4 + 2 * j, 1, 0x27342c)
    m.box(7, 17, 23, 13, 2, 1, graphite)
    m.box(4, 12, 23, 8, 2, 1, graphite)
    for (let j = 0; j < 3; j++) m.box(-15 + j * 15, -2, 22, 12, 5, 3, j === 2 ? cord : 0x212529)
    m.box(s * 29, 8, 0, 5, 27, 14, 0x4a4d51)
    m.rod([s * 16, 44, 0], [s * 16, 63, 0], 6.7, graphite, 10)
    m.rod([s * 16, 58, 0], [s * 17, 123, 0], 3.2, rubber, 9)
    m.ball(s * 17, 123, 0, 6, 6, 6, rubber, 0, 0, 0, 6)
    m.rod([-s * 14, 47, 0], [-s * 14, 60, 0], 8.2, graphite, 12)
    m.rod([-s * 14, 58, 0], [-s * 14, 61, 0], 5.7, 0x15181c, 10)
    m.box(1, 36, 21, 13, 3, 1, pale)
  })
}
function mixer(m) {
  const base = 995
  for (let s of [-1, 1]) {
    const strap = belt(
      m,
      [
        [s * 117, 1489, 23],
        [s * 148, 1395, 99],
        [s * 162, 1206, 135],
        [s * 155, 1044, 194],
      ],
      35,
      graphite,
      0x515356,
      0.85,
    )
    buckle(m, strap(0.58), 34, 0x65696c)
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
  for (let s of [-1, 1]) {
    const strip = belt(
      m,
      [
        [s * 87, 1494, -5],
        [s * 92, 1442, 85],
        [s * 121, 1297, 132],
        [s * 99, 1145, 146],
        [s * 87, 1091 - s * 74, 148],
      ],
      19,
      0xedc672,
      0xd3a957,
      0.974,
    )
    for (let i = 0; i < 33; i++)
      fixture(m, ...strip(0.285 + i * 0.0215), () => {
        m.box(-4, 0, 2.48, i % 5 ? 5 : 11, 1.5, 1.05, 0x5c4a30)
      })
    fixture(m, ...strip(1), () => casing(m, 0, -3, 0, 20, 13, 6, 2, 0x896740, 1))
  }
}
function rigging(m) {
  const z = m.front(0, 1084, 85) + 13
  for (let d of [-1, 1]) {
    const strap = belt(
      m,
      [
        [d * 141, 1480, 3],
        [d * 145, 1414, 78],
        [d * 152, 1370, 113],
        [d * 140, 1210, 142],
        [d * 92, 1088, z],
      ],
      38,
      0x363a30,
      0x525745,
      0.91,
    )
    buckle(m, strap(0.52), 36, alloy)
    m.line(
      [
        [d * 142, 1471, 6, 19],
        [d * 147, 1418, -89, 19],
        [d * 130, 1278, -126, 19],
        [d * 29, 1141, -139, 16],
      ],
      0x393d34,
      15,
      7,
      0.45,
    )
    m.line(
      [
        [d * 29, 1141, -139, 16],
        [d * 135, 1108, -114, 15],
        [d * 189, 1100, -9, 16],
        [d * 162, 1096, 116, 16],
        [d * 97, 1092, z, 16],
      ],
      0x30322f,
      16,
      7,
      0.61,
    )
  }
  fixture(m, [0, 1081, z + 9], [0.032, 0, 0.018], () => {
    casing(m, 0, 0, 0, 225, 92, 39, 14, 0x42473f, 7)
    m.box(0, 29, 22, 207, 23, 9, 0x545b4e)
    for (let i = 0; i < 4; i++) {
      m.box(-75 + i * 50, 29, 27, 29, 12, 5, [cord, pale, 0x808f89, 0xb98958][i])
      m.box(-75 + i * 50, -7, 20, 44, 52, 8, 0x353a31)
      m.box(-75 + i * 50, 8, 25, 42, 4, 3, 0x565a53)
    }
    m.rod([-97, -4, 27], [-97, 5, 27], 4, alloy, 7)
    m.box(-96, -10, 26, 3, 15, 3, cord)
  })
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
      const depth = m.front(119, 1357, 22) + 9
      m.rod([106 + j * 13, 1330, depth], [108 + j * 13, 1385 + j * 5, depth - 9], 4.7, c, 8)
      m.box(108 + j * 13, 1364, depth + 1, 2.5, 25, 3, alloy, 0.21)
    }
  }
  if (a.en === 'RUNNER') slateBag(m)
  if (a.en === 'PILOT') goggles(m)
  if (a.en === 'LIGHTING') rigging(m)
  if (a.en === 'DIRECTOR') {
    radio(m, 1)
    fixture(m, [-108, 1247, m.front(-105, 1247, 58) + 6], [0, -0.157, 0.082], () => {
      m.box(0, 0, 0, 96, 45, 12, slate)
      for (let j = 0; j < 3; j++) m.box(-7, 10 - 10 * j, 7, 43 + j * 13, 3.6, 3, j === 2 ? cord : pale)
    })
  }
  m.use('spine')
}
