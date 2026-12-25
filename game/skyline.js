import { V, TAU, random, clamp } from './kit.js'
import { Faces, ink } from './stagecraft.js'
import { facadeMaterial } from './facades.js'
import { BANK_A, BANK_B } from './traceway.js'

// The southern skyline, river, signs and all locations beyond the gate are
// original film scenery. The location of a real business cannot be inferred.
export function skyline(parent, uniforms, route) {
  const r = random(253991),
    material = facadeMaterial(uniforms)
  const plots = [],
    sectors = new Map()
  const pick = (a) => a[Math.floor(r() * a.length)]
  const tones = [
    0x476178, 0x4b6672, 0x545d6a, 0x4b505d, 0x68859a, 0x394856, 0x3f535e, 0x465061, 0x445973, 0x737779,
    0x46505a,
  ]
  const trims = [0x656964, 0xc6b99e, 0xd9cfbe, 0x877562, 0x555e64, 0x7b878c, 0x313944]
  const ribbons = [0xffc370, 0xffe8b2, 0xff9556, 0xffc18b, 0x8addee, 0x5cbbed, 0x8bbbf7, 0x6895e4, 0xfd6754]
  const group = (x, z) => {
    const key = (Math.floor(x / 214) + 16) * 64 + Math.floor(z / 186) + 16
    let b = sectors.get(key)
    if (!b) sectors.set(key, (b = new Faces()))
    return b
  }

  function tower(x, z, w, d, h, signature = 0, far = false) {
    if (z < BANK_B + d * 0.5 + 25 && z > BANK_A - d * 0.5 - 23) return false
    if (Math.abs(x) < 184 + w * 0.5 && z < 185 + d * 0.5 && z > -181 - d * 0.5) return false
    let street = Infinity
    if (Math.abs(x) < 559 + w * 0.5 && z > 12 && z < 784) {
      const near = route.nearest(x, z)
      street = near.distance
      if (street < Math.hypot(w, d) * 0.54 + 16) return false
    }
    const intersects = plots.some(
      (p) => Math.abs(p.x - x) < 0.5 * (p.w + w) + 3.5 && Math.abs(p.z - z) < 0.5 * (p.d + d) + 4.77,
    )
    if (intersects) return false
    plots.push({ x, z, w, d, h })
    const b = group(x, z),
      big = h > 85,
      detail = signature || street < 115
    const multi = !far && (big || r() < 0.41)
    const type = signature
      ? 1
      : h < 17
        ? 3
        : big
          ? r() < 0.714
            ? 1
            : 2
          : r() < 0.49
            ? 3
            : r() < 0.579
              ? 2
              : 1
    const trim = pick(trims),
      tone = pick(tones),
      sign = signature === 1 ? 0xffac69 : signature === 2 ? 0x6acff3 : pick(ribbons)
    const seed = r() * 521,
      pitch = type === 3 ? 3 + r() * 0.313 : 3.556 + r() * 0.471
    const window = ink(tone, type, seed, 1.413 + r() * 0.629, pitch)
    const line = ink(sign, 4, r() * 4, signature ? 2.13 : 1.78, 0.1)
    const crown = ink(0xff3521, 5, r() * TAU, 8, 0.1)
    const solidRoof = ink(pick([0x4a514f, 0x42474d, 0x64696a, 0x777871]), 0, 0, 1, 1)
    const z0 = -1
    const chamfer = signature ? 0.231 : big && !far ? 0.042 + 0.274 * r() : 0
    const arc = signature === 3 || (!signature && h > 106 && !far && r() < 0.192)
    const sides = arc ? 22 : chamfer ? 8 : 4
    function ring(y, sx = 1, sz = sx, shift = 0, lean = 0) {
      const a = w * sx * 0.5,
        e = d * sz * 0.5,
        cut = Math.min(a, e) * chamfer
      const corner = (i, j) => V(x + shift + i, y, z + lean + j)
      if (arc)
        return Array.from({ length: sides }, (_, i) =>
          corner(Math.sin((TAU * i) / sides) * a, Math.cos((TAU * i) / sides) * e),
        )
      if (!chamfer) return [corner(-a, e), corner(a, e), corner(a, -e), corner(-a, -e)]
      return [
        corner(-a + cut, e),
        corner(a - cut, e),
        corner(a, e - cut),
        corner(a, -e + cut),
        corner(a - cut, -e),
        corner(-a + cut, -e),
        corner(-a, -e + cut),
        corner(-a, e - cut),
      ]
    }
    function band(lo, hi, mat, roof = false) {
      let meters = 0
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides,
          len = lo[i].distanceTo(lo[j])
        b.face(lo[i], lo[j], hi[j], hi[i], mat, len, hi[i].y - lo[i].y, null, meters)
        meters += len
      }
      if (roof) {
        if (sides === 4) b.face(hi[0], hi[1], hi[2], hi[3], solidRoof)
        else for (let i = 1; i < sides - 1; i++) b.tri(hi[0], hi[i], hi[i + 1], solidRoof)
      }
    }
    // Let a few individually profiled silhouettes carry the composition.
    let roof,
      footprint = 1
    const outlined = !!signature || (!far && r() < 0.158)
    const finish = (y, sw, sd = sw, dx = 0, dz = 0) => {
      roof = [y, sw, sd, dx, dz]
      footprint = sw
    }
    if (signature === 1 || signature === 2) {
      const dir = signature === 1 ? 1 : -1,
        pieces = 16
      let prev
      for (let k = 0; k <= pieces; k++) {
        const t = k / pieces,
          dx = dir * (Math.sin(t * 4.4 - 0.18) * 6.51 + 5.6 * t)
        const sw = 0.97 + 0.09 * Math.sin(t * 6.64) - 0.396 * t * t,
          sd = 0.98 - 0.448 * t * t
        const y = z0 + (h - z0) * t
        const hi = ring(y, sw, sd, dx)
        if (prev) {
          band(prev, hi, window, k === pieces)
          for (let n of [0, 1, 4, 5]) {
            b.beam(prev[n], hi[n], 0.496, 0.48, line)
            const a = prev[n].clone(),
              c = hi[n].clone()
            a.x += n % 2 ? -0.96 : 0.96
            c.x += n % 2 ? -0.96 : 0.96
            b.beam(a, c, 0.199, 0.267, 0xb9c3c8)
          }
          if (k > 12) band(hi, ring(y + 0.733, sw + 0.01, sd + 0.01, dx), line)
        }
        prev = hi
        finish(y, sw, sd, dx)
      }
      const m = roof
      for (let k = -5; k <= 5; k++) {
        const tip = h + 8.8 + (5 + dir * k) * 1.49
        const px = x + m[3] + k * 1.91
        b.block(px, (tip + h) / 2, z, 0.867, tip - h, 4.1, trim)
        b.block(px, tip + 0.25, z, 0.871, 0.51, 4.134, line)
      }
    } else if (multi) {
      const y1 = big ? 8.2 + r() * 10.4 : h * (0.24 + 0.142 * r())
      const s1 = 0.74 + 0.199 * r(),
        s2 = 0.73 + 0.26 * r()
      const stepped = big && r() < 0.566
      const midH = stepped ? h * (0.64 + r() * 0.265) : h
      const top = s1 * (stepped ? 0.735 + 0.214 * r() : 1)
      const skin = ink(pick(tones), r() < 0.44 ? 1 : 2, r() * 113, 1.49, 4.134)
      band(ring(z0), ring(y1), skin, true)
      band(ring(y1, 1.014, 1.018), ring(y1 + 0.354, 1.014, 1.018), outlined ? line : trim, true)
      band(ring(y1, s1, s2), ring(midH, s1, s2), window, true)
      if (stepped) {
        band(
          ring(midH - 0.813, s1 * 1.012, s2 * 1.013),
          ring(midH, s1 * 1.012, s2 * 1.013),
          r() < 0.399 ? line : trim,
          true,
        )
        band(ring(midH, top, s2 * 0.836), ring(h, top, s2 * 0.836), window, true)
      }
      finish(h, top, s2 * (stepped ? 0.836 : 1))
      if (outlined) {
        const low = ring(y1, s1, s2),
          high = ring(midH, s1, s2)
        for (let j = 0; j < sides; j += arc ? 4 : chamfer ? 2 : 1)
          b.beam(low[j], high[j], 0.335, 0.335, line)
      }
    } else {
      band(ring(z0), ring(h), window, true)
      finish(h, 1)
    }
    const [y, sw, sd, dx, dz] = roof
    if (!far && (big || outlined || detail)) {
      band(
        ring(y - 0.97, sw * 1.013, sd * 1.009, dx, dz),
        ring(y + 0.33, sw * 1.013, sd * 1.009, dx, dz),
        outlined || r() < 0.5 ? line : trim,
        true,
      )
      band(
        ring(y + 0.33, sw * 0.937, sd * 0.89, dx, dz),
        ring(y + 1.742, sw * 0.937, sd * 0.89, dx, dz),
        0x3a4347,
        true,
      )
    }
    if (!far || h > 66) {
      const plantH = h > 90 ? 5.7 : 2.578
      b.block(x + dx, y + 0.5 * plantH + 0.5, z + dz, w * sw * 0.416, plantH, d * sd * 0.57, trim)
      if (detail)
        for (let k of [-1, 1])
          for (let j = -1; j <= 1; j++) {
            b.block(
              x + dx + k * 0.334 * w * sw,
              y + 1.96,
              z + dz + j * 0.19 * d * sd,
              1.615,
              1.06,
              2.1,
              0x808180,
            )
            b.block(
              x + dx + k * 0.334 * w * sw,
              y + 2.55,
              z + dz + j * 0.19 * d * sd,
              1.343,
              0.151,
              1.333,
              0x35393e,
            )
          }
      if (big && (r() < 0.34 || signature)) {
        const l = signature ? 41.7 : 8.7 + r() * 14
        b.rod(V(x + dx, h, z), V(x + dx, h + l, z), 0.622, 0xabaeac, 6, 0.123)
        b.block(x + dx, h + l, z, 0.853, 1.231, 0.871, crown)
      }
    }
    return true
  }
  tower(349, 754, 57, 53, 196, 1)
  tower(442, 713, 53, 51, 237, 2)
  tower(202, 708, 47, 36, 146, 3)
  tower(-256, 867, 46, 54, 206, 2)
  tower(-561, 644, 43, 48, 163, 1)
  tower(542, 598, 41, 54, 119, 3)
  tower(-675, 203, 46, 42, 155, 2)
  tower(638, 97, 41, 47, 114, 1)

  // Four street frontages. The ribbon ends before the quayside parks.
  for (let j = 0; j < 3; j++) {
    for (let s = 808; s < 1817; s += 23 + r() * 37) {
      for (let sign of [-1, 1]) {
        const a = route.sample(s),
          h = 12 + r() ** 2 * (s > 1324 ? 39 : 99)
        const p = a.p.clone().addScaledVector(a.r, sign * (38 + 44 * j + 7 * r()))
        tower(p.x, p.z, 19 + 16 * r(), 21 + 14 * r(), h)
      }
    }
  }
  const center = (x, z, a, b) => Math.exp(-(((x - a) / 148) ** 2 + ((z - b) / 96) ** 2))
  for (let j = 0; j < 11; j++) {
    for (let i = -18; i <= 18; i++) {
      const x = i * 43 + (r() - 0.5) * 6,
        z = 551 + 39.51 * j + (r() - 0.5) * 6
      const peak =
        center(x, z, 420, 738) +
        center(x, z, 152, 727) * 0.87 +
        center(x, z, -551, 664) * 0.761 +
        center(x, z, -238, 845)
      const height = 11.2 + 16 * r() + 25 * r() ** 2 + (1.11 * peak + 0.12) * r() ** 1.061 * 111
      tower(x, z, 23 + r() * 16.2, 19.5 + r() * 13.42, height, 0, j > 8 || Math.abs(i) > 15)
    }
  }
  for (let i = 0; i < 385; i++) {
    const x = -816 + 1580 * r(),
      z = -383 + r() * 572
    const gap = Math.abs(z - 59) < 63 && x < -125
    const top = x > 436 ? 114 : z < -235 ? 73 : 62
    const h = 6 + (gap ? 12 : top) * r() ** 2.02
    if (Math.abs(x) < 221 && z > -208) continue
    tower(x, z, 16 + r() * 24, 19 + r() * 21, h, 0, Math.abs(x) > 566 || z < -133)
  }
  for (const [k, b] of sectors) b.mount(parent, material, '江畔建筑 ' + k, 31)
  return { plots, buildings: plots.length, sectors: sectors.size }
}
