import { flyaways } from './flyaways.js'
import { knit, baseball, monitor } from './headwear.js'
import { clamp } from './kit.js'
import { bytes, color, mix } from './rig.js'
import records from './art/fibres.json'

// Head-relative coordinates, in mm, with an independently moving upper lash.
// UV discontinuities are intentional. The meshes share an opacity atlas.
function fibres(m, number, a, tint, H, adjust) {
  const variant = records.order[number] + (number < 9 ? '' : a.f ? 'f' : 'm')
  const [positions, indices] = records.mesh[variant]
  const src = new Int16Array(bytes(positions)),
    tri = new Uint16Array(bytes(indices))
  const start = m.n
  m.use('head')
  for (let i = 0; i < src.length; i += 5) {
    const x = src[i] / 32,
      y = src[i + 1] / 32,
      z = src[i + 2] / 32
    m.use(src[i + 3] < 0 ? 'lid' : number > 8 ? 'brow' + (x < 0 ? -1 : 1) : 'head')
    const [u, v, w, shade] = adjust(x, y, z, src[i + 3] < 0)
    m.vert(...H(u, v, w), color(tint, shade))
  }
  m.use('head')
  for (const j of tri) m.i.push(start + j)
  m.patches.push({ start, src, box: records.regions[number], type: 6, slot: number })
}

export function lash(m, a, H) {
  const { features, hair, f, s } = a
  if (!f || !['qiu', 'he', 'ran'].includes(a.id)) return
  const brow = s % 2 ? 9 : 12
  const tint = mix(hair, a.skin, 0.343)
  fibres(m, brow, a, tint, H, (x, y, z) => {
    const arch = features.brow + features.asym * Math.sign(x)
    return [
      x * 1.017,
      17 + (y - 17) * 0.845 + 0.31 * arch + 0.37 + 1.73 * clamp((26 - Math.abs(x)) / 17, 0, 1),
      z + 1.17,
      1.04 + clamp((Math.abs(x) - 12) / 38, 0, 1) * 0.21,
    ]
  })
}

