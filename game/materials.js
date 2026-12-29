import { registerSurface } from './footing.js'
import { T, PI, TAU, canvas, texture, txt, en, cn, paint, random, clamp } from './kit.js'

export const white = 0xebece9,
  porcelain = 0xf4f4f1,
  plaster = 0xe5e6e2,
  bone = 0xd1d1c9,
  concrete = 0xbcbeb9,
  stone = 0x9c9f9b,
  dark = 0x252b30,
  graphite = 0x30373c,
  black = 0x101517,
  aluminium = 0xb9bcbb,
  steel = 0x929797,
  oak = 0xc49869,
  terracotta = 0x99503c,
  orange = 0xc3411d,
  glowWarm = 0xffe4b4,
  glowWhite = 0xf4fafb,
  lightBlue = 0x7892a4,
  green = 0x296353,
  navy = 0x17212a

// A mipmapped standing-seam roof keeps the thin ribs stable in drone footage.
let coil
const profiles = new Map()
export function roofDeck(b, x, y, z, w, d, slope, c, thickness = 0.106, spacing = 0.496) {
  if (!coil) {
    const r = random(358945)
    coil = texture(
      canvas(512, 1024, (g, W, H) => {
        for (let i = 0; i < 16; i++) {
          const offset = 64 * i,
            base = Math.round(239 - r() * 7)
          g.fillStyle = 'rgb(' + base + ',' + base + ',' + base + ')'
          g.fillRect(0, offset, W, 64)
          const sh = g.createLinearGradient(0, offset, 0, offset + 64)
          for (const [t, c] of [
            [0, '#c7caca'],
            [0.019, '#939c9d'],
            [0.052, '#a8adae'],
            [0.08, '#ffffff'],
            [0.11, '#f7f7f7'],
            [0.127, '#a4acab'],
            [0.188, '#dadbd9'],
            [0.219, '#e6e7e680'],
            [0.909, '#ffffff00'],
            [1, '#ebebeb'],
          ])
            sh.addColorStop(t, c)
          g.fillStyle = sh
          g.fillRect(0, offset, W, 64)
          g.fillStyle = '#5e656614'
          for (let j = 1; j < 5; j++) g.fillRect(0, offset + 10 + j * 10, W, 1)
          for (let j = 0; j < 12; j++) {
            g.fillStyle = 'rgba(72,68,56,' + (0.014 + r() * 0.046) + ')'
            g.fillRect(r() * 555 - 64, offset + r() * 32, 140 * r(), 1 + r() * 18)
          }
          for (let j = 0; j < 8; j++) {
            g.fillStyle = '#888c8b'
            g.fillRect(j * 64 + 18, offset + 4, 2, 2)
          }
        }
        const q = g.getImageData(0, 0, W, H)
        for (let j = 0; j < q.data.length; j += 4) {
          const k = Math.round((r() - 0.47) * 11)
          for (let l = 0; l < 3; l++) q.data[j + l] += k
        }
        g.putImageData(q, 0, 0)
      }),
      [1, 1],
    )
    coil.anisotropy = 8
  }
  if (!profiles.has(c)) {
    const m = new T.MeshStandardMaterial({
      color: c,
      map: coil,
      metalness: 0.266,
      roughness: 0.494,
      envMapIntensity: 0.372,
    })
    profiles.set(c, m)
  }
  const dims = { x: 0, y: 0, W: 1 + (2048 * w) / (8 * spacing), H: 1 + (2048 * d) / (16 * spacing) }
  b.at(
    x,
    y,
    z,
    0,
    () => {
      b.plane(0, thickness + 0.029, 0, w, d, 0, -PI / 2, profiles.get(c), dims)
    },
    1,
    0,
    slope,
  )
}

