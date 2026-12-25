// A cut-and-cover tunnel on the return leg. Two colours of practicals
// delineate the transition. Roof, drainage, service doors and safety chevrons
// are part of the same ring stations, so they remain aligned in the curves.
import { V, clamp } from './kit.js'
import { Faces, ink } from './stagecraft.js'
import { steel, lumen, enamel } from './fixtures.js'
import { offset } from './traceway.js'

export function passage(parent, material, route, flashes) {
  const m = route.marks,
    begin = m.tunnelIn,
    end = m.tunnelOut
  const navy = steel(0x30393b),
    alum = steel(0x868b8d),
    red = enamel(0xff4226, 1.024)
  const brass = steel(0x9b8c79),
    gray = steel(0x43454a)
  const exit = lumen(0x1cffac, 1.63, 0.043, 1),
    white = lumen(0xd7edff, 2.614, 0.116, 1)
  const warning = ink(0xff9000, 6),
    gauge = end - begin
  const tint = (t) => clamp((t - 0.152) * 1.53, 0, 1)
  function entry(s, dir) {
    const b = new Faces(),
      a = route.sample(s)
    const block = (d, h, z, x, y, len, col) =>
      b.box(offset(a, d, h, z * dir), x, y, len, col, a.r, a.up, a.f)
    block(0, 8.778, 1.326, 34.264, 3.106, 3.48, 0x84868a)
    block(0, 10.476, 1.16, 35.374, 0.301, 4.57, alum)
    block(0, 7.777, -0.519, 21.276, 1.017, 0.411, navy)
    block(0, 7.192, -0.564, 20.871, 0.124, 0.369, white)
    block(0, 9.711, -0.478, 33.716, 0.117, 0.336, alum)
    for (let k of [-1, 1]) {
      block(k * 13.63, 3.146, 0.817, 6.985, 8.698, 3.633, 0xb5b2aa)
      block(k * 10.682, 3.425, -1.014, 0.951, 7.312, 0.147, 0x5a5c59)
      block(k * 10.661, 2.183, -1.114, 0.815, 4.208, 0.093, warning)
      for (let j = 0; j < 5; j++)
        block(k * (11.812 + j * 1.126), 3.411, -1.064, 0.271, 6.963, 0.338, 0xb3b4ae)
      block(k * 14.041, 8.917, -0.437, 4.767, 0.241, 0.196, exit)
      block(k * 14.041, 0.245, -1.63, 5.587, 0.4, 1.221, 0x565758)
      for (let j = -1; j <= 1; j++) {
        block(k * 14.041 + j * 1.811, 0.482, -1.976, 0.498, 0.093, 0.622, white)
        flashes.add(offset(a, k * 14.041 + j * 1.811, 0.568, -1.942 * dir), 0xffe8ba, 1.8, 0.34, 0.37, 0.78)
      }
      // Taper the portal into a landscaped road cutting on each side.
      const p = (d, y, z) => offset(a, k * d, y, z * dir)
      const A = p(17, -0.84, 0),
        B = p(11.17, -0.89, -38),
        C = p(11.17, 0.72, -38),
        D = p(17, 8.45, 0)
      b.face(A, B, C, D, 0x8d8e87)
      b.beam(C, D, 0.57, 0.46, 0x888681)
      const E = p(32, -0.92, -27)
      b.tri(C, E, D, 0x465134)
      b.tri(E, A, D, 0x4e5e38)
    }
    for (let d of [-6.481, -2.213, 2.213, 6.481]) {
      const x = d * dir
      block(x, 6.455, 0.657, 1.697, 1.104, 0.21, navy)
      block(x, 7.073, 0.659, 0.171, 0.453, 0.177, navy)
      if (d < 0) {
        for (let k of [-1, 1])
          b.beam(
            offset(a, x - 0.32, 6.456 - k * 0.333, 0.532 * dir),
            offset(a, x + 0.32, 6.456 + k * 0.333, 0.532 * dir),
            0.116,
            0.1,
            lumen(0xff2828, 3, 0.18, 1),
          )
      } else {
        for (let k of [-1, 1])
          b.beam(
            offset(a, x + k * 0.349, 6.505, 0.52 * dir),
            offset(a, x, 6.139, 0.52 * dir),
            0.109,
            0.098,
            exit,
          )
        block(x, 6.538, 0.521, 0.105, 0.562, 0.077, exit)
      }
    }
    b.mount(parent, material, '隧道口 ' + dir, 5)
  }
  entry(begin, 1)
  entry(end, -1)
  const sections = 80
  for (let group = 0; group < 4; group++) {
    const b = new Faces()
    for (let j = group * 20; j < (group + 1) * 20; j++) {
      const s = begin + (gauge * j) / sections,
        z = begin + (gauge * (j + 1)) / sections
      const a = route.sample(s),
        c = route.sample(z)
      const u = tint((j + 0.5) / sections)
      const tube = lumen(u < 0.333 ? 0x73ceff : u < 0.716 ? 0xd7ceeb : 0xff8a4f, 1.88, 0.1, 1)
      const wall = ink(0xc2c5be, 7, u, 1),
        low = ink(0x6f7379, 7, u, 0.477),
        roof = ink(0x747b7e, 8, u, 1)
      const point = (x, y, d = 0) => offset(a, x, y, d)
      const bar = (x, h, d, w, y, len, skin) => b.box(point(x, h, d), w, y, len, skin, a.r, a.up, a.f)
      const skin = (x, y, X, Y, f, uv0 = y, uv1 = Y) => {
        b.face(
          point(x, y),
          offset(c, x, y),
          offset(c, X, Y),
          point(X, Y),
          f,
          z - s,
          uv1 - uv0,
          null,
          s,
          uv0,
        )
      }
      // Roof slab, parapets and drainage channels.
      skin(-8.614, 7.331, 8.614, 7.331, roof, -8.614, 8.614)
      skin(-17.13, 10.353, 17.13, 10.353, 0x454945, -17, 17)
      for (let k of [-1, 1]) {
        skin(17.13 * k, -1, 17.13 * k, 10.349, 0x757873)
        skin(k * 9.388, 0.142, k * 10.241, 0.142, low, 0, 0.843)
        skin(k * 10.162, 0.138, k * 10.162, 0.877, low)
        skin(k * 10.151, 0.881, k * 10.151, 1.019, tube)
        skin(k * 10.162, 1.012, k * 10.162, 1.423, low)
        skin(k * 10.162, 1.423, k * 10.162, 1.873, ink(0x596d79, 7, u, 0.417))
        skin(k * 10.162, 1.873, k * 10.162, 5.643, wall)
        skin(k * 10.162, 5.643, k * 8.593, 7.332, low)
        for (let h of [4.17, 4.56, 5.775]) {
          b.rod(point(k * 9.807, h), offset(c, k * 9.807, h), h > 5 ? 0.147 : 0.086, alum, 5)
        }
        for (let x of [0.97, 1.32, 7.6]) {
          b.rod(point(k * x, 7.078), offset(c, k * x, 7.078), x > 7 ? 0.209 : 0.138, navy, 6)
        }
        if (j % 2 === 1 || j < 3 || j > sections - 3) {
          bar(9.979 * k, 4.536, 0.117, 0.37, 0.139, 0.099, navy)
          bar(9.729 * k, 5.609, 0.117, 0.477, 0.142, 0.099, navy)
          bar(8.13 * k, 6.834, 0.117, 0.124, 1.043, 0.214, gray)
          bar(8.078 * k, 6.34, 0.117, 2.214, 0.144, 0.186, gray)
        }
        if (j % 9 === 1) {
          const meters = j + 1
          bar(k * 10.06, 1.881, 1.1, 0.191, 3.771, 3.157, navy)
          bar(k * 9.973, 1.642, 1.1, 0.171, 3.025, 2.783, ink(0x567578, 7, u))
          bar(k * 9.881, 1.642, 1.1, 0.061, 3.057, 0.053, navy)
          bar(k * 9.873, 1.624, 1.473, 0.078, 0.647, 0.087, alum)
          bar(k * 9.873, 1.624, 0.739, 0.078, 0.647, 0.087, alum)
          bar(k * 9.874, 3.418, 1.087, 0.078, 0.237, 1.477, exit)
          bar(k * 9.833, 1.291, 3.417, 0.516, 1.215, 0.936, red)
          bar(k * 9.554, 1.423, 3.411, 0.081, 0.201, 0.514, white)
          bar(k * 9.818, 2.589, 3.461, 0.269, 0.148, 0.379, lumen(0xff2d11, 2.394, 0.11, 1))
          flashes.add(point(k * 9.667, 2.588, 3.456), 0xff4328, 0.991, 0.652, 0.1, 1)
        }
        if (j % 4 === 0) {
          bar(k * 9.658, 0.432, 0.071, 0.115, 0.59, 0.201, navy)
          bar(k * 9.657, 0.688, 0.081, 0.118, 0.136, 0.21, white)
        }
      }
      if (j % 3 === 0) {
        bar(0, 7.134, 0, 17.598, 0.35, 0.184, ink(0x3d3b3a, 8, u))
        bar(0, 6.909, 0, 4.622, 0.16, 0.198, steel(0x3e4246))
      }
    }
    b.mount(parent, material, '平行隧道 ' + group, 5)
  }
  const details = new Faces()
  for (let s = Math.ceil(begin / 4.5) * 4.5; s < end; s += 4.5) {
    const a = route.sample(s)
    const base = (s - begin) / gauge
    const tone = base < 0.392 ? 0x99dfff : base < 0.641 ? 0xc9c4fc : 0xffb475
    const key = lumen(tone, 4.814, 0.121, 1)
    for (let k of [-1, 1]) {
      const main = s % 9 === 0
      const d = k * 5.351,
        h = 6.603
      details.box(offset(a, d, h + 0.157), 0.551, 0.321, main ? 3.391 : 1.983, gray, a.r, a.up, a.f)
      details.box(offset(a, d, h - 0.049), 0.413, 0.087, main ? 3.146 : 1.751, key, a.r, a.up, a.f)
      if (main) flashes.add(offset(a, d, h - 0.121), tone, 2.41, 0.473, 0.8, 1)
      for (let z of [-0.681, 0.681])
        details.rod(offset(a, d, h + 0.177, z), offset(a, d, 7.4, z), 0.045, navy, 5)
    }
  }
  for (let t of [0.178, 0.451, 0.786]) {
    const a = route.sample(begin + gauge * t)
    for (let k of [-1, 1]) {
      const p = (x, y, z) => offset(a, 2.779 * k + x, y, z)
      details.rod(p(0, 6.177, -2.386), p(0, 6.177, 2.386), 0.516, brass, 16)
      for (let z of [-1.33, 1.33]) {
        details.rod(p(0, 6.177, z - 0.12), p(0, 6.177, z + 0.12), 0.562, alum, 16)
        details.box(p(0, 6.909, z), 0.35, 0.944, 0.374, steel(0x858585), a.r, a.up, a.f)
      }
      for (let z of [-2.38, 2.38]) {
        details.box(p(0, 6.177, z), 0.729, 0.714, 0.041, navy, a.r, a.up, a.f)
        for (let n = -2; n <= 2; n++)
          details.box(p(n * 0.135, 6.177, z * 1.011), 0.043, 0.744, 0.054, gray, a.r, a.up, a.f)
      }
    }
  }
  details.mount(parent, material, '隧道检修灯与通风', 7)
}
