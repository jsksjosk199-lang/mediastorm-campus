// Clear doors and exposed shelves after the public 2024 workflow tour.
// The identifiers, location, controls and checkout choreography are fictional.
import { T, Batch, PI, canvas, texture, txt, en, cn, mark, flatMat, random } from './kit.js'
import { glazing, aluminium, black, white, steel } from './materials.js'

const u = 0.143,
  v = 0.167,
  X = -12.76,
  Z = 3.25,
  top = 1.975,
  x0 = -1.5 * u,
  y0 = top - 5 * v
const pale = 0xe8eced,
  shell = 0xc4c7cc,
  coal = 0x2a2c31,
  gasket = 0x6f8188
export const MEDIA = {
  x: X,
  z: Z,
  slot: 37,
  panel: [X - 0.429, 1.645, Z - 0.208],
  tray: [X - x0, y0, Z - 0.172],
}

function placard(b, x, y, z, w, h, msg, size = 0.7, col = '#dee4ed', bg = '#151b23', style = {}) {
  b.text(x, y, z, w, h, 0, msg, col, bg, {
    size,
    res: 166,
    weight: 500,
    basic: true,
    alpha: false,
    ...style,
  })
}
function pool(b, x, y, c, i) {
  // A single backlit diffuser, darker corners toward the frame.
  b.sign(
    x,
    y,
    -0.047,
    0.143,
    0.165,
    0,
    (g, w, h) => {
      const f = g.createRadialGradient(w * 0.52, h * 0.58, 0, w * 0.5, h * 0.52, w * 0.92)
      for (const [t, a] of [
        [0, '#feffff'],
        [0.42, c],
        [0.744, i ? '#8da0c6' : '#94aeb5'],
        [1, '#657685'],
      ])
        f.addColorStop(t, a)
      g.fillStyle = f
      g.fillRect(0, 0, w, h)
      const b = g.createLinearGradient(0, 0, 0, h)
      for (const [t, a] of [
        [0, 0.51],
        [0.081, 0],
        [0.929, 0],
        [1, 0.26],
      ])
        b.addColorStop(t, 'rgba(35,60,69,' + a + ')')
      g.fillStyle = b
      g.fillRect(0, 0, w, h)
    },
    { key: 'credenza ' + c, res: 128, alpha: false },
  )
}
function door(b, x, y, i, glass) {
  b.plane(x, y, 0.183, 0.138, 0.151, 0, 0, glass)
  for (let j of [-1, 1]) {
    b.lit(x + j * 0.068, y, 0.18, 0.002, 0.152, 0.005, j > 0 ? 0x9bb4b9 : 0xe5f2f8)
    b.lit(x, y + j * 0.074, 0.18, 0.138, 0.0016, 0.005, 0xcbe4ec)
  }
  b.box(x, y - 0.065, 0.184, 0.048, 0.016, 0.003, 0x12181c)
  placard(b, x, y - 0.065, 0.1859, 0.046, 0.015, String(i).padStart(2, '0'), 0.71, '#d5dedf')
  b.box(x + 0.0645, y, 0.181, 0.007, 0.019, 0.008, gasket)
  b.lit(x + 0.0645, y, 0.186, 0.005, 0.014, 0.001, 0xdde9f0)
  for (let j of [-1, 1]) b.pole(x - 0.069, y + j * 0.058, 0.181, 0.005, 0.021, 0.005, aluminium)
}
function tag(g, w, h) {
  g.scale(w / 342, h / 278)
  g.fillStyle = '#16181c'
  g.fillRect(0, 0, 342, 278)
  g.fillStyle = '#ffd627'
  g.fillRect(0, 0, 342, 97)
  txt(g, 'CAM  A', 17, 27, 28, '#302212', 'left', en)
  txt(g, '037', 321, 53, 91, '#201617', 'right', en)
  txt(g, '影视飓风', 16, 71, 26, '#211810', 'left', cn)
  txt(g, '512 GB', 17, 153, 52, '#e9e9ec', 'left', en)
  txt(g, 'TYPE B', 321, 230, 27, '#c2c4c8', 'right', en)
  txt(g, 'CINEMA', 21, 229, 28, '#a0b1bf', 'left', en)
  g.fillStyle = '#c14f32'
  g.fillRect(15, 192, 307, 6)
}
function card(b, glass) {
  b.box(0, 0, 0, 0.054, 0.041, 0.0041, coal)
  b.box(0, 0.002, 0.0011, 0.052, 0.038, 0.0036, black)
  b.sign(0, 0.0002, 0.00313, 0.049, 0.037, 0, tag, { res: 342, alpha: false })
  for (let i = 0; i < 23; i++) b.box(-0.021 + i * 0.00188, -0.02, -0.0011, 0.0011, 0.003, 0.0014, 0xccb85f)
  for (let j of [-1, 1]) {
    b.lit(0.03 * j, 0, 0, 0.002, 0.048, 0.009, 0xd4e7ed)
    b.lit(0, 0.023 * j, 0, 0.061, 0.002, 0.009, 0xc0d4dc)
    b.box(0, 0.0245 * j, 0.002, 0.012, 0.0014, 0.006, shell)
    b.plane(0, 0, 0.005 * j, 0.059, 0.045, j > 0 ? 0 : PI, 0, glass)
  }
  b.box(0.004, -0.0235, 0.002, 0.007, 0.002, 0.006, pale)
}
function vacant(b, x, y, i, offset) {
  const hue = i % 7 === 0 ? 0xb1ddef : i % 3 === 0 ? 0xdff0f4 : 0xf9ce3e
  const z = offset ?? 0.06 + 0.014 * (i % 5)
  b.box(x, y - 0.069, z, 0.061, 0.012, 0.047, i % 2 === 0 ? 0xc3c5c6 : 0xa6bec6)
  b.box(x, y - 0.066, z, 0.054, 0.005, 0.044, 0x2c353b)
  b.lit(x - 0.005, y - 0.063, z, 0.031, 0.002, 0.044, hue)
}
const stages = [
  ['可以领卡', '新项目  ·  A 机', '取  卡', '#0b72d9'],
  ['拍摄中', '等待归还', '已借出', '#167f9f'],
  ['素材就绪', '送往剪辑台', '归  还', '#cf7723'],
  ['已入库', '剪辑台已同步', '完  成', '#108265'],
]
function display(g, w, h, i = 0) {
  const [msg, sub, action, key] = stages[i]
  g.save()
  g.scale(w / 420, h / 756)
  g.fillStyle = '#f6fbff'
  g.fillRect(0, 0, 420, 756)
  g.fillStyle = key
  g.fillRect(0, 0, 420, 172)
  mark(g, 45, 56, 42)
  txt(g, '影视飓风', 81, 57, 32, '#fff', 'left')
  txt(g, 'MEDIA    /    06', 389, 57, 18, '#d8eefe', 'right', en)
  txt(g, '存储卡自助借还', 27, 126, 31, '#fff', 'left', cn, 500)
  txt(g, msg, 210, 244, 37, '#162c40')
  g.fillStyle = '#e4eef8'
  g.fillRect(32, 306, 356, 185)
  txt(g, '柜号', 104, 349, 23, '#394b5e')
  txt(g, '37', 101, 420, 76, key, 'center', en)
  g.fillStyle = '#bfd3e3'
  g.fillRect(176, 333, 2, 122)
  txt(g, 'A037', 282, 379, 49, '#20334c', 'center', en)
  txt(g, '512 GB', 279, 433, 27, '#526882', 'center', en, 500)
  txt(g, sub, 210, 551, 25, '#496072', 'center', cn, 500)
  g.fillStyle = key
  g.fillRect(35, 628, 350, 84)
  txt(g, action, 210, 670, 33, '#fff')
  g.restore()
}
function terminal(b) {
  const x = u * 3,
    y = top - v * 2
  b.box(x, y, 0.14, u * 2 - 0.003, v * 3 - 0.004, 0.088, pale)
  b.round(x, y + 0.02, 0.188, 0.207, 0.361, 0.018, 0x151a1d)
  b.box(x, y + 0.02, 0.198, 0.199, 0.354, 0.005, 0x0b1319)
  b.ball(x, y + 0.187, 0.201, 0.006, 0.006, 0.002, 0x516371)
  const page = canvas(420, 756, display, false)
  const screen = texture(page)
  b.plane(x, y + 0.02, 0.201, 0.172, 0.309, 0, 0, flatMat(screen, true))
  b.pole(x, y - 0.199, 0.184, 0.021, 0.015, 0.021, aluminium, 0, PI / 2)
  b.pole(x, y - 0.199, 0.194, 0.014, 0.009, 0.014, black, 0, PI / 2)
  b.box(x, y - 0.199, 0.199, 0.002, 0.009, 0.001, gasket)
  placard(b, x, y - 0.227, 0.185, 0.164, 0.014, 'MEDIA   •   06', 0.62, '#556670', '#d9e2e4')
  let prev = 0
  return (i) => {
    if (i !== prev) {
      prev = i
      display(page.getContext('2d'), 420, 756, i)
      screen.needsUpdate = true
    }
  }
}
function cabinet(b, glass) {
  const acrylic = flatMat(
    texture(
      canvas(8, 8, (g, w, h) => {
        g.fillStyle = '#fff'
        g.fillRect(0, 0, w, h)
      }),
    ),
    true,
    true,
    true,
    0.071,
  )
  const rng = random(20872)
  b.box(0, 1.119, -0.143, 1.272, 2.148, 0.045, shell)
  b.box(0, 0.081, 0, 1.224, 0.115, 0.309, 0x7b858a)
  b.box(0, 0.154, 0, 1.27, 0.106, 0.357, pale)
  b.box(0, 2.12, 0, 1.27, 0.124, 0.357, pale)
  for (let j of [-1, 1]) {
    b.box(0.604 * j, 1.151, 0, 0.064, 1.99, 0.357, white)
    b.box(0.578 * j, 1.139, 0.175, 0.002, 1.838, 0.009, shell)
    for (let i = 0; i < 4; i++)
      b.pole(0.602 * j, 0.246 + i * 0.59, 0.178, 0.005, 0.003, 0.005, steel, 0, PI / 2)
    for (let i of [-1, 1]) b.pole(0.544 * j, 0.055, 0.118 * i, 0.061, 0.057, 0.061, black)
  }
  for (let i = 0; i < 20; i++) b.box(0.241 + i * 0.0155, 2.119, 0.18, 0.008, 0.041, 0.002, 0x48525a)
  placard(b, -0.392, 2.118, 0.18, 0.304, 0.06, '影视飓风   /   DATA', 0.523, '#ecf3f4', '#222b31', {
    res: 430,
  })
  for (let r = 0; r <= 11; r++) {
    const y = top + v * (0.5 - r)
    b.box(0, y, 0, 1.149, 0.009, 0.344, white)
    b.lit(0, y, 0.17, 1.147, 0.005, 0.004, 0xb8cbd1)
    b.lit(0, y - 0.005, -0.1, 1.144, 0.003, 0.041, r === 5 ? 0x7e9dee : 0xe2fbff)
    if (r < 11)
      for (let a = 1; a < 8; a++) {
        b.plane((a - 4) * u, y - v / 2, 0, 0.336, 0.158, PI / 2, 0, acrylic)
        b.lit((a - 4) * u, y - v / 2, 0.151, 0.004, 0.159, 0.035, 0xc6d9db)
      }
  }
  let n = 0
  for (let r = 0; r < 11; r++)
    for (let i = 0; i < 8; i++) {
      if (r >= 1 && r <= 3 && i >= 6) continue
      const x = (i - 3.5) * u,
        y = top - r * v
      const tint = r === 5 ? '#ccd6ff' : r > 7 ? '#ddedef' : i % 2 ? '#d9f2f5' : '#dbf5f9'
      pool(b, x, y, tint, r === 5)
      ++n
      if (n === MEDIA.slot) continue
      if (rng() > 0.284) vacant(b, x + (rng() - 0.5) * 0.049, y, n)
      door(b, x, y, n, glass)
    }
  return terminal(b)
}

