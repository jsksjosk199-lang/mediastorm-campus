// Reused key legends, sample cards and tabletop prints. The large profiles are
// geometry. All small legends share one tile per keyboard type.
import { PI, txt, cn, random } from './kit.js'
const capRows = [
  ['Esc', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'Back'],
  ['Tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
  ['Caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'Enter'],
  ['Shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', '↑', 'Shift'],
  ['Ctrl', 'Fn', 'Alt', 'Cmd', ' ', 'Cmd', 'Alt', '←', '↓', '→'],
]
const lengths = [
  [1, 2],
  [1.5, 1.5],
  [1.75, 2.25],
  [1.86, 2.14],
  [1, 1],
]
function legends(g, w, h, edit) {
  g.fillStyle = '#171b1d'
  g.fillRect(0, 0, w, h)
  for (let j = 0; j < 5; j++) {
    const row = capRows[j]
    const y = (h * j) / 5,
      dy = h / 5
    let x = 0
    for (const [i, key] of row.entries()) {
      const dx =
        (w * (key === ' ' ? 6 : i === 0 ? lengths[j][0] : i === row.length - 1 ? lengths[j][1] : 1)) / 15
      const accent =
        key === 'Esc'
          ? '#b35335'
          : edit && 'JKL'.includes(key)
            ? '#82504d'
            : edit && 'IO'.includes(key)
              ? '#53756d'
              : edit && 'VBN'.includes(key)
                ? '#4a6577'
                : null
      g.fillStyle =
        accent || (['Alt', 'Cmd', 'Shift', 'Ctrl', 'Enter', 'Back'].includes(key) ? '#30353a' : '#43484a')
      g.beginPath()
      g.roundRect(x + 1.1, y + 1.3, dx - 2.2, dy - 3, 3)
      g.fill()
      g.fillStyle = '#ffffff35'
      g.fillRect(x + 3, y + 1.3, dx - 6, 1.8)
      g.fillStyle = '#04060854'
      g.fillRect(x + 3, y + dy - 5, dx - 6, 3)
      txt(
        g,
        key,
        x + dx * 0.45,
        y + dy * 0.428,
        dy * (key.length > 1 ? 0.278 : 0.338),
        '#eff1ea',
        'center',
        'Arial',
        600,
        dx - 5,
      )
      if (edit && 'JKLIO'.includes(key)) {
        txt(
          g,
          ['◀', 'Ⅱ', '▶', '[', ']']['JKLIO'.indexOf(key)],
          x + dx * 0.71,
          y + dy * 0.702,
          dy * 0.182,
          '#efe7da',
        )
      }
      x += dx
    }
  }
}
export function keyboard(b, x, y, z, w, h, edit, laptop = false) {
  if (!laptop) {
    b.box(x, y + h * 0.413, z, w, h * 0.726, w * 0.35, 0x202328)
    b.box(x, y + h * 0.801, z, w * 0.971, h * 0.36, w * 0.327, 0x303537)
  }
  b.sign(x, y + h + 0.00079, z, w * 0.959, w * 0.312, 0, (g, W, H) => legends(g, W, H, edit), {
    key: 'workkeys' + edit,
    rx: -PI / 2,
    res: 528,
    basic: false,
    alpha: false,
  })
}
export function samples(b, k) {
  // A small physical colour fan and a measurement drawing under the hands.
  b.at(-0.018, 0.745, 0.133, 0.018 * Math.sin(k * 1.5), () => {
    b.box(0, 0.001, 0, 0.389, 0.002, 0.253, 0xc8c6bc)
    b.sign(
      0,
      0.003,
      0,
      0.387,
      0.251,
      0,
      (g, w, h) => {
        const r = random(303)
        g.fillStyle = '#e8e9e1'
        g.fillRect(0, 0, w, h)
        g.strokeStyle = '#65747b'
        g.lineWidth = 1
        for (let i = 0; i < 7; i++) g.strokeRect(14, 16 + i * 23, 85, 23)
        txt(g, 'STORM  CREW', 56, 27, 10, '#363a35')
        txt(g, '样衣尺寸单', 56, 51, 11, '#343a37', 'center', cn)
        for (let i = 0; i < 5; i++)
          txt(
            g,
            ['肩宽', '衣长', '胸围', '袖长', '领围'][i] + '     ' + (28 + Math.floor(r() * 46)) + '.5',
            54,
            73 + 23 * i,
            10,
            '#636661',
            'center',
            cn,
          )
        for (let i = 0; i < 2; i++) {
          g.save()
          g.translate(w * 0.437 + i * w * 0.313, h * 0.162)
          g.scale(w * 0.133, h * 0.56)
          g.lineWidth = 0.023
          g.strokeStyle = '#404443'
          g.fillStyle = i ? '#cacbc4' : '#dbdfd9'
          g.beginPath()
          const left = [
            [0, 0.075],
            [-0.264, 0],
            [-0.688, 0.113],
            [-0.991, 0.407],
            [-0.734, 0.536],
            [-0.58, 0.371],
            [-0.61, 0.973],
          ]
          for (const [x, y] of left.concat(left.map(([x, y]) => [-x, y]).reverse())) g.lineTo(x, y)
          g.closePath()
          g.fill()
          g.stroke()
          g.strokeRect(-0.569, 0.922, 1.139, 0.041)
          g.beginPath()
          g.moveTo(-0.28, 0.027)
          g.quadraticCurveTo(0, i ? 0.147 : 0.29, 0.28, 0.027)
          g.stroke()
          if (i === 0) {
            g.strokeRect(0.21, 0.26, 0.21, 0.2)
            g.strokeRect(-0.026, 0.169, 0.052, 0.76)
          }
          g.restore()
        }
        for (let i = 0; i < 7; i++) {
          g.fillStyle = ['#a08265', '#58574f', '#857773', '#a9b8ab', '#244b60', '#485957', '#343737'][i]
          g.fillRect(128 + i * 32, h * 0.824, 27, 19)
        }
      },
      { key: 'cutpattern', rx: -PI / 2, res: 390, alpha: false, basic: false },
    )
    b.rod(0.223, 0.006, -0.097, 0.235, 0.006, 0.08, 0.004, 0x373538)
    b.rod(0.235, 0.006, 0.08, 0.236, 0.006, 0.099, 0.003, 0x9d988e)
    for (let i = 0; i < 7; i++) {
      b.at(-0.298, 0.001 + i * 0.002, -0.067, -0.634 + 0.14 * i, () => {
        b.box(0, 0.001, 0.071, 0.049, 0.002, 0.164, 0xd0cec6)
        b.box(
          0,
          0.0022,
          0.092,
          0.045,
          0.001,
          0.104,
          [0xa48b71, 0x928877, 0xaca296, 0xd4c8b5, 0x4e655b, 0x345161, 0x414342][i],
        )
      })
    }
    b.pole(-0.298, 0.009, -0.067, 0.009, 0.019, 0.009, 0x787e7a)
  })
}
