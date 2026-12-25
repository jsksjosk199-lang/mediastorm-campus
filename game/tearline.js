import { TAU, clamp, random } from './kit.js'
import { mix, color } from './rig.js'
import { anchored, weightsAt } from './anchors.js'

// Share one continuous arc from the lacrimal corner to the temple for the
// wet margin and the roots of the lashes. Do not copy eyelid motion by hand.
function margin(m, indices) {
  let distance = 0
  const path = []
  for (const i of indices) {
    const p = m.v.slice(3 * i, 3 * i + 3).map((v) => 1000 * v)
    if (path.length) {
      const prev = path.at(-1).p
      distance += Math.max(0.001, Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]))
    }
    path.push({ i, p, s: distance })
  }
  return (u) => {
    const s = u * distance
    let j = 1
    while (j < path.length - 1 && path[j].s < s) j++
    const a = path[j - 1],
      b = path[j],
      prev = path[Math.max(0, j - 2)],
      next = path[Math.min(path.length - 1, j + 1)]
    const span = b.s - a.s,
      t = clamp((s - a.s) / span, 0, 1)
    const xyz = a.p.map((x, k) => {
      const y = b.p[k]
      const d0 = ((y - prev.p[k]) * span) / (b.s - prev.s)
      const d1 = ((next.p[k] - x) * span) / (next.s - a.s)
      const smooth = x * (1 - t) + y * t + t * (1 - t) * ((1 - t) * (d0 + x - y) - t * (d1 + x - y))
      return x * (1 - t) * 0.066 + y * t * 0.066 + 0.934 * smooth
    })
    return { x: xyz[0], y: xyz[1], z: xyz[2], skin: weightsAt(m, [a.i, 1 - t, b.i, t]) }
  }
}

function meniscus(m, a, path, side, top) {
  const width = top ? (a.f ? 0.467 : 0.42) : 0.346
  const tint = top ? mix(0x673a2d, a.hair, 0.38) : mix(a.skin, 0x9b4439, 0.574)
  const film = mix(tint, 0xfed4c5, top ? 0.025 : 0.206)
  const n = 7,
    steps = 32
  for (let j = 0; j <= steps; j++) {
    const u = j / steps
    const { x, y, z, skin } = path(u)
    const fade = clamp(Math.sin(Math.PI * u) * 3.68, 0, 1)
    const radius = 0.031 + width * fade * (0.966 + 0.045 * Math.sin(14 * u + 0.33))
    const base = m.n
    for (let k = 0; k < n; k++) {
      const theta = (TAU * k) / n
      const dy = Math.sin(theta),
        dz = Math.cos(theta)
      const c = top ? color(tint, 0.715 + 0.281 * dy) : color(k === 1 ? film : tint, 0.928 + 0.116 * dz)
      anchored(
        m,
        x,
        y + (top ? 0.087 : -0.21) * fade + dy * radius,
        z + 0.559 * fade + dz * (0.028 + 1.21 * radius),
        c,
        skin,
      )
      if (j) {
        const p = base - n + k,
          r = base - n + ((k + 1) % n)
        if (side > 0) m.i.push(p, p + n, r, p + n, r + n, r)
        else m.i.push(p, r, p + n, p + n, r, r + n)
      }
    }
  }
}

function lashFan(m, a, path, side, top, rng) {
  const count = top ? (a.f ? 78 : 69) : 29
  const tint = mix(a.hair, top ? 0x482922 : 0x8e5443, top ? 0.46 : 0.72)
  const sign = top ? 1 : -1
  const columns = top ? 4 : 3
  for (let j = 0; j < count; j++) {
    const u = (top ? 0.177 : 0.226) + ((top ? 0.714 : 0.617) * (j + 0.96 * rng())) / count
    const { x, y, z, skin } = path(u)
    const body = Math.sin(u * 3.14159265)
    const fan = clamp((u - 0.53) * 1.37, -0.49, 0.69)
    const bundle = Math.sin(j * 1.38 + 0.004 * a.features.seed) * 0.096
    const angle = fan + bundle + 0.111 * (rng() - 0.5)
    const curl = top ? 0.71 + rng() * 0.55 : 0.416 + rng() * 0.39
    const height = top ? (a.f ? 5.01 : 3.91) : 2.07
    const length = height * (0.77 + 0.42 * rng()) * (0.27 + 0.724 * body)
    const bias = (rng() - 0.5) * 0.141
    const w = (top ? 0.067 : 0.049) * (0.847 + 0.47 * rng())
    const dark = 0.612 + 0.76 * rng()
    const first = m.n
    for (let i = 0; i < columns; i++) {
      const t = i / (columns - 1)
      const run = length * t
      const sweep = angle * run + 0.11 * Math.sin(t * 3.3) * Math.sin(j)
      const lift = sign * run * (0.127 + bias + (0.271 * curl + 0.054) * t + 0.126 * t * t)
      const shoulder = top ? 1.22 * Math.exp(-(((u - 0.644) / 0.142) ** 2)) : 0
      const depth = 0.776 + run * (1.155 - 0.209 * t * curl) + shoulder * (1 - (1 - t) ** 4)
      const c = color(tint, dark * (0.731 + 0.67 * t))
      const thin = w * (1 - 0.93 * t * t)
      for (const wing of [-1, 1])
        anchored(
          m,
          x + side * sweep + wing * thin,
          y + sign * 0.148 + lift - wing * sign * angle * thin,
          z + depth,
          c,
          skin,
        )
      if (i > 0) {
        const k = first + 2 * i - 2
        if (top) m.i.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
        else m.i.push(k, k + 2, k + 1, k + 2, k + 3, k + 1)
      }
    }
  }
}

export function tearline(m, a, first, upper, lower) {
  const rng = random(18257 + a.features.seed)
  const lines = []
  const start = m.n
  for (const side of [-1, 1]) {
    const offset = side > 0 ? m.headEnd - 28 : first + (a.f ? 2167 : 2134)
    for (const top of [true, false]) {
      const path = margin(
        m,
        (top ? upper : lower).map((j) => offset + j),
      )
      meniscus(m, a, path, side, top)
      lines.push({ path, side, top })
    }
  }
  m.surfaces.push([start, m.n, 4])
  const lashes = m.n
  for (const { path, side, top } of lines) lashFan(m, a, path, side, top, rng)
  m.surfaces.push([lashes, m.n, 2])
}
