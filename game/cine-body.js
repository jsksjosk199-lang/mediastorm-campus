import { PI, TAU, T, en, txt, V } from './kit.js'
import { mountedPrime } from './primes.js'

const side = PI / 2,
  housing = 0x2a3033,
  gasket = 0x101314,
  alloy = 0x7a8085,
  red = 0xc64730,
  knurl = 0x343839,
  letters = '#edeadf'
const mark = (g, t, x, y, s, col = letters, align = 'left') => txt(g, t, x, y, s, col, align, en, 600)

// All labels, including the mock serials, are generated in the same
// atlas as the cabinet signs. None are actual equipment inventory.
export function dispatch(b, x, y, z, yaw, n = 0, w = 0.223) {
  b.sign(
    x,
    y,
    z,
    w,
    w * 0.422,
    yaw,
    (g, W, H) => {
      g.fillStyle = letters
      g.fillRect(0, 0, W, H)
      g.fillStyle = n % 2 ? '#e68139' : '#317070'
      g.fillRect(0, 0, W * 0.105, H)
      g.fillStyle = '#1a2225'
      for (let i = 0; i < 76; i++) {
        const bars = 3 + ((i * 31 + n * 17) % 31)
        if (bars % 7 > 3) g.fillRect(W * (0.167 + i * 0.0102), H * 0.105, W * 0.013, H * 0.39)
      }
      mark(g, 'CAM  /  06 – ' + String(n + 41).padStart(3, '0'), W * 0.16, H * 0.742, H * 0.3, '#1a2326')
    },
    { key: 'rental-' + n, alpha: false, res: 168, basic: false },
  )
}

export function feed(screen) {
  return (g, w, h) => {
    g.fillStyle = '#0c1115'
    g.fillRect(0, 0, w, h)
    if (screen) {
      g.drawImage(screen, 0, 0.114 * h, w, 0.77 * h)
    } else {
      const gradient = g.createLinearGradient(0, 0, w * 0.3, h)
      gradient.addColorStop(0, '#253539')
      gradient.addColorStop(1, '#131d22')
      g.fillStyle = gradient
      g.fillRect(0, h * 0.117, w, h * 0.759)
      mark(g, 'STANDBY', w * 0.5, h * 0.5, h * 0.11, '#7dbdb0', 'center')
    }
    g.strokeStyle = '#f4f6e5bc'
    g.lineWidth = Math.max(1, w * 0.0038)
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        g.beginPath()
        g.moveTo(w * (0.5 + 0.389 * sx), h * (0.5 + 0.327 * sy))
        g.lineTo(w * (0.5 + 0.455 * sx), h * (0.5 + 0.327 * sy))
        g.lineTo(w * (0.5 + 0.455 * sx), h * (0.5 + 0.234 * sy))
        g.stroke()
      }
    if (screen) {
      g.fillStyle = '#ef4c38'
      g.beginPath()
      g.arc(w * 0.045, h * 0.064, h * 0.033, 0, TAU)
      g.fill()
    }
    mark(g, screen ? 'REC' : 'STBY', w * 0.081, h * 0.065, h * 0.075, screen ? '#ff7155' : '#74ccaf')
    mark(g, '25.00    180°     EI 800     5600 K', w * 0.246, h * 0.065, h * 0.071)
    mark(g, '88%', w * 0.968, h * 0.065, h * 0.07, letters, 'right')
    mark(g, '4K  S35     T2.8', w * 0.03, h * 0.946, h * 0.07)
    mark(
      g,
      screen ? '01 : 06 : 34 : 18' : '00 : 00 : 00 : 00',
      w * 0.499,
      h * 0.946,
      h * 0.076,
      letters,
      'center',
    )
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 22; i++) {
        g.fillStyle = i > 19 - 3 * j ? '#334346' : i > 16 ? '#eed084' : '#69d8ae'
        g.fillRect(w * (0.727 + 0.011 * i), h * (0.901 + 0.046 * j), 0.009 * w, 0.029 * h)
      }
  }
}

