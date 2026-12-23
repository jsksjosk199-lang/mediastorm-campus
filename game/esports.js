import { T, Batch, PI, TAU, random, txt, en, texture, canvas } from './kit.js'
import { FLOOR } from './data.js'
import {
  white,
  porcelain,
  aluminium,
  steel,
  graphite,
  dark,
  black,
  bone,
  glass,
  glazing,
  withGlass,
  glowWhite,
} from './materials.js'
import { vent } from './interior.js'

const X = -26.29,
  Z = 37.61,
  Y = FLOOR,
  H = PI / 2
const ivory = 0xf6f6f4,
  onyx = 0x252629
function keyboard(b, x, y, z, light, wall = false) {
  const strut = light ? white : graphite
  b.at(
    x,
    y,
    z,
    0,
    () => {
      b.round(0, 0.014, 0, 0.378, 0.023, 0.142, strut)
      b.box(0, 0.025, 0, 0.368, 0.008, 0.134, light ? 0xb7bdc2 : 0x0c1015)
      for (let r = 0; r < 5; r++) {
        b.box(0, 0.031, (r - 2) * 0.026, 0.363, 0.011, 0.022, light ? ivory : onyx)
      }
      b.sign(
        0,
        0.039,
        0,
        0.363,
        0.132,
        0,
        (g, w, h) => {
          g.fillStyle = light ? '#bec2c2' : '#17191b'
          g.fillRect(0, 0, w, h)
          const d = w / 15,
            v = h / 5
          for (let j = 0; j < 5; j++) {
            for (let k = 0; k < 15; k++) {
              const bar = j === 4 && k === 4 ? 6 : 1
              const ink =
                k === 14 && j === 2
                  ? '#bd2781'
                  : k === 0 && j === 0
                    ? '#dc3346'
                    : k === 13 && j === 2
                      ? '#566ecb'
                      : wall && (k === 0 || k >= 13 || (j === 4 && bar === 1))
                        ? '#25282b'
                        : light
                          ? '#f6f7f8'
                          : '#393a3c'
              g.fillStyle = ink
              g.fillRect(k * d + 1, j * v + 1, d * bar - 1.77, v - 2)
              if (bar === 1) {
                g.fillStyle = '#8a8c92'
                g.fillRect(k * d + 3, j * v + 4, 2.68, 1.548)
                if (wall) {
                  g.fillStyle = '#50565b'
                  txt(
                    g,
                    '1234567890-+=⌫×QWERTYUIOP[]{}/ASDFGHJKL:;"↵↑*ZXCVBNM,.<>?←↓→'[j * 15 + k] || '·',
                    k * d + d * 0.5,
                    j * v + v * 0.48,
                    v * 0.38,
                    '#6c6c70',
                    'center',
                    en,
                    700,
                  )
                }
              }
              k += bar - 1
            }
          }
        },
        { key: 'gkeys' + light + wall, res: wall ? 560 : 288, rx: -H, alpha: false },
      )
      if (!wall) b.lit(0, 0.018, 0.072, 0.341, 0.003, 0.003, light ? 0x83dbef : 0xba94d2)
    },
    wall ? 1.136 : 1,
    wall ? H : 0,
  )
}
function ears(b, x, y, z, light, lay = false) {
  const col = light ? porcelain : 0x28292d
  b.at(
    x,
    y,
    z,
    0,
    () => {
      let ox = 0.114,
        oy = 0
      for (let i = 1; i <= 11; i++) {
        const v = (i * PI) / 11,
          xx = Math.cos(v) * 0.114,
          yy = Math.sin(v) * 0.136
        b.rod(ox, oy, 0, xx, yy, 0, 0.012, col)
        ox = xx
        oy = yy
      }
      for (let j of [-1, 1]) {
        b.rod(0.111 * j, 0.013, 0, 0.094 * j, -0.063, 0, 0.009, aluminium)
        b.roll(0.099 * j, -0.065, 0, 0.05, 0.131, 0.104, col, 0, 0.17, j * -0.167)
        b.roll(0.073 * j, -0.064, 0, 0.024, 0.116, 0.093, light ? 0xd0d4d6 : 0x101214, 0, 0.17, -j * 0.167)
      }
    },
    1,
    lay ? -H : 0,
  )
}
function seat(b, x, z, light) {
  const c = light ? ivory : onyx,
    trim = light ? 0x53565c : 0xc4af86,
    feet = light ? aluminium : dark
  b.at(x, 0, z, PI, () => {
    b.shade(0, 0, 0.953, 0.92, 0.019)
    b.pole(0, 0.264, 0, 0.073, 0.412, 0.073, dark)
    b.cyl(0, 0.146, 0, 0.102, 0.139, 0.102, feet)
    for (let j = 0; j < 5; j++) {
      const a = (j * TAU) / 5,
        p = 0.321 * Math.cos(a),
        q = 0.321 * Math.sin(a)
      b.rod(0, 0.149, 0, p, 0.083, q, 0.021, feet)
      b.pole(p, 0.049, q, 0.094, 0.063, 0.094, graphite, -a, 0, H)
      b.pole(p, 0.047, q, 0.044, 0.072, 0.044, feet, -a, 0, H)
    }
    b.roll(0, 0.458, 0.011, 0.552, 0.124, 0.533, c)
    b.round(0, 0.39, 0.017, 0.419, 0.056, 0.419, black)
    b.at(
      0,
      0.45,
      -0.198,
      0,
      () => {
        b.roll(0, 0.459, -0.041, 0.478, 0.852, 0.153, c)
        b.roll(0, 0.594, -0.133, 0.386, 0.553, 0.033, light ? 0x42444a : 0x1f1e21)
        b.roll(0, 0.865, -0.047, 0.324, 0.176, 0.159, c)
        b.roll(0, 0.776, 0.052, 0.333, 0.197, 0.148, light ? 0x37383a : dark)
        b.roll(0, 0.201, 0.055, 0.324, 0.191, 0.176, c)
        for (let j of [-1, 1]) {
          b.roll(j * 0.199, 0.358, 0.018, 0.127, 0.551, 0.178, c, j * 0.163, 0.044, -j * 0.051)
          b.roll(j * 0.186, 0.63, 0.014, 0.131, 0.295, 0.155, c, j * 0.024, 0, j * 0.303)
          b.roll(j * 0.152, 0.594, 0.087, 0.032, 0.105, 0.035, trim, 0, 0, j * -0.273)
          b.box(j * 0.179, 0.411, -0.117, 0.003, 0.724, 0.009, trim)
        }
      },
      1,
      -0.128,
    )
    for (let j of [-1, 1]) {
      b.box(j * 0.279, 0.519, -0.031, 0.033, 0.287, 0.064, feet)
      b.roll(j * 0.291, 0.658, 0.044, 0.083, 0.061, 0.243, dark)
      b.roll(j * 0.227, 0.472, -0.069, 0.112, 0.162, 0.382, c, 0, 0.091, j * 0.147)
    }
  })
}
function desktop(g, w, h) {
  const rng = random(78)
  const paint = g.createLinearGradient(0, h, w, 0)
  paint.addColorStop(0, '#bbcbd8')
  paint.addColorStop(1, '#e9f0ec')
  g.fillStyle = paint
  g.fillRect(0, 0, w, h)
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < 9; i++) {
      const x = ((i + 0.52) * w) / 9 + (rng() - 0.5) * 0.047 * w,
        y = ((j + 0.5) * h) / 5 + 0.061 * h * (rng() - 0.5)
      g.save()
      g.translate(x, y)
      g.rotate(rng() * 1.348 - 0.64)
      g.strokeStyle = '#22262b'
      g.lineWidth = w * 0.005
      if ((i + j) % 5 === 3) {
        for (let a of [w * 0.028, w * 0.017]) {
          g.beginPath()
          g.arc(0, 0, a, 0, TAU)
          g.stroke()
        }
        g.fillStyle = '#26282c'
        g.fillRect(-w * 0.004, -w * 0.004, w * 0.008, w * 0.008)
      } else txt(g, 'CAMERA+REWIND02'[(i * 3 + j * 6) % 15], 0, 0, w * 0.056, '#212327', 'center', en, 900)
      g.restore()
    }
  }
  g.fillStyle = '#abbfcbbb'
  g.fillRect(0, h * 0.949, w, h * 0.051)
  for (let i = 0; i < 8; i++) {
    g.fillStyle = ['#3187d2', '#79bb87', '#d09a49', '#595b6c'][i % 4]
    g.fillRect((0.429 + i * 0.018) * w, h * 0.963, w * 0.012, h * 0.021)
  }
}
function setup(b, localX, light, i) {
  const body = light ? ivory : onyx
  b.at(localX, 0, 0, 0, () => {
    b.metal(() => {
      b.cyl(-0.23, 0.778, 0.149, 0.116, 0.023, 0.116, steel)
      b.pole(-0.23, 0.913, 0.149, 0.034, 0.28, 0.034, aluminium)
      b.rod(-0.23, 1.017, 0.149, 0.123, 1.164, 0.129, 0.023, aluminium)
      b.rod(0.123, 1.164, 0.129, 0, 1.161, 0.339, 0.027, white)
    })
    b.rod(-0.193, 0.777, 0.179, 0.023, 1.038, 0.287, 0.006, dark)
    b.round(0, 1.167, 0.365, 0.771, 0.444, 0.036, black)
    b.sign(0, 1.167, 0.385, 0.754, 0.424, 0, desktop, { key: 'matchWallpaper', res: 512, alpha: false })
    b.lit(0, 0.945, 0.387, 0.025, 0.003, 0.008, 0x88dfd8)
    b.round(0.602, 0.959, 0.296, 0.362, 0.413, 0.155, aluminium)
    for (let k = 0; k < 8; k++) {
      b.box(0.602, 1.081 + 0.019 * k, 0.296, 0.372, 0.012, 0.169, white)
      b.box(0.602, 1.071 + 0.019 * k, 0.296, 0.369, 0.005, 0.167, 0x414345)
    }
    b.box(0.603, 0.903, 0.378, 0.346, 0.006, 0.007, steel)
    b.pole(0.72, 1.025, 0.376, 0.018, 0.008, 0.018, graphite, 0, H)
    b.lit(0.745, 1.031, 0.381, 0.005, 0.004, 0.004, 0x94bae8)
    b.round(0.007, 0.76, 0.662, 0.881, 0.008, 0.398, light ? 0xb0b4be : 0x38383f)
    b.box(-0.329, 0.769, 0.245, 0.197, 0.035, 0.098, dark)
    keyboard(b, -0.064, 0.766, 0.61, light)
    b.roll(0.252, 0.79, 0.661, 0.079, 0.053, 0.129, body)
    b.box(0.252, 0.812, 0.688, 0.009, 0.021, 0.017, steel)
    if (i % 3 === 1) ears(b, -0.389, 0.816, 0.573, light, true)
    seat(b, 0, 1.305, light)
  })
}
function accessories(b, light) {
  b.at(0, 0, 3.761, PI, () => {
    b.box(0, 1.553, 0, 5.859, 2.144, 0.082, 0xc4c4c2)
    vent(b, 0, 2.745, 0.053, 5.804, 0.174)
    vent(b, 0, 0.282, 0.016, 5.863, 0.182)
    b.lit(0, 2.631, 0.064, 5.89, 0.022, 0.057, glowWhite)
    b.lit(0, 0.461, 0.054, 5.89, 0.016, 0.046, glowWhite)
    for (let y of [0.437, 2.677]) b.lit(0, y, -0.006, 5.85, 0.028, 0.073, glowWhite)
    for (let i of [-1, 1]) {
      b.box(i * 1.016, 1.526, 0.042, 0.008, 2.112, 0.004, aluminium)
      for (let j = 0; j < 3; j++) {
        const x = i * 1.671,
          y = 1.04 + j * 0.489
        b.box(x, y - 0.083, 0.087, 0.465, 0.014, 0.126, white)
        keyboard(b, x, y, 0.104, true, true)
      }
    }
    for (let i = 0; i < 6; i++) {
      const x = ((i % 3) - 1) * 0.426,
        y = 2.078 - Math.floor(i / 3) * 0.459
      b.box(x, y + 0.127, 0.13, 0.081, 0.033, 0.126, white)
      ears(b, x, y, 0.193, light)
      b.roll((i - 2.5) * 0.203, 1.138, 0.127, 0.094, 0.163, 0.072, white, 0, -0.457)
      b.box((i - 2.5) * 0.203, 1.078, 0.109, 0.101, 0.035, 0.118, steel)
    }
  })
}
function booth(b, S, sgn) {
  const light = sgn < 0,
    angle = light ? PI : 0
  const w = 4.545
  b.at(X, Y, Z, angle, () => {
    b.box(0, 1.568, 3.89, 9.185, 3.136, 0.138, white)
    b.box(0, 0.076, 3.813, 9.116, 0.063, 0.037, graphite)
    b.box(0, 0.363, 0.457, 8.907, 0.712, 0.776, white)
    b.box(0, 0.694, 0.43, 8.968, 0.074, 0.882, light ? white : 0x44444c)
    b.box(0, 0.726, 0.463, 8.972, 0.058, 0.911, light ? ivory : 0x3e4042)
    b.lit(0, 0.705, 0.913, 8.957, 0.019, 0.009, 0xeaf6fc)
    b.shade(0, 0.613, 9.144, 1.791, 0.016)
    for (let i = 0; i < 6; i++) setup(b, sgn * (i - 2.5) * 1.426, light, i)
    accessories(b, light)
    b.box(0, 3.209, 1.923, 9.128, 0.164, 3.938, white)
    b.lit(0, 3.113, 0.149, 8.837, 0.052, 0.146, glowWhite)
    b.lit(0, 3.109, 3.682, 8.831, 0.037, 0.113, glowWhite)
    for (let i of [-1, 1]) {
      b.at(
        i * 2.16,
        2.985,
        1.853,
        0,
        () => {
          b.box(0, 0, 0, 3.96, 0.206, 3.171, porcelain)
          b.lit(0, -0.084, 0, 4.073, 0.047, 3.251, 0xf8ffff)
          b.box(0, -0.122, 0, 3.993, 0.053, 3.156, white)
        },
        1,
        0.033,
        i * 0.047,
      )
      b.at(i * 2.063, 2.812, 3.139, 0, () => vent(b, 0, 0, 0, 3.168, 0.279), 1, H)
      b.lit(i * 2.12, 2.799, 3.498, 4.133, 0.02, 0.059, glowWhite)
      b.at(i * 2.16, 2.792, 1.753, 0, () => vent(b, 0, 0, 0, 0.724, 0.286), 1, H)
    }
    b.pole(3.872, 2.789, 3.365, 0.108, 0.079, 0.108, concreteGray)
    // One white high-backed cabinet under the key lights, opposite the door.
    b.box(-w * sgn, 1.575, 1.963, 0.173, 3.143, 3.928, porcelain)
    b.box(-4.448 * sgn, 0.034, 1.943, 0.029, 0.064, 3.779, 0x31353b)
    b.lit(-4.421 * sgn, 2.85, 1.945, 0.034, 0.037, 3.653, 0xf8feff)
    b.lit(-4.435 * sgn, 2.956, 1.915, 0.033, 0.067, 3.687, glowWhite)
    b.box(4.548 * sgn, 0.699, 0.915, 0.125, 1.399, 1.833, porcelain)
    b.box(4.548 * sgn, 2.412, 0.916, 0.125, 1.371, 1.84, porcelain)
    b.box(4.548 * sgn, 1.549, 0.186, 0.125, 0.371, 0.359, porcelain)
    b.box(4.548 * sgn, 1.601, 1.818, 0.143, 0.551, 0.156, white)
    withGlass(b, 4.546 * sgn, 1.554, 1.051, 1.502, 0.343, H, glass)
    b.box(4.548 * sgn, 2.733, 2.553, 0.145, 0.776, 1.419, white)
    b.box(4.548 * sgn, 1.561, 3.577, 0.146, 3.131, 0.674, white)
    for (let j of [-1, 1]) b.box(4.538 * sgn, 1.19, 2.561 + 0.697 * j, 0.21, 2.368, 0.089, steel)
    b.box(4.546 * sgn, 2.344, 2.56, 0.234, 0.09, 1.457, steel)
    b.box(4.548 * sgn, 0.032, 2.56, 0.246, 0.032, 1.467, aluminium)
    // Outside the room, pairs of vertical aluminum splines.
    for (let i = -1; i < 2; i++) {
      b.box(i * 2.228, 1.679, 3.995, 0.154, 1.759, 0.054, steel)
      b.lit(i * 2.228, 1.679, 4.022, 0.074, 1.746, 0.016, 0xebf3f6)
    }
  })
  S.wall(X, Z + sgn * 3.896, 9.18, 0.155, 3.137, Y)
  S.add(X, Z + sgn * 0.927, 9.046, 1.843, 1.724, Y)
  S.wall(X + w, Z + sgn * 0.954, 0.159, 1.931, 3.154, Y)
  S.wall(X + w, Z + sgn * 3.578, 0.168, 0.669, 3.162, Y)
  S.add(X, Z + sgn * 3.629, 5.391, 0.422, 2.367, Y)
}
const concreteGray = 0x85898a
export function matchRoom(W) {
  const b = new Batch(W.scene, '3号楼 · 电竞房'),
    S = W.space
  for (let j of [-1, 1]) booth(b, S, j)
  S.wall(X - 4.546, Z, 0.207, 7.844, 3.172, Y)
  S.wall(X, Z, 9.081, 0.084, 3.231, Y, { glass: true })
  b.at(X, Y, Z, 0, () => {
    b.box(0, 0.498, 0, 9.071, 0.982, 0.093, white)
    b.box(0, 2.953, 0, 9.122, 0.452, 0.126, white)
    withGlass(b, 0, 1.832, 0, 9.069, 1.864, 0, glazing(0xc6d3d5, 0.632, 1.048))
    b.box(0, 3.317, 0, 9.192, 0.157, 7.895, white)
    b.box(0, 3.408, 0, 9.262, 0.057, 7.967, bone)
    for (let i of [-1, 1]) {
      b.cyl(4.562, 1.666, i * 3.882, 0.211, 3.313, 0.211, aluminium)
      b.box(4.629, 1.635, i * 1.052, 0.039, 0.044, 1.473, steel)
      b.box(4.629, 1.394, i * 1.052, 0.039, 0.071, 1.467, aluminium)
      b.text(
        4.635,
        1.209,
        i * 1.053,
        0.654,
        0.074,
        H,
        i < 0 ? '01   /   WHITE' : '02   /   BLACK',
        '#293238',
        null,
        { res: 216, size: 0.75 },
      )
    }
  })
  // Only one terminal receives a dynamic frame. The rest share an atlas.
  const display = canvas(960, 540),
    tex = texture(display)
  tex.generateMipmaps = false
  tex.minFilter = T.LinearFilter
  const panel = new T.Mesh(
    new T.PlaneGeometry(0.754, 0.424),
    new T.MeshBasicMaterial({ map: tex, toneMapped: false }),
  )
  panel.name = '电竞房屏幕'
  panel.visible = false
  panel.userData.noBake = true
  b.group.add(panel)
  W.match = {
    panel,
    display,
    tex,
    locate(i) {
      const s = i < 6 ? -1 : 1,
        x = X + ((i % 6) - 2.5) * 1.426
      panel.position.set(x, Y + 1.167, Z + s * 0.388)
      panel.rotation.y = s > 0 ? 0 : PI
      panel.visible = true
      return { x, y: Y + 1.167, z: Z + s * 1.195, yaw: s > 0 ? 0 : PI, pitch: 0 }
    },
  }
  W.reflectOmit.push(b.finish())
}