const solidCache = new Map()
export function solid(c, opts = {}) {
  const k = JSON.stringify([c, opts])
  if (!solidCache.has(k))
    solidCache.set(
      k,
      new T.MeshStandardMaterial({
        color: c,
        roughness: 0.66,
        metalness: 0.04,
        envMapIntensity: 0.29,
        ...opts,
      }),
    )
  return solidCache.get(k)
}
export function glazing(c = 0xb5ccd2, opacity = 0.16, environment = 0.72) {
  const m = new T.MeshPhysicalMaterial({
    color: c,
    metalness: 0.32,
    roughness: 0.095,
    transparent: true,
    opacity,
    side: T.DoubleSide,
    depthWrite: false,
    envMapIntensity: environment,
    specularIntensity: 0.9,
  })
  m.forceSinglePass = true
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      [
        '#include <opaque_fragment>',
        'float edge=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);',
        'gl_FragColor.a=clamp(opacity+edge*.49,0.,.87);',
      ].join('\n'),
    )
  }
  return m
}
export const glass = glazing(0xbacdc9, 0.132, 0.7),
  doorGlass = glazing(0xcdebea, 0.088, 0.43),
  windowGlass = glazing(0x6e888f, 0.31, 0.68),
  smoke = glazing(0x344850, 0.41, 0.6),
  frost = glazing(0xc3cfcf, 0.78, 0.22)
