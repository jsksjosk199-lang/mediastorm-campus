import { fitOptics } from './optical-glass.js'
import { clamp, TAU, random } from './kit.js'
import { color, mix } from './rig.js'

// All characters use fictional designs. Profiles change the proportions of the
// whole face, including the moving eyelids. Never use scans of a cast member.
// Jaw, length, cheekbone, nose, eye distance, lift, lips, chin, brow, complexion.
const profiles = {
  he: [-0.043, -0.021, 0.016, 0.8, 1.2, 1.35, -0.1, -0.14, 2.7, 0xffcbb0],
  lin: [-0.024, 0.017, -0.045, 2.8, -0.8, 0.58, 0.02, 0.04, 1.4, 0xe6b198],
  miao: [-0.097, -0.044, 0.007, -2.2, 0.1, 1.96, -0.07, -0.09, -0.8, 0xeeb698],
  yan: [0.083, 0.003, 0.026, 3.7, 1.9, -0.45, 0.12, 0.06, -0.4, 0xd59c7a],
  qiu: [0.01, -0.029, 0.048, -2.8, -1.0, 1.14, -0.18, -0.14, 0.2, 0xf3c9ae],
  bo: [-0.059, 0.054, -0.034, 1.7, 0.7, 0.87, 0.0, 0.07, 1.4, 0xe2ad8b],
  li: [-0.081, 0.01, -0.022, -1.3, -1.6, 1.31, 0.05, -0.03, 1.7, 0xeab69f],
  gao: [0.105, 0.022, 0.049, 3.1, 0.4, 0.15, 0.13, 0.09, -1.8, 0xc79175],
  su: [0.008, -0.01, 0.052, -1.4, 2.3, 1.04, -0.09, -0.03, -0.8, 0xe4ad94],
  ran: [-0.11, 0.008, -0.013, 2.3, 0.6, 1.35, 0.11, 0.04, 2.1, 0xeebd9e],
  ke: [0.04, -0.027, -0.013, -2.6, 0.6, 1.46, -0.05, -0.07, -1.7, 0xe5ac84],
  zhi: [-0.067, 0.027, 0.023, 2.9, -2.0, 0.88, 0.03, 0.08, 1.3, 0xdba589],
}
const mix01 = (x) => clamp(x, 0, 1)
const bell = (u) => Math.exp(-u * u)
const gradient = (x, low, high) => {
  const t = mix01((x - low) / (high - low))
  return t * t * (3 - 2 * t)
}
// Resting commissure, Cupid's bow, upper/lower fullness, asymmetric lift,
// response of the smile. These controls are independent of skin colour.
const lipsByFace = {
  he: [-0.71, 0.49, 0.32, 0.54, 0.19, 0.91],
  lin: [-0.14, 0.68, -0.16, 0.41, -0.38, 0.86],
  miao: [0.44, 0.82, 0.33, 0.79, -0.13, 0.97],
  yan: [-1.03, 0.44, -0.32, 0.23, 0.28, 0.91],
  qiu: [-0.59, 0.51, 0.43, 0.27, 0.31, 1.17],
  bo: [-0.85, 0.81, 0.19, -0.12, -0.18, 0.74],
  li: [0.16, 0.67, 0.51, 0.89, -0.16, 0.84],
  gao: [-1.38, 0.25, -0.28, -0.08, -0.25, 0.86],
  su: [-0.31, 0.39, -0.41, 0.78, 0.28, 1.11],
  ran: [-0.35, 0.66, 0.54, 0.31, 0.23, 1.2],
  ke: [0.24, 0.49, -0.31, 0.44, 0.33, 1.05],
  zhi: [-0.15, 0.91, 0.48, 0.66, -0.46, 0.76],
}
export function identity(a) {
  const seed = a.s * 197 + a.style * 3991 + (a.id ? 200967 : 782)
  const r = random(seed)
  const val = profiles[a.id] || [
    (r() - 0.5) * 0.17,
    (r() - 0.5) * 0.07,
    (r() - 0.5) * 0.08,
    (r() - 0.4) * 6,
    (r() - 0.5) * 4.4,
    r() * 1.7,
    (r() - 0.5) * 0.19,
    (r() - 0.5) * 0.21,
    r() * 3 - 1.3,
    a.skin,
  ]
  const [jaw, length, cheekbone, nose, distance, lift, lips, chin, brow, skin] = val
  const lipSeed = random(seed + 65537)
  const [corner, tubercle, upper, pad, skew, liftScale] = lipsByFace[a.id] || [
    1.6 * lipSeed() - 1.27,
    0.32 + lipSeed() * 0.57,
    lipSeed() - 0.38,
    lipSeed() - 0.09,
    lipSeed() * 0.87 - 0.44,
    0.74 + lipSeed() * 0.4,
  ]
  return {
    corner,
    tubercle,
    upper,
    pad,
    skew,
    liftScale,
    jaw,
    length,
    cheekbone,
    nose,
    distance,
    lift,
    lips,
    chin,
    brow,
    skin,
    eyelid: (a.f ? 0.089 : 0.154) + (r() - 0.42) * 0.17,
    width: 0.035 + r() * 0.107,
    iris: a.f ? 5.985 : 5.795,
    asym: (r() - 0.5) * 0.8,
    tilt: (r() - 0.34) * 2,
    mouth: (r() - 0.35) * 2.1,
    seed,
  }
}

