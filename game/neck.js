import { clamp, lerp } from './kit.js'
import { color } from './rig.js'

// Oriented open edge of each CC0 head (indices into the cropped head only).
const rims = {
  male: [
    755, 753, 764, 763, 766, 983, 984, 1301, 776, 985, 877, 878, 773, 772, 774, 2867, 2868, 2964, 2963,
    3061, 2870, 3377, 3060, 3059, 2863, 2860, 2861, 2850, 2852, 2853, 2874, 2875, 2880, 2885, 2890, 2895,
    2900, 3063, 3056, 811, 980, 987, 806, 801, 796, 791, 786, 781, 780, 756,
  ],
  female: [
    770, 768, 774, 906, 1332, 1333, 792, 789, 793, 790, 788, 791, 2914, 2916, 2918, 2915, 2917, 3439, 3438,
    3022, 2904, 2898, 2900, 2901, 2887, 2888, 2889, 2924, 2930, 2936, 2942, 3437, 3436, 2948, 2954, 3126,
    3098, 835, 992, 1020, 829, 823, 1330, 1331, 817, 811, 805, 799, 759, 758, 757, 771,
  ],
}
const unit = (v) => clamp(v, 0, 1)
export function neckline(m, a, first, top) {
  const loop = rims[a.f ? 'female' : 'male']
  const start = m.n
  const sz = a.f ? 0.902 : 0.971
  const dx = a.f ? 98 : 102
  const n = loop.length
  // The skull rests slightly forward of the cervical spine. Skin the nape
  // progressively so the lower rim stays inside the collar as the head turns.
  for (let i = first; i < start; i++) {
    const j = i * 3
    const y = m.v[j + 1] * 1000 - top
    const z = m.v[j + 2] * 1000 - 77
    const nape = unit((-y - 71) / 67) * unit((-z - 12) / 40)
    m.v[j + 2] += (dx - 77) * 0.001
    if (nape > 0 && i < m.headEnd) {
      const w = nape * 0.825
      const skin = color(a.skin, 0.832)
      const blend = unit((-y - 98) / 34) * unit((-z - 2) / 34)
      m.c[j] = lerp(m.c[j], skin.r, blend)
      m.c[j + 1] = lerp(m.c[j + 1], skin.g, blend)
      m.c[j + 2] = lerp(m.c[j + 2], skin.b, blend)
      const pinch = unit((-y - 102) / 38)
      const back = unit((-z - 94) / 50)
      m.v[j] *= 1 - 0.081 * pinch
      m.v[j + 2] += 0.014 * pinch * back
      m.skin[i * 4] = m.b.head.userData.index
      m.skin[i * 4 + 1] = m.b.spine.userData.index
      m.weights[i * 4] = 1 - w
      m.weights[i * 4 + 1] = w
    }
  }
  const points = loop.map((index) => {
    const i = first + index
    const x = m.v[i * 3] * 1e3
    const z = m.v[i * 3 + 2] * 1e3
    return [x, m.v[i * 3 + 1] * 1e3, z, Math.atan2(x, z - 1)]
  })
  for (let it = 0; it < 3; it++) {
    const prior = points.map((p) => p[3])
    for (let j = 0; j < n; j++) {
      const a = prior[(j + n - 1) % n],
        b = prior[j],
        c = prior[(j + 1) % n]
      points[j][3] = Math.atan2(
        Math.sin(a) + 2 * Math.sin(b) + Math.sin(c),
        Math.cos(a) + 2 * Math.cos(b) + Math.cos(c),
      )
    }
  }
  for (let j = 0; j < n; j++) {
    const index = loop[j] + first
    const q = points[j]
    q[0] = lerp(q[0], sz * 56.4 * Math.sin(q[3]), 0.57)
    q[2] = lerp(q[2], 5 + sz * 54.9 * Math.cos(q[3]), 0.57)
    q[1] = lerp(q[1], 1503, 0.34)
    for (let k = 0; k < 3; k++) m.v[index * 3 + k] = 0.001 * q[k]
    m.skin[index * 4] = m.b.spine.userData.index
    m.skin[index * 4 + 1] = m.b.head.userData.index
    m.weights[index * 4] = 0.583
    m.weights[index * 4 + 1] = 0.417
    m.weights[index * 4 + 2] = 0
    m.weights[index * 4 + 3] = 0
  }
  support(m, a, first, top)
  let prev = loop.map((i) => i + first)
  m.use('spine', 'head')
  const rings = [
    [1492, 55, 55, 6, 0.43, 0.279],
    [1482, 56, 55, 6, 0.61, 0.188],
    [1474, 57, 55.37, 5.5, 0.768, 0.097],
    [1465, 59, 56, 5, 0.82, 0.058],
    [1454, 62.3, 57.42, 4.44, 0.942, 0.018],
    [1444, 66, 59, 4, 1, 0],
    [1436, 70, 61, 3, 1, 0],
    [1428, 73, 63, 2.5, 1, 0],
    [1418, 75, 65, 2, 1, 0],
    [1385, 78, 68, 0, 1, 0],
    [1350, 69, 65, -2, 1, 0],
    [1315, 57, 52, -4, 1, 0],
  ]
  for (const [height, w, d, cz, t, k] of rings) {
    const next = []
    for (let i = 0; i < n; i++) {
      const [x, , z, angle] = points[i]
      const side = Math.sin(angle)
      const front = Math.cos(angle)
      const throat = unit((front - 0.6) / 0.4)
      const bell = (x) => Math.exp(-x * x)
      const turn = unit((1495 - height) / 72)
      const tendon = bell((Math.abs(angle) - 1.01 + turn * 0.656) / 0.242) * t
      const hollow = bell((Math.abs(angle) - 1.19 + turn * 0.452) / 0.272) * t
      const larynx = bell(angle / 0.243) * bell((height - 1472) / 14.41)
      const base = bell(angle / 0.331) * bell((height - 1427) / 14.7)
      const relief = tendon * 2.846 - hollow * 1.24 + larynx * (a.f ? 0.864 : 2.61) - base * 2.793
      const x1 = lerp(x, w * side * sz, t) + side * relief
      const z1 = lerp(z, cz + d * sz * front, t) + front * relief
      const y = height - 8 * throat * t + 1.9 * side * side
      const shade =
        0.818 +
        0.082 * throat +
        0.013 * Math.cos(angle * 4) -
        0.16 * k +
        0.042 * tendon -
        0.041 * hollow -
        0.094 * base
      next.push(m.n)
      m.vert(x1, y, z1, color(a.skin, shade), k)
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      m.i.push(prev[j], prev[i], next[i], prev[j], next[i], next[j])
    }
    prev = next
  }
  m.neck = { first, end: m.headEnd, start, last: m.n }
  m.surfaces.push([start, m.n, 1])
}