function flex(b, xy, r = 0.0031, c = black) {
  let s = xy[0]
  for (let i = 1; i < xy.length; i++) {
    let p = xy[i]
    b.rod(...s, ...p, r, c)
    s = p
  }
}
function stationScreen(g, w, h) {
  g.scale(w / 1024, h / 576)
  g.fillStyle = '#171819'
  g.fillRect(0, 0, 1024, 576)
  for (const [x, y, dx, dy, fill] of [
    [0, 0, 1024, 48, '#0f1114'],
    [0, 56, 197, 518, '#232627'],
    [205, 56, 814, 240, '#282b2d'],
    [205, 303, 814, 264, '#222527'],
    [0, 145, 197, 44, '#424445'],
  ]) {
    g.fillStyle = fill
    g.fillRect(x, y, dx, dy)
  }
  mark(g, 30, 24, 23, '#eec052')
  txt(g, 'MEDIASTORM     /    INGEST', 58, 27, 19, '#fafafa', 'left', en)
  txt(g, '●    在线    4  /  4', 985, 26, 17, '#a3d6b0', 'right', cn)
  for (let i = 0; i < 6; i++)
    txt(
      g,
      ['素材管理', '今日任务', '已导入', '待校验', '剪辑中', '封存记录'][i],
      23,
      86 + i * 41,
      18,
      i === 2 ? '#fbfbfb' : '#a4aeb3',
      'left',
      cn,
      500,
    )
  for (let i = 0; i < 4; i++) {
    const x = 225 + 198 * i
    g.fillStyle = '#141719'
    g.fillRect(x, 96, 177, 108)
    for (let j = 0; j < 33; j++) {
      const l =
        (0.31 +
          0.22 * Math.sin(j * 1.47 + i * 2) +
          0.24 * Math.cos(j * 0.371 + i * 0.229) +
          0.09 * Math.cos(j * 0.73)) *
        41
      g.fillStyle = ['#f4c143', '#b0bbca', '#d38472', '#71bcab'][i]
      g.fillRect(x + 8 + j * 4.86, 152 - l, 2.8, l * 2)
    }
    txt(
      g,
      ['采访    外景', 'C 机    花絮', '航拍    A', '收音    备份'][i],
      x,
      228,
      17,
      '#d6d6d6',
      'left',
      cn,
      500,
    )
    txt(g, 'MS   00' + (i + 13) + '   ·   ' + (24 + i * 5) + '  clips', x, 259, 15, '#989fa7', 'left', en)
  }
  for (let i = 0; i < 5; i++) {
    const y = 334 + 48 * i
    txt(
      g,
      ['TASK     /    HISTORY', 'CAMERA   01', 'CAMERA   02', 'SOUND   01', 'STILL   23'][i],
      233,
      y,
      16,
      '#c6c8ca',
      'left',
      en,
    )
    if (i) {
      g.fillStyle = '#70c4ab'
      g.fillRect(450, y - 3, 292, 6)
      txt(g, 'verified', 774, y, 17, '#8bceba', 'left', en, 500)
      txt(g, [0, '357.2', '224.8', '57.3', '24.1'][i] + ' GB', 992, y, 16, '#bdbdbd', 'right', en, 500)
    }
  }
}

