import { filmCamera, dispatch } from './cine-body.js'
export { filmCamera }
import { keyboard } from './desktop.js'
import { PI, TAU, pick, rng, txt, paint, cn, random } from './kit.js'
export const ink = 0x27313b,
  black = 0x161f2b,
  rust = 0xf35124,
  metal = 0x909aa2,
  white = 0xf6f3e8,
  wood = 0xc48654,
  cream = 0xeae4d7,
  teal = 0x357775,
  yellow = 0xffbe35
export function tripod(b, x, z, h = 1.53, yaw = 0, cam = true, s = 1, screen = null) {
  b.at(
    x,
    0,
    z,
    yaw,
    () => {
      b.shade(0, 0, 1.46, 0.89)
      // Pair the upper tubes around one telescoping lower leg. All clamps and
      // the mid-level spreader follow the actual tripod height.
      const L = h - 0.229,
        legZ = (t) => 0.68 - 0.59 * t,
        legY = (t) => 0.059 + L * t
      b.cyl(0, legY(0.231), 0, 0.111, 0.071, 0.111, ink)
      for (let i = 0; i < 3; i++)
        b.at(0, 0, 0, (i * TAU) / 3, () => {
          const foot = 0x141819,
            carbon = 0x232729
          b.shade(0, 0.68, 0.313, 0.239, 0.022)
          b.pole(0, 0.029, 0.68, 0.118, 0.056, 0.118, foot)
          b.rod(0, 0.04, 0.68, 0, legY(0.429), legZ(0.429), 0.028, carbon)
          for (const j of [-1, 1]) {
            b.rod(j * 0.035, legY(0.392), legZ(0.392), j * 0.035, legY(1), legZ(1), 0.022, carbon)
            b.rod(j * 0.012, legY(0.231), 0.038, j * 0.012, legY(0.277), legZ(0.277), 0.009, metal)
          }
          for (const t of [0.027, 0.277, 0.412, 0.687, 0.971]) {
            b.box(
              0,
              legY(t),
              legZ(t),
              t > 0.3 ? 0.128 : 0.077,
              t > 0.9 ? 0.091 : 0.045,
              0.087,
              foot,
              0,
              -0.281,
            )
            if (t > 0.41)
              b.box(
                0,
                legY(t) - 0.013,
                legZ(t) + 0.043,
                0.073,
                0.017,
                0.015,
                t > 0.94 ? metal : rust,
                0,
                -0.282,
              )
          }
          b.pole(0.068, legY(0.422), legZ(0.422), 0.049, 0.036, 0.049, metal, 0, 0, PI / 2)
          b.box(0.079, legY(0.398), legZ(0.398), 0.021, 0.098, 0.049, foot, 0, -0.281)
        })
      b.cyl(0, h - 0.199, 0, 0.223, 0.148, 0.223, ink)
      b.cyl(0, h - 0.139, 0, 0.275, 0.026, 0.275, metal)
      b.cyl(0, h - 0.117, 0, 0.277, 0.019, 0.277, black)
      b.cyl(0, h - 0.087, 0, 0.268, 0.046, 0.268, ink)
      b.round(0, h - 0.042, 0, 0.257, 0.111, 0.321, black)
      for (const x of [-0.134, 0.134]) {
        b.cyl(x, h - 0.079, 0.021, 0.152, 0.059, 0.152, ink, 0, 0, PI / 2)
        b.cyl(x * 1.237, h - 0.079, 0.021, 0.111, 0.024, 0.111, black, 0, 0, PI / 2)
        b.cyl(x * 1.313, h - 0.079, 0.021, 0.052, 0.011, 0.052, metal, 0, 0, PI / 2)
      }
      b.rod(0.16, h - 0.087, -0.032, 0.304, h - 0.234, -0.713, 0.017, metal)
      b.rod(0.244, h - 0.172, -0.427, 0.311, h - 0.239, -0.745, 0.028, black)
      b.rod(0.245, h - 0.173, -0.431, 0.249, h - 0.176, -0.447, 0.029, rust)
      if (cam) filmCamera(b, 0, h + 0.27, 0, 0, 1, 6, true, screen)
    },
    s,
  )
}
export function lightStand(b, x, z, h = 3, yaw = 0, big = false) {
  b.at(x, 0, z, yaw, () => {
    b.pole(0, h / 2, 0, 0.07, h, 0.07, metal)
    b.shade(0, 0, 1.7, 1.65)
    for (const i of [0, 2.094, 4.188]) {
      b.rod(0, 0.41, 0, Math.sin(i) * 0.58, 0.05, Math.cos(i) * 0.58, 0.032, ink)
    }
    b.pole(0, h * 0.45, 0, 0.11, 0.13, 0.11, black)
    b.box(0.08, h * 0.45, 0, 0.13, 0.075, 0.055, rust)
    b.at(
      0,
      h,
      0,
      0,
      () => {
        b.round(0, 0, -0.085, 0.53, 0.54, 0.82, ink)
        for (let i = 0; i < 4; i++) b.box(0, 0, -0.39 + 0.075 * i, 0.569, 0.581, 0.035, black)
        b.cyl(0, 0, 0.05, 0.69, 0.18, 0.69, black, 0, PI / 2)
        if (big) {
          b.cone(0, 0, 0.68, 1.83, 1.16, 1.83, ink, 0, -PI / 2)
          b.cyl(0, 0, 1.265, 1.84, 0.035, 1.84, 0xfff4d6, 0, PI / 2)
          b.put('cyl', 0, 0, 1.29, 1.73, 0.02, 1.73, 0xfffbed, 0, PI / 2, 0, true)
        } else {
          b.lit(0, 0, 0.304, 0.6, 0.6, 0.04, 0xfff2cd)
          for (const i of [-1, 1]) {
            b.box(i * 0.42, 0, 0.43, 0.48, 0.67, 0.027, ink, i * 0.92)
            b.box(0, i * 0.42, 0.43, 0.74, 0.48, 0.027, ink, 0, -i * 0.92)
          }
        }
      },
      1,
      0.31,
    )
  })
}
export function caseBox(b, x, y, z, yaw = 0, s = 1, c = ink) {
  b.at(
    x,
    y,
    z,
    yaw,
    () => {
      if (!y) b.shade(0, 0, 2.18, 1.51)
      b.round(0, 0.42, 0, 1.13, 0.67, 0.74, c)
      for (const yy of [0.116, 0.567, 0.743]) b.box(0, yy, 0, 1.152, 0.036, 0.762, metal)
      for (const i of [-1, 1]) {
        for (const j of [-1, 1]) {
          b.box(i * 0.55, 0.441, j * 0.363, 0.047, 0.645, 0.044, metal)
          b.round(i * 0.513, 0.731, j * 0.323, 0.124, 0.073, 0.119, cream)
          b.pole(i * 0.46, 0.068, j * 0.282, 0.105, 0.135, 0.105, black)
        }
        b.box(i * 0.365, 0.538, 0.393, 0.126, 0.161, 0.041, metal)
        b.box(i * 0.365, 0.538, 0.42, 0.068, 0.076, 0.019, black)
        b.box(0.578 * i, 0.36, 0, 0.025, 0.083, 0.231, black)
      }
      b.box(0, 0.334, 0.378, 0.36, 0.163, 0.022, black)
      b.box(0, 0.345, 0.395, 0.26, 0.043, 0.025, metal)
      dispatch(b, -0.38, 0.315, 0.382, 0, Math.abs(Math.round((x + z) * 24)) % 14, 0.219)
    },
    s,
  )
}
export function chair(b, x, z, yaw = 0, dir = false) {
  b.at(x, 0, z, yaw, () => {
    b.shade(0, 0, 1.4, 1.3)
    if (dir) {
      for (const i of [-1, 1]) {
        b.rod(-0.38, 0.03, 0.3 * i, 0.35, 0.58, 0.3 * i, 0.035, wood)
        b.rod(0.38, 0.03, 0.3 * i, -0.35, 0.58, 0.3 * i, 0.035, wood)
        b.rod(0.35 * i, 0.51, -0.32, 0.35 * i, 1.24, -0.38, 0.033, wood)
        b.rod(0.35 * i, 0.52, 0.28, 0.35 * i, 0.81, 0.28, 0.033, wood)
        b.round(0.35 * i, 0.81, 0, 0.096, 0.068, 0.71, wood)
      }
      b.round(0, 0.56, 0, 0.76, 0.08, 0.65, black)
      b.box(0, 1.064, -0.366, 0.74, 0.32, 0.06, ink)
      b.text(0, 1.064, -0.405, 0.7, 0.154, PI, 'DIRECTOR', '#fff')
      b.text(0, 1.064, -0.33, 0.65, 0.16, 0, '导演', '#fff')
    } else {
      b.pole(0, 0.29, 0, 0.107, 0.5, 0.107, metal)
      b.round(0, 0.53, 0, 0.67, 0.18, 0.6, ink)
      b.box(0, 0.72, -0.33, 0.125, 0.47, 0.071, black)
      b.roll(0, 0.986, -0.322, 0.65, 0.65, 0.14, ink, 0, -0.08)
      for (let i = 0; i < 5; i++) {
        b.rod(0, 0.16, 0, 0.36 * Math.cos(i * 1.257), 0.074, 0.36 * Math.sin(i * 1.257), 0.029, black)
      }
      for (const s of [-1, 1]) b.round(0.348 * s, 0.75, 0, 0.064, 0.059, 0.4, black)
    }
  })
}
export function bench(b, x, z, yaw = 0, s = 1) {
  b.at(
    x,
    0,
    z,
    yaw,
    () => {
      b.shade(0, 0, 4.2, 1.78)
      for (let j = 0; j < 5; j++) b.round(0, 0.513, j * 0.16 - 0.32, 2.9, 0.088, 0.144, wood)
      for (let j = 0; j < 3; j++)
        b.round(0, 0.75 + j * 0.173, -0.37 - 0.04 * j, 2.9, 0.151, 0.072, wood, 0, -0.18)
      for (let i of [-1, 1]) {
        b.box(i * 1.11, 0.29, 0, 0.128, 0.46, 0.61, ink)
        b.box(i * 1.11, 0.98, -0.48, 0.095, 0.52, 0.083, ink, 0, -0.18)
        b.box(i * 1.11, 0.472, 0, 0.137, 0.09, 0.84, black)
      }
    },
    s,
  )
}
export function cone(b, x, z, s = 1) {
  b.at(
    x,
    0,
    z,
    0,
    () => {
      b.shade(0, 0, 0.95, 0.9)
      b.round(0, 0.073, 0, 0.59, 0.112, 0.59, ink)
      b.put('spike', 0, 0.53, 0, 0.46, 0.85, 0.46, rust)
      b.cone(0, 0.54, 0, 0.294, 0.181, 0.294, white)
      b.pole(0, 0.87, 0, 0.099, 0.21, 0.099, rust)
    },
    s,
  )
}
export function streetLamp(b, x, z, yaw = 0) {
  b.at(x, 0, z, yaw, () => {
    b.shade(0, 0, 1.5, 1.5)
    b.cyl(0, 0.27, 0, 0.325, 0.54, 0.325, ink)
    b.pole(0, 2.58, 0, 0.155, 5.16, 0.155, ink)
    b.pole(0, 0.74, 0, 0.168, 0.22, 0.168, rust)
    b.round(0, 5.1, 0.56, 0.36, 0.18, 1.45, ink)
    b.lit(0, 4.999, 0.72, 0.318, 0.043, 1.03, 0xfff2d8)
  })
}
export function bollard(b, x, z) {
  b.shade(x, z, 0.91, 0.91)
  b.cyl(x, 0.494, z, 0.22, 0.952, 0.22, ink)
  b.cyl(x, 0.79, z, 0.229, 0.136, 0.229, 0xeb562d)
  b.cyl(x, 0.965, z, 0.245, 0.074, 0.245, metal)
}
export function plant(b, x, y, z, h = 1.3, pot = true, c = cream) {
  b.at(
    x,
    y,
    z,
    0,
    () => {
      b.shade(0, 0, 1.14, 1.15)
      const base = pot ? 0.44 : 0
      if (pot) {
        b.cone(0, 0.22, 0, 0.54, 0.43, 0.54, c, 0, PI)
        b.pole(0, 0.452, 0, 0.55, 0.098, 0.55, c)
        b.pole(0, 0.503, 0, 0.46, 0.014, 0.46, 0x593c2d)
      }
      for (let i = 0; i < 10; i++) {
        const a = i * 2.4,
          dy = 0.32 + rng() * 0.44
        b.put(
          'leaf',
          0.23 * Math.sin(a),
          base + dy * 0.41,
          0.23 * Math.cos(a),
          0.23,
          dy,
          0.165,
          pick([0x237451, 0x38874c, 0x779e40, 0x429658]),
          a,
          0.39 + rng() * 0.86,
        )
      }
    },
    h / 1.21,
  )
}
export function tree(b, x, z, h = 6, pal = 0, y = 0) {
  const colors = [
    [0x447e40, 0x579637, 0x79ab41, 0x8bb742, 0x99c048],
    [0x276948, 0x3a8c53, 0x56a64d, 0x7bb845, 0x83b84d],
    [0xad6a22, 0xd08727, 0xe6a832, 0xf2bb34, 0xffce58],
    [0x315f40, 0x32774b, 0x3f904d, 0x569f53, 0x68ab54],
  ][pal]
  const a = rng() * TAU
  b.at(
    x,
    y,
    z,
    a,
    () => {
      b.shade(0, 0, 4.6, 4.4)
      b.cone(0, 1.47, 0, 0.48, 3, 0.48, 0x65422e)
      for (let i = 0; i < 6; i++) {
        const ang = i * 2.4,
          L = 1.1 + rng() * 0.51,
          px = Math.cos(ang) * L,
          pz = Math.sin(ang) * L
        b.rod(0, 1.69 + 0.26 * i, 0, px, 3.89 + 0.2 * i, pz, 0.145, 0x785139, 'cone')
        b.rod(px * 0.6, 3.06, pz * 0.6, px * 1.24, 4.01, pz * 1.29, 0.074, 0x74523d, 'cone')
        const y = 3.98 + rng() * 0.92
        b.rock(px, y, pz, 2.4 + rng() * 0.61, 1.85 + rng(), 2.5, colors[i % 3], ang, 0.35)
        b.rock(px * 0.89, y + 0.78, pz * 0.8, 2.31, 2.1, 2.43, colors[1 + (i % 3)], ang)
        for (let j = 0; j < 4; j++) {
          const dx = px + (rng() - 0.5) * 2,
            dz = pz + (rng() - 0.5) * 2
          b.put(
            'leaf',
            dx,
            y + rng() * 1.34,
            dz,
            1.08 + rng() * 0.65,
            0.96 + rng(),
            1.43,
            colors[1 + ((j + i) % 4)],
            ang,
            0.1 * rng(),
          )
        }
      }
      b.rock(0, 5.5, 0, 3.55, 2.84, 3.67, colors[2], a)
      b.rock(0.35, 6.03, -0.02, 2.76, 2.09, 2.62, colors[3], a + 0.42)
    },
    h / 7,
  )
}
export function bushes(b, x, z, w, d, y = 0.34, pal = 0, flowers = false) {
  const n = Math.max(6, Math.ceil(w * d * 1.15))
  const greens = pal ? [0x2f7a53, 0x41884e, 0x549b4e, 0x69a54c] : [0x759f36, 0x68a338, 0x8db642, 0x589138]
  for (let i = 0; i < n; i++) {
    const px = x + (rng() - 0.5) * w,
      pz = z + (rng() - 0.5) * d,
      h = 0.38 + rng() * 0.55
    b.rock(px, y + h * 0.33, pz, 1.05, h, 1.01, pick(greens), rng() * 3)
    if (flowers && i % 2 === 0)
      for (let j = 0; j < 4; j++)
        b.put(
          'leaf',
          px + rng() * 0.6 - 0.3,
          y + h * 0.82,
          pz + rng() * 0.55 - 0.26,
          0.15,
          0.143,
          0.156,
          pick([0xfff4c5, 0xffc233, 0xf97546, 0xfff3e2]),
        )
  }
}
export function raised(b, space, x, z, w, d, trees = [], flowers = true) {
  b.shade(x, z, w + 2, d + 2)
  b.round(x, 0.22, z, w, 0.44, d, 0xdfded4)
  b.box(x, 0.436, z, w - 0.34, 0.055, d - 0.34, 0x779850)
  space.add(x, z, w, d, 0.69)
  bushes(b, x, z, w - 0.62, d - 0.64, 0.49, 1, flowers)
  for (const [dx, dz, h, p] of trees) {
    tree(b, x + dx, z + dz, h, p, 0.42)
    space.add(x + dx, z + dz, 0.64, 0.64, h * 0.55)
  }
}
export function soda(b, x, y, z, hot = false, c = white, s = 1) {
  b.at(
    x,
    y,
    z,
    0,
    () => {
      b.cone(0, 0.106, 0, 0.174, 0.206, 0.174, c, 0, PI)
      b.cyl(0, 0.221, 0, 0.185, 0.036, 0.185, ink)
      b.cyl(0, 0.117, 0, 0.149, 0.072, 0.149, hot ? rust : wood)
    },
    s,
  )
}
function designMonitor(g, w, h, kind) {
  const asleep = kind === 5
  if (asleep) {
    const sky = g.createLinearGradient(0, h * 0.48, w * 0.826, 0)
    sky.addColorStop(0, '#161b22')
    sky.addColorStop(0.73, '#252e36')
    sky.addColorStop(1, '#394046')
    g.fillStyle = sky
    g.fillRect(0, 0, w, h)
    return
  }
  g.fillStyle = '#333337'
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#252529'
  g.fillRect(0, 0, w, 16)
  txt(
    g,
    '产品设计    /    版型     走线     面料     样衣',
    (w - 12) * 0.5,
    9,
    10,
    '#e7ebf3',
    'center',
    cn,
    500,
    w * 0.96,
  )
  g.fillStyle = '#d4d1c8'
  g.fillRect(29, 23, w - 112, h - 36)
  const swatches = ['#945c44', '#334d4d', '#4f464a', '#515968', '#efefdd', '#8d815f', '#787157']
  const tint = kind === 3 ? swatches[0] : swatches[1]
  g.lineWidth = 1.8
  for (let j = 0; j < 2; j++) {
    g.save()
    g.translate(107 + j * 129, 112)
    g.scale(0.92, 0.92)
    g.beginPath()
    g.moveTo(-19, -54)
    g.lineTo(-44, -37)
    g.lineTo(-66, 24)
    g.lineTo(-49, 32)
    g.lineTo(-34, -4)
    g.lineTo(-34, 60)
    g.lineTo(34, 60)
    g.lineTo(34, -4)
    g.lineTo(49, 32)
    g.lineTo(66, 24)
    g.lineTo(44, -37)
    g.lineTo(19, -54)
    g.quadraticCurveTo(0, j ? -41 : -26, -19, -54)
    g.closePath()
    g.fillStyle = j === 0 ? tint : '#ebe8df'
    g.fill()
    g.strokeStyle = '#454543'
    g.stroke()
    g.strokeStyle = j ? '#575859' : '#dcd7c6'
    g.setLineDash([3, 2])
    if (!j) {
      g.strokeRect(7, -13, 21, 18)
      g.beginPath()
      g.moveTo(0, -31)
      g.lineTo(0, 57)
      g.stroke()
    }
    g.beginPath()
    g.moveTo(-31, 51)
    g.lineTo(31, 51)
    g.stroke()
    g.restore()
  }
  for (let j = 0; j < 7; j++) {
    g.fillStyle = swatches[j]
    g.fillRect(346, 34 + 25 * j, 56, 17)
    g.fillStyle = '#878789'
    g.fillRect(9, 22 + 17 * j, 10, 9)
  }
}
export function monitor(b, x, y, z, yaw = 0, kind = 0, s = 1) {
  b.at(
    x,
    y,
    z,
    yaw,
    () => {
      b.round(0, 0.034, 0, 0.6, 0.056, 0.42, ink)
      b.box(0, 0.34, 0, 0.127, 0.584, 0.11, black)
      b.round(0, 0.629, 0.045, 1.53, 0.946, 0.078, black)
      b.lit(0.64, 0.191, 0.089, 0.025, 0.01, 0.006, 0x9be5b5)
      b.sign(
        0,
        0.649,
        0.089,
        1.456,
        0.82,
        0,
        (g, w, h) => {
          if (kind >= 3) return designMonitor(g, w, h, kind)
          const r = random(130 + kind)
          paint('#17202a')(g, w, h)
          g.fillStyle = '#323b46'
          g.fillRect(0, 0, w, 15)
          g.fillRect(4, 20, w * 0.2, h * 0.44)
          g.fillStyle = '#f9562d'
          g.fillRect(3, 3, 9, 9)
          for (let j = 0; j < 14; j++) {
            g.fillStyle = ['#6e777d', '#4e5e69', '#394551'][j % 3]
            g.fillRect(11, 25 + 6 * j, 8 + r() * 48, 3)
          }
          const col = [
            ['#6ed5ee', '#dcefee', '#355886', '#73b177'],
            ['#fa7245', '#ffc67e', '#713555', '#432946'],
            ['#85cfd4', '#e9e6a8', '#326668', '#183b52'],
          ][kind % 3]
          let sky = g.createLinearGradient(0, 21, 0, h * 0.49)
          sky.addColorStop(0, col[0])
          sky.addColorStop(1, col[1])
          g.fillStyle = sky
          g.fillRect(w * 0.225, 20, w * 0.52, h * 0.419)
          g.fillStyle = col[1]
          g.beginPath()
          g.arc(w * 0.57, h * 0.25, 14, 0, TAU)
          g.fill()
          for (let j = 0; j < 2; j++) {
            g.fillStyle = col[j + 2]
            g.beginPath()
            g.moveTo(w * 0.225, h * 0.51)
            for (let i = 0; i <= 9; i++)
              g.lineTo(w * (0.225 + (0.52 * i) / 9), h * (0.27 + j * 0.082) + r() * 27)
            g.lineTo(w * 0.745, h * 0.51)
            g.fill()
          }
          for (let k = 0; k < 2; k++) {
            const grad = g.createConicGradient(0, w * (0.81 + 0.117 * k), h * 0.211)
            for (let j = 0; j < 7; j++) grad.addColorStop(j / 6, 'hsl(' + j * 60 + ' 68% 56%)')
            g.fillStyle = grad
            g.beginPath()
            g.arc(w * (0.81 + 0.117 * k), h * 0.211, 18, 0, TAU)
            g.fill()
          }
          for (let i = 0; i < 6; i++) {
            let p = 5
            while (p < w - 15) {
              const l = 12 + r() * 68
              g.fillStyle = pick(
                i > 3 ? ['#268275', '#3e9a86'] : ['#517fd1', '#cb6be1', '#6970d8', '#468cb0'],
              )
              g.fillRect(p, h * 0.58 + i * 13, l, 10)
              p += l + 2
            }
          }
          g.fillStyle = '#fc7152'
          g.fillRect(w * 0.5, h * 0.53, 2, h * 0.47)
        },
        { res: 420, key: 'edit' + kind, alpha: false },
      )
      keyboard(b, 0, 0.001, 0.511, 0.724, 0.07, kind < 3)
      b.roll(0.54, 0.053, 0.49, 0.129, 0.094, 0.211, ink)
      b.box(0.54, 0.098, 0.457, 0.031, 0.017, 0.061, black)
      b.box(0.54, 0.105, 0.457, 0.018, 0.011, 0.042, metal)
      b.box(0, 0.612, -0.012, 1.108, 0.387, 0.053, 0x2c3239)
      b.box(0, 0.627, -0.041, 0.251, 0.243, 0.023, 0x49505a)
      b.box(0, 0.342, -0.07, 0.069, 0.467, 0.085, 0x323c44)
      b.box(0.49, 0.947, 0.086, 0.035, 0.013, 0.008, 0x48494c)
    },
    s,
  )
}
