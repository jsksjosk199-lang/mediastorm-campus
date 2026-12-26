import { T, V, clamp, lerp } from './kit.js'
import { padArrival, capTravel } from './attention.js'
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
  // Store a small local coordinate frame per fingertip in the existing
  // surface attribute. These coordinates follow both skinning and grip.
  const marks = new Uint16Array(vertices.length)
  const axes = bones.map((chain, i) => {
    const tip = V(...chain[3])
    const dir = tip
      .clone()
      .sub(V(...chain[2]))
      .normalize()
    const normal = V(1, 0, i ? 0 : 0.96)
    normal.addScaledVector(dir, -normal.dot(dir)).normalize()
    return { tip, dir, normal, side: V().crossVectors(dir, normal) }
  })
  const fromTip = V()
  const encode = (v) => Math.round(unit(v * 0.5 + 0.5) * 65535)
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
    // The web is close to the thumb bones in Euclidean distance but
    // still belongs to the palm. Ease its weight across the thenar pad.
    const pad = which ? 1 : unit((29 - Math.sqrt(near)) / 16)
    const thumb = which ? 1 : unit((z - 24) / 28) * unit((19 - x) / 26) * pad
    const { tip, dir, normal, side } = axes[which]
    fromTip
      .set(x, y, z)
      .sub(tip)
      .multiplyScalar(f ? 1.14 : 1)
    const width = [7.46, 5.614, 6.04, 5.778, 4.951][which]
    const shift = [-4.3, -2.24, -0.27, -0.4, 0.29][which]
    const bed = [7.47, 6.896, 8.252, 6.689, 5.931][which]
    const half = [7.51, 6.085, 6.798, 6.42, 5.773][which]
    marks[j] = encode((fromTip.dot(side) - shift) / (3 * width))
    marks[j + 1] = encode((fromTip.dot(dir) + bed) / (10 * half))
    marks[j + 2] = encode(fromTip.dot(normal) / 12)
    const joint = Math.exp(-(((where - Math.round(where)) / 0.205) ** 2))
    const warm = coverage * (0.112 * joint + 0.036 + 0.055 * unit(where - 1.65))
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
      warm,
      thumb,
    ])
  }
  const value = { points, bones, index, scale, marks }
  cache.set(sex, value)
  return value
}
function weldCuff(m, s, start) {
  const { table, joints } = m.cuffs
  const edge = new Set(table.edge)
  const wrist = m.b['hand' + s].userData.index
  const fore = m.b['elbow' + s].userData.index
  for (const [j, left, right] of table.pairs) {
    const i = start + j,
      other = m.cuffs.start + (s < 0 ? left : right)
    const rim = edge.has(j)
    const t = unit((m.v[3 * i + 1] - 0.861) / 0.031)
    const mix = rim ? 1 : t * t * (3 - 2 * t)
    // Separate copies on the UV seam let the skin and nail shaders
    // use their own coordinates. Positions and weights must agree.
    for (let k = 0; k < 3; k++) {
      m.v[3 * i + k] = lerp(m.v[3 * i + k], m.v[3 * other + k], mix)
      m.c[3 * i + k] = lerp(m.c[3 * i + k], m.c[3 * other + k], mix)
    }
    if (rim) {
      for (let k = 0; k < 4; k++) {
        m.skin[4 * i + k] = m.skin[4 * other + k]
        m.weights[4 * i + k] = m.weights[4 * other + k]
      }
      joints.push([i, other])
    } else if (mix > 0) {
      m.skin[4 * i] = wrist
      m.skin[4 * i + 1] = fore
      m.weights[4 * i + 1] = lerp(m.weights[4 * i + 1], 1, mix)
      m.weights[4 * i] = 1 - m.weights[4 * i + 1]
      m.weights[4 * i + 2] = m.weights[4 * i + 3] = 0
    }
  }
}
export function hand(m, a, s, x0, y0, z0) {
  const { points, bones, index, scale, marks } = profile(a.f ? 'female' : 'male')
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
  for (const [x, y, z, i, k, mix, value, warm, thumb] of points) {
    const pigment = color(a.skin, value)
    pigment.g *= 1 - warm
    pigment.b *= 1 - warm * 1.17
    if (y > -16) {
      m.use(top, 'elbow' + s)
      const fore = unit((y + 16) / 44)
      m.vert(x0 + x * s, y0 + y, z0 + z, pigment, fore * fore * (3 - 2 * fore))
    } else {
      m.use(k === 0 ? top : digit(s, i, k - 1), digit(s, i, k))
      m.vert(x0 + x * s, y0 + y, z0 + z, pigment, mix)
      if (!i && thumb < 1) {
        const base = m.weights.length - 4
        m.skin[base + 2] = m.b[top].userData.index
        m.weights[base] *= thumb
        m.weights[base + 1] *= thumb
        m.weights[base + 2] = 1 - thumb
      }
    }
  }
  for (let j = 0; j < index.length; j += 3) {
    const u = index[j],
      v = index[j + 1]
    m.i.push(start + (s < 0 ? v : u), start + (s < 0 ? u : v), start + index[j + 2])
  }
  if (m.cuffs) weldCuff(m, s, start)
  if (!m.hands) m.hands = []
  m.hands.push({ start, marks })
}
// Constrained finger poses, fitted offline to the housing, shutter, zoom ring
// and flight sticks. A preset describes one full wrist and 15 local XYZ angles.
// Only the flight controls are symmetric. A camera is held asymmetrically.
const fitted = {
  release: {
    wrist: [-0.12258, 1.115423, 0.133679, -1.70327, 0.16356, 0.08121],
    curl: [
      [
        [0.1523, -0.04154, 0.99495],
        [0.96536, 0.53131, 0.19748],
        [-0.29187, -0.30318, -0.46251],
      ],
      [
        [-0.42807, -0.06138, 0.40285],
        [-0.00546, 0.01422, 0.6579],
        [0.01047, 0.01125, 0.50887],
      ],
      [
        [0.00918, 0.05962, 0.26115],
        [-0.00053, 0.00408, 0.70461],
        [0.00255, 0.00199, 0.54195],
      ],
      [
        [0.13128, -0.06894, 0.3443],
        [-0.00404, -0.0111, 0.3634],
        [-0.00531, -0.00786, 0.44264],
      ],
      [
        [0.13661, 0.00524, 0.0757],
        [-0.01638, -0.00231, 0.22189],
        [-0.00485, -0.00397, 0.29422],
      ],
    ],
  },
  barrel: {
    wrist: [0.103235, 1.021915, 0.238585, 0.20118, 0.44601, -1.87773],
    curl: [
      [
        [0.4585, -0.40752, -0.00467],
        [-0.08186, 0.05725, -0.09069],
        [-0.05463, 0.02525, -0.12177],
      ],
      [
        [0.5368, -0.15418, 0.1357],
        [0.08293, -0.02491, -0.00315],
        [0.02536, -0.01395, -0.19546],
      ],
      [
        [0.26261, -0.14859, -0.0415],
        [0.02441, -0.01519, -0.15814],
        [-0.00015, -0.00173, -0.23275],
      ],
      [
        [0.16493, -0.10626, -0.14149],
        [0.00797, -0.01725, -0.10793],
        [-0.00983, -0.00484, -0.19202],
      ],
      [
        [0.18315, -0.16793, -0.0044],
        [0.01456, -0.02161, -0.08252],
        [0.00041, -0.00282, -0.14488],
      ],
    ],
  },
  stick: {
    wrist: [-0.137323, 1.117, 0.138111, -1.43429, 0.12972, 0.06598],
    curl: [
      [
        [-0.72723, 0.57023, 0.26141],
        [-0.01456, -0.29637, -0.02873],
        [0.46062, 0.0852, -0.02521],
      ],
      [
        [0.07003, -0.03663, -0.03324],
        [0.00485, -0.00121, 0.24281],
        [-0.00106, 0.00035, 0.42248],
      ],
      [
        [-0.00018, -0.13326, 0.40885],
        [-0.00949, -0.01589, 0.62257],
        [-0.01086, -0.008, 0.32961],
      ],
      [
        [0.03336, -0.26164, 0.55847],
        [-0.00735, -0.03604, 0.73777],
        [-0.0178, -0.01619, 0.38046],
      ],
      [
        [0.07957, -0.2482, 0.77631],
        [-0.02483, -0.02884, 0.55885],
        [-0.01203, -0.00918, 0.34335],
      ],
    ],
  },
}
const preset = (kind, s) => (kind === 'camera' ? (s < 0 ? fitted.release : fitted.barrel) : fitted.stick)
export function fingers(b, s, relax, hold, kind, wave = 0, press = 0, typing = false) {
  const target = preset(kind, s)
  const mirror = kind === 'pilot' ? -s : 1
  const open = 1 - 0.88 * wave
  for (let i = 0; i < 5; i++) {
    const loose = relax * open * (typing ? 0.72 + i * 0.091 : 0.61 + i * 0.154)
    // A neutral mesh already has space between its fingers. Gather them
    // toward the middle finger when relaxed and open them to wave.
    const fan = typing ? 0.055 : lerp(-0.09, 0.092, wave)
    for (let k = 0; k < 3; k++) {
      const seg = b[digit(s, i, k)]
      const [x, y, z] = target.curl[i][k]
      const ax = i ? (k === 0 ? (i - 2.4) * fan : 0) : 0.093 * (k === 0 ? 1 : 0.61)
      const ay = i ? 0 : -s * 0.115 * open * (k === 0 ? 1.2 : 0.49)
      const bend = typing
        ? k === 0
          ? 0.37
          : k === 1
            ? 0.426
            : 0.218
        : k === 0
          ? 0.378
          : k === 1
            ? 0.549
            : 0.288
      const az = i ? -s * loose * bend : s * (typing ? 0.043 : 0.061 + 0.026 * relax)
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
function reach(b, s, kind, weight, mount, release) {
  const [x, y, z, rx, ry, rz] = grip(kind, s)
  const controller = kind === 'pilot'
  w.set(
    x + s * 0.113 * release,
    y + (controller ? 0.004 : 0.024) * release,
    z + mount + (controller ? 0.057 : 0.008) * release,
  )
  q3.setFromEuler(orientation.set(rx, ry, rz, 'YXZ'))
  solveArm(b, s, weight)
}
function solveArm(b, s, weight, spread = 0.588) {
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
  pole.set(s * spread, -0.927, -0.739)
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
// Local offsets fitted to the curved right-handed shell on the white desk.
// The index has a little remaining travel. The middle finger already rests.
const shellGrip = [
  [0.045, 0.08],
  [0.15, -0.06],
  [-0.085, -0.06],
  [-0.15, 0.16],
  [-0.25, 0.27],
]
const spineFromSeat = new T.Matrix4()
const tiltFromSeat = new T.Quaternion()
export function keyboardHands(
  b,
  tall,
  keys,
  t,
  typing,
  thinking,
  attention,
  transport = 0,
  pointer = null,
) {
  b.root.updateMatrix()
  b.spine.updateMatrix()
  spineFromSeat.multiplyMatrices(b.root.matrix, b.spine.matrix).invert()
  tiltFromSeat.setFromRotationMatrix(spineFromSeat)
  for (const s of [-1, 1]) {
    const grip = s === -1 && pointer
    const mouse = grip ? grip.grip : s === -1 ? thinking * keys.mouse : 0
    const pressBar = s === 1 && keys.editing ? transport : 0
    const arrive = padArrival(pressBar)
    const type = typing * (1 - mouse) * (1 - arrive)
    const tap = Math.cos(t * (16.9 + 1.338 * s) + 2.72 * s) * type
    const anchor = keys.x + (keys.wide ? 0.105 : 0.091) * s
    const lift = 0.0235 + 0.033 * (tall - 1) + 0.005 * mouse + 0.0016 * tap + 0.0015 * attention
    const wrist = keys.z - (0.154 * tall + 0.008) + 0.008 * (1 - attention) * Math.cos(t * 1.94 + s)
    const reach = wrist - 0.02 * attention
    const surf = grip?.lift || 0
    const dx = grip ? 0.99672 * grip.x + 0.08091 * grip.z : 0
    const dz = grip ? 0.08091 * grip.x - 0.99672 * grip.z : 0
    w.set(
      anchor - (grip ? 0.17303 + dx : 0.145) * mouse,
      keys.y +
        lerp(grip ? lerp(lift, 0.0185, mouse) + 0.027 * surf : lift, 0.02964, arrive) -
        capTravel(pressBar),
      lerp(lerp(reach, 0.35896 + dz, grip ? mouse : 0), 0.32335, arrive),
    )
      .multiplyScalar(1 / tall)
      .applyMatrix4(spineFromSeat)
      .add(b.spine.userData.base)
    q3.setFromEuler(orientation.set(-1.48 - 0.022 * tap, -s * 1.478, s * 0.2, 'XYZ')).premultiply(
      tiltFromSeat,
    )
    solveArm(b, s, 1)
    fingers(b, s, 0.369 + (grip ? 0.085 : 0.032) * mouse, 0, null, 0, 0, true)
    b[digit(s, 0, 0)].rotation.z += 0.191 * s
    b[digit(s, 0, 0)].rotation.y += 0.081 * s
    if (arrive > 0) {
      // Keep the thenar pad clear; only the last phalanx depresses Space.
      const base = b[digit(s, 0, 0)].rotation
      base.x -= 0.1 * arrive
      base.z -= 0.14 * arrive
      b[digit(s, 0, 1)].rotation.z -= 0.0504 * arrive
    }
    if (grip && mouse > 0) {
      for (let i = 0; i < 5; i++) {
        const [splay, curl] = shellGrip[i]
        const base = b[digit(s, i, 0)].rotation
        base.x += (splay - (i ? (i - 2.4) * 0.071 : 0)) * mouse
        base.z += (curl + (i === 1 ? 0.066 : i === 2 ? 0.057 : 0)) * mouse
        b[digit(s, i, 1)].rotation.z += curl * 0.37 * mouse
      }
      b[digit(s, 1, 0)].rotation.z += 0.024 * grip.click
    }
    for (let i = 1; i <= 4; i++) {
      const press = type * Math.max(0, Math.cos(t * (13 + i * 0.883) + i * 2.2 + s * 1.71)) ** 4
      b[digit(s, i, 1)].rotation.z -= s * press * 0.089
      b[digit(s, i, 0)].rotation.z -= s * ((i === 4 ? 0.024 : 0.168) + press * 0.041)
    }
  }
}
// Positions are sampled after the same IK update used for the visible
// wrists. No additional light, shadow map or texture unit is needed.
export function padProbes(b, out) {
  b.root.updateWorldMatrix(true, true)
  let j = 0
  for (const s of [-1, 1]) {
    const hand = b['hand' + s]
    out[j++].set(0, -0.058, 0.001).applyMatrix4(hand.matrixWorld)
    out[j++].set(0, -0.099, 0.001).applyMatrix4(hand.matrixWorld)
    for (let i = 0; i < 5; i++) {
      const a = joints.male[i][2],
        z = joints.male[i][3]
      out[j++]
        .set((z[0] - a[0]) * s, z[1] - a[1], z[2] - a[2])
        .multiplyScalar(0.000648)
        .applyMatrix4(b[digit(s, i, 2)].matrixWorld)
    }
  }
}
// Lunch is a seated conversation. Brace the hands on the free part of
// the table on either side of the tray instead of moving with the chest.
// A target in metres relative to the player's shoes, after the torso
// has bent. Cloth grips and floor plants share the keyboard arm solver.
export function reachWrist(b, tall, s, x, y, z, rx, ry, rz, weight, spread = 0.82) {
  if (weight <= 0) return
  b.root.updateMatrix()
  b.spine.updateMatrix()
  spineFromSeat.multiplyMatrices(b.root.matrix, b.spine.matrix).invert()
  tiltFromSeat.setFromRotationMatrix(spineFromSeat)
  w.set(x, y, z)
    .multiplyScalar(1 / tall)
    .applyMatrix4(spineFromSeat)
    .add(b.spine.userData.base)
  q3.setFromEuler(orientation.set(rx, ry, rz, 'XYZ')).premultiply(tiltFromSeat)
  solveArm(b, s, weight, spread)
}

export function mealHands(b, look, phase, talk, lift, photo, top) {
  b.root.updateMatrix()
  b.spine.updateMatrix()
  spineFromSeat.multiplyMatrices(b.root.matrix, b.spine.matrix).invert()
  tiltFromSeat.setFromRotationMatrix(spineFromSeat)
  // Longer fingers need a shallower resting angle. The elbow pole keeps
  // long cuffs clear of the rim even when the torso leans forward.
  const pitch = -1.132 + (look.f ? 0.406 * (1.196 / look.tall - 1) : 0.654 * (1.055 / look.tall - 1))
  const accent = T.MathUtils.smoothstep(1 - talk, 0, 0.09) * talk
  for (const s of [-1, 1]) {
    const offset = Math.sin(0.347 * look.features.seed + 1.253 * s)
    const motion = Math.sin(phase * 5.621 + 0.18)
    const rise = photo || s === 1 ? 0 : accent * (0.805 + 0.214 * motion) + 0.05 * lift
    const spread = 0.341 + 0.012 * offset
    const wrist = 0.391 + 0.013 * offset + 0.011 * s
    w.set(s * (spread - rise * 0.091 * rise), top + 0.067 + 0.18 * rise, wrist - 0.03 * rise)
      .multiplyScalar(1 / look.tall)
      .applyMatrix4(spineFromSeat)
      .add(b.spine.userData.base)
    q3.setFromEuler(
      orientation.set(pitch - 0.844 * rise, -s * (1.424 - rise * 0.754), s * (0.209 + 0.285 * rise), 'XYZ'),
    ).premultiply(tiltFromSeat)
    solveArm(b, s, 1, 1.083)
    fingers(b, s, 0.251 + 0.074 * rise, 0, null, 0.46 * rise)
  }
}
// Seat-frame points travel with the thighs, independent of the speaker's
// lean. solveArm expects an absolute position in the unposed spine frame.
// Millimetres above the thigh centre, fitted to the skinned cuffs,
// fingers and trouser cut for each person. Check with qa/lap.mjs.
const lapPitch = { yan: [0.052, 0.085], ke: [0.051, 0.103], qiu: [0.052, 0] }
const palmHeight = {
  he: [132, 134],
  lin: [139, 143],
  miao: [140, 133],
  yan: [144, 145],
  qiu: [145, 155],
  bo: [123, 122],
  li: [144, 137],
  gao: [135, 135],
  su: [137, 147],
  ran: [139, 145],
  ke: [147, 145],
  zhi: [135, 118],
}
const onLap = V(),
  thigh = V(),
  gesturePoint = V()
export function lapHands(b, a, index, phase, emphasis, wave, rests = palmHeight[a.id], sweep = 0) {
  b.root.updateMatrix()
  b.spine.updateMatrix()
  spineFromSeat.multiplyMatrices(b.root.matrix, b.spine.matrix).invert()
  tiltFromSeat.setFromRotationMatrix(spineFromSeat)
  const lead = index % 4 === 1 || index % 4 === 3 ? 1 : -1
  for (const s of [-1, 1]) {
    if (wave && s === -1) continue
    const hip = b['hip' + s]
    const apron = a.id === 'li'
    const prop = a.style === 2 || a.style === 4 || a.id === 'su' || apron
    const variation = Math.sin(index * 4.793 + 1.27 * s)
    thigh.copy(b['knee' + s].position).applyQuaternion(hip.quaternion)
    const reach = (prop ? 0.643 : 0.543) + 0.036 * variation
    onLap
      .copy(thigh)
      .multiplyScalar(reach)
      .add(hip.position)
      .applyQuaternion(b.root.quaternion)
      .add(b.root.position)
    thigh.applyQuaternion(b.root.quaternion)
    onLap.x += s * ((apron ? 0.081 : prop ? 0.05 : 0.018) + 0.009 * variation)
    onLap.y += (rests?.[s > 0 ? 1 : 0] ?? 146) * 0.001
    // Arc around the outside of the thigh before planting the palm.
    onLap.x += s * 0.191 * sweep
    onLap.y += 0.086 * sweep
    onLap.z += 0.018 * sweep
    const arc = Math.sin(phase * 1.808 + s * 1.43)
    const spread = index % 3
    const lift = emphasis * (s === lead ? 1 : index % 5 === 3 ? 0.66 : 0)
    gesturePoint.set(
      s * (0.196 + 0.047 * arc + 0.026 * spread),
      0.922 + 0.053 * spread + 0.041 * arc,
      0.312 + 0.04 * Math.cos(phase * 2.067),
    )
    w.copy(onLap).lerp(gesturePoint, lift)
    if (prop) w.x += s * 0.058 * Math.sin(lift * Math.PI)
    w.applyMatrix4(spineFromSeat).add(b.spine.userData.base)
    const relax = lapPitch[a.id]?.[s > 0 ? 1 : 0] ?? 0
    const rest = -Math.PI * 0.5 + Math.atan2(-thigh.y, thigh.z) - 0.042 + relax
    const rx = lerp(rest, -1.86 - 0.091 * spread + 0.158 * arc, lift)
    const ry = s * lerp(-1.396 + 0.119 * variation, -0.47 + 0.638 * spread + 0.273 * arc, lift)
    const rz = s * lerp(-0.11 - 0.155 * variation, -0.315 + 0.223 * Math.cos(phase * 1.283), lift)
    q3.setFromEuler(orientation.set(rx, ry, rz, 'XYZ')).premultiply(tiltFromSeat)
    solveArm(b, s, 1, apron ? 1.44 : prop ? 0.957 : 0.873)
    fingers(b, s, 0.307 + 0.044 * variation + 0.097 * arc * lift, 0, null, lift * 0.34)
  }
}
export function handle(b, a, s, phase, wave, walk, gesture, free) {
  const kind = free ? null : a.id !== 'zhi' && a.style === 2 ? 'camera' : a.style === 4 ? 'pilot' : null
  // Keep a secure grip in a jump or on a slide. When greeting someone,
  // clear the housing with the right hand before swinging above the shoulder.
  const strength = kind ? 1 - T.MathUtils.smoothstep(wave, 0.26, 0.91) : 0
  if (strength > 0) reach(b, s, kind, strength, a.mount ?? 0, T.MathUtils.smoothstep(wave, 0, 0.355))
  const rest = clamp(
    0.523 + 0.137 * Math.sin(phase * 1.127 + s * 1.21) + 0.31 * walk - 0.237 * gesture,
    0.146,
    1,
  )
  const curl = kind ? 1 - T.MathUtils.smoothstep(wave, 0.12, 0.46) : 0
  fingers(b, s, rest, curl, kind, wave)
  if (kind === 'pilot' && wave > 0) {
    // The thumb needs to lift off the orange stick before the controller clears.
    const lift = T.MathUtils.smoothstep(wave, 0, 0.089) * (1 - T.MathUtils.smoothstep(wave, 0.13, 0.39))
    b[digit(s, 0, 0)].rotation.x -= 0.147 * lift
  }
}