export function hairstyle(m, a, top) {
  const { f, hair, cap, style } = a
  const H = (x, y, z) => [x, top + y, z + 77]
  const deep = f ? -81 : -89
  const byId = {
    he: 4,
    lin: 1,
    miao: 3,
    yan: 0,
    qiu: 5,
    bo: 3,
    li: 7,
    gao: 3,
    su: 1,
    ran: 8,
    ke: 0,
    zhi: 2,
  }
  const cut = byId[a.id] ?? [4, 0, 3, 1, 3, 6][style] ?? 0
  const fitted = cap || a.beanie
  const colorBias = a.id === 'gao' ? 1.03 : a.id === 'he' ? 0.87 : 0.98
  const roots = m.n
  fibres(m, cut, a, hair, H, (x, y, z) => {
    const low = clamp((-y - 72) / 160, 0, 1)
    let w = 1.027
    let h = 1.018
    if (cut === 5) w = 0.965
    if ([2, 5, 6, 7].includes(cut)) {
      const around = clamp((z + 71) / 68, 0, 1)
      const away = clamp((56 - y) / 82, 0, 1)
      const sweep = around * away
      if (cut === 2) y += sweep * (54 - 26 * clamp((x - 1) / 31, 0, 1))
      if (cut === 5 || cut === 6) {
        const left = clamp((43 - x) / 62, 0, 1)
        // Sweep the forelock over the temple without folding its distal
        // vertices back through the tips or the side of the headphones.
        const rel = clamp((x + 117) / 84, 0, 1)
        const face = clamp((109 - Math.abs(x)) / 75, 0, 1)
        const strength = 1 - clamp((-y - 63) / 89, 0, 1) * 0.357
        const rise = sweep * face * strength * (cut === 5 ? 88 : 85)
        x -= sweep * left * (cut === 5 ? 53 : 49) * rel
        y += rise + 0.055 * x * sweep
        z -= sweep * clamp((-x - 46) / 43, 0, 1) * 36
        // Constrain the front layer against a smooth approximation of the
        // forehead. Keep a little thickness for the separate coloured cards.
        const side = Math.abs(x)
        const cap = 27.5 - Math.pow(side / 51, 2.82) * 14 - 0.0097 * Math.pow(Math.max(0, y - 37), 2)
        const fringe =
          clamp((85 - y) / 27, 0, 1) * clamp((y + 19) / 32, 0, 1) * clamp((86 - side) / 20, 0, 1)
        const over = z - cap
        z -= fringe * 0.865 * (over + Math.sqrt(over * over + 47)) * 0.5
        if (cut === 5) {
          y += clamp((z - 7) / 15, 0, 1) * clamp((61 - y) / 27, 0, 1) * clamp((x + 74) / 36, 0, 1) * 4.5
          z += sweep * 0.66 * Math.cos(x * 0.4 + y * 0.13)
        }
      }
      if (cut === 7) y += sweep * 33
    }
    if (cut === 1) {
      const shape = clamp((z + 39) / 60, 0, 1) * clamp((112 - y) / 76, 0, 1)
      z += shape * (8.4 + Math.sin(0.216 * x))
      y += shape * (a.id === 'lin' ? 1.6 : -2.8)
    }
    if (cut === 8) {
      w = 1.012 - 0.032 * low
      // Only widen at the rear of the head. Preserve the fall of the long
      // locks and let their ends break up slightly against the shoulder.
      if (y < -70) {
        y = -70 + (y + 70) * 0.511 + low * (7.5 * Math.sin(0.19 * x) + 4.21 * Math.cos(0.29 * z))
        const back = clamp((-z - 39) / 126, 0, 1)
        const shoulder = clamp((-y - 85) / 110, 0, 1)
        const front = back * shoulder * shoulder * (3 - 2 * shoulder)
        const target = -239 + 0.00098 * x * x + 0.0038 * Math.max(0, -y - 310) ** 2
        // Maintain clearance over the upper back, where the jacket moves
        // with the spine. Keep the card layers spaced apart at the ends.
        z += low * back * 7
        z -= front * Math.max(0, z - target) * 0.804
        z += front * 4.62 * Math.cos(0.043 * y + 0.071 * x)
        x += low * (4.94 * Math.cos(0.036 * y) + 0.033 * (y + 71))
      }
    }
    if (cut === 7 && y < -80) y = -80 + (y + 80) * 0.8
    if (fitted) {
      const q = clamp((y + 12) / 73, 0, 1)
      w *= 1 - 0.056 * q
      h -= 0.09 * q
    }
    if (a.id === 'su') x = -x
    const side = clamp((Math.abs(x) - 55) / 17, 0, 1)
    const shine = 0.78 + 0.15 * clamp((y + 34) / 125, 0, 1) + 0.11 * side
    return [x * w, y * h, deep + (z - deep) * 1.015, colorBias * shine]
  })
  if (cut === 8 || cut === 7 || cut === 4) {
    const tip = m.bone('fall', 'spine', 0, top - 77, -86)
    for (let j = roots; j < m.n; j++) {
      const h = top - m.v[j * 3 + 1] * 1000
      const f = clamp((h - 86) / (cut === 4 ? 118 : 162), 0, 1)
      const w = f * f * (3 - 2 * f) * 0.957
      // Leave room for the jacket on the far side of the ponytail and for
      // the clipped ends over the upper back as the shoulders swing.
      const back = clamp(
        (-m.v[j * 3 + 2] - (cut === 7 ? 0.016 : 0.043)) / (cut === 7 ? 0.052 : 0.056),
        0,
        1,
      )
      const clearance = cut === 4 ? (a.id === 'he' ? 0.018 : 0.023) : cut === 7 ? 0.033 : 0
      m.v[j * 3 + 2] -= clearance * w * back
      m.skin[j * 4 + 1] = tip.userData.index
      m.weights[j * 4] = 1 - w
      m.weights[j * 4 + 1] = w
    }
  }
  m.use('head')
  flyaways(m, a, top, cut)
  if (a.beanie) knit(m, a, top, deep + 77)
  else if (cap) baseball(m, a, top, deep + 77)
  if (style === 5) monitor(m, a, top, deep + 77)
}
