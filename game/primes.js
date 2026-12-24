import { T, PI, canvas, en, texture, txt } from './kit.js'

// The focus witness marks, distances and iris scales are painted on a
// cylindrical atlas, so zooming in behind the cabinet door stays readable.
// A single merged lathe mesh serves all 24 lenses.
const numbers = [14, 18, 21, 24, 28, 35, 40, 50, 65, 85, 100, 135]
const width = 696,
  height = 276
let barrels
function engrave(g, f) {
  const edge = '#131719',
    silver = '#e4e3d5',
    mark = '#ffd381',
    red = '#db643a',
    ink = '#282c2e'
  const stripe = (y, n, c) => {
    g.fillStyle = c
    g.fillRect(0, y, width, n)
  }
  const label = (v, x, y, h, c, limit) => txt(g, v, x, y, h, c, 'center', en, 650, limit)
  const grip = (y, h) => {
    stripe(y - 1, h + 2, '#0f1415')
    for (let i = 0; i < width; i += 8) {
      g.fillStyle = '#505356'
      g.fillRect(i, y, 1.8, h)
      g.fillStyle = '#303335'
      g.fillRect(i + 1.8, y, 3.3, h)
    }
  }
  stripe(0, height, ink)
  stripe(0, 13, edge)
  stripe(5, 1, '#68655c')
  stripe(13, 2, '#47494b')
  stripe(17, 5, f > 85 ? '#ddd2b4' : red)
  grip(30, 37)
  stripe(71, 2, '#818284')
  stripe(74, 57, '#262c2d')
  stripe(125, 2, '#d2c1a0')
  stripe(132, 1, '#111')
  grip(148, 22)
  stripe(171, 2, '#6d7074')
  stripe(199, 2, edge)
  stripe(202, 3, '#737471')
  stripe(236, 3, edge)
  stripe(240, 25, '#13181a')
  grip(242, 16)
  stripe(263, 6, '#858789')
  stripe(270, 6, '#161718')
  for (let u of [116, 348, 580]) {
    const distances =
      f < 40
        ? ['.5', '.6', '.8', '1', '1.2', '1.5', '2', '3', '5', '10', '∞']
        : ['.8', '1', '1.2', '1.5', '2', '3', '4', '5', '8', '15', '∞']
    for (let i = -5; i <= 5; i++) {
      const x = u + i * 21
      label(distances[i + 5], x, 101, 13.7, silver, 19.5)
      label(['2', '3', '4', '5', '6', '9', '12', '15', '20', '40', '∞'][i + 5], x, 83, 10, mark, 16.5)
      g.fillStyle = silver
      g.fillRect(x - 0.86, 110, 1.65, 11)
      for (let n = 1; n < 4; n++) g.fillRect(x + 5.25 * n, 114, 1, 6)
    }
    g.fillStyle = red
    g.fillRect(u - 1.79, 124, 3.58, 21)
    for (let d of [-1, 1])
      for (let l = 1; l < 6; l++) {
        g.fillStyle = silver
        g.fillRect(u + l * l * d * 3.585, 129, 1, 6)
      }
    for (const [k, v] of ['1.8', '2', '2.8', '4', '5.6', '8', '11', '16', '22'].entries()) {
      label(v, u + (k - 4) * 25, 183, 13, mark, 23)
      g.fillStyle = silver
      g.fillRect(u + (k - 4) * 25 - 1, 191, 1.94, 6)
    }
    g.fillStyle = red
    g.fillRect(u - 1.4, 199, 2.8, 9)
    label(f + '', u, 223, 28, mark, 56)
    label('PRIME', u - 61, 216, 12, silver, 51)
    label('CINE  01', u - 61, 228, 8.4, silver, 47)
    label('T 1.8', u + 62, 216, 12, silver, 47)
    label('Ø 114', u + 62, 229, 9, silver, 42)
  }
}
function surface() {
  if (!barrels) {
    const map = texture(
      canvas(width * 2, height * 6, (g) => {
        numbers.forEach((f, i) => {
          g.save()
          g.translate((i % 2) * width, (i >> 1) * height)
          g.beginPath()
          g.rect(0, 0, width, height)
          g.clip()
          engrave(g, f)
          g.restore()
        })
      }),
    )
    barrels = new T.MeshStandardMaterial({
      map,
      roughness: 0.459,
      metalness: 0.27,
      envMapIntensity: 0.34,
      emissive: 0xffffff,
      emissiveMap: map,
      emissiveIntensity: 0.48,
    })
  }
  return barrels
}
function fittedBarrel(b, r, h, i, start, steps) {
  // Profile coordinates are measured vertically from the lower edge.
  const list = [
    [0, 0.76],
    [8, 0.82],
    [10, 0.86],
    [14, 0.905],
    [36, 0.905],
    [39, 0.88],
    [70, 0.88],
    [72, 0.909],
    [101, 0.909],
    [106, 0.98],
    [128, 0.98],
    [132, 0.934],
    [195, 0.934],
    [206, 1.022],
    [246, 1.022],
    [249, 0.955],
    [260, 0.955],
    [264, 0.993],
    [274, 0.993],
  ]
  const geo = new T.LatheGeometry(
    list.map(([y, r0]) => new T.Vector2(r * r0, (h * y) / height)),
    steps,
    -PI,
  )
  const u = geo.attributes.uv
  for (let k = 0; k < u.count; k++) {
    const h0 = list[k % list.length][0]
    u.setXY(k, ((i % 2) + u.getX(k)) * 0.5, 1 - ((i >> 1) + (height - 1 - h0) / height) / 6)
  }
  const mat = surface()
  geo.translate(0, start, 0)
  geo.applyMatrix4(b.mx)
  if (!b.decals.has(mat)) b.decals.set(mat, [])
  b.decals.get(mat).push(geo)
}

export function mountedPrime(b, i) {
  b.at(
    0,
    0,
    0.294,
    0,
    () => b.at(0, 0, 0, PI / 2, () => fittedBarrel(b, 0.161, 0.335, i, 0, 28)),
    1,
    PI / 2,
  )
}

export function prime(b, x, y, z, i, version) {
  const mm = numbers[i],
    r = 0.062 + Math.max(0, (mm - 65) * 0.000151) + (mm < 24 ? 0.01 : 0)
  const h = 0.185 + 0.000781 * mm + Math.sin(i * 2.19) * 0.015 + (version % 2) * 0.009
  const start = 0.015
  b.at(x, y, z, Math.sin(13.221 * (i + 3 * version)) * 0.199, () => {
    fittedBarrel(b, r, h, i, start, 36)
    b.cyl(0, 0.008, 0, r * 1.547, 0.017, r * 1.547, 0x292d2d)
    b.cyl(0, h + 0.014, 0, r * 1.992, 0.012, r * 1.992, 0x151719)
    b.cyl(0, h + 0.021, 0, r * 1.82, 0.009, r * 1.82, 0x2b2e30)
    b.cyl(0, h + 0.026, 0, r * 1.48, 0.003, r * 1.48, 0x1d2021)
    b.cyl(0, h + 0.029, 0, r * 0.897, 0.004, r * 0.897, 0x26282a)
  })
}
