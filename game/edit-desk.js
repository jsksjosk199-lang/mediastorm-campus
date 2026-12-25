import { T, PI, V, matL, matGloss, blob } from './kit.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { cuttingScreens } from './edit-screens.js'
import { displaySpace } from './screen-reflection.js'

// Local origin sits under the chair, with X to the editor's right.
// Paired 73.2 cm panels turn inwards around a shared vertical seam.
const pearl = 0xefece7,
  porcelain = 0xfdf8f2,
  iron = 0x38383a,
  ink = 0x151619
const edge = -0.311,
  rear = -1.105,
  top = 0.756
const whiteMetal = 0xdfdfdc,
  steel = 0xbabcb9
const darkCable = 0x28262a

function wiring(b) {
  const group = new Map()
  // Merge by sleeve colour. A wire has a circular cross-section, including
  // the short serviced loops below the motor controller.
  function wire(radius, points, col = darkCable, segments = 24) {
    const path = new T.CatmullRomCurve3(points.map((p) => V(...p)))
    const shapes = group.get(col) || []
    shapes.push(new T.TubeGeometry(path, segments, radius, 6))
    group.set(col, shapes)
  }
  wire(
    0.0039,
    [
      [-1.072, 0.709, -0.345],
      [-1.13, 0.666, -0.443],
      [-1.032, 0.594, -0.493],
      [-1.057, 0.377, -0.529],
      [-1.13, 0.161, -0.61],
      [-1.129, 0.036, -0.774],
      [-1.253, 0.022, -1.392],
      [-1.303, 0.206, -1.536],
    ],
    0xd2cdc6,
    40,
  )
  for (let i = 0; i < 3; i++) {
    const x = -0.932 + i * 0.053
    wire(
      0.0029,
      [
        [x, 0.675, -0.375],
        [x + 0.028, 0.622, -0.414],
        [x - 0.012, 0.593 - i * 0.01, -0.434],
        [x - 0.081, 0.617, -0.41],
        [x - 0.03, 0.638, -0.392],
        [x - 0.025, 0.608, -0.47],
        [x - 0.083, 0.62, -0.533],
        [x - 0.065, 0.674, -0.633],
        [x + 0.089, 0.686, -0.668],
      ],
      darkCable,
      47,
    )
  }
  for (let i = 0; i < 2; i++) {
    wire(
      0.0028,
      [
        [-0.835, 0.656, -0.384],
        [-0.856, 0.653, -0.468],
        [-0.739, 0.63 + i * 0.009, -0.451],
        [-0.484 + i * 0.067, 0.591, -0.454],
        [-0.396, 0.626, -0.742],
        [-0.503, 0.646, -1.08],
        [-0.515, 0.707, -1.141],
        [-0.525, 0.771, -1.106],
        [-0.47, 0.795, -0.951],
      ],
      i ? 0x3d435e : darkCable,
      46,
    )
    const x = i ? -0.056 : -0.727
    wire(
      0.003,
      [
        [x, 0.967, -0.895],
        [x + 0.054, 0.937, -0.934],
        [x + 0.052, 0.894, -0.952],
        [x - 0.012, 0.84, -0.994],
        [x - 0.061, 0.775, -1.029],
        [-0.448, 0.766, -1.015],
        [-0.439, 0.78, -0.928],
      ],
      i ? darkCable : 0xcecdc8,
    )
  }
  wire(
    0.0023,
    [
      [-1.04, 0.787, -0.501],
      [-1.13, 0.775, -0.541],
      [-1.203, 0.764, -0.651],
      [-1.142, 0.76, -0.68],
      [-1.084, 0.76, -0.621],
      [-1.153, 0.76, -0.57],
      [-1.238, 0.76, -0.606],
      [-1.22, 0.76, -0.773],
      [-0.879, 0.761, -0.994],
      [-0.497, 0.785, -0.959],
    ],
    0xd2cdc6,
    54,
  )
  wire(
    0.002,
    [
      [-0.259, 0.76, -0.548],
      [-0.235, 0.76, -0.668],
      [-0.321, 0.761, -0.712],
      [-0.415, 0.763, -0.689],
      [-0.546, 0.768, -0.786],
      [-0.479, 0.807, -0.917],
    ],
    whiteMetal,
  )
  for (const [color, geos] of group) {
    const geometry = mergeGeometries(geos)
    const cable = new T.MeshStandardMaterial({ color, roughness: 0.66 })
    b.mesh(geometry, cable, false)
    for (const g of geos) g.dispose()
  }
}
function surface(b, x, y, z, w, h, d, r, mat = matL, col = pearl) {
  const g = new RoundedBoxGeometry(w, h, d, 2, r)
  const m = mat.clone()
  m.color.setHex(col)
  g.translate(x, y, z)
  b.mesh(g, m)
}
function motorDesk(b) {
  surface(b, -0.271, top - 0.015, (edge + rear) * 0.5, 2.023, 0.03, edge - rear, 0.008, matGloss, 0xfff8f4)
  b.shade(-0.274, -0.648, 2.67, 1.652, 0.023)
  b.box(-0.254, 0.706, -0.543, 1.842, 0.052, 0.056, whiteMetal)
  b.box(-0.241, 0.683, -0.717, 1.84, 0.079, 0.178, pearl)
  for (let j of [-1, 1]) {
    const x = -0.27 + j * 0.893
    b.shade(x, -0.681, 0.392, 1.16, 0.023)
    b.round(x, 0.061, -0.695, 0.119, 0.054, 0.727, pearl)
    b.box(x, 0.234, -0.714, 0.091, 0.32, 0.132, pearl)
    b.box(x, 0.393, -0.714, 0.094, 0.006, 0.135, steel)
    b.box(x, 0.536, -0.714, 0.087, 0.312, 0.128, porcelain)
    b.box(x, 0.699, -0.701, 0.089, 0.054, 0.66, whiteMetal)
    for (const z of [-0.416, -0.986]) b.cyl(x, 0.033, z, 0.059, 0.019, 0.059, iron)
  }
  b.at(-0.823, 0.682, edge - 0.002, 0, () => {
    b.round(0, 0.024, -0.034, 0.216, 0.045, 0.065, iron)
    b.round(0, 0, 0.003, 0.222, 0.063, 0.031, 0x29272a, 0, -0.291)
    b.at(
      0,
      0,
      0.02,
      0,
      () => {
        b.text(-0.067, 0, 0.0008, 0.055, 0.025, 0, '75.6', '#e6edff', '#22202c', { size: 0.72, res: 106 })
        for (let i = 0; i < 6; i++) {
          const x = -0.028 + i * 0.0235
          b.cyl(x, 0, 0.001, 0.017, 0.002, 0.017, 0x404143, 0, PI / 2)
          b.text(x, 0, 0.0022, 0.012, 0.01, 0, ['▲', '▼', '1', '2', '3', 'M'][i], '#d4d5d6', null, {
            size: 0.86,
            res: 40,
          })
        }
      },
      1,
      -0.291,
    )
  })
  b.round(-1.036, 0.678, -0.417, 0.103, 0.052, 0.098, ink)
  b.box(-1.039, 0.708, -0.392, 0.092, 0.039, 0.077, iron)
  b.box(-0.947, 0.614, -0.414, 0.009, 0.045, 0.089, 0x3f4248)
  b.cyl(-1.03, 0.678, -0.365, 0.009, 0.01, 0.009, steel, 0, PI / 2)
}
function displays(b, panels) {
  for (const [i, x, z, yaw] of [
    [0, -0.747, -0.833, 0.305],
    [1, -0.038, -0.847, -0.264],
  ]) {
    b.at(x, top, z, yaw, () => {
      b.shade(0.011, -0.012, 0.541, 0.397, 0.002)
      b.shade(0, -0.011, 0.326, 0.292, 0.003)
      b.round(0, 0.006, 0, 0.259, 0.011, 0.213, 0xb4b3ad)
      b.gloss(() => {
        b.round(0, 0.011, 0, 0.257, 0.008, 0.211, 0xe1e1dc)
        b.box(0, 0.119, -0.052, 0.124, 0.218, 0.018, whiteMetal, 0, -0.135)
        b.round(0, 0.207, -0.073, 0.112, 0.068, 0.049, 0xccccca)
        b.round(0, 0.271, -0.073, 0.105, 0.14, 0.02, pearl, 0, 0.06)
        b.cyl(0, 0.345, -0.057, 0.091, 0.046, 0.091, steel, 0, PI / 2)
      })
      b.box(0, 0.356, -0.023, 0.731, 0.412, 0.035, 0xdfdfda)
      b.box(0, 0.356, -0.005, 0.729, 0.409, 0.009, 0x101013)
      b.box(0, 0.356, 0.0002, 0.725, 0.405, 0.0009, 0x17181b)
      const area = [0, 0.356, 0.0014, 0.7138, 0.4015]
      panels[i].userData.panelSpace = displaySpace(b.mx, ...area)
      b.plane(...area, 0, 0, panels[i])
      b.lit(0.34, 0.153, 0.0016, 0.002, 0.001, 0.002, 0xa8cd9f)
      b.cyl(0, 0.5593, 0.001, 0.004, 0.0017, 0.004, 0x414345, 0, PI / 2)
      for (const j of [-1, 1]) b.box(j * 0.286, 0.16, -0.041, 0.123, 0.008, 0.004, 0x898b8a)
    })
  }
}
function computer(b) {
  b.at(-0.43, top, -0.842, 0.01, () => {
    b.shade(0.01, 0.004, 0.342, 0.312, 0.002)
    b.cyl(0, 0.004, 0, 0.135, 0.009, 0.135, iron)
    b.round(0, 0.047, 0, 0.182, 0.076, 0.18, 0xe0dfd9)
    b.box(0.04, 0.044, 0.09, 0.039, 0.004, 0.001, iron)
    b.lit(0.067, 0.05, 0.091, 0.003, 0.0025, 0.0011, porcelain)
    for (const j of [0, 1]) {
      b.round(-0.059 + j * 0.024, 0.042, 0.09, 0.013, 0.005, 0.001, ink)
      b.box(-0.059 + j * 0.024, 0.042, 0.0907, 0.009, 0.001, 0.001, 0x93948e)
    }
    b.cyl(0.015, 0.043, 0.091, 0.006, 0.002, 0.006, ink, 0, PI / 2)
  })
  b.at(-1.072, 0.757, -0.558, -0.21, () => {
    b.shade(0, 0.006, 0.2, 0.111, 0.0015)
    b.round(0, 0.046, -0.011, 0.119, 0.093, 0.046, whiteMetal, 0, -0.171)
    b.at(
      0,
      0.046,
      0.013,
      0,
      () => {
        b.text(0, 0, 0.001, 0.11, 0.083, 0, '10:26', '#d6d3d0', '#53565e', { size: 0.37, res: 138 })
        b.text(0, -0.021, 0.002, 0.067, 0.012, 0, 'ROOM   04', '#ababaf', null, { size: 0.79, res: 117 })
      },
      1,
      -0.171,
    )
  })
}
function consoleKeys(b, W) {
  // Sculpt each keycap at the same elevation as the IK contact surface.
  b.at(-0.164, top, -0.474, -0.081, () => {
    b.shade(0.006, 0.003, 0.569, 0.23, 0.002)
    b.round(0.003, 0.006, 0, 0.391, 0.012, 0.129, 0xbbbab7)
    b.round(0.003, 0.011, 0, 0.389, 0.006, 0.129, 0xd9d9d6)
    const rows = [
      'esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 del',
      '～ 1 2 3 4 5 6 7 8 9 0 - = ←',
      'tab Q W E R T Y U I O P [ ] \\',
      "caps A S D F G H J K L ; ' return",
      'shift Z X C V B N M , . / ⇧',
      'fn ctrl opt ⌘ — ⌘ opt ◀ ▼ ▶',
    ]
    const ux = 0.02063,
      uy = 0.01967
    const widths = {
      tab: 1.46,
      caps: 1.64,
      return: 2.36,
      shift: 2.22,
      '⇧': 2.78,
      '—': 5.8,
      '←': 2,
      '\\': 1.54,
      esc: 1.57,
      del: 1.43,
      '⌘': 1.52,
      opt: 1.08,
    }
    const key = (x, z, w, t) => {
      const wide = w * ux - 0.0019
      const h = uy - 0.00167
      if (t === '—') {
        b.box(x, 0.014, z, wide + 0.001, 0.004, h + 0.001, 0xb5b3ad)
        const cap = new RoundedBoxGeometry(wide, 0.008, h, 2, 0.0014)
        const m = matL.clone()
        m.color.setHex(0xf9f8f5)
        b.at(x, 0.0195, z, 0, () => {
          W.spaceKey = b.mesh(cap, m, false)
          W.spaceKey.name = '剪辑室 04 · 空格'
          W.spaceKey.userData.high = W.spaceKey.position.y
        })
        return
      }
      b.box(x, 0.0175, z, wide, 0.009, h, 0xc0beba)
      b.round(x, 0.0215, z, wide, 0.004, h, t === 'esc' ? 0xd4c1b2 : 0xf9f8f5)
      b.text(x, 0.02374, z, Math.min(0.026, wide * 0.751), 0.009, 0, t, '#4f5055', null, {
        rx: -PI / 2,
        res: 44,
        size: t.length > 1 ? 0.55 : 0.76,
        basic: false,
      })
    }
    for (const [i, row] of rows.entries()) {
      let x = -0.187
      for (const label of row.split(' ')) {
        const w = widths[label] || 1
        key(x + ux * w * 0.5, (i - 2.5) * uy, w, label)
        x += ux * w
      }
      for (let j = 0; j < 3; j++)
        key(0.14 + j * ux, (i - 2.5) * uy, 1, ['←↑→', '÷×－', '789', '456', '123', '0.+'][i][j])
    }
  })
  b.at(0.103, top, -0.466, 0, () => {
    const m = matGloss.clone()
    m.vertexColors = true
    const shell = b.mesh(mouseShell(), m, false)
    shell.name = '剪辑室 04 · 鼠标'
    const penumbra = blob(0.145, 0.206)
    penumbra.position.set(0.003, 0.0014, 0.002)
    shell.add(penumbra)
    const foot = blob(0.098, 0.165)
    foot.position.set(0, 0.00156, 0)
    shell.add(foot)
    const start = shell.position.clone(),
      d = V()
    W.nudgeMouse = (p) => {
      d.set(p.x, 0, p.z).applyQuaternion(shell.quaternion)
      shell.position.copy(start).add(d)
    }
  })
}
// The wireless shell has a metal base, gasket and a convex touch surface.
// These rounded cross-sections use millimetres until the final vertex.
function mouseShell() {
  const pts = [],
    colors = [],
    indices = []
  const segments = 48
  const profiles = [
    [0.021, 1.1, 0, 0x616261],
    [0.84, 1.1, 0, 0x626364],
    [0.865, 2.9, 0, 0x777876],
    [0.92, 3.4, 0, 0x939590],
    [0.971, 5.1, 0, 0xb7b7b4],
    [0.986, 7.7, 0, 0xcbccc8],
    [0.986, 8.04, 0, 0x817c76],
    [0.998, 8.6, 0, 0xababab],
    [1, 10.5, 0, 0xe7e2df],
  ]
  for (let j = 1; j <= 16; j++) {
    const a = (Math.PI * j) / 32
    profiles.push([Math.cos(a), 10.5, Math.sin(a), 0xfffcf8])
  }
  const v = new T.Color()
  const taper = (x) => Math.sign(x) * Math.pow(Math.abs(x), 0.67)
  for (const [k, [r, h, bulge, col]] of profiles.entries()) {
    v.setHex(col)
    for (let j = 0; j < segments; j++) {
      const t = (Math.PI * j * 2) / segments
      const z = taper(Math.sin(t)) * r
      const x = taper(Math.cos(t)) * r * (1 - 0.051 * z)
      const y = h + bulge * (20.1 + 4.6 * z - 2.9 * z * z)
      pts.push(x * 0.0347, y * 0.001, z * 0.0595)
      colors.push(v.r, v.g, v.b)
      if (k > 0) {
        const a = k * segments + j,
          b = k * segments + ((j + 1) % segments)
        indices.push(a - segments, a, b, b, b - segments, a - segments)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
function headphones(b) {
  // Red tally and a pair of black ear cups on the edge of the right-hand display.
  b.at(0.286, 1.176, -0.697, 0.38, () => {
    b.rod(0.045, 0.119, -0.104, 0.045, 0.119, 0.048, 0.006, iron)
    b.cyl(0.045, 0.121, 0.045, 0.016, 0.009, 0.016, 0xd55733, 0, PI / 2)
    b.at(0.045, 0.038, 0.014, 0, () => {
      const a = 1.269
      let p
      for (let q = 0; q <= 23; q++) {
        const t = -a + (2 * a * q) / 23
        const x = 0.093 * Math.sin(t),
          y = 0.099 * Math.cos(t)
        if (p) b.rod(p.x, p.y, 0, x, y, 0, 0.0083, ink)
        p = { x, y }
      }
      for (const j of [-1, 1]) {
        b.rod(0.089 * j, 0.033, 0, 0.092 * j, -0.038, 0, 0.004, steel)
        b.rod(0.099 * j, -0.034, 0.02, 0.097 * j, -0.076, 0.018, 0.0065, ink)
        b.at(0.076 * j, -0.054, 0, -0.12 * j, () => {
          b.cyl(0, 0, 0, 0.105, 0.029, 0.105, 0x1d1e20, PI / 2, PI / 2)
          b.cyl(0.022 * j, 0, 0, 0.092, 0.026, 0.092, 0x36383a, PI / 2, PI / 2)
          b.cyl(0.036 * j, 0, 0, 0.066, 0.003, 0.066, ink, PI / 2, PI / 2)
          b.cyl(0.038 * j, 0, 0, 0.049, 0.003, 0.049, 0x333436, PI / 2, PI / 2)
        })
      }
    })
  })
  // A pair of take labels from the preceding camera test.
  b.at(-0.656, top + 0.001, -0.48, 0.124, () => {
    b.shade(0, 0, 0.172, 0.112, 0)
    b.round(0, 0.004, 0, 0.108, 0.009, 0.063, 0x373536)
    b.text(0, 0.0089, 0, 0.094, 0.045, 0, 'A  004', '#282926', '#ffe0a2', {
      rx: -PI / 2,
      size: 0.615,
      res: 125,
      basic: false,
    })
    b.box(-0.032, 0.01, -0.024, 0.041, 0.004, 0.009, 0xc95033)
    b.box(0.046, 0.008, 0.035, 0.021, 0.003, 0.018, ink)
  })
}
export function editingBay(W, b, sz) {
  b.at(0, 0, -sz + 1.645, 0, () => {
    motorDesk(b)
    const screens = cuttingScreens(W)
    displays(b, screens)
    computer(b)
    wiring(b)
    consoleKeys(b, W)
    headphones(b)
    b.shade(-0.212, -0.46, 1.424, 1.367, 0.024)
    b.box(2.836, 0.085, 0.018, 0.035, 0.124, 3.14, 0x686461)
    b.box(2.823, 0.163, 0.021, 0.007, 0.039, 3.128, 0xb1aaa5)
    b.box(0.049, 0.108, -1.563, 5.611, 0.141, 0.022, 0x95928b)
  })
}
