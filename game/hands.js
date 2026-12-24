import { T, V, clamp, lerp } from './kit.js'
import { color, bytes } from './rig.js'
import data from './art/crew.json'

// Landmarks of the thumb, index, middle, ring and little fingers. The neutral
// meshes and these joint positions share the same CC0 MakeHuman coordinate frame.
const joints = {
  male: [
    [
      [3, -41, 30],
      [-19, -57, 52],
      [-34, -89, 75],
      [-46, -116, 84],
    ],
    [
      [17, -115, 36],
      [15, -144, 42],
      [7, -169, 45],
      [-5, -196, 48],
    ],
    [
      [23, -114, 7],
      [19, -152, 3],
      [11, -183, 2],
      [0, -211, 0],
    ],
    [
      [23, -109, -16],
      [21, -141, -25],
      [15, -169, -30],
      [4, -196, -37],
    ],
    [
      [17, -100, -38],
      [13, -123, -46],
      [6, -138, -52],
      [-1, -158, -59],
    ],
  ],
  female: [
    [
      [3, -35, 26],
      [-17, -49, 45],
      [-30, -76, 64],
      [-41, -100, 72],
    ],
    [
      [15, -99, 31],
      [13, -124, 36],
      [6, -145, 39],
      [-5, -170, 42],
    ],
    [
      [21, -98, 6],
      [16, -131, 3],
      [10, -158, 2],
      [0, -183, 0],
    ],
    [
      [21, -94, -13],
      [18, -122, -21],
      [12, -145, -26],
      [4, -169, -32],
    ],
    [
      [15, -86, -32],
      [12, -106, -40],
      [6, -119, -45],
      [0, -137, -51],
    ],
  ],
}
const cache = new Map()
const unit = (x) => clamp(x, 0, 1)
const digit = (s, i, k) => 'digit' + s + '_' + i + '_' + k
function profile(sex) {
  if (cache.has(sex)) return cache.get(sex)
  const f = sex === 'female',
    scale = f ? 0.95 : 0.898
  const [v, i] = data[sex].hand
  const vertices = new Int16Array(bytes(v))
  const index = new Uint16Array(bytes(i))
  const bones = joints[sex]
  const points = []
  for (let j = 0; j < vertices.length; j += 3) {
    const x = vertices[j] * 0.01,
      y = vertices[j + 1] * 0.01,
      z = vertices[j + 2] * 0.01
    let near = Infinity,
      which = 0,
      where = -1
    for (let d = 0; d < 5; d++)
      for (let k = 0; k < 3; k++) {
        const a = bones[d][k],
          b = bones[d][k + 1]
        const u = b[0] - a[0],
          w = b[1] - a[1],
          v = b[2] - a[2]
        const px = x - a[0],
          py = y - a[1],
          pz = z - a[2]
        const t = (px * u + py * w + pz * v) / (u * u + w * w + v * v)
        const r = unit(t)
        const l = (px - u * r) ** 2 + (py - w * r) ** 2 + (pz - v * r) ** 2
        if (l < near) {
          near = l
          which = d
          where = k + clamp(t, -0.8, 1.8)
        }
      }
    const cut = clamp(Math.round(where), 0, 2)
    const mix = unit(0.5 + (where - cut) * 2.06) * unit((53 - Math.sqrt(near)) / 26)
    const coverage =
      which === 0 ? unit((z - 27) / 21) * unit((25 - x) / 22) : unit((-y - (f ? 75 : 87)) / 20)
    const flare = unit((y + 11) / 43)
    const cuff = 1 - 0.317 * flare
    points.push([
      (x + 12 * flare) * scale * cuff,
      y * scale,
      z * scale * cuff,
      which,
      cut,
      coverage * mix,
      1 - unit((y - 7) / 36) * 0.174 - unit((-y - 125) / 81) * 0.059,
    ])
  }
  const value = { points, bones, index, scale }
  cache.set(sex, value)
  return value
}
export function hand(m, a, s, x0, y0, z0) {
  const { points, bones, index, scale } = profile(a.f ? 'female' : 'male')
  const top = 'hand' + s
  for (let i = 0; i < 5; i++)
    for (let k = 0; k < 3; k++) {
      const [x, y, z] = bones[i][k]
      m.bone(
        digit(s, i, k),
        k === 0 ? top : digit(s, i, k - 1),
        x0 + x * s * scale,
        y0 + y * scale,
        z0 + z * scale,
      )
    }
  const start = m.n
  for (const [x, y, z, i, k, mix, value] of points) {
    if (y > -16) {
      m.use(top, 'elbow' + s)
      const fore = unit((y + 16) / 44)
      m.vert(x0 + x * s, y0 + y, z0 + z, color(a.skin, value), fore * fore * (3 - 2 * fore))
    } else {
      m.use(k === 0 ? top : digit(s, i, k - 1), digit(s, i, k))
      m.vert(x0 + x * s, y0 + y, z0 + z, color(a.skin, value), mix)
    }
  }
  for (let j = 0; j < index.length; j += 3) {
    const u = index[j],
      v = index[j + 1]
    m.i.push(start + (s < 0 ? v : u), start + (s < 0 ? u : v), start + index[j + 2])
  }
  m.surfaces.push([start, m.n, 1])
}
// Constrained finger poses, fitted offline to the housing, shutter, zoom ring
// and flight sticks. A preset describes one full wrist and 15 local XYZ angles.
// Only the flight controls are symmetric. A camera is held asymmetrically.
const fitted = {
  release: {
    wrist: [-0.1097, 1.1187, 0.1266, -1.6308, 0.1046, 0.0209],
    curl: [
      [
        [0.5263, 0.0852, 0.5089],
        [0.6133, 0.9186, 0.3118],
        [0.2081, 0.0101, -0.1304],
      ],
      [
        [-0.4271, -0.0853, 0.4725],
        [-0.0089, 0.006, 0.6552],
        [0.0064, 0.0082, 0.4739],
      ],
      [
        [0.0037, 0.0334, 0.3791],
        [-0.0003, 0.0026, 0.6892],
        [0.0027, 0.0015, 0.542],
      ],
      [
        [0.11, -0.0874, 0.4541],
        [-0.0084, -0.0108, 0.397],
        [-0.0055, -0.0079, 0.4358],
      ],
      [
        [0.1417, -0.0271, 0.2662],
        [-0.0172, -0.0052, 0.3222],
        [-0.0054, -0.0035, 0.2913],
      ],
    ],
  },
  barrel: {
    wrist: [0.0812, 1.061, 0.2311, 0.0875, 0.5502, -1.6735],
    curl: [
      [
        [0.2099, -0.2636, -0.1997],
        [-0.1382, 0.0817, -0.2008],
        [-0.0614, 0.0293, -0.1685],
      ],
      [
        [0.4958, -0.1746, 0.0099],
        [0.0736, -0.0269, -0.0903],
        [0.0218, -0.0131, -0.2133],
      ],
      [
        [0.265, -0.109, -0.2412],
        [0.021, -0.0072, -0.3553],
        [-0.0016, 0.0014, -0.3306],
      ],
      [
        [0.2323, -0.0491, -0.3735],
        [0.0143, -0.0017, -0.3473],
        [-0.007, 0.0046, -0.2788],
      ],
      [
        [0.2109, -0.1296, -0.2494],
        [0.0159, -0.0153, -0.2445],
        [0.0008, -0.0019, -0.2075],
      ],
    ],
  },
  stick: {
    wrist: [-0.1377, 1.0989, 0.1392, -1.5049, 0.2114, 0.0982],
    curl: [
      [
        [-0.6861, 0.6963, 0.2438],
        [0.0266, -0.2828, -0.3669],
        [0.4727, 0.1051, -0.1313],
      ],
      [
        [-0.0409, -0.0315, 0.19],
        [-0.0032, -0.004, 0.3285],
        [-0.0011, 0, 0.4045],
      ],
      [
        [0.029, -0.132, 0.3141],
        [-0.0086, -0.0185, 0.61],
        [-0.0113, -0.0084, 0.3336],
      ],
      [
        [0.0554, -0.2099, 0.3688],
        [-0.0042, -0.0281, 0.6471],
        [-0.0169, -0.0153, 0.3781],
      ],
      [
        [0.0724, -0.1754, 0.5786],
        [-0.0215, -0.0139, 0.4224],
        [-0.0092, -0.0057, 0.2864],
      ],
    ],
  },
}
const preset = (kind, s) => (kind === 'camera' ? (s < 0 ? fitted.release : fitted.barrel) : fitted.stick)
export function fingers(b, s, relax, hold, kind, wave = 0, press = 0) {
  const target = preset(kind, s)
  const mirror = kind === 'pilot' ? -s : 1
  const open = 1 - 0.88 * wave
  for (let i = 0; i < 5; i++) {
    const loose = relax * open * (0.72 + i * 0.091)
    for (let k = 0; k < 3; k++) {
      const seg = b[digit(s, i, k)]
      const [x, y, z] = target.curl[i][k]
      const ax = i ? (k === 0 ? (i - 2.4) * 0.055 : 0) : 0.093 * (k === 0 ? 1 : 0.61)
      const ay = i ? 0 : -s * 0.115 * open * (k === 0 ? 1.2 : 0.49)
      const az = i ? -s * loose * (k === 0 ? 0.37 : k === 1 ? 0.426 : 0.218) : s * 0.043
      seg.rotation.set(
        lerp(ax, x, hold) + (target === fitted.release && i === 1 && !k ? 0.022 * press * hold : 0),
        lerp(ay, y * mirror, hold),
        lerp(az, z * mirror, hold),
      )
    }
  }
}
const d = V(),
  e = V(),
  el = V(),
  w = V(),
  pole = V(),
  temp = V()
