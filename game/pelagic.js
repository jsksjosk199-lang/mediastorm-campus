// Original parametric humpback for the studio's kinetic light installation.
// Each station is longitudinal distance, keel, crown and half-breadth in m.
// The pleats follow the ventral surface, with a separate lip and mandible.
import { MathUtils, Color } from 'three'
const { lerp, clamp } = MathUtils
const { sin, cos, sqrt, PI, abs } = Math
const tau = PI * 2
const stations = [
  [-84, -2.9, 2.5, 3.4],
  [-78, -3.2, 3.3, 3.31],
  [-69, -4.0, 4.6, 3.85],
  [-59, -5.3, 6.2, 4.96],
  [-46, -7.2, 8.4, 6.1],
  [-34, -9.6, 10.8, 8.1],
  [-20, -12.2, 13.07, 10.9],
  [-8, -14.21, 14.7, 13.37],
  [9, -16.12, 15.3, 15.7],
  [23, -17.7, 15.8, 16.19],
  [38, -17.51, 15.25, 15.66],
  [51, -16.7, 13.95, 14.74],
  [58, -15.52, 12.08, 14.19],
  [65, -14.2, 10.94, 13.37],
  [74, -11.1, 9.8, 11.99],
  [81, -8.69, 9.12, 10.16],
  [87, -5.41, 8.13, 7.2],
  [91, -1.03, 7.4, 4.12],
  [92.75, 3.9, 6.43, 1.55],
]
function section(x) {
  let i = 1
  while (i < stations.length - 1 && x > stations[i][0]) i++
  const start = stations[i - 1],
    end = stations[i]
  const t = clamp((x - start[0]) / (end[0] - start[0]), 0, 1)
  const bottom = lerp(start[1], end[1], t),
    top = lerp(start[2], end[2], t),
    beam = lerp(start[3], end[3], t)
  return { bottom, top, beam, h: (top - bottom) * 0.5, y: (top + bottom) * 0.5 }
}
const colour = (hex, k = 1) => {
  const c = new Color(hex)
  return [c.r * k, c.g * k, c.b * k]
}
function arc(a, b, t) {
  return a.map((n, i) => lerp(n, b[i], t))
}
function paths() {
  const pts = []
  function add(x, y, z, tint, part = 0) {
    pts.push({ p: [x, y, z], c: tint, part })
  }
  const ombre = colour(0x186bff, 0.496),
    blue = colour(0x009cff, 0.88)
  const top = colour(0x14efff, 1.067),
    ice = colour(0xbbfaff, 1.22)
  const white = colour(0xe0ffff, 1.13),
    cream = colour(0xffc55c, 1.64)
  // Alternating rows wrap the back. Restrict the lower rows near the
  // broad rostrum so the dark space above the jaw reads at river level.
  for (let i = 0; i <= 61; i++) {
    const x = lerp(-84, 92.5, i / 61)
    const r = section(x)
    const n = Math.max(9, Math.round((PI * (r.beam + r.h)) / 2.85))
    for (let j = 0; j < n; j++) {
      const a = (tau * (j + (i & 1) * 0.5)) / n
      const dy = cos(a),
        dz = sin(a)
      const y = r.y + r.h * dy
      const mouth = -4.7 + (x - 46) * 0.216
      if (x >= -7 && dy < -0.285) continue
      if (x > 44 && y < mouth + 2.95) continue
      if (abs(x - 48) < 5.75 && abs(y + 1.93) < 4.34) continue
      const intensity = clamp(0.69 * dy + 0.2, 0, 1)
      const c = dy < -0.24 ? arc(blue, ice, clamp(-dy, 0, 1)) : arc(ombre, top, intensity)
      add(x, y, dz * r.beam, c)
    }
  }
  for (const k of [-1, 1]) {
    // Defining contours and the articulated pectorals.
    for (let j = 0; j < 20; j++) {
      const u = j / 19
      const x = 35.6 - 40.9 * u + 7.7 * sin(PI * u),
        z = k * (12 + 38.56 * u)
      const y = -6.91 - 17.63 * u - 3.62 * sin(PI * u)
      const width = 7.5 * sqrt(1 - u) + 2.2 * sin(PI * u)
      const n = 1 + Math.round(width * 0.68)
      for (let t = 0; t <= n; t++) {
        const v = (2 * t) / n - 1
        if (width < 1 && t === 0) continue
        add(
          x + v * width,
          y + 1.51 * v + 1.24 * sin(PI * u) * v,
          z + v * k * width * 0.535,
          t === n ? white : t === 0 ? top : arc(blue, white, 0.29 + 0.49 * u),
          1,
        )
      }
    }
    for (let j = 0; j <= 18; j++) {
      const t = j / 18
      const x = lerp(43.6, 92.32, t),
        r = section(x)
      const y = -4.9 + 10.15 * Math.pow(t, 1.48)
      const z = r.beam * sqrt(Math.max(0.0, 1 - ((y - r.y) / r.h) ** 2))
      add(x, y - 1.09, k * z * 1.048, ice)
      add(x, y + 1.65, k * z * 1.033, top)
    }
    for (let i = 0; i <= 8; i++) {
      const ratio = (i + 0.5) / 9
      const steps = 33 - i
      for (let j = 0; j <= steps; j++) {
        const t = j / steps
        const x = lerp(3 - 15 * ratio, 90.4 - 6.9 * ratio, t)
        const r = section(x)
        const flank = ratio * 1.27
        const y = r.y - r.h * cos(flank)
        const jaw = -4.45 + 10 * clamp((x - 46) / 46, 0, 1) ** 1.535
        if (x > 40 && y > jaw - 2) continue
        const z = k * r.beam * sin(flank)
        add(x, y, z, arc(ice, blue, clamp(0.24 + 0.49 * ratio - 0.387 * t, 0, 1)))
      }
    }
    // Eye and short specular edge, leaving an unlit iris in the centre.
    const lens = section(48)
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10
      add(48 + 3.26 * cos(a), -1.43 + 1.955 * sin(a), k * (lens.beam + 0.45), cream, 3)
    }
    add(48.41, -0.84, k * (lens.beam + 0.68), colour(0xffffff, 2.38), 3)
    // Swept horizontal flukes, not a fish's vertical tail.
    for (let j = 0; j <= 16; j++) {
      const u = (j + 0.5) / 16.5
      const leading = -78.1 - 21.97 * u ** 1.39
      const trailing = -91.87 - 8.37 * u - 4.55 * sin(PI * u)
      const n = Math.round((leading - trailing) / 2.22)
      for (let i = 0; i <= n; i++) {
        const v = n ? i / n : 0
        add(
          lerp(leading, trailing, v),
          -1.18 + 6.148 * u ** 1.8 + v * 2.22,
          k * (u * 30.14 + sin(v * PI) * 1.731),
          i === 0 ? top : i === n ? ice : arc(blue, top, u * 0.73),
          2,
        )
      }
    }
    // Short discontinuous gold glints on the flanks.
    for (let i = 0; i < 25; i++) {
      const x = -47.8 + 3.61 * i,
        r = section(x),
        a = 1 + 0.173 * sin(x * 0.095)
      add(x, r.y + cos(a) * r.h + 0.15, k * (sin(a) * r.beam + 0.61), colour(0xffbe54, 0.8))
    }
  }
  for (let j = 1; j <= 5; j++) {
    const t = j / 5
    const n = Math.round((1 - t) * 8)
    for (let i = 0; i <= n; i++) {
      const x = lerp(-37.6 + 1.97 * t, -17.34 - 18.15 * t ** 0.475, n ? i / n : 0.5)
      add(x, section(x).top + 9.791 * t, 0, i === n ? ice : top)
    }
  }
  // A broken row of tubercles makes the blunt head visible from above.
  for (let i = 0; i < 16; i++) {
    const x = 50 + i * 2.55
    add(x, section(x).top + 1.21, 0, i % 3 ? ice : cream)
  }
  return pts
}