function spread(g, x, y, w, h, soft, colour) {
  g.save()
  // Emit only the penumbra. It is baked into the shared sign atlas.
  g.shadowColor = colour
  g.shadowBlur = soft
  g.fillStyle = '#111'
  g.shadowOffsetX = 2000
  g.fillRect(x - 2000, y, w, h)
  g.restore()
}
function spill(b) {
  b.sign(
    0,
    1.49,
    -0.19,
    4.78,
    2.94,
    0,
    (g, w, h) => {
      const p = w / 4.78
      const shape = (x, y, a, l, k, o, c = '15,26,39') =>
        spread(
          g,
          w * 0.5 + (x - a * 0.5) * p,
          h - (y + l * 0.5 - 0.02) * p,
          a * p,
          l * p,
          k * p,
          'rgba(' + c + ',' + o + ')',
        )
      shape(0, 1.097, 1.27, 2.143, 0.076, 0.6)
      shape(0.048, 1, 1.27, 2.032, 0.209, 0.44)
      shape(1.383, 1.413, 1.143, 1.155, 0.081, 0.55)
      shape(1.416, 1.321, 1.214, 1.059, 0.18, 0.23)
      shape(1.401, 2.016, 1.053, 0.009, 0.087, 0.65, '255,236,200')
      shape(-1.313, 1.188, 0.645, 0.369, 0.203, 0.296)
      shape(-1.319, 0.758, 1.221, 0.311, 0.193, 0.31)
      shape(-1.369, 0.242, 1.047, 0.358, 0.224, 0.41)
      shape(-1.297, 0.926, 1.214, 0.067, 0.035, 0.468)
      shape(-1.777, 1.112, 0.176, 0.25, 0.087, 0.35)
    },
    { res: 993 },
  )
  b.shade(0, 0, 1.985, 0.712, 0.021)
  b.sign(
    0,
    0.022,
    0.958,
    2.893,
    2.218,
    0,
    (g, w, h) => {
      const f = g.createRadialGradient(w / 2, h * 0.072, 0, w / 2, h * 0.072, w * 0.56)
      for (let [t, a] of [
        [0, 0.277],
        [0.26, 0.169],
        [0.66, 0.04],
        [1, 0],
      ])
        f.addColorStop(t, 'rgba(142,202,255,' + a + ')')
      g.fillStyle = f
      g.fillRect(0, 0, w, h)
      spread(g, w * 0.251, 2, w * 0.497, h * 0.133, 12, 'rgba(20,28,36,.57)')
    },
    { rx: -PI * 0.5, res: 380 },
  )
  b.sign(
    -1.344,
    0.97564,
    0.131,
    1.202,
    0.588,
    0,
    (g, w, h) => {
      const p = w / 1.202
      function shadow(x, z, a, l, o) {
        for (let [k, opacity] of [
          [0.024, 0.48],
          [0.007, 0.69],
        ])
          spread(
            g,
            w * 0.5 + (x - a * 0.5) * p,
            h * 0.5 + (z - l * 0.5) * p,
            a * p,
            l * p,
            p * k,
            'rgba(10,15,24,' + opacity * o + ')',
          )
      }
      shadow(-0.46, -0.057, 0.19, 0.234, 1)
      shadow(0.011, -0.167, 0.295, 0.192, 1)
      shadow(0.01, 0.127, 0.32, 0.116, 1)
      shadow(-0.371, 0.184, 0.19, 0.119, 1)
      shadow(0.423, -0.121, 0.239, 0.139, 1)
      shadow(0.425, 0.182, 0.241, 0.179, 0.79)
    },
    { rx: -PI / 2, res: 532 },
  )
  for (let r = 0; r <= 11; r++) {
    const y = top + v * (0.5 - r)
    const h = r === 5 ? '#c6cefb' : '#d5edf4'
    for (let j of [-1, 1]) {
      if ((r === 0 && j === 1) || (r === 11 && j === -1)) continue
      b.sign(
        0,
        y + j * 0.00482,
        0.056,
        1.143,
        0.227,
        0,
        (g, w, H) => {
          const f = g.createLinearGradient(0, j < 0 ? 0 : H, 0, j < 0 ? H : 0)
          f.addColorStop(0, h)
          f.addColorStop(0.35, h)
          f.addColorStop(1, '#c6d3d9')
          g.fillStyle = f
          g.globalAlpha = j < 0 ? 0.68 : 0.41
          g.fillRect(0, 0, w, H)
        },
        { rx: (-PI / 2) * j, res: 432, key: 'locker-shelf' + h + j },
      )
    }
  }
  b.at(-1.824, 1.544, -0.177, 0.001, () => {
    b.box(0, 0, -0.007, 0.243, 0.314, 0.012, 0x797d7c, 0, 0, -0.046)
    b.sign(
      0,
      0,
      0.001,
      0.219,
      0.292,
      0,
      (g, w, h) => {
        g.scale(w / 320, h / 427)
        g.fillStyle = '#ede8da'
        g.fillRect(0, 0, 320, 427)
        g.fillStyle = '#252a31'
        g.fillRect(21, 58, 278, 40)
        txt(g, '归  还  清  单', 39, 79, 23, '#f3f3f3', 'left')
        txt(g, 'DATA      /    06', 286, 79, 13, '#ddd', 'right', en)
        for (let [i, t] of [
          '确认盘号与机位',
          '两份备份都已校验',
          '交给剪辑确认素材',
          '确认后再清卡',
        ].entries()) {
          let y = 149 + i * 61
          g.strokeStyle = '#5b5c60'
          g.lineWidth = 2
          g.strokeRect(25, y - 11, 20, 20)
          txt(g, t, 61, y, 20, '#232830', 'left', cn, 500)
          g.fillStyle = '#b7b6b1'
          g.fillRect(22, y + 23, 270, 1)
        }
        g.fillStyle = '#e29c23'
        g.fillRect(23, 392, 274, 8)
      },
      { res: 329, rz: -0.046, alpha: false, basic: false },
    )
    b.box(0.005, 0.141, 0.005, 0.089, 0.028, 0.016, coal, 0, 0, -0.046)
    b.pole(0.008, 0.151, 0.019, 0.007, 0.07, 0.007, steel, 0, 0, 1.525)
  })
}

