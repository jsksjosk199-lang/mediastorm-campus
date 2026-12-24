// Compact tools built in the actor's bind space, in millimetres.
// All the dials, buttons and joins are part of the skinned draw.
import { T, TAU, V } from './kit.js'
import { color } from './rig.js'

const dark = 0x202126,
  ink = 0x171a1f,
  shell = 0x303238,
  rim = 0x595a61,
  silver = 0xb8b6b0,
  white = 0xe3e1d9
const point = V()
export function fixture(m, center, angles, build) {
  const first = m.n
  build()
  const rotation = new T.Quaternion().setFromEuler(new T.Euler(...angles, 'YXZ'))
  for (let i = first * 3; i < m.v.length; i += 3) {
    point.fromArray(m.v, i).applyQuaternion(rotation)
    m.v[i] = point.x + center[0] * 0.001
    m.v[i + 1] = point.y + center[1] * 0.001
    m.v[i + 2] = point.z + center[2] * 0.001
  }
}
// Rounded tool housings. Split the cap normals along the lip of the bevel.
export function casing(m, x, y, z, w, h, d, r, c, edge = 1.4) {
  const w2 = w / 2,
    d2 = d / 2,
    h2 = h / 2
  const fillet = Math.min(w2 - 0.01, d2 - 0.01, r)
  const f = Math.min(edge, fillet * 0.95, h2 * 0.92)
  const start = m.n,
    n = 16
  for (const [row, [v, b, k]] of [
    [-h2, f, 0.77],
    [-h2 + f, 0, 0.9],
    [h2 - f, 0, 1],
    [h2, f, 1.13],
  ].entries()) {
    const col = color(c, k)
    for (let j = 0; j < n; j++) {
      const l = Math.floor(j / 4),
        t = (TAU * (l + (j % 4) / 3)) / 4
      const a = x + (l < 2 ? 1 : -1) * (w2 - fillet) + (fillet - b) * Math.sin(t)
      const u = z + (l === 0 || l === 3 ? 1 : -1) * (d2 - fillet) + (fillet - b) * Math.cos(t)
      m.vert(a, y + v, u, col)
      if (row) {
        const i = start + (row - 1) * n + j,
          j2 = start + (row - 1) * n + ((j + 1) % n)
        m.i.push(i, j2, i + n, i + n, j2, j2 + n)
      }
    }
  }
  const end = start + 3 * n
  for (let i = 1; i < n - 1; i++) m.i.push(start, start + i + 1, start + i, end, end + i, end + i + 1)
}
// Axially turned parts use one continuous profile, including the recessed glass.
function barrel(m) {
  const rows = [
    [222, 38, ink],
    [225, 45, silver],
    [232, 45, 0x818487],
    [234, 45, 0xbd5b38],
    [237, 45, 0xb25435],
    [238, 43, dark],
    [243, 43, shell],
    [244, 44, rim],
    [246, 44, dark],
    [248, 44, 0x2c2c30, 1],
    [260, 44, 0x2b2c2c, 1],
    [261, 44, ink],
    [262, 43, ink],
    [263, 43, shell],
    [271, 43, shell],
    [272, 42, 0x9e9b90],
    [273, 42, ink],
    [275, 43, ink],
    [277, 44, 0x323338, 1],
    [299, 44, 0x303136, 1],
    [300, 43, ink],
    [302, 43, shell],
    [306, 44, dark],
    [308, 44, 0x882f21],
    [310, 44, 0xbd5840],
    [311, 44, shell],
    [314, 45, shell],
    [316, 48, 0x393e44],
    [321, 48, 0x1d2025],
    [323, 49, 0x202226],
    [341, 49, 0x24262c],
    [343, 49, 0x43464a],
    [345, 48, 0x55595a],
    [345, 45, 0x393c41],
    [344, 44, 0x232629],
    [339, 44, 0x1c1e20],
    [338, 40, 0x393c42],
    [338, 37.5, 0x737575],
    [338, 36.8, 0x232429],
    [332, 35, ink],
    [331, 34, 0x385864],
    [333, 31, 0x295560],
    [334, 27, 0x16303b],
    [334, 24, 0x312b44],
    [335, 22, 0x271d37],
    [335.8, 18, 0x123244],
    [336.3, 14.5, 0x17323b],
    [336.4, 13.6, 0x11191f],
    [336.5, 0.01, 0x080d1a],
  ]
  const start = m.n,
    n = 48
  for (let p = 0; p < rows.length; p++) {
    const [z, r, c, knurl] = rows[p]
    for (let j = 0; j < n; j++) {
      const u = (j * TAU) / n,
        flute = knurl && j % 2
      const radius = flute ? r - 0.65 : r
      m.vert(radius * Math.sin(u), 1114 + radius * Math.cos(u), z, color(c, flute ? 0.48 : 1))
      if (p) {
        const i = start + (p - 1) * n + j,
          k = start + (p - 1) * n + ((j + 1) % n)
        m.i.push(i, i + n, k, i + n, k + n, k)
      }
    }
  }
  // Off-axis coating reflections. Leave the optical axis dark.
  m.ball(9, 1127, 335.9, 11.7, 3.7, 1.62, 0x6f9d96, -0.12, -0.05, -0.39, 9)
  m.ball(15, 1121, 335.5, 4, 2, 1.6, 0x99b7ca, 0, 0, -0.34, 7)
  m.ball(-13, 1096, 334.5, 13.6, 2.9, 1.5, 0x385769, 0.12, 0, -0.34, 9)
  m.box(0, 1157.6, 268, 1.2, 1.8, 5.3, white)
  for (let j = -6; j <= 6; j++) {
    const a = j * 0.126
    m.box(Math.sin(a) * 43.1, 1114 + Math.cos(a) * 43.1, 264.8, 1.1, 1.05, j % 3 ? 2.2 : 4, white, 0, 0, -a)
  }
}
function wheel(m, x, y, z, r, h, steps = 24) {
  m.loft(
    [
      [y - h / 2, r - 0.9, r - 0.9, x, z],
      [y - h / 2 + 1, r, r, x, z],
      [y + h / 2 - 1, r, r, x, z],
      [y + h / 2, r - 1, r - 1, x, z],
    ],
    shell,
    {
      n: steps,
      shade: (c, t, j) => color(c, j === 3 ? 1.23 : Math.round((t * steps) / TAU) % 2 ? 0.37 : 1.5),
    },
  )
  m.rod([x, y + h / 2, z], [x, y + h / 2 + 0.6, z], r * 0.78, ink, 14)
  m.box(x, y + h / 2 + 1, z + r * 0.6, 1.4, 1.1, r * 0.52, white)
}
export function cameraBody(m) {
  casing(m, 0, 1112, 192, 163, 89, 74, 9, 0x2c2d33, 3)
  casing(m, -69, 1116, 217, 51, 96, 65, 17, 0x25262b, 5)
  casing(m, 0, 1157, 192, 162, 11, 74, 7, 0x34363a, 2)
  casing(m, 0, 1112, 151, 121, 78, 9, 4, dark)
  m.box(-3, 1113, 146, 107, 67, 2.5, 0x21343d)
  m.box(0, 1138, 144, 99, 5, 2, 0x18252b)
  for (let i = 0; i < 5; i++) m.box(-44 + i * 9, 1138, 142, 6, 2, 2, i === 1 ? 0xcb7f51 : 0xbdbeb5)
  m.loft(
    [
      [1158, 37, 36, 0, 188],
      [1167, 33, 35, 0, 188],
      [1181, 24, 33, 0, 187],
      [1184, 21, 31, 0, 186],
    ],
    dark,
    { n: 20, power: 0.35 },
  )
  m.box(0, 1171, 153, 39, 24, 11, ink)
  m.box(0, 1172, 147, 30, 16, 4, 0x29333c)
  m.box(0, 1184, 185, 18, 3, 23, rim)
  for (const s of [-1, 1]) {
    m.box(s * 10, 1186, 185, 2.5, 4, 21, silver)
    // A narrow eyelet sits on the rear edge of each shoulder, behind the dials.
    m.box(s * 73, 1163, 172, 15, 4, 8, rim)
    for (const dx of [-6, 6]) m.rod([s * 73 + dx, 1164, 172], [s * 73 + dx, 1174, 172], 1.65, silver, 8)
    m.rod([s * 73 - 7, 1174, 172], [s * 73 + 7, 1174, 172], 1.87, silver, 9)
  }
  wheel(m, 56, 1167, 191, 16, 11)
  wheel(m, -57, 1166, 192, 12, 10)
  m.rod([-67, 1160, 234], [-67, 1169, 234], 12, ink, 16)
  m.rod([-67, 1169, 234], [-67, 1171, 234], 9, silver, 16)
  m.rod([-65, 1161, 217], [-65, 1165, 217], 5, 0xc44e33, 10)
  // Status lamp, mount release, grip texture and optical index.
  m.rod([58, 1144, 229], [58, 1144, 231], 5.1, ink, 10)
  m.rod([58, 1144, 231], [58, 1144, 232], 3.1, 0x698674, 10)
  m.rod([48, 1097, 226], [48, 1097, 234], 5.4, rim, 12)
  m.box(60, 1128, 230, 20, 4, 2, silver)
  m.box(56, 1122, 230, 12, 2, 2, 0xc77844)
  for (let i = -2; i <= 2; i++) m.box(i * 5, 1171, 222, 3.6, 4.4, 2, white, 0, 0, 0.19)
  barrel(m)
}
export function transmitter(m) {
  fixture(m, [0, 1112, 216], [0.86, 0, 0], () => {
    const light = 0xa7aaad,
      grip = 0x4d5258
    // Display and both sticks face the operator, not the spectator.
    casing(m, 0, 0, 0, 223, 124, 45, 16, 0x86898c, 6)
    casing(m, 0, 0.7, -7, 221, 121, 36, 15, light, 5)
    casing(m, 0, 0, 8, 223, 5, 32, 15, grip)
    m.box(0, 2, -25, 122, 89, 5, dark)
    m.box(0, 3, -28, 112, 80, 2, 0x467084)
    m.box(0, -11, -29, 112, 51, 1.2, 0x4b5548)
    m.box(0, 39, -29, 112, 5, 1.6, ink)
    m.box(0, -35, -29, 112, 6, 1.6, ink)
    m.box(0, 3, -30, 9, 0.8, 1, white)
    m.box(0, 3, -30, 0.8, 8, 1, white)
    for (let j = 0; j < 3; j++) m.box(48 - j * 5, 39, -31, 2, 2 + j, 1, 0xa4c6af)
    for (const s of [-1, 1]) {
      casing(m, 92 * s, -16, 1, 43, 98, 53, 18, grip, 6)
      m.rod([79 * s, 17, -21], [79 * s, 17, -29], 16, dark, 16)
      m.rod([79 * s, 17, -29], [79 * s, 17, -32], 10, rim, 14)
      m.rod([79 * s, 17, -32], [75 * s, 20, -45], 3.5, ink, 10)
      m.rod([75 * s, 20, -43], [75 * s, 20, -47], 7, 0xb45d3c, 14)
      m.rod([75 * s, 20, -47], [75 * s, 20, -48], 6.2, ink, 14)
      wheel(m, s * 90, 62, 0, 9, 8, 16)
      for (let j = 0; j < 3; j++) {
        m.rod(
          [s * (71 + j * 11), -25, -25],
          [s * (71 + j * 11), -25, -29],
          4.5,
          j === 0 ? 0x813e29 : ink,
          9,
        )
      }
      for (const k of [-1, 1]) m.rod([s * 59, k * 42, 21], [s * 59, k * 42, 24.5], 2.9, 0x45494d, 8)
      m.box(s * 61, 51, 23, 23, 7, 5, 0x4d5152)
    }
    // Battery cover, heat vents, fasteners and inspection sticker.
    casing(m, 0, -5, 24, 104, 80, 5, 2, 0x8f9496)
    for (let j = 0; j < 9; j++) m.box(0, 30 - j * 4, 26.5, 82 - Math.abs(4 - j) * 2, 1.85, 1.6, 0x464a4c)
    m.box(0, -22, 27, 57, 23, 1, 0xbec2bd)
    for (let j = 0; j < 17; j++)
      m.box(-22 + j * 2.63, -20, 28, (j % 4) * 0.4 + 0.7, 11 + (j % 3 === 0 ? 2 : 0), 1, 0x484c4f)
    m.box(0, -30, 28, 35, 1, 1, rim)
    for (let j = 0; j < 4; j++) m.box((j - 1.5) * 7, 51, 23, 4, 1.6, 2, j === 3 ? 0x454947 : 0x9cd4bc)
  })
  for (const s of [-1, 1]) {
    m.rod([s * 47, 1146, 260], [s * 47, 1167, 262], 9, gripGrey, 11)
    fixture(m, [s * 47, 1165, 262], [0.23, 0, -0.124 * s], () => {
      casing(m, 0, 43, 0, 13, 99, 12, 5, 0x42484e, 3)
      casing(m, 0, 43, 0, 14, 5, 13, 5, 0x717576, 1)
    })
    // Top mounting ears keep the lanyard clear of the thumbs and antennae.
    for (const dx of [-6, 6]) m.rod([s * 17 + dx, 1160, 251], [s * 17 + dx, 1172, 251], 1.67, gripGrey, 8)
    m.rod([s * 17 - 7, 1172, 251], [s * 17 + 7, 1172, 251], 2.16, rim, 8)
  }
}
const gripGrey = 0x494f55