export const upstairsGlass = glazing(0x58636d, 0.366, 0.62)
export const ventGlass = glazing(0xa9bec5, 0.317, 0.57)
// The hinged lower pane shows the yard at eye level. The fixed pane
// above catches the brighter sky into the interior exposure.
export const ventSash = glazing(0xadc1bd, 0.156, 0.469)
export const southGlass = glazing(0x7ea6ab, 0.397, 0.79)
// The lounge's ground-floor windows face a planted frontage. Keep the
// visible tree line when shooting across the room in daylight, without
// reducing the exterior tint of the rest of the building.
export const loungeGlass = glazing(0x6e888f, 0.31, 0.68)
// Expose for the room when looking through a window from inside. The film
// catches more daylight when the view is adapted to a darker interior.
// Material instances are shared, so this stays cheap on integrated GPUs.
const daylightFilms = [
  [windowGlass, 0.31, 0.16, 0.918],
  [upstairsGlass, 0.366, 0.232, 1.154],
  [ventGlass, 0.317, 0.274, 1.452],
  [ventSash, 0.156, 0.091, 0.548],
  [southGlass, 0.397, 0.048, 0.683],
  [loungeGlass, 0.31, -0.205, 0.852],
]
// Above the eaves the dark exterior coating becomes the dominant view.
// Read the base film once so returning from the orbit always restores it.
const facadeBase = daylightFilms.map(([m]) => [m.color.clone(), m.envMapIntensity])
const facadeTint = new T.Color(0x405365)
const windowLight = [0xfffdf4, 0xffcf95, 0x99cfff]
export function exposeWindows(eye, buildings, phase) {
  let fill = 0
  for (const b of buildings) {
    const depth = Math.min(eye.x - b.x0, b.x1 - eye.x, eye.z - b.z0, b.z1 - eye.z, b.h - eye.y)
    const d = clamp((depth + 0.242) / 1.493, 0, 1)
    const screen = b.id === 'crew' ? 1 - 0.804 * clamp((eye.y - 3.639) / 1.36, 0, 1) : 1
    fill = Math.max(fill, screen * d * d * (3 - 2 * d))
  }
  const k = phase === 1 ? 0.513 : phase === 2 ? 0.031 : 1
  const elevation = clamp((eye.y - 13.55) / 18.2, 0, 1)
  const outer = elevation * elevation * (3 - 2 * elevation) * (1 - fill) * (phase === 2 ? 0.29 : 1)
  for (const [j, [m, normal, extra, power]] of daylightFilms.entries()) {
    const [color, strength] = facadeBase[j]
    m.color.copy(color).lerp(facadeTint, 0.725 * outer)
    m.envMapIntensity = strength * (1 - 0.487 * outer)
    m.opacity = normal + fill * extra * k + (0.817 - normal) * outer
    m.emissive.setHex(windowLight[phase]).multiplyScalar(fill * power * k)
  }
}
export function withGlass(b, x, y, z, w, h, ry = 0, mat = glass) {
  b.plane(x, y, z, w, h, ry, 0, mat)
}
const textures = new Map()
function surfaceTexture(kind) {
  if (textures.has(kind)) return textures.get(kind)
  const tile =
    kind === 'planks' ||
    kind === 'deck' ||
    kind === 'pavers' ||
    kind === 'oak' ||
    kind === 'tile' ||
    kind === 'stoneware' ||
    kind === 'carpet'
  const W = tile ? 1024 : 512,
    r = random(1341 + kind.length)
  const a = canvas(W, W, (g, w, h) => {
    const grid = (n, m, delta, colors, stagger = 0, thick = 1.4, grain = 0) => {
      const u = w / n,
        v = h / m
      for (let j = 0; j < m; j++) {
        const off = stagger === 1 ? (j % 2) * 0.5 : stagger === 2 ? [0, 0.32, 0.665, 0.135][j % 4] : 0
        for (let i = -1; i < n; i++) {
          const x = (i + off) * u,
            y = v * j
          g.fillStyle = colors[Math.floor(r() * colors.length)]
          g.fillRect(x, y, u + 0.5, v + 0.5)
          g.lineWidth = thick
          g.strokeStyle = delta
          g.strokeRect(x, y, u, v)
          g.fillStyle = '#ffffff36'
          g.fillRect(x + thick * 0.55, y + thick * 0.55, u - thick - 1, 0.87)
          g.fillRect(x + thick * 0.55, y + thick * 0.4, 0.81, v - thick - 1)
          if (grain) {
            for (let k = 0; k < Math.round(v * 0.78); k++) {
              const b = y + 1.3 + r() * (v - 2.6),
                s = x + r() * u * 0.62
              g.strokeStyle = r() > 0.49 ? '#ffffff10' : '#54230912'
              g.lineWidth = 0.35 + r() * 0.88
              g.beginPath()
              g.moveTo(s, b)
              g.bezierCurveTo(s + 36, b + 0.95, s + 84, b - 1.4, s + r() * (x + u - s), b + r() * 0.64)
              g.stroke()
            }
          }
        }
      }
    }
    if (kind === 'planks')
      grid(
        3,
        22,
        '#77462b43',
        ['#c8b9aa', '#c5b5a9', '#cfbeaf', '#c7b7a7', '#ccbbae', '#c6b6a7'],
        2,
        1.03,
        1,
      )
    else if (kind === 'oak')
      grid(
        3,
        25,
        '#6a4d3735',
        ['#c69b70', '#d3ab7e', '#d5ab81', '#ceaa7d', '#bf996e', '#c8a379'],
        2,
        0.96,
        1,
      )
    else if (kind === 'limestone')
      grid(4, 13, '#45433488', ['#bcb8b2', '#b4b2ad', '#c7c0b7', '#c0bbb2', '#aaa9a4', '#b7b2ab'], 2, 1.51)
    else if (kind === 'pavers')
      grid(4, 8, '#242d354a', ['#b7b3a8', '#bab5aa', '#b6b1a8', '#bfbbae', '#b0afa7', '#bfb8ac'], 1, 1.46)
    else if (kind === 'deck')
      grid(2, 30, '#2d221989', ['#948477', '#a39183', '#99897c', '#a59381', '#a49483'], 2, 2.22, 1)
    else if (kind === 'tile') grid(5, 5, '#80858852', ['#e7e9e7', '#e7e8e6', '#e9eae8', '#e8e8e6'], 0, 1.06)
    else if (kind === 'stoneware')
      grid(4, 4, '#797e801f', ['#e9eae8', '#e7e8e6', '#e9eae8', '#e8e8e6'], 0, 0.867)
    else if (kind === 'carpet')
      grid(7, 7, '#292d371a', ['#919596', '#8d9190', '#85898b', '#939296', '#898d8d'], 0, 1.03)
    else if (kind === 'perforated') {
      paint('#b53e1f')(g, w, h)
      g.globalCompositeOperation = 'destination-out'
      const sw = w / 8,
        sh = h / 7
      for (let j = -1; j < 8; j++) {
        const off = j % 2 ? sw * 0.5 : 0
        for (let i = -1; i < 9; i++) {
          const x = i * sw + off,
            y = j * sh
          g.beginPath()
          g.moveTo(x + sw * 0.135, y + sh * 0.09)
          g.lineTo(x + sw * 0.865, y + sh * 0.09)
          g.lineTo(x + sw * 0.5, y + sh * 0.859)
          g.fill()
          g.beginPath()
          g.moveTo(x + sw * 0.632, y + sh * 0.91)
          g.lineTo(x + sw * 1.367, y + sh * 0.91)
          g.lineTo(x + sw, y + sh * 0.148)
          g.fill()
        }
      }
      g.globalCompositeOperation = 'source-over'
    } else if (kind === 'grass') {
      paint('#628041')(g, w, h)
      for (let i = 0; i < 34000; i++) {
        const x = r() * w,
          y = r() * h
        g.fillStyle = ['#10240948', '#a3ae5038', '#ffee9e28', '#3c803946', '#162d0e3b'][i % 5]
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x + 2.1, y - 2 - r() * 6)
        g.lineTo(x + 3.6, y)
        g.fill()
      }
    } else if (kind === 'metal' || kind === 'painted') {
      const grad = g.createLinearGradient(0, 0, w, 0)
      for (let i = 0; i <= 24; i++)
        grad.addColorStop(
          i / 24,
          'rgb(' +
            [219, 221, 217].map((a) => Math.min(255, Math.round(a + Math.sin(i * 0.86) * 8))).join(',') +
            ')',
        )
      g.fillStyle = grad
      g.fillRect(0, 0, w, h)
      for (let i = 0; i < 512; i++) {
        g.fillStyle = r() > 0.5 ? '#1111110b' : '#ffffff14'
        g.fillRect(i, 0, 1, 512)
      }
    } else paint(kind === 'sidewalk' ? '#b1afa8' : kind === 'woven' ? '#fbfaf5' : '#d4d5d2')(g, w, h)
    const img = g.getImageData(0, 0, w, h)
    const grain =
      {
        carpet: 56,
        grass: 35,
        pavers: 14,
        limestone: 22,
        deck: 21,
        sidewalk: 16,
        cement: 14,
        oak: 11,
        tile: 4,
        stoneware: 2.8,
        painted: 4,
        metal: 6,
        perforated: 3,
      }[kind] || 11
    const pix = img.data
    for (let j = 0; j < pix.length; j += 4) {
      const t = (r() + r() - 1) * grain
      pix[j] += t
      pix[j + 1] += t
      pix[j + 2] += t
    }
    g.putImageData(img, 0, 0)
    if (kind === 'cement' || kind === 'sidewalk' || kind === 'pavers' || kind === 'limestone')
      for (let i = 0; i < w * 3; i++) {
        g.fillStyle = r() < 0.68 ? '#2b34431a' : '#f8f7ec42'
        g.fillRect(r() * w, r() * h, 0.5 + r() * 1.3, 0.45 + r() * 1.04)
      }
  })
  const map = texture(a, [1, 1])
  map.anisotropy = 8
  textures.set(kind, map)
  return map
}
const surfCache = new Map()
export function surface(kind, rx = 1, rz = 1, col = 0xffffff) {
  const k = [kind, col, rx.toFixed(3), rz.toFixed(3)].join('-')
  if (surfCache.has(k)) return surfCache.get(k)
  const tex = surfaceTexture(kind).clone()
  tex.repeat.set(rx, rz)
  tex.needsUpdate = true
  const rough =
    {
      tile: 0.33,
      stoneware: 0.393,
      oak: 0.44,
      deck: 0.7,
      planks: 0.483,
      metal: 0.237,
      painted: 0.43,
      grass: 1,
    }[kind] ?? 0.74
  const m = new T.MeshStandardMaterial({
    color: col,
    map: tex,
    roughness: rough,
    metalness: kind === 'metal' ? 0.64 : 0.018,
    envMapIntensity: kind === 'metal' ? 0.758 : 0.197,
  })
  m.userData.surface = kind
  if (kind === 'perforated') {
    m.alphaTest = 0.279
    m.side = T.DoubleSide
    m.alphaToCoverage = true
  }
  surfCache.set(k, m)
  return m
}
export function floor(b, x, z, w, d, kind = 'tile', y = 0.006, tile = 5, ry = 0, c = 0xffffff) {
  registerSurface(b, x, y, z, w, d, ry)
  b.plane(x, y, z, w, d, ry, -PI / 2, surface(kind, w / tile, d / tile, c))
}
export function strip(b, space, x, y, z, w, d, h, col = white, blocking = true) {
  b.box(x, y + h / 2, z, w, h, d, col)
  if (blocking) space.wall(x, z, w, d, h, y)
}
export function windowWall(
  b,
  x,
  y,
  z,
  w,
  h,
  ry = 0,
  n = 4,
  color = graphite,
  mat = windowGlass,
  split = 0.765,
  bar = 0.062,
  depth = 0.101,
) {
  b.at(x, y, z, ry, () => {
    withGlass(b, 0, h / 2, 0, w, h, 0, mat)
    for (let i = 0; i <= n; i++) b.box(-w / 2 + (w * i) / n, h / 2, 0, bar, h, depth, color)
    for (const t of split ? [0, split, 1] : [0, 1]) b.box(0, h * t, 0, w, bar, depth, color)
  })
}
export function guardrail(b, space, x, y, z, w, rot = 0, h = 1.083, style = 0, block = true) {
  b.at(x, y, z, rot, () => {
    const n = Math.ceil(w / 1.7)
    if (!style) {
      withGlass(b, 0, h / 2, 0, w, h, 0, glass)
      b.box(0, 0.073, 0, w, 0.14, 0.066, aluminium)
      for (let i = 0; i <= n; i++) b.box(w * (i / n - 0.5), h / 2, 0, 0.013, h, 0.019, 0x778f93)
      b.box(0, h, 0, w, 0.038, 0.061, dark)
      b.box(0, h - 0.035, 0, w, 0.024, 0.039, 0xb2babb)
    } else {
      for (let i = 0; i <= n; i++) b.box(w * (i / n - 0.5), h / 2, 0, 0.039, h, 0.054, dark)
      for (const t of [0.29, 0.62, 1]) b.box(0, h * t, 0, w, 0.034, 0.047, dark)
    }
  })
  if (block)
    space.add(
      x,
      z,
      Math.abs(Math.cos(rot)) * w + 0.055,
      Math.abs(Math.sin(rot)) * w + 0.055,
      h + 0.055,
      y,
      false,
      { glass: true },
    )
}
export function stormLogo(g, x, y, d, col) {
  g.save()
  g.translate(x, y)
  g.scale(d / 100, d / 100)
  g.strokeStyle = col
  g.lineWidth = 6.5
  g.beginPath()
  g.arc(0, 0, 45, 0, TAU)
  g.stroke()
  g.fillStyle = col
  for (let i = 0; i < 3; i++) {
    g.beginPath()
    g.moveTo(-34, -15)
    g.bezierCurveTo(-16, -49, 30, -31, 20, -2)
    g.bezierCurveTo(25, -22, -17, -31, -34, -15)
    g.fill()
    g.rotate(TAU / 3)
  }
  g.beginPath()
  g.arc(0, 0, 13.7, 0, TAU)
  g.fill()
  g.restore()
}
export function studioType(g, W, H, what, col, blur = 0) {
  g.save()
  if (blur) {
    g.shadowColor = '#ffffff'
    g.shadowBlur = blur
    g.shadowOffsetY = blur * 0.26
  }
  if (what === 'main') {
    stormLogo(g, H * 0.548, H * 0.504, H * 0.86, col)
    for (let i = 0; i < 4; i++) {
      const char = '影视飓风'[i],
        w = (W - H * 1.123) / 4
      txt(g, char, H * 1.032 + (i + 0.5) * w, H * 0.53, H * 0.622, col, 'center', cn, 900, w * 0.955)
    }
  } else if (what === 'crew') {
    g.transform(1, 0, -0.2, 1, H * 0.104, 0)
    txt(
      g,
      'STORMCREW',
      W * 0.495,
      H * 0.54,
      H * 0.83,
      col,
      'center',
      'Arial Black,' + en,
      950,
      W - H * 0.38,
    )
  } else if (what === 'base') {
    g.save()
    for (let i = 0; i < 5; i++)
      txt(g, 'STORM'[i], W * (0.112 + i * 0.193), H * 0.282, H * 0.62, col, 'center', en, 900, W * 0.198)
    for (let i = 0; i < 3; i++)
      txt(g, 'BAS'[i], W * (0.112 + i * 0.19), H * 0.745, H * 0.62, col, 'center', en, 900, W * 0.201)
    g.fillStyle = col
    for (let i = 0; i < 3; i++) g.fillRect(W * 0.588, H * (0.522 + i * 0.179), W * 0.385, H * 0.114)
    g.fillRect(W * 0.588, H * 0.522, W * 0.086, H * 0.442)
    g.restore()
  }
  g.restore()
}
export function illuminated(b, x, y, z, w, h, ry, what, col = '#fffef7') {
  b.at(x, y, z, ry, () => {
    const res = what === 'base' ? 512 : 860
    b.sign(
      0,
      0,
      -0.022,
      w * 1.055,
      h * 1.26,
      0,
      (g, W, H) => {
        g.translate(W * 0.026, H * 0.101)
        studioType(g, W * 0.948, H * 0.798, what, '#fff9e7', Math.max(6, H * 0.069))
      },
      { key: 'lit' + what + w, res },
    )
    b.sign(0.012, -0.009, 0.003, w, h, 0, (g, W, H) => studioType(g, W, H, what, '#74746e'), {
      key: 'edge' + what + w,
      res,
    })
    b.sign(0, 0, 0.029, w, h, 0, (g, W, H) => studioType(g, W, H, what, col), {
      key: 'front' + what + w,
      res,
    })
  })
}
export function wallLights(b, x, y, z, len, count, ry = 0, c = glowWhite) {
  b.at(x, y, z, ry, () => {
    for (let i = 0; i < count; i++) {
      const t = ((i + 0.5) * len) / count - len / 2
      b.cyl(t, 0, 0, 0.112, 0.04, 0.112, 0x7c8081)
      b.put('cyl', t, -0.023, 0, 0.086, 0.016, 0.086, c, 0, 0, 0, true)
    }
  })
}
export function shadeSpot(b, x, z, w, d, y = 0.021, rot = 0) {
  b.shade(x, z, w, d, y, rot)
}
export function blockFloor(b, space, x, z, w, d, y = FLOOR_DEFAULT, h = 0.227, c = white) {
  b.box(x, y - h * 0.5, z, w, h, d, c)
  space.slab(x, z, w, d, y, h)
}
const FLOOR_DEFAULT = 4.5
export function lightPool(b, x, y, z, w, h, ry = 0, rx = 0, c = '255,239,200', a = 0.55) {
  b.sign(
    x,
    y,
    z,
    w,
    h,
    ry,
    (g, W, H) => {
      g.save()
      g.scale(W, H)
      const l = g.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5)
      for (const [t, f] of [
        [0, 1],
        [0.28, 0.72],
        [0.61, 0.28],
        [1, 0],
      ])
        l.addColorStop(t, 'rgba(' + c + ',' + a * f + ')')
      g.fillStyle = l
      g.fillRect(0, 0, 1, 1)
      g.restore()
    },
    { key: 'pool' + c + a, res: 190, rx },
  )
}
