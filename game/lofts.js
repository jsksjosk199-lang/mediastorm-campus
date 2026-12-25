// River-facing industrial block. Draw in a common storefront frame so
// every sill and sign follows the same bay spacing and street clearance.
import {
  brick,
  paint,
  clad,
  glazing,
  cement,
  timber,
  steel,
  aged,
  dull,
  ash,
  al,
  ivory,
  shingle,
  lit,
  oxide,
  coal,
  clear,
} from './quay-tools.js'
import { shops } from './quay-layout.js'
const lintel = cement(0xb8aa94, 3.68)
const olive = paint(0x334846, 0.428, 0.429)
const charcoal = paint(0x33383a, 0.499, 0.305)
const frame = paint(0x393a32, 0.427, 0.409)
const pale = paint(0xd4ccba, 0.633)
const red = paint(0x913a29, 0.646)
const signPalette = {
  lab: [olive, 0xffd1a1],
  house: [aged, 0xff9e65],
  night: [paint(0x203d31), 0xffc288],
  book: [olive, 0xffd999],
  kino: [olive, 0xff8882],
  kite: [paint(0x356462), 0xffcc92],
  canteen: [red, 0xffaf6a],
  cinema: [paint(0x661428), 0xff7657],
}
function roof(g, b, shop) {
  const { width: w, eave: h, ridge: y, depth: d, id, tone } = shop,
    l = w * 0.5
  const H = (x) => h + (y - h) * (1 - Math.abs(x) / l)
  const shade = id === 'night' || id === 'book' ? 0x505552 : 0x626365
  const clay = shingle(shade, 0.184)
  // Independent gable ends allow the crane rail and the ridge vent
  // to read correctly at oblique angles.
  const m = brick(tone)
  for (let z of [0.003, -d]) {
    for (let s of [-1, 1]) {
      const at = (x) => [s * x, H(x), z]
      const count = 4
      for (let i = 0; i < count; i++) {
        const x = (l * i) / count,
          r = (l * (i + 1)) / count
        if (i < count - 1) g.quad([s * x, h, z], [s * r, h, z], at(r), at(x), m)
        else g.tri([s * x, h, z], [s * r, h, z], at(x), m)
      }
    }
  }
  for (const s of [-1, 1]) {
    const x = l + 0.567
    const a = [s * x, H(x) + 0.068, 0.693],
      e = [0, y + 0.068, 0.693]
    const q = [0, y + 0.068, -d - 0.366],
      c = [s * x, H(x) + 0.068, -d - 0.366]
    g.quad(a, e, q, c, clay)
    g.bar(a, e, 0.162, 0.18, steel, g.Z)
    g.bar(c, q, 0.138, 0.153, steel, g.Z)
    g.box(s * x, H(x) + 0.041, -d * 0.5, 0.189, 0.233, d + 1.177, ash)
    g.box(s * (l + 0.03), h - 0.348, -d * 0.5, 0.338, 0.526, d + 0.224, lintel)
    // Exposed purlins and a saw-tooth clerestory above one side.
    for (let j = 0; j <= 7; j++) {
      const p = (l * j) / 7
      b.box(s * p, H(p) - 0.101, 0.25, 0.151, 0.166, 0.69, aged)
    }
    if (s === 1) g.box(0, y + 0.118, -d * 0.5, 0.233, 0.139, d + 0.986, al)
    if (w > 15.1 && s < 0) {
      const p = l * 0.423
      const u = s * p
      const Z = -d * 0.517,
        D = d * 0.679
      g.box(u, H(p) + 0.22, Z, p, 1.147, D, ash, 31)
      b.rect(u, H(p) + 0.412, Z + D * 0.5 + 0.016, p - 0.33, 0.451, glazing(0x5a5f5e, 0.374, 0.692, 0.694))
      g.box(u, H(p) + 0.843, Z, p + 0.332, 0.129, D + 0.261, steel)
      const sky = g.local(u - 0.5 * p, H(p) + 0.421, Z, -Math.PI / 2)
      sky.rect(0, 0, 0.008, D - 0.23, 0.494, glazing(0x253343, 0.682, 0.145))
      for (let i = 0; i <= 8; i++) sky.box(D * (i / 8 - 0.5), 0, 0.035, 0.061, 0.746, 0.094, steel)
    }
  }
  // Oxidised ridge extractors and wind cowls.
  for (let j = 0; j < Math.floor(d / 7); j++) {
    let z = -3.317 - j * 6.742
    g.box(0, y + 0.247, z, 1.599, 0.337, 1.633, ash)
    g.pole(0, z, y + 0.396, 0.762, 0.541, steel, 12, 0.596)
    g.pole(0, z, y + 1.101, 0.135, 0.682, ash, 12, 0.668)
    g.pole(0, z, y + 1.217, 0.236, 0.675, dull, 12, 0.009)
    for (let k = 0; k < 3; k++) b.pole(0, z, y + 0.651 + k * 0.107, 0.026, 0.578, coal, 12)
  }
  if (y - h >= 1.87) {
    const vent = id === 'cinema' ? paint(0x3c2320) : ash
    g.box(0, h + 0.761, 0.103, 3.748, 0.917, 0.213, lintel)
    g.box(0, h + 0.761, 0.238, 3.567, 0.816, 0.122, vent)
    for (let j = 0; j < 5; j++) b.box(0, h + 0.403 + 0.153 * j, 0.336, 3.39, 0.038, 0.114, dull)
  }
}