function ingestDesk(b) {
  b.at(-1.344, 0, 0.131, 0.004, () => {
    const side = 0x313637,
      bevel = 0x656d71
    b.shade(0, 0, 2.07, 1.212)
    b.box(0, 0.938, 0, 1.221, 0.048, 0.608, 0x25292b)
    b.box(0, 0.965, 0, 1.246, 0.013, 0.62, 0x777d7b)
    b.box(0, 0.973, 0, 1.209, 0.005, 0.595, 0x202328)
    for (let i of [-1, 1]) {
      for (let j of [-1, 1]) {
        b.box(0.541 * i, 0.5, 0.225 * j, 0.04, 0.852, 0.049, side)
        b.box(0.541 * i, 0.059, 0.225 * j, 0.029, 0.062, 0.034, black)
        b.pole(0.541 * i, 0.063, 0.225 * j, 0.086, 0.03, 0.086, black, PI / 2, PI * 0.5)
        b.pole(0.541 * i, 0.063, 0.225 * j, 0.055, 0.035, 0.055, steel, PI / 2, PI * 0.5)
      }
      b.box(0.542 * i, 0.113, 0, 0.05, 0.05, 0.499, side)
      b.box(0, 0.115, 0.223 * i, 1.094, 0.041, 0.055, coal)
      b.box(0.58 * i, 0.903, 0, 0.053, 0.019, 0.543, side)
    }
    b.box(0, 0.143, 0, 1.117, 0.022, 0.485, side)
    for (let i = 0; i < 4; i++) {
      b.round(0.329, 0.212 + i * 0.116, 0.019, 0.346, 0.108, 0.414, i % 2 ? 0x555e5e : 0x40464b)
      for (let j of [-1, 1]) b.box(0.329 + j * 0.106, 0.211 + i * 0.116, 0.231, 0.026, 0.053, 0.018, black)
      b.box(0.329, 0.211 + i * 0.116, 0.234, 0.094, 0.024, 0.025, coal)
      b.box(0.329, 0.211 + i * 0.116, 0.251, 0.059, 0.012, 0.017, bevel)
    }
    b.box(-0.202, 0.434, 0, 0.409, 0.508, 0.486, 0x30373c)
    for (let i = 0; i < 3; i++) {
      const y = 0.619 - i * 0.158
      b.box(-0.202, y, 0.249, 0.382, 0.148, 0.034, 0x42494f)
      b.box(-0.202, y + 0.027, 0.275, 0.147, 0.014, 0.022, 0x23252a)
      placard(
        b,
        -0.202,
        y - 0.019,
        0.267,
        0.117,
        0.03,
        ['读卡器', '硬盘盒', '数据线'][i],
        0.615,
        '#262a30',
        '#e3dbaf',
      )
    }
    b.box(0.011, 1.169, -0.216, 0.05, 0.377, 0.049, coal)
    b.box(0.005, 0.986, -0.18, 0.294, 0.019, 0.17, 0x505659)
    b.box(0.005, 1.299, -0.161, 0.595, 0.344, 0.038, 0x101418)
    b.box(0.005, 1.299, -0.132, 0.596, 0.345, 0.019, black)
    b.lit(0.252, 1.133, -0.12, 0.005, 0.002, 0.002, 0x83efc8)
    b.sign(0.005, 1.303, -0.122, 0.579, 0.326, 0, stationScreen, { alpha: false, res: 1024 })
    b.at(0.008, 0.976, 0.133, -0.087, () => {
      b.round(0, 0.011, 0, 0.31, 0.018, 0.116, side)
      b.sign(
        0,
        0.0205,
        0,
        0.307,
        0.112,
        0,
        (g, w, h) => {
          g.fillStyle = '#55585d'
          g.fillRect(0, 0, w, h)
          for (let y = 0; y < 6; y++)
            for (let k = 0; k < 15; k++) {
              if (y === 5 && k >= 4 && k < 10) continue
              g.fillStyle = '#181b1e'
              g.fillRect(3 + k * 32, 4 + y * 28, y === 5 && k === 3 ? 221 : 28, 24)
              if (y < 5)
                txt(
                  g,
                  'ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890'[((y * 15 + k) * 11) % 36],
                  17 + k * 32,
                  16 + y * 28,
                  10,
                  '#b3b4b5',
                )
            }
        },
        { rx: -PI / 2, res: 480, alpha: false },
      )
      b.shade(0.222, 0, 0.151, 0.133, 0.001)
      b.ball(0.222, 0.018, 0.005, 0.061, 0.044, 0.097, 0x373a3c)
    })
    for (let j = 0; j < 2; j++) {
      const y = 1.039 + j * 0.141
      b.round(-0.46, y + 0.009, -0.058, 0.186, 0.136, 0.228, side)
      for (let k = 0; k < 4; k++) {
        const x = -0.523 + 0.042 * k
        b.box(x, y, 0.057, 0.039, 0.109, 0.009, black)
        b.box(x, y + 0.004, 0.063, 0.037, 0.094, 0.004, 0x454850)
        b.box(x, y + 0.009, 0.067, 0.024, 0.074, 0.006, coal)
        b.lit(x, y - 0.043, 0.066, 0.008, 0.003, 0.002, k % 2 ? 0xcbee9c : 0x71b9ee)
      }
      placard(b, -0.455, y + 0.062, 0.058, 0.061, 0.014, 'DATA  0' + (j + 1), 0.676)
    }
    for (let i = 0; i < 3; i++) {
      let x = 0.345 + 0.079 * i
      b.box(x, 0.985, -0.121, 0.069, 0.021, 0.12, aluminium)
      b.round(x, 1.004, -0.122, 0.068, 0.021, 0.122, side)
      b.box(x, 1.009, -0.058, 0.046, 0.0038, 0.006, black)
      b.lit(x + 0.017, 0.992, -0.057, 0.009, 0.002, 0.002, 0x94c6ff)
      flex(b, [
        [x, 0.992, -0.165],
        [x, 0.989, -0.243],
        [x - 0.023, 0.988, -0.275],
        [x - 0.105, 0.984, -0.289],
        [0.17, 0.985, -0.288],
        [0.121, 0.988, -0.284],
        [0.035, 1.155, -0.206],
      ])
    }
    b.shade(0.43, 0.169, 0.301, 0.279, 0.9758)
    b.box(0.437, 0.988, 0.165, 0.235, 0.018, 0.176, 0xcc8d27, 0.096)
    b.at(0.437, 0.998, 0.165, 0.096, () => {
      b.box(0, 0, 0, 0.214, 0.009, 0.15, 0x393635)
      for (let k = 0; k < 3; k++) vacant(b, (k - 1) * 0.064, 0.082, k + 5, 0.008)
      b.box(0, 0.012, 0.079, 0.226, 0.024, 0.016, 0xf8b636)
      b.box(0, 0.012, -0.079, 0.226, 0.024, 0.016, 0xf8b636)
      for (let j of [-1, 1]) b.box(0.111 * j, 0.012, 0, 0.014, 0.024, 0.147, 0xe6a034)
      placard(b, 0, 0.011, 0.0875, 0.104, 0.02, '待 验 收', 0.701, '#1e242b', '#efb632')
    })
    b.at(-0.371, 0.977, 0.18, 0.18, () => {
      b.shade(0, 0, 0.301, 0.196, 0)
      b.round(0, 0.023, 0, 0.19, 0.047, 0.106, 0x323735)
      b.round(0, 0.049, 0, 0.181, 0.021, 0.106, 0x444b48)
      for (let i of [-1, 1]) {
        b.box(i * 0.052, 0.034, 0.051, 0.02, 0.034, 0.016, black)
        b.box(i * 0.052, 0.046, 0.056, 0.023, 0.011, 0.02, 0xf3a824)
      }
      b.text(0, 0.06, 0, 0.114, 0.025, 0, 'CF   /   A', '#252b31', '#e3b029', {
        rx: -PI / 2,
        res: 207,
        alpha: false,
      })
    })
    flex(
      b,
      [
        [-0.428, 0.976, -0.169],
        [-0.43, 0.976, -0.317],
        [-0.423, 0.72, -0.317],
        [-0.354, 0.245, -0.31],
        [-0.212, 0.084, -0.316],
        [-0.066, 0.049, -0.315],
        [0.052, 0.042, -0.275],
        [0.156, 0.054, -0.28],
        [0.207, 0.132, -0.269],
      ],
      0.0057,
    )
  })
}
function cables(b) {
  const spool = [0xe6a622, 0xb9d4c6, 0x2c4455, 0xb44d3d, 0x2a2e32, 0x557664]
  b.at(1.399, 0, -0.122, 0, () => {
    b.box(0, 1.397, 0, 1.191, 1.139, 0.046, 0x393d41)
    b.sign(
      0,
      1.398,
      0.024,
      1.158,
      1.109,
      0,
      (g, w, h) => {
        g.fillStyle = '#42474c'
        g.fillRect(0, 0, w, h)
        for (let x = 14; x < w; x += 24)
          for (let y = 15; y < h; y += 24) {
            g.fillStyle = '#191c1f'
            g.fillRect(x, y, 4, 9)
            g.fillStyle = '#575f63'
            g.fillRect(x, y + 9, 4, 2)
          }
      },
      { res: 865, basic: false, alpha: false },
    )
    const rng = random(6154)
    for (let i = 0; i < 4; i++) {
      let x = -0.423 + 0.277 * i,
        y = 1.812
      const d = 0.178 + 0.073 * rng(),
        z = 0.036
      b.rod(x, y, 0.012, x, y, 0.14, 0.008, steel)
      b.rod(x, y, 0.14, x, y + 0.021, 0.157, 0.008, aluminium)
      for (let j = 0; j < 6; j++) {
        const h = d * (1.091 + rng() * 0.219)
        b.put(
          'hoop',
          x + rng() * 0.018,
          y - h * 0.5,
          z + j * 0.011,
          d,
          h,
          0.217,
          i === 2 ? 0x474e51 : 0x1b1b1c,
          rng() * 0.014,
          0.073 * rng(),
          0.159 * rng(),
        )
      }
      b.box(x + 0.007, y + 0.008, 0.072, 0.022, 0.039, 0.109, spool[i], 0.077)
      placard(
        b,
        x,
        1.891,
        0.03,
        0.144,
        0.037,
        ['雷电 4', 'HDMI', 'USB-C', 'SDI'][i],
        0.659,
        '#202225',
        '#d3d7ce',
      )
      let p = x + 0.077
      flex(
        b,
        [
          [x - 0.033, y - d, 0.108],
          [x - 0.02, y - d * 1.233, 0.11],
          [p - 0.023, y - d * 1.17, 0.109],
          [p, y - d, 0.121],
          [p + 0.037, y - d * 0.72, 0.122],
          [p + 0.052, y - d * 0.634, 0.122],
          [p + 0.054, y - d * 0.244, 0.127],
        ],
        0.0045,
      )
      b.box(p + 0.054, y - d * 0.236, 0.127, 0.023, 0.037, 0.016, black)
      b.box(p + 0.054, y - d * 0.143, 0.127, 0.013, 0.012, 0.009, steel)
    }
    for (let i = 0; i < 6; i++) {
      let x = (i - 2.5) * 0.177
      b.rod(x, 1.417, 0.021, x, 1.417, 0.124, 0.0066, aluminium)
      b.put('ring', x, 1.348, 0.087, 0.155, 0.155, 0.403, spool[i])
      b.put('hoop', x, 1.349, 0.085, 0.131, 0.131, 0.467, 0xbca78b)
      b.put('hoop', x, 1.348, 0.086, 0.159, 0.159, 0.403, spool[i])
    }
    for (let j = 0; j < 2; j++) {
      let y = 0.921 + 0.172 * j
      b.box(0, y, 0.121, 1.131, 0.016, 0.217, 0x252b32)
      b.box(0, y - 0.009, 0.225, 1.132, 0.036, 0.017, aluminium)
      for (let i = 0; i < 8; i++) {
        let x = (i - 3.5) * 0.136
        b.box(x, y + 0.044, 0.118, 0.125, 0.069, 0.176, i % 2 ? 0x9ea5a7 : 0x757d80)
        b.box(x, y + 0.044, 0.207, 0.119, 0.056, 0.006, 0x32383b)
        placard(
          b,
          x,
          y + 0.042,
          0.211,
          0.091,
          0.024,
          (j ? 'A  ' : 'B  ') + String(i + 1).padStart(2, '0'),
          0.752,
          '#f3f2ee',
          '#363d45',
        )
      }
    }
    b.box(0, 1.991, 0, 1.216, 0.031, 0.062, white)
    b.lit(0, 1.973, 0.035, 1.156, 0.006, 0.015, 0xffedcf)
  })
}

