import { V, PI, TAU, txt, en, cn } from './kit.js'
import {
  white,
  porcelain,
  plaster,
  aluminium,
  concrete,
  dark,
  black,
  steel,
  oak,
  glowWhite,
  graphite,
  glass,
  windowWall,
} from './materials.js'
import { monitor } from './props.js'
import { keyboard, samples } from './desktop.js'

export function partition(
  b,
  S,
  x,
  y,
  z,
  w,
  h,
  rot = 0,
  n = 3,
  mat = glass,
  frame = graphite,
  rail = false,
  collide = true,
) {
  windowWall(b, x, y, z, w, h, rot, n, frame, mat, rail ? 0.748 : 0, 0.041, 0.061)
  if (collide)
    S.wall(x, z, Math.abs(Math.cos(rot)) * w + 0.052, Math.abs(Math.sin(rot)) * w + 0.052, h, y, {
      glass: true,
    })
}
export function vent(b, x, y, z, w, d = 0.281, ry = 0) {
  b.at(x, y, z, ry, () => {
    b.box(0, 0, 0, w, d, 0.034, white)
    b.box(0, 0, 0.02, w - 0.061, d * 0.791, 0.009, 0x5f686b)
    for (let j = -3; j <= 3; j++) b.box(0, j * d * 0.094, 0.031, w - 0.075, d * 0.037, 0.013, concrete)
    for (let j = -1; j <= 1; j++) b.box(w * j * 0.251, 0.009, 0.036, 0.018, d * 0.74, 0.015, steel)
  })
}
export function cassette(b, x, y, z, ry = 0) {
  b.at(x, y, z, ry, () => {
    b.box(0, -0.127, 0, 1.252, 0.285, 1.231, white)
    b.box(0, -0.278, 0, 1.113, 0.04, 1.105, 0x545e61)
    b.box(0, -0.289, 0, 0.951, 0.026, 0.934, white)
    b.box(0, -0.306, 0, 0.851, 0.015, 0.684, 0x9e9f9e)
    for (let i = -3; i <= 3; i++) b.box(0, -0.321, 0.085 * i, 0.83, 0.022, 0.036, plaster)
  })
}
export function structure(b, x, y, z, w, d, nx, nz, h = 4.209, lights = true) {
  const dx = w / nx,
    dz = d / nz
  b.at(x, y + h, z, 0, () => {
    for (let j = 0; j <= nx; j++) {
      const X = j * dx - w / 2
      b.box(X, -0.108, 0, 0.172, 0.249, d, plaster)
    }
    for (let i = 0; i <= nz; i++) {
      const Z = i * dz - d / 2
      b.box(0, -0.138, Z, w, 0.324, 0.204, plaster)
      if (i === nz) continue
      if (i % 3 === 1) cassette(b, 0.172, 0.094, Z + dz * 0.5)
      if (!lights) continue
      for (let j = 0; j < nx; j++) {
        const X = (j + 0.5) * dx - w / 2
        for (let k = 0; k < 2; k++) {
          b.box(X + dx * (0.23 - k * 0.46), -0.125, Z + dz * 0.5, 0.058, 0.136, dz * 0.921, aluminium)
          b.lit(X + dx * (0.23 - k * 0.46), -0.197, Z + dz * 0.5, 0.041, 0.013, dz * 0.921, glowWhite)
        }
      }
    }
  })
}
export function swivel(b, x, z, rot = 0, variant = 0, atWork = false) {
  const light = b.group.name.includes('5号楼') || b.group.name.includes('共享中庭')
  const trim = variant && !light ? 0x373b3e : 0xccd0cf,
    fabric = light ? 0xa3a7a6 : variant ? 0x383f46 : 0x686f74
  b.at(x, 0.002, z, rot, () => {
    if (atWork) {
      const pt = V().setFromMatrixPosition(b.mx)
      const dir = V(0, 0, 1).transformDirection(b.mx)
      const seats = (b.group.userData.workSeats ??= [])
      const keys = atWork === true ? { x: 0, y: 0.779, z: 0.52, mouse: 1, wide: true } : atWork
      seats.push({ x: pt.x, y: pt.y, z: pt.z, yaw: Math.atan2(dir.x, dir.z), keys })
    }
    b.at(0, 0, atWork?.editing ? 0.111 : 0, 0, () => {
      b.shade(0, 0, 1.183, 1.063, 0.018)
      for (let j = 0; j < 5; j++) {
        const a = (j * TAU) / 5,
          c = Math.cos(a),
          s = Math.sin(a)
        b.rod(0.038 * s, 0.132, 0.038 * c, 0.282 * s, 0.09, 0.282 * c, 0.021, trim, 'pole')
        b.box(0.286 * s, 0.052, 0.286 * c, 0.061, 0.083, 0.077, 0x232328, a)
      }
      b.pole(0, 0.226, 0, 0.067, 0.32, 0.067, steel)
      b.pole(0, 0.199, 0, 0.091, 0.137, 0.091, trim)
      b.box(0, 0.371, -0.039, 0.271, 0.104, 0.229, trim)
      b.round(0, 0.436, -0.01, 0.514, 0.096, 0.462, fabric)
      b.rod(0, 0.348, -0.164, 0, 0.769, -0.352, 0.026, trim)
      b.put('chairBack', 0, 0.766, -0.293, 0.461, 0.546, 0.075, trim)
      b.put('chairBack', 0, 0.766, -0.281, 0.425, 0.512, 0.073, fabric)
      b.round(0, 0.682, -0.319, 0.173, 0.082, 0.029, trim, 0, -0.144)
      for (const i of [-1, 1]) {
        b.rod(0.036 * i, 0.399, -0.222, 0.141 * i, 0.636, -0.311, 0.019, trim)
        b.rod(0.141 * i, 0.636, -0.311, 0.089 * i, 0.853, -0.362, 0.014, trim)
        b.rod(0.174 * i, 0.404, -0.045, 0.255 * i, 0.467, -0.055, 0.018, trim)
        b.box(i * 0.255, 0.527, -0.057, 0.028, 0.19, 0.046, trim)
        b.round(i * 0.255, 0.636, -0.049, 0.068, 0.035, 0.215, fabric, 0, -0.035)
      }
      if (atWork) {
        b.rod(0, 0.955, -0.346, 0, 1.137, -0.381, 0.019, trim)
        b.round(0, 1.097, -0.341, 0.273, 0.133, 0.079, trim, 0, 0.121)
        b.round(0, 1.098, -0.314, 0.258, 0.126, 0.056, fabric, 0, 0.12)
        if (light && !variant)
          for (let h = 0; h < 8; h++) {
            const pose = 0.549 + 0.058 * h
            b.box(0, pose, -0.332 - (0.031 * h) / 8, 0.383, 0.014, 0.007, 0x87928e, 0, -0.084)
          }
      }
      if (atWork?.editing) {
        b.round(0.131, 1.09, -0.341, 0.014, 0.091, 0.049, 0xc44532, 0, 0.13)
        b.rod(-0.139, 1.053, -0.39, 0.138, 1.053, -0.39, 0.0048, 0x929795)
        for (const i of [-1, 1]) {
          b.rod(0.203 * i, 0.573, -0.31, 0.192 * i, 0.932, -0.366, 0.01, 0xdad9d7)
          b.round(0.247 * i, 0.642, -0.05, 0.111, 0.04, 0.274, 0xb8b6af, 0, -0.026)
        }
      }
    })
  })
}
export function stool(b, x, z, rot = 0, c = white, seat = 0x777572) {
  b.at(x, 0, z, rot, () => {
    b.shade(0, 0, 0.781, 0.719)
    b.cyl(0, 0.043, 0, 0.379, 0.045, 0.379, c)
    b.pole(0, 0.329, 0, 0.061, 0.569, 0.061, c)
    b.rod(0, 0.214, 0, 0, 0.214, 0.241, 0.016, c)
    b.rod(-0.128, 0.214, 0.241, 0.128, 0.214, 0.241, 0.016, c)
    b.round(0, 0.686, 0, 0.432, 0.105, 0.391, seat)
    b.round(0, 0.796, -0.174, 0.432, 0.291, 0.067, seat, 0, -0.155)
  })
}
export function cafeSeat(b, x, z, rot = 0, c = oak, seat = 0xc1a484) {
  b.at(x, 0, z, rot, () => {
    b.shade(0, 0, 0.97, 0.917)
    for (let i of [-1, 1])
      for (let j of [-1, 1]) b.rod(i * 0.212, 0.011, j * 0.196, i * 0.152, 0.432, j * 0.134, 0.021, c)
    b.box(0, 0.414, 0, 0.433, 0.051, 0.413, c)
    b.box(0, 0.445, 0, 0.411, 0.044, 0.417, seat)
    for (let i of [-1, 1]) b.rod(i * 0.182, 0.413, -0.169, i * 0.183, 0.856, -0.25, 0.02, c)
    b.box(0, 0.776, -0.231, 0.446, 0.152, 0.039, c, 0, -0.165)
  })
}
export function table(b, x, z, w, d, h = 0.742, ry = 0, top = white, leg = white) {
  b.at(x, 0, z, ry, () => {
    b.shade(0, 0, w * 1.35, d * 1.4)
    b.box(0, h - 0.027, 0, w, 0.054, d, top)
    for (let i of [-1, 1]) {
      b.box(0, h - 0.087, i * (d / 2 - 0.109), w - 0.125, 0.086, 0.039, leg)
      for (let j of [-1, 1])
        b.box(i * (w * 0.5 - 0.113), (h - 0.052) * 0.5, j * (d * 0.5 - 0.082), 0.059, h - 0.054, 0.053, leg)
    }
  })
}
export function bottle(b, x, y, z, col = 0x818880, clear = false, h = 0.217) {
  b.at(
    x,
    y,
    z,
    0,
    () => {
      b.pole(0, 0.079, 0, 0.071, 0.158, 0.071, col)
      b.cone(0, 0.17, 0, 0.071, 0.024, 0.071, col)
      b.pole(0, 0.186, 0, 0.031, 0.026, 0.031, col)
      b.pole(0, 0.203, 0, 0.036, 0.018, 0.036, clear ? white : dark)
      b.pole(0, 0.085, 0, 0.074, 0.064, 0.074, clear ? 0xb9d1d8 : plaster)
    },
    h / 0.212,
  )
}
export function cup(b, x, y, z, col = porcelain) {
  b.at(x, y, z, 0, () => {
    b.cyl(0, 0.058, 0, 0.09, 0.116, 0.09, col)
    b.cyl(0, 0.117, 0, 0.078, 0.004, 0.078, 0x493124)
    b.put('ring', 0.044, 0.066, 0, 0.066, 0.072, 0.079, col)
  })
}
export function notebook(b, x, y, z, rot = 0.13) {
  b.at(x, y, z, rot, () => {
    b.box(0, 0, 0, 0.179, 0.013, 0.232, 0x525b5c)
    b.box(0, 0.012, 0, 0.174, 0.023, 0.225, white)
    b.box(0, 0.024, 0, 0.179, 0.004, 0.232, 0x4a6464)
    b.rod(0.086, 0.033, -0.036, -0.019, 0.033, 0.073, 0.0045, aluminium)
  })
}
export function workstation(b, x, z, w = 1.594, rot = 0, k = 0, screen = true) {
  b.at(x, 0, z, rot, () => {
    const product = b.group.name.includes('设计与样衣')
    const display = product ? [5, 3, 4, 4, 5, 3, 4][k % 7] : k % 3
    const swatches = product && b.mx.elements[14] > -13.75 && b.mx.elements[14] < 3.88
    if (product && (swatches || k % 4 === 2 || k % 4 === 3 || k % 5 === 4)) {
      // Keep the sample tables clear for fabric and camera tests.
      b.box(0.018, 0.746, -0.266, 0.312, 0.004, 0.094, 0xbabcbd)
      b.box(0.019, 0.749, -0.265, 0.304, 0.003, 0.069, 0xeae9e4)
      if (k % 4 !== 2) {
        if (!swatches || k % 4 === 1) samples(b, k)
        swivel(b, -0.012, 0.643, PI + 0.051 * Math.sin(k * 5.1), 0, {
          x: 0,
          y: 0.74,
          z: 0.508,
          mouse: 0,
          paper: true,
        })
      }
      if (k % 4 === 2) swivel(b, -0.039, 0.717, PI - 0.31, 0, false)
      if (k % 6 === 1) notebook(b, -0.316, 0.746, 0.029, 0.065)
      return
    }
    if (screen) monitor(b, -0.042, 0.744, -0.137, -0.016 * (k % 7), display, 0.449)
    else {
      b.box(0, 0.762, -0.033, 0.376, 0.027, 0.251, aluminium)
      keyboard(b, 0, 0.775, -0.051, 0.351, 0.001, false, true)
      b.box(0, 0.7766, 0.053, 0.137, 0.001, 0.062, 0xafb4b7)
      b.box(0, 0.885, -0.178, 0.373, 0.247, 0.017, black, 0, -0.131)
      b.lit(0, 0.885, -0.169, 0.353, 0.219, 0.005, 0x768da0, 0, -0.131)
    }
    if (k % 3 === 1 || k % 7 === 0) {
      b.box(w * 0.331, 0.3, -0.063, 0.366, 0.553, 0.518, white)
      for (let j = 0; j < 3; j++) b.box(w * 0.331, 0.19 + j * 0.176, 0.199, 0.367, 0.16, 0.027, plaster)
      b.box(w * 0.331, 0.496, 0.215, 0.107, 0.013, 0.021, steel)
      b.box(w * 0.331, 0.095, -0.056, 0.334, 0.12, 0.477, steel)
      b.box(w * 0.331, 0.556, 0.215, 0.027, 0.027, 0.018, dark)
    } else {
      b.box(-w * 0.276, 0.295, -0.084, 0.227, 0.502, 0.476, k % 2 ? 0x23282d : 0x485560)
      b.box(-w * 0.276, 0.373, 0.157, 0.185, 0.028, 0.015, black)
      b.lit(-w * 0.276, 0.462, 0.157, 0.016, 0.016, 0.012, 0x96dbed)
    }
    if (k % 4 !== 2)
      swivel(
        b,
        -0.042 + 0.035 * Math.sin(k * 4.9),
        0.618 + (k % 4) * 0.012,
        PI + 0.074 * Math.sin(k * 4.5),
        !product && k % 5 === 3,
        {
          x: 0.035 * Math.sin(k * 4.9) - 0.039 * Math.sin(k * 4.5) - (screen ? 0 : 0.042),
          y: screen ? 0.768 : 0.771,
          z: screen ? 0.528 + (k % 4) * 0.011 : 0.565,
          mouse: screen ? 1 : 0,
        },
      )
    if (k % 3 !== 1) notebook(b, -w * 0.294, 0.746, 0.073, 0.13 * k)
    if (k % 4 === 0) cup(b, w * 0.296, 0.743, 0.071, 0x6d898a)
    else if (k % 3 === 2) bottle(b, w * 0.287, 0.744, -0.205, 0x789cb0, true)
    if (k % 5 === 0) {
      b.box(0.39, 0.769, -0.154, 0.087, 0.051, 0.306, white)
      b.box(0.39, 0.817, -0.147, 0.036, 0.127, 0.168, graphite)
      for (let j = 0; j < 3; j++) b.lit(0.394, 0.818 - j * 0.024, -0.057, 0.015, 0.009, 0.005, 0x95efa2)
    }
    if (k % 4 === 2) b.box(-0.361, 0.758, -0.138, 0.092, 0.029, 0.18, 0x2b353b, 0.072)
  })
}
export function deskIsland(b, S, x, y, z, rot, count = 3, span = 1.615, both = true, offset = 0) {
  const width = count * span,
    d = both ? 1.525 : 0.772
  b.at(x, y, z, rot, () => {
    const sample = b.group.name.includes('设计与样衣')
    if (sample) {
      b.box(0, 0.716, 0, width, 0.052, d, white)
      b.box(0, 0.686, 0, width - 0.028, 0.012, d - 0.026, 0xbba789)
      b.box(0, 0.597, 0, width - 0.461, 0.128, 0.683, 0xdadad5)
    } else table(b, 0, 0, width, d)
    for (let i = 1; i < count; i++) {
      const X = -width / 2 + span * i
      b.box(X, 0.744, 0, 0.007, 0.003, d, concrete)
      b.box(X, 0.342, 0, 0.048, 0.672, d - 0.225, plaster)
    }
    if (both && !sample) b.box(0, 0.812, 0, width - 0.086, 0.158, 0.029, concrete)
    for (let j = 0; j < (both ? 2 : 1); j++) {
      for (let i = 0; i < count; i++) {
        const k = i + offset + j * count
        workstation(
          b,
          span * (i - (count - 1) * 0.5),
          both ? (j ? -1 : 1) * d * 0.25 : 0,
          span,
          j ? PI : 0,
          k,
          k % 8 !== 0,
        )
      }
    }
  })
  const W = width - 0.073,
    D = d + (both ? 1.704 : 0.874)
  S.add(
    x + (both ? 0 : Math.sin(rot) * 0.405),
    z + (both ? 0 : Math.cos(rot) * 0.405),
    Math.abs(Math.cos(rot)) * W + Math.abs(Math.sin(rot)) * D,
    Math.abs(Math.cos(rot)) * D + Math.abs(Math.sin(rot)) * W,
    1.102,
    y,
  )
}
export function couch(b, x, z, rot = 0, n = 3, c = 0xe3dfd6, pillows = true) {
  b.at(x, 0, z, rot, () => {
    b.shade(0, 0, n * 1.24 + 1, 1.77, 0.018)
    b.box(0, 0.095, -0.037, 0.981 * n, 0.147, 0.741, 0x6d675f)
    b.round(0, 0.229, 0, n * 0.968 + 0.14, 0.333, 0.937, c)
    b.roll(0, 0.518, -0.296, n * 0.966 + 0.146, 0.691, 0.33, c, 0, -0.091)
    for (let i = 0; i < n; i++)
      b.roll((i + 0.5 - n * 0.5) * 0.964, 0.326, 0.078, 0.976, 0.211, 0.833, c, 0, 0.017)
    for (let i of [-1, 1]) {
      b.roll(i * 0.484 * n, 0.397, 0.025, 0.186, 0.394, 0.87, c)
      if (pillows)
        b.roll(
          i * (0.48 * n - 0.375),
          0.614,
          -0.021,
          0.521,
          0.468,
          0.19,
          i < 0 ? 0xa69c86 : 0xb6b8ac,
          i * 0.324,
          -0.224,
          i * 0.151,
        )
    }
  })
}
export function cabinet(b, x, z, w, h, rot = 0, c = oak, d = 0.57, n = 6) {
  b.at(x, 0, z, rot, () => {
    b.box(0, h / 2, -0.032, w, h - 0.046, d - 0.065, c)
    b.box(0, 0.068, 0, w - 0.05, 0.136, d - 0.03, 0x504942)
    b.box(0, h - 0.023, 0, w + 0.023, 0.046, d + 0.066, porcelain)
    for (let i = 0; i < n; i++) {
      const X = w * ((i + 0.5) / n - 0.5)
      b.box(X, h * 0.499 + 0.011, d / 2, w / n - 0.009, h - 0.089, 0.042, c)
      b.box(X, h - 0.103, d / 2 + 0.031, 0.128, 0.015, 0.022, 0x947e6a)
    }
  })
}
export function extinguisher(b, x, z, rot = 0) {
  b.at(x, 0.018, z, rot, () => {
    b.shade(0, 0, 0.433, 0.377)
    b.pole(0, 0.201, 0, 0.165, 0.393, 0.165, 0xab2522)
    b.pole(0, 0.051, 0, 0.175, 0.041, 0.175, 0x532821)
    b.cone(0, 0.412, 0, 0.165, 0.065, 0.165, 0xb52b21)
    b.pole(0, 0.444, 0, 0.071, 0.058, 0.071, 0x776d5a)
    b.box(-0.039, 0.491, 0, 0.205, 0.036, 0.047, 0xb53921)
    b.rod(0.031, 0.459, 0.02, 0.128, 0.435, 0.031, 0.013, black)
    b.rod(0.128, 0.435, 0.031, 0.138, 0.147, 0.031, 0.014, dark)
    b.box(0, 0.233, 0.08, 0.087, 0.178, 0.009, white)
    b.box(0, 0.283, 0.089, 0.069, 0.03, 0.006, 0xc3701b)
  })
}
export function signage(b, x, y, z, ry, num, zh, enTitle, w = 1.35, bg = '#2e3739') {
  b.sign(
    x,
    y,
    z,
    w,
    w * 0.276,
    ry,
    (g, W, H) => {
      g.fillStyle = bg
      g.fillRect(0, 0, W, H)
      txt(g, num, H * 0.497, H * 0.537, H * 0.562, '#f9fbf9', 'center', en, 600, H * 0.857)
      g.fillStyle = '#ffffff97'
      g.fillRect(H * 0.989, H * 0.195, 1, H * 0.601)
      txt(g, zh, H * 1.205, H * 0.39, H * 0.324, '#f0f2ee', 'left', cn, 700, W - H * 1.37)
      txt(g, enTitle, H * 1.219, H * 0.704, H * 0.141, '#d0d3d3', 'left', en, 400, W - H * 1.381)
    },
    { res: 360, basic: false, alpha: false },
  )
}
export function doorPanel(b, x, z, y, ry, w = 1.04, col = white) {
  b.at(x, y, z, ry, () => {
    b.box(0, 1.259, 0, w, 2.517, 0.083, 0x4f595a)
    b.box(0, 1.218, 0.038, w - 0.049, 2.436, 0.042, col)
    b.box(w * 0.311, 1.136, 0.079, 0.034, 0.213, 0.036, steel)
    b.box(w * 0.275, 1.137, 0.121, 0.158, 0.028, 0.031, aluminium)
  })
}