function optics(g, w, h) {
  g.translate(w / 2, h / 2)
  const r = w * 0.492
  const edge = g.createRadialGradient(-r * 0.36, r * 0.31, 1, 0, 0, r)
  for (const [t, c] of [
    [0, '#121318'],
    [0.55, '#081a23'],
    [0.71, '#396264'],
    [0.87, '#292838'],
    [1, '#111718'],
  ])
    edge.addColorStop(t, c)
  g.fillStyle = edge
  g.beginPath()
  g.arc(0, 0, r, 0, TAU)
  g.fill()
  for (let i = 0; i < 11; i++) {
    g.rotate(TAU / 11)
    g.beginPath()
    g.moveTo(0.36 * r, -0.17 * r)
    g.quadraticCurveTo(0.67 * r, -0.39 * r, 0.85 * r, 0.08 * r)
    g.quadraticCurveTo(0.67 * r, -0.29 * r, 0.39 * r, 0.02 * r)
    g.fillStyle = '#8288ad41'
    g.fill()
  }
  const spots = [
    [-0.25, -0.53, 0.35, 0.117, '#c5eeedbf'],
    [-0.151, -0.427, 0.193, 0.059, '#257877a0'],
    [0.21, 0.28, 0.115, 0.044, '#a297cebc'],
    [0.32, 0.49, 0.182, 0.054, '#9b6438c8'],
    [0.127, 0.126, 0.034, 0.038, '#85dbb5'],
  ]
  for (const [x, y, a, b, c] of spots) {
    g.fillStyle = c
    g.beginPath()
    g.ellipse(x * r, y * r, a * r, b * r, -0.46, 0, TAU)
    g.fill()
  }
}

function panel(g, w, h) {
  g.fillStyle = '#202426'
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#0b0d0f'
  for (let i = 0; i < 34; i++) g.fillRect(w * (0.05 + i * 0.026), h * 0.076, w * 0.015, h * 0.226)
  mark(g, 'DIGITAL CINEMA', w * 0.047, h * 0.444, h * 0.085, letters)
  g.fillStyle = '#141719'
  g.fillRect(w * 0.035, h * 0.529, w * 0.455, h * 0.396)
  mark(g, 'A  003', w * 0.062, h * 0.648, h * 0.119, '#98c5ca')
  mark(g, 'S35   4.6 K', w * 0.06, h * 0.814, h * 0.079, '#77aaac')
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 3; i++) {
      const x = w * (0.591 + i * 0.148),
        y = h * (0.61 + j * 0.228)
      g.fillStyle = '#090b0d'
      g.beginPath()
      g.arc(x, y, h * 0.09, 0, TAU)
      g.fill()
      mark(g, String(3 * j + i + 1), x, y, h * 0.106, letters, 'center')
    }
  }
}

function wire(b, points, r, color) {
  const path = new T.CatmullRomCurve3(points.map((p) => V(...p)))
  const pts = path.getPoints(14)
  for (let i = 0; i < pts.length - 1; i++) b.rod(...pts[i].toArray(), ...pts[i + 1].toArray(), r, color)
}

