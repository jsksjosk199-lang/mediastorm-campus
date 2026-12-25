import { WHEEL, DOCK } from './landing-wheel.js'
import { WALK, frame2 } from './quay-layout.js'
import {
  steel,
  ash,
  ivory,
  cement,
  paint,
  al,
  neon,
  glazing,
  lit,
  coal,
  paving,
  dull,
} from './quay-tools.js'

export const HALL = WHEEL.z - 9.317
export const STEPS = 5
export const STEP = 0.38
export const rise = (DOCK - WALK) / STEPS
export const END = HALL - STEP * STEPS
const width = 8.727
const height = DOCK - WALK
const blue = paint(0x17475a, 0.317, 0.415)
const edge = paint(0xc08e45, 0.341, 0.621)
const plaster = cement(0xc0b9ad)
const light = neon(0xffb761, 2.91, 0.132)
const barrier = (u, v, k) => [u, k, v]

// The arrival platform, stair treads and the wheelchair ramps on the two
// sides use the same level function as pedestrian and camera movement.
export function landingHeight(x, z) {
  const d = Math.abs(x - WHEEL.x)
  if (d > width || z > WHEEL.z - 1.399) return WALK
  if (z >= HALL) return DOCK
  if (d > 6.51) return WALK + height * Math.max(0, 1 + (z - HALL) / 8.731)
  if (d > 3.786) return WALK
  return WALK + rise * Math.min(STEPS, Math.max(0, 1 + Math.floor((z - END + 1e-7) / STEP)))
}
function handrail(a, u, v, x, z, h, count, guard = true) {
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const px = u + (x - u) * t,
      pz = v + (z - v) * t
    const ground = landingHeight(a.q.x + px, a.q.z + pz) - a.q.y
    const post = (y) => barrier(px, pz, ground + y)
    a.pole(px, pz, ground, 0.982, 0.034, al)
    a.pole(px, pz, ground, 0.069, 0.077, graphite)
    if (i < count) {
      const dx = u + ((x - u) * (i + 1)) / count,
        dz = v + ((z - v) * (i + 1)) / count
      const g = landingHeight(a.q.x + dx, a.q.z + dz) - a.q.y
      const q = (y) => [dx, g + y, dz]
      a.line(post(h), q(h), 0.041, edge, 9)
      if (guard) for (let y of [0.243, 0.531, 0.798]) a.line(post(y), q(y), 0.012, al, 4)
      else a.line(post(h - 0.28), q(h - 0.28), 0.019, al, 6)
    }
  }
}
const graphite = paint(0x171d1f, 0.441, 0.265)