// Continue the cervical cylinder into the cropped skull. The raw bottom
// two rings pinch inwards by several mm just above the seam, which also
// causes nearby verts to lean back towards the spine as we move upwards.
function support(m, a, first, top) {
  const head = m.b.head.userData.index,
    spine = m.b.spine.userData.index
  const bell = (x) => Math.exp(-x * x)
  for (let i = first; i < m.headEnd; i++) {
    const j = i * 3,
      k = 4 * i
    const h = 1000 * m.v[j + 1] - (top - 1642)
    if (h < 1491 || h > 1551) continue
    const x = m.v[j] * 1000,
      z = m.v[j + 2] * 1000 - 4.8
    const angle = Math.atan2(x, z),
      front = Math.cos(angle),
      side = Math.sin(angle)
    const radius = Math.hypot(x, z)
    const target =
      (a.f ? 46.34 : 52.82) +
      0.026 * (1511 - h) +
      1.12 * front * front +
      1.23 * bell((Math.abs(angle) - 1.18) / 0.314)
    const weight =
      unit((radius - target + 17) / 7.5) * unit((target + 11 - radius) / 9) * unit((1549 - h) / 23.8)
    if (weight <= 0) continue
    const dr = weight * (target - radius) * (target > radius ? 0.964 : 0.178)
    m.v[j] += side * dr * 0.001
    m.v[j + 2] += front * dr * 0.001
    const f = unit((h - 1440) / 147)
    const w = f * f * (3 - 2 * f)
    // Never replace jaw weights near the chin or ear.
    const pull = weight * (1 - unit((h - 1530) / 17))
    let topSlot = -1,
      baseSlot = -1
    for (let n = 0; n < 4; n++) {
      if (m.skin[k + n] === head) topSlot = k + n
      if (m.skin[k + n] === spine) baseSlot = k + n
    }
    if (topSlot >= 0 && baseSlot >= 0) {
      for (let n = 0; n < 4; n++) m.weights[k + n] *= 1 - pull
      m.weights[topSlot] += w * pull
      m.weights[baseSlot] += (1 - w) * pull
    }
    const base = color(a.skin, 0.811 + 0.027 * front - 0.065 * unit((h - 1500) / 31))
    m.c[j] = lerp(m.c[j], base.r, 0.62 * pull)
    m.c[j + 1] = lerp(m.c[j + 1], base.g, 0.62 * pull)
    m.c[j + 2] = lerp(m.c[j + 2], base.b, 0.62 * pull)
  }
}