export function filmCamera(b, x, y, z, yaw = 0, s = 1, id = 6, active = true, screen = null) {
  b.at(
    x,
    y,
    z,
    yaw,
    () => {
      // Sensor block, PL mount, matte black focus gear and a coated front element.
      b.round(0, 0, -0.018, 0.443, 0.376, 0.462, housing)
      b.box(0, -0.011, 0.211, 0.4, 0.319, 0.053, gasket)
      b.cyl(0, 0, 0.243, 0.327, 0.054, 0.327, knurl, 0, side)
      b.metal(() => b.cyl(0, 0, 0.273, 0.294, 0.045, 0.294, alloy, 0, side))
      b.cyl(0, 0, 0.29, 0.306, 0.018, 0.306, id % 3 === 1 ? 0xb49c6e : red, 0, side)
      mountedPrime(b, id % 12)
      b.cyl(0, 0, 0.636, 0.326, 0.028, 0.326, gasket, 0, side)
      b.cyl(0, 0, 0.649, 0.298, 0.013, 0.298, knurl, 0, side)
      b.cyl(0, 0, 0.658, 0.267, 0.013, 0.267, 0x12171b, 0, side)
      b.sign(0, 0, 0.665, 0.257, 0.257, 0, optics, { alpha: true, key: 'iris-coating', res: 192 })
      b.gloss(() => b.put('hoop', 0, 0, 0.663, 0.237, 0.237, 0.14, 0x17272c))
      // Dovetail and spaced rods sit on the tripod head, clear of the focus ring.
      b.box(0, -0.198, -0.008, 0.414, 0.04, 0.464, gasket)
      b.box(0, -0.236, 0.063, 0.341, 0.036, 0.589, knurl)
      b.box(0, -0.263, 0.031, 0.288, 0.021, 0.524, gasket)
      for (const a of [-1, 1]) {
        b.metal(() => {
          b.rod(a * 0.144, -0.221, -0.29, a * 0.144, -0.221, 0.662, 0.015, alloy)
          b.box(a * 0.203, 0.007, 0.15, 0.043, 0.382, 0.044, 0x4c5255)
        })
        b.box(a * 0.14, -0.223, 0.298, 0.067, 0.057, 0.061, gasket)
        b.pole(a * 0.144, -0.221, 0.664, 0.026, 0.009, 0.026, gasket, 0, side)
        b.box(a * 0.223, 0.013, -0.019, 0.027, 0.284, 0.34, knurl)
        b.sign(a * 0.237, 0.013, -0.019, 0.312, 0.235, side * a, panel, {
          key: 'cinema-controls',
          basic: false,
          alpha: false,
          res: 264,
        })
        b.pole(a * 0.234, 0.112, 0.166, 0.059, 0.044, 0.059, gasket, 0, 0, side)
        b.pole(a * 0.259, 0.112, 0.166, 0.038, 0.01, 0.038, red, 0, 0, side)
      }
      b.box(0, 0.195, -0.024, 0.321, 0.039, 0.422, gasket)
      b.box(0, 0.245, 0.099, 0.066, 0.108, 0.069, knurl)
      b.round(0, 0.299, -0.013, 0.069, 0.053, 0.429, gasket)
      b.box(0, 0.247, -0.179, 0.069, 0.111, 0.062, knurl)
      b.box(0, 0.025, -0.247, 0.349, 0.363, 0.092, gasket)
      b.round(0, 0.021, -0.352, 0.281, 0.366, 0.15, housing)
      b.box(0, 0.016, -0.425, 0.256, 0.317, 0.026, gasket)
      dispatch(b, 0, -0.026, -0.439, PI, id, 0.184)
      b.box(0, 0.089, -0.442, 0.179, 0.053, 0.011, knurl)
      for (let i = 0; i < 5; i++) {
        const X = (2 - i) * 0.031
        if (active && i <= 3) b.lit(X, 0.089, -0.451, 0.022, 0.026, 0.011, i === 0 ? 0xffab48 : 0x58bfaa)
        else b.box(X, 0.089, -0.451, 0.022, 0.026, 0.011, gasket)
      }
      if (active) {
        b.rod(0, 0.314, 0.065, 0, 0.412, 0.065, 0.027, alloy)
        b.at(
          0,
          0.44,
          0.066,
          PI,
          () => {
            b.round(0, 0, 0, 0.487, 0.292, 0.048, gasket)
            b.sign(0, 0.009, 0.0245, 0.444, 0.242, 0, feed(screen), {
              res: 392,
              key: screen ? 'finder-film' : 'finder-stby',
              alpha: false,
            })
            b.box(0, -0.133, 0.028, 0.109, 0.013, 0.009, alloy)
            b.lit(0.181, -0.13, 0.026, 0.014, 0.008, 0.009, screen ? 0xff5433 : 0x67e1b1)
          },
          1,
          -0.137,
        )
        b.pole(0.239, 0.013, -0.178, 0.036, 0.09, 0.036, alloy, 0, 0, side)
        wire(
          b,
          [
            [0.276, 0.013, -0.178],
            [0.329, 0.023, -0.2],
            [0.353, 0.168, -0.231],
            [0.32, 0.346, -0.146],
            [0.288, 0.431, 0.024],
            [0.236, 0.443, 0.071],
          ],
          0.0075,
          gasket,
        )
        b.pole(0.269, 0.44, 0.066, 0.032, 0.066, 0.032, alloy, 0, 0, side)
        b.lit(0.171, 0.137, 0.24, 0.041, 0.021, 0.009, screen ? 0xff4b26 : 0x4cc1ab)
      }
    },
    s,
  )
}