// Pair spatial neighbourhoods across two abstract light sculptures, then
// interpolate corresponding points in 3-D. These paths are for pixels only.
export function pair(left, right, emit) {
  if (left.length !== right.length) throw Error('different formation counts')
  if (left.length <= 1) {
    if (left.length) emit(left[0], right[0])
    return
  }
  let axis = 0,
    longest = 0
  for (let d = 0; d < 3; d++) {
    let low = Infinity,
      high = -Infinity
    for (const v of left) {
      if (v.p[d] < low) low = v.p[d]
      if (v.p[d] > high) high = v.p[d]
    }
    if (high - low > longest) {
      longest = high - low
      axis = d
    }
  }
  const n = Math.floor(left.length * 0.5)
  left.sort((a, b) => a.p[axis] - b.p[axis])
  right.sort((a, b) => a.p[axis] - b.p[axis])
  pair(left.slice(0, n), right.slice(0, n), emit)
  pair(left.slice(n), right.slice(n), emit)
}
export function whale() {
  return paths()
}

// A floating cinema lens. Every blade has independent bright and dark
// edges so the aperture remains legible as the camera orbits the glass.
function aperture(n) {
  const pts = []
  const add = (x, y, z, tint, extra = 0) => pts.push({ p: [x, y, z], c: tint, part: extra })
  const gold = colour(0xff9c39, 1.29)
  const sun = colour(0xffdd89, 1.14)
  const cyan = colour(0x45cdff, 1.31)
  const blue = colour(0x5271ff, 0.947)
  for (const [r, z, m, col] of [
    [66, 0, 176, gold],
    [63, 8, 168, sun],
    [63, -8, 168, blue],
    [50, 11, 122, cyan],
    [50, -11, 122, gold],
    [46, 3, 120, sun],
  ]) {
    for (let j = 0; j < m; j++) {
      const a = (tau * j) / m
      add(r * cos(a), r * sin(a), z, col)
    }
  }
  for (let j = 0; j < 60; j++) {
    const a = (tau * j) / 60
    for (let k = 0; k < (j % 5 ? 2 : 4); k++) {
      const r = 54.5 + k * 1.79
      add(r * cos(a), r * sin(a), 12.64, j % 5 ? cyan : sun)
    }
  }
  // Knurled rim.
  for (let j = 0; j < 86; j++) {
    const a = (tau * j) / 86
    for (let k = 0; k < 4; k++) {
      const u = a + 0.039 * k
      add(65 * cos(u), 65 * sin(u), k * 3.4 - 5.1, j % 4 ? blue : gold)
    }
  }
  // A spiral of overlapping iris blades around an open octagon.
  const count = n - pts.length
  for (let j = 0; j < count; j++) {
    const blade = j % 8
    const a = (blade * PI) / 4
    const s = Math.floor(j / 8)
    const u = (s % 12) / 11
    const t = (Math.floor(s / 12) + 0.42) / Math.ceil(count / 96)
    const b = a + 1.14 * t + 0.752 * u
    const r = 11 + 33 * t + 5 * abs(0.5 - u)
    const col = u === 0 ? sun : u === 1 ? gold : arc(blue, cyan, t)
    add(r * cos(b), r * sin(b), 0.5 + 2.5 * u, col, 1 - t)
  }
  return pts
}
function florets(n) {
  const pts = []
  const stars = [
    [-64, -3, -12, 41, 0xff7e33, 0xffecac],
    [3, 13, 9, 54, 0x997cff, 0x5ce8ff],
    [63, -13, -17, 37, 0xff3862, 0xffca7b],
  ]
  for (let j = 0; j < n; j++) {
    const id = j % 3
    const [x, y, z, r, start, end] = stars[id]
    const ray = Math.floor(j / 24)
    const u = ((j % 24) - id) / 21
    const radius = r * (0.676 + 0.324 * u)
    const elevation = clamp(((ray + 0.5) / 90) * 2 - 1, -1, 1)
    const a = ray * 2.39996323 + id * 2.12
    const w = sqrt(1 - elevation * elevation)
    const dx = radius * cos(a) * w,
      dy = radius * elevation,
      dz = radius * sin(a) * w
    const col = arc(colour(start, 0.47), colour(end, 1.4), u ** 3.56)
    pts.push({ p: [x + dx, y + dy, z + dz], c: col, part: id + u * 0.5 })
  }
  return pts
}
export function choreography() {
  const ocean = whale(),
    n = ocean.length,
    ring = aperture(n),
    blossom = florets(n)
  pair(ocean, ring, (a, b) => {
    a.aperture = b
  })
  pair(ocean, blossom, (a, b) => {
    a.floret = b
  })
  // Keep an identical point index throughout the loop. No billboard
  // texture, pre-rendered sequence or external data is read by the shaders.
  return ocean
}