function ramp(b, d) {
  const x = d * 7.639
  const top = height
  const v = -8.731
  const u = 1.086
  b.quad([x - u, 0, v], [x - u, top, 0], [x + u, top, 0], [x + u, 0, v], plaster)
  for (const s of [-1, 1]) {
    b.tri([x + s * u, 0, v], [x + s * u, 0, 0], [x + s * u, top, 0], plaster)
    b.bar([x + s * u, 0.066, v], [x + s * u, top + 0.066, 0], 0.088, 0.14, ivory)
    handrail(b, x + s * 0.984, v, x + s * 0.984, 0, 0.987, 6, false)
  }
  for (let i = 0; i < 18; i++) {
    const t = i / 18
    b.box(x, top * t + 0.009, v * (1 - t), 1.952, 0.016, 0.073, steel, 16)
  }
  b.wall(x - 1.051, v / 2, 0.12, -v, 1.88, 'rail')
  b.wall(x + 1.051, v / 2, 0.12, -v, 1.88, 'rail')
}
function boardwalk(b, k) {
  for (let j = 0; j < 2; j++) {
    const d = 1.912 + 1.611 * j
    const x = k * d
    b.box(x, height + 0.134, 4.546, 0.63, 0.271, 0.651, blue)
    b.pole(x, 4.546, height + 0.252, 0.627, 0.113, dull, 10)
    b.box(x, height + 0.908, 4.546, 0.328, 0.212, 0.574, blue)
    b.box(x, height + 1.024, 4.472, 0.263, 0.053, 0.221, coal)
    b.box(x, height + 1.057, 4.441, 0.188, 0.019, 0.141, neon(0x50e3ba, 1.2))
    b.wall(x, 4.546, 0.63, 0.651, height + 1.07, 'turnstile')
  }
  handrail(b, k * 3.513, 4.544, k * 8.619, 4.544, 0.99, 4)
  b.wall(k * 6.066, 4.544, 5.19, 0.106, height + 1.038, 'gate')
}
function kiosk(g, k) {
  // Narrow enameled ticket booth at the top of the stairs. Keep the
  // viewing corridor on the centre line completely open.
  const x = k * 5.199
  const b = g.local(x, height, 1.327, Math.PI)
  b.box(0, 0.5, 0, 2.133, 0.999, 1.931, blue)
  b.box(0, 0.932, 1.079, 2.224, 0.118, 0.591, edge)
  b.box(0, 1.637, 0, 2.034, 1.27, 1.814, glazing(0x986b43, 0.851, 0.32, 0.766))
  b.box(0, 1.297, 0.917, 0.989, 0.596, 0.018, coal)
  b.box(0, 1.227, 0.943, 0.821, 0.372, 0.016, glazing(0x3c4a49, 0.97, 0.542, 0.121))
  for (const i of [-1, 1]) {
    b.box(i * 0.513, 1.371, 0.93, 0.046, 0.651, 0.062, al)
    b.box(i * 0.543, 1.985, 0.916, 0.052, 0.556, 0.051, ivory)
    for (const j of [-1, 1]) b.box(i * 1.031, 1.652, j * 0.927, 0.106, 1.326, 0.126, ivory)
  }
  b.box(0, 1.719, 0.942, 2.054, 0.072, 0.08, ivory)
  b.box(0, 2.348, 0.091, 2.316, 0.227, 2.462, blue)
  b.box(0, 2.447, 0.091, 2.392, 0.046, 2.531, edge)
  b.box(0, 2.216, 1.267, 2.131, 0.034, 0.062, lit)
  b.sign(k > 0 ? 'tickets' : 'journey', 0, 2.353, 1.33, 1.731, 0.183, 2.547)
  b.sign('parks', 0, 0.494, 0.982, 1.48, 0.616, 0.381)
  b.wall(0, 0.127, 2.23, 2.231, 2.5, 'ticket')
  b.light(0, 2.121, 1.258, 0xffba75, 1.82, 4.3, 1.867, 0.125, [0, -1, 0])
  b.aura(0, 2.124, 1.412, 0xffb861, 0.619, 0.168, 1.36)
}
export function turnstile(book) {
  const q = frame2(WHEEL.x, HALL, 0, WALK)
  const deck = book.part('潮生 · 候乘月台', 'wall', 282, 1, q)
  const b = book.part('潮生 · 进站栏杆', 'wall', 99, 0.976, q)
  const gap = WHEEL.z - HALL
  // A low plinth and a deck across both sides of the mechanism.
  for (let j of [-1, 1]) {
    const z = gap + j * (gap + 1.418) * 0.5
    const len = gap - 1.418
    deck.box(0, height * 0.5, z, width * 2, height, len, plaster, 15)
    deck.box(0, height - 0.085, z, width * 2 + 0.008, 0.166, len + 0.013, blue, 15)
    deck.box(0, height - 0.021, z, width * 2, 0.042, len, paving(0xfff8e4, 2.42), 16)
    deck.box(0, height + 0.002, gap + 1.621 * j, width * 2, 0.005, 0.246, paint(0xd5972f), 16)
    deck.box(0, height + 0.003, gap + 1.802 * j, width * 2, 0.006, 0.041, ivory, 16)
  }
  for (let i = 0; i < STEPS; i++) {
    const y = (i + 1) * rise,
      z = -STEP * (STEPS - i - 0.5)
    deck.box(0, y * 0.5, z, 7.581, y, STEP, plaster, 31)
    deck.box(0, y - 0.023, z - 0.188, 7.584, 0.046, 0.063, paint(0x8e8070), 31)
    deck.box(0, y - 0.061, z - 0.193, 7.443, 0.021, 0.012, light, 2)
  }
  b.light(0, 0.92, -0.267, 0xffb375, 1.29, 4.6, 6.904, 0.114, [0, -1, 0])
  for (const s of [-1, 1]) {
    ramp(b, s)
    handrail(b, s * 3.703, -1.889, s * 3.703, 0.328, 0.971, 5, false)
    b.wall(s * 3.787, -0.846, 0.124, 2.143, height + 1.061, 'stair')
    b.wall(s * 5.176, -0.067, 2.831, 0.176, height + 1.067, 'plinth')
    handrail(b, s * 8.612, 0.009, s * 8.612, 7.791, 0.985, 5)
    b.wall(s * 8.702, 3.874, 0.13, 7.94, height + 1.093, 'rail')
    boardwalk(b, s)
    kiosk(b, s)
    handrail(b, s * 0.903, 7.648, s * 8.673, 7.648, 0.986, 6)
    b.box(s * 4.694, height + 0.346, 7.649, 7.37, 0.426, 0.017, blue)
    b.box(s * 4.694, height + 0.511, 7.631, 7.371, 0.042, 0.017, edge)
    b.local(s * 4.694, 0, 7.629, Math.PI).sign('stripe', 0, height + 0.342, 0, 6.817, 0.184, 1.014)
    b.light(s * 5.279, 2.987, 5.79, 0xff9458, 3.973, 6.83, 0.41, 0.33)
    // A service enclosure on the river side, and a clear boundary
    // outside the sweep of the cabins on either side of the tower.
    const rail = b.local(0, 0, gap * 2, Math.PI)
    if (s === 1)
      for (const z of [0, 7.625]) {
        const a = -8.623
        for (let j = 0; j <= 10; j++) rail.pole(a + j * 1.725, z, height, 0.911, 0.046, steel)
        rail.box(0, height + 0.944, z, 17.37, 0.074, 0.069, edge)
        rail.box(0, height + 0.562, z, 17.26, 0.348, 0.017, blue)
        rail.wall(0, z, 17.32, 0.153, height + 1.052, 'maintenance')
      }
    for (let j = 0; j < 9; j++) {
      const x = s * (8.645 + j * 0.86)
      b.pole(x, 6.454, 0, 1.178, 0.054, steel)
      b.pole(x, gap + 2.86, 0, 1.178, 0.054, steel)
    }
    for (let z of [6.454, gap + 2.86]) {
      for (let y of [0.39, 0.83, 1.19]) b.box(s * 12.079, y, z, 6.981, 0.058, 0.061, steel)
      b.wall(s * 12.083, z, 6.877, 0.133, 1.264, 'wheel')
    }
    b.wall(s * 15.507, gap, 0.136, 5.762, 1.264, 'wheel')
    for (let j of [-1, 1]) {
      const cx = 11.363 * s,
        cz = gap + 7.238 * j
      deck.box(cx, 0.22, cz, 4.385, 0.533, 3.801, plaster, 31)
      deck.box(cx, 0.537, cz, 4.601, 0.137, 4.096, ash, 31)
      b.wall(cx, cz, 4.487, 3.942, 3.916, 'support')
      for (let i of [-1, 1]) {
        b.box(cx + i * 1.566, 0.683, cz + 0.048, 1.092, 0.152, 2.976, steel)
        for (let t = 0; t < 6; t++)
          b.pole(cx + i * 1.836, cz - 1.115 + t * 0.471, 0.76, 0.142, 0.081, al, 6)
      }
      b.light(cx, 0.937, cz + j * 1.407, 0xff8750, 4.226, 8.016, 2.255, 0.104)
    }
  }
  b.wall(0, gap + 0.636, 17.493, 4.637, 2.624, 'boarding')
  b.wall(0, gap + 5.116, 17.513, 8.419, 2.421, 'restricted')
  b.mark('wheel', 0, height, 6.477, Math.PI)
}