// Coordinates are in mm. Compact, overlapping deformation fields keep the
// original topology, including tear ducts, inner mouth and the jaw hinge.
export function shapeFace(m, a, first, top) {
  const f = a.features
  const lip = a.f ? -73 : -81
  const mastoid = a.f ? -68 : -79
  for (let i = first * 3; i < m.v.length; i += 3) {
    let x = m.v[i] * 1000,
      y = m.v[i + 1] * 1000 - top,
      z = m.v[i + 2] * 1000 - 77
    const u = Math.abs(x),
      s = Math.sign(x),
      depth = gradient(z, -64, -4)
    const optics = i >= m.irisLo * 3 && i < m.irisHi * 3
    const eye = bell((u - 33) / 20.5) * bell(y / 17) * gradient(z, -9, 9)
    const cheek = bell((y + 39) / 44) * gradient(u, 14, 52) * gradient(z, -111, -9)
    const jaw = bell((y + 82) / 45) * gradient(u, 16, 63) * gradient(z, mastoid, -9)
    const lips = bell((y - lip) / 21) * bell(u / 32) * gradient(z, 0, 18)
    const tip = bell(u / 14.5) * bell((y + 42) / 24) * gradient(z, 10, 27)
    const behind = gradient(z, -163, -38)
    x += s * f.distance * eye + x * (f.jaw * jaw + f.cheekbone * cheek + (f.lips * 0.76 + 0.038) * lips)
    x += (x - s * 33) * (optics ? 0.028 : f.width) * eye
    y += (y + 1.1) * (optics ? 0.036 : f.eyelid) * eye + ((f.tilt * (u - 32)) / 14 + f.asym * s) * eye
    y += (optics ? 0.246 : 0.569) * f.lift * bell((u - 31) / 20) * bell((y - 1.6) / 7) * gradient(z, 9, 16)
    y += f.length * y * behind * gradient(-y, 3, 61) + f.chin * (y + 88) * gradient(-y, 88, 116) * depth
    y -= (y - lip) * lips * (a.f ? 0.163 : 0.214)
    y += f.mouth * lips + 0.28 * s * bell((u - 22) / 12) * lips
    z += f.nose * tip + f.nose * 0.36 * bell(u / 15) * bell((y + 7) / 38) * depth
    z += f.chin * 35 * bell((y + 108) / 18) * bell(u / 25) * depth
    z -= 2.35 * lips
    z += 1.6 * bell((u - 50) / 18) * bell((y + 28) / 18) * depth
    z += s * f.asym * cheek * 1.5
    m.v[i] = x * 0.001
    m.v[i + 1] = (top + y) * 0.001
    m.v[i + 2] = (77 + z) * 0.001
  }
}

export function spectacles(m, a, H) {
  if (!a.glasses) return
  const f = a.f
  const dark = a.rim ?? (a.id === 'bo' ? 0x4d4037 : 0x282828)
  const pwr = a.id === 'he' ? 0.97 : a.id === 'gao' ? 0.61 : f ? 0.84 : 0.745
  const radius = a.id === 'lin' ? 1.52 : f ? 0.872 : 1.16
  const silver = mix(0xb9a780, dark, 0.47)
  const seg = 36
  fitOptics(m, a, pwr, seg)
  // Continuous frame rings with a soft highlight along the upper edge.
  for (const s of [-1, 1]) {
    const start = m.n
    const tube = 7
    for (let j = 0; j < seg; j++) {
      const t = (TAU * j) / seg
      const x = Math.cos(t),
        y = Math.sin(t)
      const u = Math.sign(x) * Math.abs(x) ** pwr,
        v = Math.sign(y) * Math.abs(y) ** pwr
      const w = radius * (1 + 0.19 * y)
      for (let k = 0; k < tube; k++) {
        const d = (TAU * k) / tube
        const xo = (29.35 + w * Math.cos(d)) * u,
          yo = (a.id === 'he' ? 22.53 : 20.7) + w * Math.cos(d)
        m.vert(
          ...H(s * (34.69 + xo), yo * v + -1.11, 35.4 - 3.61 * u + 1.5 * v + w * Math.sin(d)),
          color(dark, 0.78 + 0.29 * y + 0.13 * Math.sin(d)),
        )
        let a0 = start + j * tube + k,
          b0 = start + ((j + 1) % seg) * tube + k
        let a1 = start + j * tube + ((k + 1) % tube),
          b1 = start + ((j + 1) % seg) * tube + ((k + 1) % tube)
        if (s === 1) m.i.push(a0, b0, a1, a1, b0, b1)
        else m.i.push(a0, a1, b0, a1, b1, b0)
      }
    }
    m.line(
      [
        [63, 5, 33, 1],
        [71, 6, 26, 1.95],
        [79, 11, -42, 1.54],
        [82, 14, -86, 1.77],
        [83, -7, -103, 1.18],
      ].map(([x, y, z, r]) => [...H(x * s, y, z), r]),
      dark,
      18,
      6,
      0.86,
    )
    m.box(...H(66 * s, 6.25, 32.9), 4.69, 3.65, 3.88, silver, 0, s * 0.33)
    m.rod(H(66.83 * s, 4.18, 33.87), H(66.83 * s, 8.23, 33.87), 0.736, 0x969695, 9)
    m.ball(...H(66.07 * s, 6.21, 35.02), 1.21, 1.21, 0.492, 0xb3aaa1, 0, 0, 0, 9)
    m.rod(H(5.3 * s, 5.87, 39.24), H(9.74 * s, -4, 29), 0.91, silver, 6)
    m.ball(...H(10.2 * s, -5, 27.2), 4.05, 9.6, 3.82, 0xd0ac92, 0.05, -0.22 * s, -0.13 * s, 8)
  }
  m.line(
    [
      [-7, 6.11, 38.93, 1.05],
      [0, 8, 39.88, 1.23],
      [7, 6.11, 38.93, 1.05],
    ].map(([x, y, z, r]) => [...H(x, y, z), r]),
    dark,
    10,
    6,
  )
}