function windows(g, b, u, y, w, h, index, z, frames = 4) {
  const pane = glazing(0x162428, 0.641, 0.435 + index * 2.347, index % 3 === 1 ? 0.479 : 0.062)
  g.rect(u, y, z + 0.051, w, h, pane)
  for (const s of [-1, 1]) {
    g.box(u + s * (w * 0.5 + 0.065), y, z + 0.094, 0.133, h + 0.128, 0.203, steel)
    g.box(u, y + s * (h * 0.5 + 0.064), z + 0.138, w + 0.314, 0.149, 0.32, s === 1 ? lintel : pale)
    b.box(u, y + s * (h * 0.5 - 0.031), z + 0.124, w, 0.056, 0.063, frame)
  }
  for (let i = 1; i < frames; i++) {
    const x = u + w * (i / frames - 0.5)
    b.box(x, y, z + 0.125, 0.047, h, 0.073, frame)
  }
  b.box(u, y + h * 0.18, z + 0.125, w, 0.048, 0.074, frame)
  b.box(u, y - h * 0.192, z + 0.128, w, 0.038, 0.069, frame)
}
function sideWall(g, b, shop) {
  const { depth: d, id, eave: h, width: w, tone } = shop
  const m = brick(tone)
  g.box(0, h * 0.5, -d * 0.5 - 2.298, w, h, d - 4.596, m, 31)
  g.box(0, 0.377, -d + 1.155, w + 0.213, 0.731, 2.528, lintel)
  for (const s of [-1, 1]) {
    const a = g.local((s * w) / 2, 0, -d * 0.5, (s * Math.PI) / 2)
    const trim = b.local((s * w) / 2, 0, -d * 0.5, (s * Math.PI) / 2)
    a.box(-s * (d * 0.5 - 2.314), h * 0.5, -0.154, 4.596, h, 0.309, m)
    a.box(0, 0.349, 0.065, d, 0.696, 0.167, cement(0x76716d))
    const n = Math.round(d / 5.628),
      W = d / n
    for (let j = 0; j < n; j++) {
      const u = (j - (n - 1) * 0.5) * W
      if ((j === 0 || j === n - 1) && d > 20) {
        a.rect(u, 1.747, 0.017, W * 0.734, 3.494, clad(0x666a67, 0.081))
        a.box(u, 3.659, 0.271, W * 0.837, 0.179, 0.862, ash)
        a.box(u, 0.148, 0.331, W * 0.834, 0.253, 0.684, lintel)
      } else windows(a, trim, u, 2.213, W - 0.921, 1.831, j, 0.015, 5)
      if (h > 6.72) windows(a, trim, u, h - 1.819, W - 1.18, 1.837, j + 2, 0.019, 5)
      a.box(u - 0.5 * W, h * 0.5, 0.039, 0.376, h, 0.159, lintel)
    }
    a.box(0, h - 0.28, 0.138, d + 0.614, 0.112, 0.278, ivory)
  }
}
function stack(g, b, shop) {
  const { width: w, depth: d, eave: h } = shop,
    x = w * 0.5
  for (const s of [-1, 1]) {
    const p = s * (x - 0.439)
    b.pole(p, 0.334, 0.173, h - 0.229, 0.082, dull, 9)
    for (let y = 0.21; y < h - 0.717; y += 1.626) b.pole(p, 0.334, y, 0.108, 0.107, steel, 9)
    b.line([p, h - 0.171, 0.334], [s * (x + 0.436), h - 0.055, 0.42], 0.084, dull, 8)
    b.line([p, 0.249, 0.334], [p, 0.024, 0.607], 0.084, dull, 8)
  }
  if (shop.id === 'house' || shop.id === 'night') {
    const x = shop.id === 'night' ? -3.917 : 5.632
    g.pole(x, -d + 0.957, 0, h + 7.72, 0.814, oxide(0x9d8977, 3.333), 18, 0.529)
    for (let i = 0; i < 6; i++)
      g.pole(x, -d + 0.957, h + 1.237 + i * 1.24, 0.137, 0.717 - i * 0.023, ash, 18)
    g.pole(x, -d + 0.957, h + 7.716, 0.166, 0.662, steel, 24)
    b.pole(x, -d + 0.957, h + 7.824, 0.086, 0.612, steel, 18, 0.011)
  }
}
function awning(b, u, y, w, d, m) {
  const a = y + 0.267
  const A = [u - w * 0.5, a, 0.26],
    B = [u + w * 0.5, a, 0.26]
  const C = [u + w * 0.5, y, d],
    D = [u - w * 0.5, y, d]
  b.quad(A, B, C, D, m)
  b.box(u, y - 0.084, d + 0.027, w, 0.181, 0.093, m)
  for (let j of [-1, 1]) {
    const x = u + j * w * 0.482
    b.bar([x, y - 0.54, 0.143], [x, y - 0.077, d - 0.033], 0.056, 0.061, ash)
    b.bar([x, a - 0.035, 0.193], [x, y - 0.024, d], 0.057, 0.059, ash)
    b.line([x, a + 0.773, 0.206], [x, y + 0.028, d], 0.018, dull, 5)
  }
  b.box(u, y - 0.056, d - 0.197, w * 0.867, 0.026, 0.057, lit)
}
function showroom(g, b, glass, shop) {
  const { width: w, id, tone, eave: h } = shop
  const [paint, glow] = signPalette[id]
  const m = brick(tone)
  const n = w < 16 ? 3 : w < 23 ? 4 : 5
  const span = (w - 1.306) / n
  const soffit = id === 'cinema' ? 4.151 : 3.437
  const top = h - soffit
  // Actual five metre deep shop openings. No facade screenshot or
  // parallax proxy at eye height. The upper floor is a separate shell.
  g.box(0, soffit + 0.095, -2.151, w, 0.173, 4.943, lintel)
  g.box(0, soffit + top * 0.5, -0.162, w, top, 0.364, m)
  g.box(0, soffit + 0.035, 0.14, w + 0.436, 0.196, 0.559, lintel)
  g.box(0, h - 0.267, 0.128, w + 0.886, 0.286, 0.449, lintel)
  g.box(0, 0.073, -2.331, w, 0.141, 5.291, cement(0x868079))
  g.wall(0, -shop.depth / 2 + 0.427, w + 0.111, shop.depth + 0.942, h, 'lot·' + id)
  g.box(0, soffit * 0.5, -4.564, w - 0.324, soffit, 0.1, cement(0xc6b9a9))
  g.box(0, 0.487, -4.427, w - 0.313, 0.921, 0.316, timber(0x703b22))
  for (let i = 0; i <= n; i++) {
    const u = (i - 0.5 * n) * span
    const thick = i === 0 || i === n ? 0.497 : 0.327
    g.box(u, soffit * 0.5, 0.063, thick, soffit, 0.387, lintel)
    g.box(u, 0.36, 0.106, thick + 0.146, 0.726, 0.614, cement(0x958c76))
    if (i === 0 || i === n) g.box(u + Math.sign(u) * 0.375, soffit * 0.5, -0.134, 0.611, soffit, 0.577, m)
    if (i === n) continue
    const mid = u + span * 0.5
    if (h > 7.382) {
      windows(g, b, mid, h - 1.817, span - 0.776, 1.942, 6 + i, 0.041, id === 'lab' ? 6 : 4)
      const s = mid + (mid > 0 ? -1 : 1) * (span * 0.5 - 0.162)
      b.box(s, h - 2.115, 0.108, 0.102, 2.969, 0.124, dull)
    }
    const f = span - 0.337
    for (let s of [-1, 1]) b.box(mid + f * 0.484 * s, 1.651, 0.063, 0.096, 3.226, 0.162, olive)
    b.box(mid, 0.237, 0.034, f, 0.123, 0.171, steel)
    if (i !== 1 && i !== n - 1) {
      glass.rect(mid, 1.547, 0.06, f - 0.146, 2.568, clear(0x2b3124, 0.179))
      b.box(mid, 1.547, 0.092, 0.067, 2.573, 0.079, frame)
    }
    b.box(mid, 2.834, 0.049, f, 0.093, 0.213, ash)
    b.box(mid, soffit - 0.43, -0.081, f, 0.737, 0.063, clad(0x67604f, 0.102))
    b.box(mid, soffit - 0.799, 0.014, f, 0.079, 0.151, ash)
    b.light(mid, soffit - 0.451, -1.247, glow, 5.527, 7.921, 1.419, 0.363, [0, -1, 0])
    b.box(mid, soffit - 0.386, -1.237, 1.522, 0.077, 0.236, lit)
    if (id !== 'cinema') {
      awning(b, mid, 2.926, span - 0.148, 1.976, paint)
      b.light(mid, 2.769, 1.742, glow, 3.326, 6.29, span * 0.881, 0.184, [0, -1, 0])
      b.aura(mid, 2.821, 1.723, glow, 1.785, 0.116, 1.116)
    }
  }
  const height = id === 'cinema' ? 1.952 : 0.941
  const y = soffit + 0.636 + height * 0.235
  const width = id === 'cinema' ? 12.761 : Math.min(7.231, w * 0.591)
  g.box(0, y, 0.417, width + 0.349, height + 0.161, 0.38, paint)
  g.sign(id, 0, y, 0.623, width, height, id === 'cinema' ? 3.284 : 2.013)
  g.light(0, y, 0.688, glow, 6.718, 10.373, width * 0.947, height * 0.911, [0, 0, 1])
  for (let s of [-1, 1]) b.box(0, y + s * (height * 0.5 + 0.072), 0.568, width + 0.334, 0.048, 0.201, dull)
}
export function lofts(book) {
  for (const shop of shops) {
    const { id, frame } = shop
    const g = book.part('北岸厂房 · ' + id, 'wall', 381, 0.816, frame)
    const b = book.part('外墙 · ' + id, 'wall', 87, 0.818, frame)
    const glass = book.part('玻璃 · ' + id, 'glass', 61, 0, frame)
    roof(g, b, shop)
    sideWall(g, b, shop)
    stack(g, b, shop)
    showroom(g, b, glass, shop)
  }
}
