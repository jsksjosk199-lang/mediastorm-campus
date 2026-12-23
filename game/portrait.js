import { TAU, clamp, lerp, T, random } from './kit.js'
import { bytes, color } from './rig.js'
import data from './art/crew.json'

// Facial and hand profiles adapted from CC0 MakeHuman base / age targets.
// No face scans, reference portraits or images of employees are used.
const skins = [
  0xdca583, 0xefbe9b, 0xdea27e, 0xcb9678, 0xe0a882, 0xebb69a, 0xebb592, 0xedbe9c, 0xcf9978, 0xe8ae8f,
  0xe0ac91, 0xd19b77,
]
const inks = [
  0x211e1c, 0x262423, 0x2b2727, 0x1e1d1c, 0x3e2e24, 0x3e302c, 0x231d1d, 0x342422, 0x38373a, 0x272322,
  0x30282a, 0x242223,
]
const clamp01 = (x) => clamp(x, 0, 1)
const sq = (x) => x * x
export function appearance(desc) {
  const style = desc.style
  const s = desc.seed ?? (style * 5 + 7) % 12
  const f = desc.f ?? [0, 5, 6, 7].includes(style)
  const rng = random((s + 3) * 45601 + style * 139)
  const cheek = (f ? 0.904 : 0.917) + rng() * 0.143
  const chin = (f ? 0.873 : 0.921) + rng() * 0.146
  const broad = (f ? 0.907 + 0.055 * rng() : 0.974 + 0.068 * rng()) + (style === 8 ? 0.069 : 0)
  const tall = (desc.height ?? (f ? 1.625 + rng() * 0.083 : 1.721 + rng() * 0.105)) / 1.782
  const dark = inks[s % 12]
  return {
    ...desc,
    s,
    style,
    f,
    tall,
    skin: skins[s % 12],
    hair: desc.hair ?? dark,
    cheek,
    chin,
    broad,
    rng,
    coat: desc.coat,
    glasses: desc.glasses ?? [1, 5, 8].includes(style),
    cap: desc.cap ?? [2, 4].includes(style),
    pony: desc.pony ?? (f && style !== 5),
  }
}
function unpack(m, buf, each, mirror = false) {
  const start = m.n
  const pos = new Int16Array(bytes(buf[0]))
  for (let i = 0; i < pos.length; i += 3) each(pos[i] * 0.01, pos[i + 1] * 0.01, pos[i + 2] * 0.01)
  const idx = new Uint16Array(bytes(buf[1]))
  if (mirror) {
    for (let j = 0; j < idx.length; j += 3) m.i.push(start + idx[j + 1], start + idx[j], start + idx[j + 2])
  } else for (let i of idx) m.i.push(start + i)
}
export function hand(m, a, sign, wristX, wristY, wristZ) {
  const { f, skin } = a
  m.use('hand' + sign)
  unpack(
    m,
    data[f ? 'female' : 'male'].hand,
    (x, y, z) => {
      const k = clamp01((-y - 91) / 94),
        c = clamp01((y - 4) / 42)
      x -= Math.max(0, 6 + 20 * k * k) * clamp01((-y - 24) / 95)
      const hw = f ? 0.96 : 0.899
      m.vert(
        wristX + sign * x * hw,
        wristY + y * hw + 12 * k * k,
        wristZ + z * hw,
        color(skin, 0.985 - 0.155 * c - 0.045 * k),
      )
    },
    sign === -1,
  )
}
export function face(m, a, top = 1642) {
  const { f, skin, hair, cheek, chin } = a
  const H = (x = 0, y = 0, z = 0) => [x, y + top, z + 77]
  const lip = f ? -73 : -81
  const eyeZ = f ? 15.88 : 17.27
  const zf = f ? -3 : 0
  const faceIndex = a.s * 3.42 + a.style * 4.53
  const ridge = (f ? -0.86 : 0.41) + 1.774 * Math.cos(faceIndex)
  const smile = 3.86 + 2.085 * Math.sin(faceIndex * 0.719)
  const cheekFull = 1.34 * Math.sin(faceIndex * 1.307)
  const warm = new T.Color(f ? 0xd27763 : 0xb66550),
    lipC = new T.Color(f ? 0xa95045 : 0x995346)
  const blush = new T.Color(0xce715d),
    sclera = 0xdcd5c8
  // The neck is also weighted to this joint.
  m.bone('lid', 'head', 0, top - 2, 88)
  m.bone('jaw', 'head', 0, top - 51, 4)
  m.bone('smile', 'head', 0, top - 66, 93)
  m.use('head', 'jaw')
  unpack(m, data[f ? 'female' : 'male'].head, (x, y, z) => {
    const u = Math.abs(x)
    const col = new T.Color(skin)
    const back = clamp01((-z - 17) / 75) * 0.28
    if (z > 1) {
      const underEye = Math.exp(-sq((u - 33) / 18) - sq((y + 2) / 10))
      const cheeks = Math.exp(-sq((u - 44) / 23) - sq((y + 31) / 18))
      const seam = y - lip - 2.25 * sq(u / 25)
      const lips = sq(u / (f ? 25 : 27)) + sq(seam / (f ? 9.2 : 12.1))
      col.lerp(warm, 0.15 * underEye).lerp(blush, (f ? 0.345 : 0.183) * cheeks)
      const socket = Math.exp(-sq((y + 5) / 14) - sq((u - 33) / 22))
      const shade = Math.exp(-sq((y + 45) / 26) - sq((u - 61) / 12))
      col.multiplyScalar(
        1 - 0.097 * socket - 0.11 * shade + 0.028 * cheeks + 0.014 * Math.sin(y * 13 + u * 94.83),
      )
      if (lips < 1.25) {
        col.lerp(lipC, (f ? 0.814 : 0.583) * clamp01((1.25 - lips) * 2.9))
        col.multiplyScalar(1 - 0.56 * Math.exp(-sq(seam / 2.35)))
      }
      if (!f && y < -53 && u < 50) col.multiplyScalar(1 - 0.093 * clamp01((-y - 58) / 33))
      if (a.beard && lips > 1.22) {
        const chin = clamp01((-y - 85 + u * 0.344) / 15) * clamp01((75 - u) / 32)
        const side = clamp01((u - 37) / 27) * clamp01((-y - 34 + u * 0.28) / 33)
        const upper = Math.exp(-sq((y + 61 - u * 0.074) / 6) - sq((u - 15) / 18))
        col.lerp(new T.Color(hair), 0.78 * Math.max(chin, side, upper))
      }
      if (y > -60 && y < -25 && u < 20) {
        col.lerp(warm, 0.138 * Math.exp(-sq(x / 12) - sq((y + 41) / 9)))
        const nose = Math.exp(-sq((u - 10.03) / 4.74) - sq((y + (f ? 48 : 51)) / 2.7))
        col.multiplyScalar(1 - 0.564 * nose - 0.139 * Math.exp(-sq((u - 13) / 9) - sq((y + 49) / 7)))
      }
      col.multiplyScalar(1 - 0.28 * underEye - 0.175 * Math.exp(-sq((u - 32) / 16) - sq((y - 6) / 3.5)))
    } else if (u > 73) col.lerp(warm, 0.27 * clamp01((u - 72) * 0.1))
    col.multiplyScalar(
      Math.max(
        0.26,
        1 -
          back -
          0.223 * clamp01((y - 32) / 57) -
          0.352 * clamp01((-y - 104) / 22) * clamp01((17 - z) / 29),
      ),
    )
    let w = clamp01((lip - y + 0.5) / 8) * clamp01((z + 47) / 65)
    m.d = m.b.jaw.userData.index
    if (y >= -3 && y < 17 && u > 13 && u < 53 && z > 8) {
      m.d = m.b.lid.userData.index
      w = clamp01((16 - y) / 11) * clamp01((u - 12) / 13) * clamp01((52 - u) / 13)
    }
    const scale = 1 + (cheek - 1) * clamp01((-y - 7) / 37)
    x *=
      (scale + (chin - 1) * clamp01((-y - 65) / 45)) *
      (1 - (f ? 0.151 : 0.097) * clamp01((-y - 98) / 36) * clamp01((3 - z) / 24))
    if (z > 0) {
      z +=
        clamp01(z / 19) *
        (ridge * Math.exp(-sq(u / 14) - sq((y + 38) / 23)) +
          cheekFull * Math.exp(-sq((u - 44) / 23) - sq((y + 31) / 21)))
    }
    y += clamp01((z - 4) / 19) * Math.exp(-sq((u - 23) / 14) - sq((y - lip) / 24)) * smile
    if (y < lip) y = lip + (y - lip) * chin
    m.vert(...H(x, y, z), col, w)
    const lift = Math.exp(-sq((u - 24) / 17) - sq((y - lip - 1) / 17)) * clamp01((z - 2) / 16)
    if (lift > 0.025) {
      const idx = (m.n - 1) * 4
      m.skin[idx + 2] = m.b.smile.userData.index
      m.weights[idx] *= 1 - lift
      m.weights[idx + 1] *= 1 - lift
      m.weights[idx + 2] = lift
    }
  })
  m.use('head')
  m.ball(...H(0, lip - 2, 14), 42, 12, 13, 0x582b23)
  for (const d of [-1, 1]) {
    const x = d * (f ? 32.3 : 33)
    m.ball(...H(x, -0.9, 1.2), 34.4, 29, 2 * (eyeZ - 1.4), sclera, 0, 0, 0, 16)
    m.ball(...H(x - d * 0.65, -0.76, eyeZ - 0.96), 12.9, 12.6, 2.38, 0x29201b, 0, 0, 0, 14)
    m.ball(...H(x - d * 0.65, -0.1, eyeZ + 0.03), 8.2, 8.1, 1.1, 0x171417)
    m.ball(...H(x - 2.39, 1.22, eyeZ + 0.66), 2.47, 2.29, 1.43, 0xf6f7f8)
    const brow = color(hair, f ? 1.65 : 1.286)
    m.line(
      [
        [13 * d, 17.3, 26.5 + zf, 1.18],
        [24 * d, 20, 26.5 + zf, f ? 2.6 : 3.69],
        [41 * d, 21, 25.25 + zf, f ? 2.43 : 3.01],
        [51 * d, 19, 19 + zf, 1.91],
        [59 * d, 14, 10.3 + zf, 0.13],
      ].map(([x, y, z, t]) => [...H(x, y, z), t]),
      brow,
      12,
      6,
      0.77,
    )
    m.use('lid')
    m.line(
      [
        [18 * d, -1, 18 + zf * 0.6, 0.1],
        [28 * d, f ? 3.6 : 2.8, 20.1 + zf * 0.53, 0.64],
        [38 * d, f ? 3.6 : 3.1, 19.58 + zf * 0.7, f ? 1.19 : 0.76],
        [49 * d, 1.1, 13.81 + zf * 0.63, 0.15],
      ].map(([x, y, z, t]) => [...H(x, y, z), t]),
      color(hair, 1.15),
      9,
      5,
      0.84,
    )
    m.use('head')
    if (a.glasses) {
      const dark = a.rim ?? 0x292928
      for (let n = 0; n < 24; n++) {
        const p = (t) => {
          const v = (TAU * t) / 24,
            x = Math.cos(v),
            y = Math.sin(v),
            r = f ? 0.88 : 0.68
          return H(
            d * (34 + 29 * Math.sign(x) * Math.abs(x) ** r),
            -0.16 + 21 * Math.sign(y) * Math.abs(y) ** r,
            35 - x * 3 + y * 1.1,
          )
        }
        m.rod(p(n), p(n + 1), f ? 1.25 : 1.65, dark, 5)
      }
      m.line(
        [
          [60 * d, 9, 31, 1.2],
          [71 * d, 8, 23, 1.9],
          [79 * d, 12, -37, 1.54],
          [82 * d, 13, -85, 1.51],
          [82 * d, -6, -104, 0.68],
        ].map(([x, y, z, r]) => [...H(x, y, z), r]),
        dark,
        12,
        6,
      )
    }
  }
  if (a.glasses) m.rod(H(-7, 5, 38), H(7, 5, 38), 1.64, a.rim ?? 0x323233)
  hairstyle(m, a, top)
}
function hairstyle(m, a, top) {
  const { s, f, hair, cap, rng, style, pony } = a
  const H = (x, y, z) => [x, y + top, z + 77]
  const deep = f ? -81 : -89
  const side = s % 3 === 1 ? -1 : 1
  m.use('head')
  // A fitted, asymmetric cap of hair with a variable hairline.
  const n = 54,
    rings = 14,
    base = m.n
  for (let i = 0; i <= rings; i++)
    for (let j = 0; j < n; j++) {
      const u = (TAU * j) / n,
        front = Math.cos(u),
        t = i / rings
      const stop =
        2.48 -
        1.24 * clamp01((front + 0.274) / 1.07) -
        0.036 * Math.sin(u * 3 + s) * clamp01(front) -
        (pony ? 0.136 * clamp01((front - 0.82) * 5.56) : 0)
      const v = 0.001 + t * stop
      const scale = 1 + 0.006 * Math.sin(u * 9 + v * 2)
      const x = (f ? 88 : 89) * Math.sin(u) * Math.sin(v) * scale
      const y = 3 + (f ? 123 : 128) * Math.cos(v)
      const z = deep + Math.cos(u) * Math.sin(v) * (f ? 119 : 129) * scale
      // Lower sideburns sit in front of the ears.
      const line = clamp01((front - 0.15) / 0.34)
      m.vert(
        ...H(x, y - t ** 7 * line * clamp01((0.71 - front) * 8) * 14, z),
        color(hair, 0.88 + 0.11 * Math.sin(u * 9 + v) + 0.23 * Math.sin(v)),
      )
      if (i) {
        const p = base + n * (i - 1) + j,
          q = base + n * (i - 1) + ((j + 1) % n)
        m.i.push(p, p + n, q, p + n, q + n, q)
      }
    }
  m.ball(...H(0, 73, deep), 137, 96, 167, hair)
  for (const d of [-1, 1]) {
    m.line(
      [
        [d * 49, 83, -60, 13],
        [d * 69, 51, -42, 13],
        [d * 79, 18, -49, 8],
        [d * 76, -24, -52, 1],
      ].map(([x, y, z, r]) => [...H(x, y, z), r]),
      hair,
      11,
      6,
      0.84,
    )
  }
  if (pony) {
    const tail = f && style === 7
    m.ball(...H(0, 49, deep - 101), 78, 76, 73, hair)
    m.ball(...H(0, 32, deep - 117), 52, 35, 44, 0x4d5258)
    if (!tail)
      for (let i = 0; i < 10; i++) {
        const u = (i * TAU) / 10,
          d = Math.cos(u),
          q = Math.sin(u)
        m.line(
          [
            [d * 12, 39, -195, 12],
            [d * 18, 8, -217 + q * 14, 14],
            [d * 23, -73, -227 + q * 17, 14],
            [d * 27 - 17, -139, -216 + q * 19, 12],
            [d * 15 - 29, -188 - rng() * 43, -235 + q * 17, 0.5],
          ].map(([x, y, z, r]) => [...H(x, y, z), r]),
          color(hair, 0.82 + 0.27 * rng()),
          14,
          6,
        )
      }
  } else if (f) {
    for (let i = 0; i < 18; i++) {
      const u = lerp(0.95, TAU - 0.95, i / 17),
        d = Math.sin(u),
        q = Math.cos(u)
      m.line(
        [
          [d * 53, 94, deep + q * 58, 10],
          [d * 79, 55, deep + q * 96, 19],
          [d * 87, -46, deep + q * 99, 19],
          [d * 85, -127, deep + q * 100, 17],
          [d * 84, -169 - rng() * 28, deep + q * 104, 1],
        ].map(([x, y, z, r]) => [...H(x, y, z), r]),
        color(hair, 0.78 + 0.36 * rng()),
        12,
        6,
      )
    }
  }
  if (a.beanie) {
    const c = a.beanie
    m.loft(
      [
        [top + 15, 94, 136, 0, deep + 77],
        [top + 79, 99, 127, 0, deep + 77],
        [top + 135, 77, 101, -8, deep + 74],
        [top + 167, 46, 60, -14, deep + 65],
        [top + 176, 22, 32, -15, deep + 61],
        [top + 178, 4, 12, -15, deep + 65],
      ],
      c,
      { n: 48, flute: 0.031 },
    )
    m.loft(
      [
        [top + 16, 101, 139, 0, deep + 77],
        [top + 19, 103, 141, 0, deep + 77],
        [top + 62, 104, 137, 0, deep + 77],
        [top + 67, 100, 136, 0, deep + 77],
      ],
      color(c, 0.84),
      { n: 56, flute: 0.021 },
    )
    for (let i = 0; i < 64; i++) {
      const u = (i * TAU) / 64,
        d = Math.sin(u),
        q = Math.cos(u)
      m.rod(H(102 * d, 19, deep + q * 141), H(102 * d, 64, deep + q * 137), 1.26, color(c, 1.03), 5)
    }
    m.box(...H(0, 42, deep + 143), 52, 25, 3, 0xd4bea0)
    for (let j = 0; j < 3; j++)
      m.box(...H(-6 + j * 6, 43, deep + 145), 4, 13 - j * 3, 1, 0x443938, 0, 0, -0.13)
  } else if (!cap) {
    if (f && pony) {
      const split = style === 6 && s === 0 ? -0.17 : 0.153
      for (let d of [-1, 1])
        for (let j = 0; j < 14; j++) {
          const k = j / 13,
            u = split * 52
          const col = color(hair, 0.88 + rng() * 0.48)
          const p0 = [u + (7 + k * 29) * d, 108 - 15 * k, -88, 9]
          const p1 = [u + (11 + k * 28) * d, 104 - 17 * k, -31 + 27 * k, 13]
          const p2 = [u + (15 + k * 25) * d, 90 - 21 * k, 11 + 9 * k, 12]
          const p3 = [(49 + 8 * k) * d, 70 - 23 * k, 13 + 13 * k, 11]
          const p4 = [(68 + 5 * k) * d, 42 - 27 * k, 2 + 14 * k, 9]
          const p5 = [(77 + 4 * k) * d, 3 - 26 * k, -28 + 25 * k, 5]
          const p6 = [(77 + 4 * k) * d, -32 - 38 * rng(), -33 - 18 * rng(), 0.15]
          m.line(
            [p0, p1, p2, p3, p4, p5, p6].map(([x, y, z, r]) => [...H(x, y, z), r]),
            col,
            16,
            6,
            0.79,
          )
        }
    } else {
      const flavor = a.cut ?? (s + 3 * style) % 4
      for (let i = 0; i < 23; i++) {
        const k = i / 22,
          v = k * 2 - 1
        const col = color(hair, 0.89 + rng() * 0.42)
        const dx = side * v
        const sweep = flavor === 0 ? 10 : flavor === 1 ? -4 : flavor === 2 ? 18 : 13
        const length = f ? 22 + 6 * rng() : 15 + 5 * rng() + 8 * (flavor === 1) + 21 * (flavor === 2)
        const a0 = [dx * 41 - side * sweep * 0.95, 104 - 11 * v * v, -82, 11]
        const a1 = [dx * 55 - side * sweep * 0.97, 111 - 29 * v * v + 4 * rng(), -35 - 15 * v * v, 15]
        const a2 = [dx * 65 - side * sweep * 0.69, 89 - 36 * v * v + 5 * rng(), 2 - 24 * v * v, 15.5]
        const a3 = [dx * 69 + side * sweep * 0.31, 52 - 9 * v * v + 6 * rng(), 31 - 42 * v * v, 12]
        const a4 = [
          dx * 64 + side * sweep,
          length + 7 * Math.sin(k * 8 + s) + 8 * v * v,
          40 - 38 * v * v,
          1.03,
        ]
        m.line(
          [a0, a1, a2, a3, a4].map(([x, y, z, r]) => [...H(x, y, z), r]),
          col,
          13,
          7,
          0.841,
        )
      }
    }
    for (const sign of [-1, 1])
      for (let j = 0; j < (f ? 5 : 1); j++) {
        m.line(
          [
            [37 * sign, 76, -18, 5],
            [60 * sign, 59, 1 - j * 3, 5],
            [72 * sign, 21, -2 - j * 7, 3.8],
            [sign * (73 + j), -16 - j * 6, -12 - j * 4, 0.19],
          ].map(([x, y, z, r]) => [...H(x, y, z), r]),
          color(hair, 0.9 + rng() * 0.4),
          11,
          5,
        )
      }
  } else {
    const hat = a.hat ?? (style === 2 ? 0x262c2c : 0x344859)
    m.ball(...H(0, 74, deep + 3), 196, 155, 257, hat, 0, 0, 0, 22)
    m.ball(...H(0, 44, 41), 174, 11, 111, color(hat, 0.78), 0.12, 0, 0, 18)
    m.ball(...H(0, 150, deep), 17, 10, 17, hat)
    m.box(...H(1, 81, deep + 131), 26, 6, 2, a.hat ? 0x2f4748 : 0xdcded9)
    for (const d of [-1, 1])
      m.line(
        [
          [d * 58, 43, deep + 103, 1.6],
          [d * 51, 91, deep + 97, 1.2],
          [d * 31, 133, deep + 61, 1.3],
          [d * 3, 151, deep, 1.24],
        ].map(([x, y, z, t]) => [...H(x, y, z), t]),
        color(hat, 0.64),
        12,
        6,
      )
    m.box(...H(-6, 87, deep + 131), 7, 9, 1, 0xe9aa73)
  }
  if (style === 5) {
    for (let d of [-1, 1]) {
      m.ball(...H(100 * d, -4, -74), 44, 99, 84, 0x282b2d)
      m.ball(...H(119 * d, -4, -74), 18, 74, 67, 0x697072)
      m.ball(...H(125 * d, -4, -74), 10, 57, 52, 0x34383b)
    }
    m.line(
      [
        [-109, 1, -73, 7],
        [-103, 93, -81, 7],
        [-58, 137, -78, 10],
        [0, 148, -76, 11],
        [58, 137, -78, 10],
        [103, 93, -81, 7],
        [109, 1, -73, 7],
      ].map(([x, y, z, r]) => [...H(x, y, z), r]),
      0x282a2e,
      32,
      7,
      1.7,
    )
  }
}