export function cardLibrary(W) {
  const b = new Batch(W.scene, '6号楼 · 存储卡借还')
  const glass = glazing(0xc7edf8, 0.166, 1.112)
  const change = cabinet(b, glass)
  ingestDesk(b)
  cables(b)
  spill(b)
  W.space?.add(X + 1.344, Z - 0.131, 1.252, 0.631, 1.475)
  W.space?.add(X - 1.399, Z + 0.016, 1.211, 0.272, 2.015)
  const root = b.finish()
  root.rotation.y = PI
  root.position.set(X, 0, Z)
  W.space?.add(X, Z, 1.272, 0.379, 2.186)
  const swing = new Batch(root, '37 · 透明门')
  door(swing, 0.069, 0, MEDIA.slot, glass)
  const hinge = swing.finish()
  hinge.userData.noBake = true
  const item = new Batch(root, '37 · 透明卡盒')
  card(item, glass)
  const cf = item.finish()
  cf.userData.noBake = true
  const led = new T.Mesh(
    new T.BoxGeometry(0.127, 0.004, 0.004),
    new T.MeshBasicMaterial({ color: 0xffd532, toneMapped: false }),
  )
  led.position.set(x0, y0 + 0.077, 0.175)
  root.add(led)
  function pose(mode = 0, angle = 0, lift = 0) {
    change(mode)
    hinge.position.set(x0 - 0.069, y0, 0)
    // Rotate around the vertical pin on the front edge.
    hinge.rotation.y = -angle * 1.885
    hinge.position.z = 0.181
    hinge.translateZ(-0.181)
    cf.visible = mode === 0 || mode === 3 || lift > 0
    cf.position.set(x0, y0 - 0.069 + Math.min(1, lift * 1.82) * 0.059, 0.069 + 0.266 * lift)
    cf.rotation.x = -PI * 0.5 + lift * 1.445
    cf.rotation.y = lift * -0.275
    cf.rotation.z = lift * -0.118
    led.material.color.setHex([0xffdb51, 0x63cefe, 0xf79a42, 0x81e4c3][mode]).multiplyScalar(2.31)
  }
  pose()
  return (W.cardLibrary = { root, pose, item: cf })
}
