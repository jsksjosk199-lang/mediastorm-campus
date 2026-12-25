import { clamp, lerp, random } from './kit.js'
import { bytes, color, mix } from './rig.js'
import { feather, groomEnds } from './barber.js'
import { wisps } from './crown-strands.js'
import guides from './art/crown.json'

// The mesh surface was sampled around the skull, after trimming fully
// transparent parts of the source cards. Guide rows contain the hairline,
// the forehead surface and the outer hair envelope at four mm intervals.
const table = ['yan', 'lin', 'zhi', 'gao', 'he', 'qiu', 'EDITOR', 'li', 'ran']
const frac = (t) => clamp(t, 0, 1)
function follow(guide) {
  const src = new Uint8Array(bytes(guide))
  const row = (u, j) => {
    const x = clamp(40 + 25 * u, 0, 79.999),
      k = Math.floor(x) + 81 * j
    return lerp(src[k], src[k + 1], x - Math.floor(x)) / 1.75
  }
  const radius = (u, y, layer) => {
    const h = clamp((y + 24) * 0.25, 0, 35.999),
      j = Math.floor(h),
      i = j + 1 + layer * 37
    return lerp(row(u, i), row(u, i + 1), h - j)
  }
  return { line: (u) => row(u, 0) - 32, radius }
}
export function* flyaways(m, a, top, cut) {
  const key = a.id === 'su' ? 'su' : table[cut]
  const { line, radius } = follow(guides[key])
  const hat = a.cap || a.beanie
  const rand = random(a.features.seed + 7701)
  const crop = cut === 3
  const up = cut === 0 || cut === 4 || crop || cut === 8
  const sweep = (a.id === 'su' ? -1 : 1) * (cut === 1 || cut === 2 ? 1 : -1)
  const shift = a.f ? 21 : 25
  const depth = 77 - 82
  const featherAt = feather(a, cut)
  const shadow = mix(a.hair, 0x3d261e, 0.23)
  // Signed distance to the leading edge of each visible hair patch.
  // Use it both to feather the root and cut out a few uneven locks near the tips.
  const patch = m.patches.at(-1)
  if (patch?.type === 6) {
    const start = patch.start
    const fade = new Uint8Array(m.n - start)
    const trim = new Uint16Array(fade.length)
    for (let k = start; k < m.n; k++) {
      const x = m.v[3 * k] * 1e3,
        y = m.v[3 * k + 1] * 1e3 - top,
        z = m.v[3 * k + 2] * 1e3 - depth
      const u = Math.atan2(x, z * 0.782)
      trim[k - start] = Math.round(65535 * featherAt(u, y))
      const edge = line(u)
      const thicken = frac((Math.abs(u) - 0.866) / 0.42)
      const amount = lerp(frac(0.516 + (y - edge) / 26), 1, thicken)
      fade[k - start] = edge <= 0 || y < -5 || hat ? 255 : Math.round(255 * amount)
    }
    m.fringe = { start, fade, trim }
  }
  // Tint the underlying scalp, preserving the softer transition at the part.
  for (let k = m.cheeks * 3; k < m.headEnd * 3; k += 3) {
    const x = m.v[k] * 1000,
      y = m.v[k + 1] * 1000 - top,
      z = m.v[k + 2] * 1000 - depth
    if (y < -140) continue
    const u = Math.atan2(x, z * 0.782)
    if (cut <= 4 && Math.abs(u) > 1.007 && y < 54) {
      const d = featherAt(u, y)
      const span = frac((Math.abs(u) - 1.007) / 0.262)
      const rear = 1 - frac((Math.abs(u) - 2.36) / 0.25)
      const fade = frac((d - 0.197) / 0.522)
      const on = span * (cut === 4 ? rear : 1) * (0.75 * fade * fade * (3 - 2 * fade) + 0.11 * fade)
      m.c[k] = lerp(m.c[k], shadow.r, on)
      m.c[k + 1] = lerp(m.c[k + 1], shadow.g, on)
      m.c[k + 2] = lerp(m.c[k + 2], shadow.b, on)
      if (y < 16) continue
    }
    if (y < -28) continue
    const h = line(u)
    m.hairline ??= new Uint8Array(m.headEnd - m.cheeks)
    m.hairline[k / 3 - m.cheeks] = Math.round(
      255 * frac((y - h + 31) / 61) * frac((y + 17) / 26) * (up ? 1 : 0.857),
    )
    let shade = frac((y - h + 6) / 15) * frac((y + 11) / 17)
    if (Math.abs(u) > 1.51) shade = frac((y - 1) / 10)
    if (y > 95) shade = 1
    if (!shade) continue
    const opacity = shade * shade * (3 - 2 * shade)
    m.c[k] = lerp(m.c[k], shadow.r, opacity)
    m.c[k + 1] = lerp(m.c[k + 1], shadow.g, opacity)
    m.c[k + 2] = lerp(m.c[k + 2], shadow.b, opacity)
  }
  yield 'hairline'
  yield* groomEnds(m, a, cut, function* (layer) {
    const steps = 12
    const total = crop ? 164 : up ? 287 : 305
    for (let i = 0; i < total; i++) {
      if (i && i % 76 === 0) yield 'curl'
      const u0 = -1.253 + (2.506 * (i + rand())) / total
      const edge = line(u0)
      if (Math.abs(u0) > 1.145 || edge < -4 || ((cut === 5 || cut === 6 || cut === 7) && edge < 30))
        continue
      const side = Math.sign(u0)
      const temple = frac((Math.abs(u0) - 0.89) / 0.43)
      const baby = rand() < 0.44
      const lift = rand()
      const long = rand()
      const k = rand()
      const tint = color(a.hair, 0.53 + rand() * 0.755)
      const width = (baby ? 0.762 : 2.17) * (0.407 + k * 0.78)
      const lock = 0.5 + 0.5 * Math.sin(22.4 * u0 + 1.1 * Math.sin(10 * u0))
      const spill =
        (baby ? 7.33 + 4.73 * lift : 3.484 + 3.83 * lift) *
        (crop ? 0.41 : up ? 0.972 : 1.27) *
        (0.72 + 0.532 * lock) *
        (1 - 0.72 * temple)
      const height = (crop ? 20 : up ? 40 : 48) * (0.739 + 0.523 * long) * (baby ? 0.754 : 1)
      const drift =
        (up
          ? u0 * 0.28 + (cut === 0 ? 0.156 : cut === 4 ? -0.081 : -0.186) + 0.09 * (lock - 0.5)
          : -sweep * (0.251 + 0.246 * k)) *
        (1 - 0.625 * temple)
      const head = i % 4 === 2 ? 1 : 0
      const ground = clamp(edge - spill, Math.abs(u0) < 0.603 ? 18 : -18, 88)
      // Tip-to-root order for falling bangs, root-to-tip for upswept locks.
      const tag = 0.068 + 0.875 * rand()
      const points = []
      const hemMin = crop ? 57 : 0
      const trim = rand()
      for (let j = 0; j <= steps; j++) {
        const t = j / steps
        const arc = Math.sin(t * Math.PI)
        const ledge = up ? 0.012 : 0
        const u =
          u0 +
          drift * t +
          (0.024 * lift + 0.014 * up) * Math.sin(t * 3.9) * side +
          (0.04 * arc + ledge) * Math.sin(5 * u0 + 3 * t) +
          (rand() - 0.5) * 0.004 +
          0.012 * arc * Math.sin(i * 0.91 + 4 * t)
        let y = ground + (height + spill) * t
        y = clamp(y + 2 * arc * Math.sin(t * 6 + i), -22, 120)
        const size = width * (0.135 + 0.865 * arc ** 0.652)
        const skin = radius(u, y, 0),
          shell = radius(u, y, 1)
        const base = radius(u, Math.max(y, line(u) + 6), 1)
        const crown = up ? Math.max(shell, skin) : Math.max(shell, base)
        const t0 = up ? frac(0.076 + 4.267 * t) : 1
        const rise = arc * (0.964 + lift * 1.781 + head * 0.721)
        const r =
          lerp(skin, crown, t0) + rise + (up ? 0.578 + 1.48 * t0 : 0.98 + lift * 1.051) - 4.12 * temple
        if (r < 57 || (crop && Math.abs(u) < 0.58 && y < hemMin)) break
        const fade = frac(0.114 + 3.03 * t) * frac((1 - t) * 4.42)
        points.push([
          r * Math.sin(u),
          y,
          depth + shift + (r * Math.cos(u)) / 0.782,
          size / width,
          0.71 + 0.37 * arc,
          fade,
        ])
      }
      if (points.length < steps + 1) continue
      const r = width * (baby ? 0.57 : 0.946)
      const alpha = clamp(0.57 + trim * 0.283 + (baby ? 0.0 : 0.186), 0.51, 1)
      layer.add(points, tint, r, alpha, baby ? 1.313 + tag * 0.83 : 2.529 + tag * 2.771)
      if (!baby || i % 2 === 1) {
        const lifted = points.map(([x, y, z, w, k, a], j) => {
          const t = j / steps
          return [
            x + 0.22 + (2.63 * trim - 1.18) * Math.sin(t * 3.02),
            y + (trim - 0.58) * 12.6 * (1 - t) ** 2,
            z + 0.55 + Math.sin(t * 3.2) * (1.631 * trim),
            w,
            k * (0.67 + trim * 0.63),
            a,
          ]
        })
        layer.add(lifted, tint, 0.108 + tag * 0.106, 0.667)
      }
    }
    yield 'curl'
    wisps(layer, a, key, cut, shift - 5)
    yield 'wisps'
  })
}
