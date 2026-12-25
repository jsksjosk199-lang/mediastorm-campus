import { color } from './rig.js'

// A soft, folded hood and drawcords. The rim closes on itself around the
// existing neckline rather than intersecting the neck when the head turns.
export function knitHood(m, a) {
  m.use('spine')
  const rows = [
    [1390, 89, 86],
    [1408, 105, 98],
    [1423, 121, 104],
    [1440, 126, 112],
    [1454, 132, 117],
    [1467, 132, 119],
    [1475, 125, 114],
    [1479, 120, 106],
    [1480, 117, 104],
    [1488, 121, 108],
    [1498, 123, 111],
    [1508, 119, 110],
    [1518, 108, 99],
    [1520, 97, 95],
    [1514, 88, 87],
    [1502, 82, 76],
    [1481, 75, 69],
    [1456, 69, 59],
    [1432, 64, 53],
  ]
  m.loft(rows, a.coat, {
    n: 42,
    close: false,
    power: 0.91,
    warp: (x, y, z, angle, j) => {
      const back = 0.5 - 0.5 * Math.cos(angle)
      const hang = back ** 2
      const around = 0.46 * Math.sin(3 * angle + 0.21 * j) + 0.411 * Math.cos(angle * 6 + 0.24 * j)
      const seam = 4.11 * Math.sin(3.45 * angle + 0.024 * y)
      const inner = Math.min(1, j / 8) * Math.min(1, (19 - j) / 3)
      const v = inner * (0.357 * Math.sin(8 * angle) + around)
      const front = (1 - back) ** 3
      return [
        x * (1 + 0.064 * v) + 3.61 * Math.cos(3.2 * angle),
        y - 57 * front + 36 * back - 51 * (1 - Math.min(1, j / 16)) * hang + v * 7 + seam,
        z + (26 * front - 51 * hang + v * 6) * inner - 9 * hang,
      ]
    },
    shade: (c, angle, j) => {
      const fold =
        1 - 0.34 * Math.exp(-((j - 8) ** 2) * 0.69) - 0.4 * Math.min(1, Math.max(0, (j - 12) / 5))
      return color(c, (0.75 + 0.052 * Math.sin(7 * angle + j * 0.33)) * fold)
    },
  })
  const cord = 0x2c2c2e
  for (const s of [-1, 1]) {
    const x = 37 * s
    const dots = [
      [x, 1449, 122],
      [x - 2, 1426, 129],
      [x - s * 4, 1387, 132],
      [x - 3, 1340 - s * 11, 138],
      [x - 1, 1318 - s * 10, 141],
    ]
    m.ball(x, 1449, 122, 9, 9, 8, 0x696765)
    for (let i = 1; i < dots.length; i++)
      m.rod(dots[i - 1], dots[i], i === 4 ? 2.21 : 1.94, i === 4 ? 0x615f5c : cord, 8)
    m.use('elbow' + s)
    const sleeve = s * 197 * a.broad
    m.loft(
      [
        [872, 34, 32, sleeve, -2],
        [875, 35, 35, sleeve, -2],
        [898, 37, 36, sleeve, -2],
        [906, 39, 37, sleeve, -2],
        [911, 37, 35, sleeve, -2],
      ],
      0x1f1f23,
      { n: 23, flute: 0.021 },
    )
    m.use('spine')
  }
}
// A loose overshirt needs more ease where the elbows bend. The last
// ring still meets the underlying cuff; the palms keep their bind pose.
export function easeJacket(x, y, z, arm, broad) {
  const rise = Math.min(1, Math.max(0, (y - 872) / 146))
  const wrist = Math.min(1, Math.max(0, (1088 - y) / 180))
  const fold = Math.cos(0.062 * y + Math.atan2(z, x) * 4)
  const body = Math.min(1, Math.max(0, (y - 948) / 160))
  const puff = 1 + body * (0.122 + 0.025 * fold)
  const depth = (1 + 0.091 * rise + 0.068 * fold * wrist) * arm + (puff + 0.071) * (1 - arm)
  const centre = 197 * Math.sign(x) * broad
  return [
    arm * (centre + (x - centre) * (1 + 0.104 * rise + 0.046 * fold * wrist)) +
      (1 - arm) * x * (1 + body * 0.071),
    z * depth,
  ]
}