const q1 = new T.Quaternion(),
  q2 = new T.Quaternion(),
  q3 = new T.Quaternion(),
  qi = new T.Quaternion()
const orientation = new T.Euler()
const opposite = [...fitted.stick.wrist]
for (const i of [0, 4, 5]) opposite[i] *= -1
export function grip(kind, s) {
  return kind === 'pilot' && s === 1 ? opposite : preset(kind, s).wrist
}
// Solve the elbow from the intersection of the upper-arm and forearm spheres.
// The desired hand pose lives in the spine frame, just like the actual camera.
function reach(b, s, kind, weight, mount) {
  const [x, y, z, rx, ry, rz] = grip(kind, s)
  w.set(x, y, z + mount)
  q3.setFromEuler(orientation.set(rx, ry, rz, 'YXZ'))
  solveArm(b, s, weight)
}
function solveArm(b, s, weight) {
  const upper = b['arm' + s],
    fore = b['elbow' + s],
    hand = b['hand' + s]
  const a = upper.userData.base
  d.copy(w).sub(a)
  const D = d.length(),
    L = fore.position.length(),
    R = hand.position.length()
  d.multiplyScalar(1 / D)
  const along = clamp((L * L + D * D - R * R) / (0.0000001 + 2 * D), -L, L)
  const height = Math.sqrt(Math.max(0, L * L - along * along))
  pole.set(s * 0.588, -0.927, -0.739)
  pole.addScaledVector(d, -d.dot(pole)).normalize()
  el.copy(a).addScaledVector(d, along).addScaledVector(pole, height)
  q1.setFromUnitVectors(temp.copy(fore.position).normalize(), e.copy(el).sub(a).normalize())
  q2.setFromUnitVectors(temp.copy(hand.position).normalize(), e.copy(w).sub(el).normalize())
  upper.quaternion.slerp(q1, weight)
  fore.quaternion.slerp(qi.copy(q1).invert().multiply(q2), weight)
  hand.quaternion.slerp(qi.copy(q2).invert().multiply(q3), weight)
}
// Typing fixes each wrist to the table while the shoulders turn. The
// fingertips follow alternating short keypresses against a shared key plane.
const spineFromSeat = new T.Matrix4()
const tiltFromSeat = new T.Quaternion()
export function keyboardHands(b, tall, keys, t, typing, thinking, attention) {
  b.root.updateMatrix()
  b.spine.updateMatrix()
  spineFromSeat.multiplyMatrices(b.root.matrix, b.spine.matrix).invert()
  tiltFromSeat.setFromRotationMatrix(spineFromSeat)
  for (const s of [-1, 1]) {
    const mouse = s === -1 ? thinking * keys.mouse : 0
    const tap = Math.cos(t * (16.9 + 1.338 * s) + 2.72 * s) * typing
    const anchor = keys.x + (keys.wide ? 0.105 : 0.091) * s
    const lift = 0.0235 + 0.033 * (tall - 1) + 0.005 * mouse + 0.0016 * tap + 0.0015 * attention
    const wrist = keys.z - (0.154 * tall + 0.008) + 0.008 * Math.cos(t * 1.94 + s)
    w.set(anchor - 0.145 * mouse, keys.y + lift, wrist - 0.02 * attention)
      .multiplyScalar(1 / tall)
      .applyMatrix4(spineFromSeat)
      .add(b.spine.userData.base)
    q3.setFromEuler(orientation.set(-1.48 - 0.022 * tap, -s * 1.478, s * 0.2, 'XYZ')).premultiply(
      tiltFromSeat,
    )
    solveArm(b, s, 1)
    fingers(b, s, 0.369 + 0.032 * mouse, 0, null)
    b[digit(s, 0, 0)].rotation.z += 0.191 * s
    b[digit(s, 0, 0)].rotation.y += 0.081 * s
    for (let i = 1; i <= 4; i++) {
      const press = typing * Math.max(0, Math.cos(t * (13 + i * 0.883) + i * 2.2 + s * 1.71)) ** 4
      b[digit(s, i, 1)].rotation.z -= s * press * 0.089
      b[digit(s, i, 0)].rotation.z -= s * ((i === 4 ? 0.024 : 0.168) + press * 0.041)
    }
  }
}
export function handle(b, a, s, phase, wave, walk, air, sit, gesture) {
  const kind = a.id !== 'zhi' && a.style === 2 ? 'camera' : a.style === 4 ? 'pilot' : null
  const strength = kind ? (1 - unit(wave)) * (1 - unit(sit)) * (1 - unit(air)) : 0
  if (strength > 0.001) reach(b, s, kind, strength, a.mount ?? 0)
  const rest = clamp(
    0.523 + 0.137 * Math.sin(phase * 1.127 + s * 1.21) + 0.31 * walk - 0.237 * gesture,
    0.146,
    1,
  )
  fingers(b, s, rest, strength, kind, wave)
}
