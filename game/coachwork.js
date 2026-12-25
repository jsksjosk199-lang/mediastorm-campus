import { V, lerp, TAU, clamp } from './kit.js'
import { up } from './stagecraft.js'
import {
  sides,
  black,
  rubber,
  seam,
  metal,
  chrome,
  steel,
  alloy,
  lacquer,
  carbon,
  graphite,
  glass,
  tint,
  light,
  stitch,
  ember,
  ease,
  mid,
  add,
  spline,
} from './coach.js'

// Elevations and half-breadths of the two-door tracking car. The rising
// fender tops are independent of the low hood and the roof glazing.
export const axle = [-1.371, 1.371]
export const front = -2.351,
  rear = 2.32
export const tire = 0.3645
const clearance = 0.137,
  cut = 0.436
const sections = spline([
  [front, 0.841, 0.574, 0.603],
  [-2.294, 0.911, 0.596, 0.631],
  [-2.149, 0.946, 0.621, 0.684],
  [-1.894, 0.981, 0.671, 0.762],
  [-1.738, 1.001, 0.697, 0.815],
  [-1.422, 1.015, 0.732, 0.874],
  [-1.208, 1.011, 0.746, 0.862],
  [-1.051, 0.993, 0.758, 0.844],
  [-0.736, 0.957, 0.772, 0.819],
  [-0.43, 0.938, 0.786, 0.803],
  [0.025, 0.932, 0.801, 0.807],
  [0.49, 0.946, 0.812, 0.836],
  [0.81, 0.983, 0.83, 0.893],
  [1.174, 1.022, 0.841, 0.952],
  [1.379, 1.037, 0.856, 0.962],
  [1.644, 1.025, 0.861, 0.949],
  [1.949, 0.99, 0.867, 0.899],
  [2.167, 0.95, 0.858, 0.867],
  [2.27, 0.927, 0.863, 0.855],
  [rear, 0.883, 0.841, 0.814],
])
export const width = (z) => sections(z, 1)
const bow = (z, u) => z + 0.195 * u ** 4 * ease(z, -1.895, front) - 0.199 * u ** 4 * ease(z, 1.917, rear)
export function top(z, u, side = 1) {
  const center = sections(z, 2),
    h = sections(z, 3)
  const x = width(z) * u
  const y =
    lerp(center, h, ease(u, 0.41, 0.887)) +
    0.009 * (1 - u * u) -
    0.047 * ease(u, 0.899, 1) -
    0.017 *
      ease(u, 0.564, 0.648) *
      (1 - ease(u, 0.648, 0.79)) *
      ease(z, -2.275, -1.811) *
      (1 - ease(z, -1.211, -0.989))
  return V(side * x, y, bow(z, u))
}
const waist = (z) => sections(z, 3) - 0.047
export function sill(z, h, k) {
  const w = width(z)
  const t = clamp((waist(z) - h) / (waist(z) - clearance), 0, 1)
  const sculpt = ease(z, -1.062, -0.728) * (1 - ease(z, 0.49, 1.397))
  const tuck = (0.01 + 0.057 * sculpt) * Math.sin(t * Math.PI) ** 2
  const shape = 0.013 * Math.sin(Math.PI * 2.14 * t) - 0.017 * ease(t, 0.157, 0.296)
  const bumper = ease(z, -1.861, front) + ease(z, 1.836, rear)
  const heel = ease(t, 0.453, 1)
  const x = w + shape - tuck - 0.026 * ease(t, 0.853, 1) - 0.042 * bumper * heel
  return V(k * x, h, bow(z, 1) - Math.sign(z) * bumper * heel * 0.121)
}
const cutHeight = (z, center) => tire + 0.422 * Math.sqrt(Math.max(0, 1 - ((z - center) / cut) ** 2))
const panelS = (z, t, k) => sill(z, lerp(waist(z), clearance, t), k)
const full = (v = 0.5) => V(0, 1, v)
export function monocoque(b, detail = true) {
  const from = -1.096,
    to = 1.658
  for (let k of sides) {
    const hint = V(k, 0.205, 0)
    const form = (z, u) => top(z, u, k)
    // Open the cabin volume below the glazing. The inner return keeps the
    // shoulder solid even when seen through the opposite window.
    for (const [p, q, n, a] of [
      [front, from, 23, 0],
      [from, to, 31, 0.672],
      [to, rear, 14, 0],
    ]) {
      b.patch(
        detail ? n : Math.ceil(n * 0.57),
        detail ? 17 : 9,
        (s, t) => form(lerp(p, q, s), lerp(a, 1, t)),
        lacquer,
        up,
      )
    }
    b.band(
      16,
      (s) => form(lerp(from, to, s), 0.672),
      (s) => add(form(lerp(from, to, s), 0.672), 0, -0.497),
      black,
      V(-k, 0, 0),
    )
    for (let z of [from, to]) {
      b.band(
        16,
        (s) => form(z, 0.672 * s),
        (s) => add(form(z, 0.672 * s), 0, -0.588),
        black,
        up,
      )
    }
    const spans = [
      [front, axle[0] - cut, 10],
      [axle[0] - cut, axle[0] + cut, 32],
      [axle[0] + cut, axle[1] - cut, 35],
      [axle[1] - cut, axle[1] + cut, 32],
      [axle[1] + cut, rear, 11],
    ]
    for (let j = 0; j < spans.length; j++) {
      const [a, c, n] = spans[j]
      const arch = j === 1 || j === 3
      const center = (a + c) / 2
      const zAt = (s) => (arch ? center - cut * Math.cos(Math.PI * s) : lerp(a, c, s))
      const bottom = (z) => (arch ? cutHeight(z, center) : clearance)
      const count = detail ? n : Math.max(5, Math.ceil(n * 0.51))
      b.patch(
        count,
        detail ? 8 : 4,
        (s, t) => {
          const z = zAt(s)
          return sill(z, lerp(waist(z), bottom(z), t), k)
        },
        lacquer,
        hint,
      )
      if (arch) {
        const edge = (s) => sill(zAt(s), bottom(zAt(s)), k)
        b.band(count, edge, (s) => add(edge(s), -0.273 * k), rubber, V(0, -1, 0), 2)
        b.hose(count, (s) => add(edge(s), 0.0015 * k, 0.002), 0.0115, graphite, 6)
        if (detail) b.hose(count, (s) => add(edge(s), 0.004 * k, 0.018), 0.0053, lacquer, 5)
        for (let z of [a, c]) {
          const jamb = (s) => sill(z, lerp(clearance, tire, s), k)
          b.band(4, jamb, (s) => add(jamb(s), -0.28 * k), black, hint)
          b.hose(4, jamb, 0.0115, graphite)
        }
        const point = (s) => add(edge(s), -0.277 * k)
        b.band(count, point, (s) => V(point(s).x, clearance, point(s).z), black, hint)
      } else {
        const start = (s) => panelS(zAt(s), 1, k)
        const lip = (s) => add(start(s), k * 0.045, -0.005)
        b.band(count, start, lip, carbon, up)
        b.band(count, lip, (s) => add(lip(s), k * 0.003, -0.048), carbon, hint)
        b.band(
          count,
          (s) => add(lip(s), 0, -0.048),
          (s) => add(lip(s), -k * 0.372, -0.048),
          seam,
          V(0, -1, 0),
        )
      }
    }
    b.band(
      24,
      (s) => add(panelS(lerp(-0.928, 0.928, s), 0.868, k), k * 0.007),
      (s) => add(panelS(lerp(-0.928, 0.928, s), 1, k), k * 0.035),
      graphite,
      hint,
    )
    if (!detail) continue
    // Character line, door shut lines, shoulder handle and sill insert.
    const seamPath = (path, w = 0.0042, skin = seam) => {
      const pts = path.map(([z, t]) => add(panelS(z, t, k), 0.002 * k))
      for (let n = 1; n < path.length; n++) {
        const [a, c] = path[n - 1],
          [bZ, d] = path[n]
        const count = Math.ceil(Math.hypot(a - bZ, c - d) * 23) + 2
        b.hose(count, (s) => add(panelS(lerp(a, bZ, s), lerp(c, d, s), k), 0.0027 * k), w, skin)
      }
    }
    seamPath([
      [-0.832, 0.021],
      [-0.894, 0.293],
      [-0.843, 0.805],
      [-0.758, 0.879],
      [0.445, 0.884],
      [0.564, 0.813],
      [0.646, 0.586],
      [0.738, 0.109],
      [0.729, 0.002],
    ])
    seamPath(
      [
        [-0.758, 0.895],
        [0.431, 0.892],
        [0.731, 0.778],
        [0.892, 0.665],
      ],
      0.0078,
      chrome,
    )
    const door = (s) => add(panelS(0.339 + 0.242 * s, 0.142, k), 0.003 * k)
    b.hose(9, door, (s) => 0.0174 * (0.5 + 0.53 * Math.sin(Math.PI * s) ** 0.291), seam, 8)
    b.hose(8, (s) => add(door(0.079 + 0.828 * s), 0.011 * k, 0.0021), 0.0098, metal(0x555856), 7)
    // Front wing and rear brake vents follow the contour of the flanks.
    for (let j = 0; j < 4; j++) {
      b.hose(
        4,
        (s) => add(panelS(-0.915 + s * 0.167 + 0.013 * j, 0.14 + j * 0.041 - 0.037 * s, k), 0.012 * k),
        (s) => 0.0098 * (1 - 0.48 * s),
        graphite,
        6,
      )
    }
    b.patch(
      8,
      4,
      (s, t) => add(panelS(0.674 + 0.219 * s + 0.058 * t, 0.703 - 0.354 * s + 0.119 * t, k), 0.007 * k),
      carbon,
      hint,
    )
    b.hose(
      14,
      (s) => add(panelS(0.677 + 0.224 * s, 0.692 - 0.356 * s, k), 0.013 * k),
      (s) => 0.011 + 0.005 * s,
      lacquer,
      6,
    )
    // Hood, service panel and vents.
    const groove = (s) => add(form(lerp(-2.274, -1.089, s), 0.48 + 0.179 * s), 0, 0.0029)
    b.hose(28, groove, 0.0042, seam)
    b.hose(6, (s) => add(form(-2.274 + 0.008 * s, 0.481 * s), 0, 0.003), 0.0038, seam)
    const vent = (s, t) => add(form(lerp(-1.894, -1.308, s), 0.419 + 0.122 * s + t * 0.084), 0, 0.006)
    b.patch(12, 3, vent, graphite, up)
    for (let j = 0; j < 8; j++) b.hose(4, (s) => add(vent(0.067 + j * 0.114, s), 0, 0.004), 0.0041, alloy)
    b.hose(22, (s) => add(form(lerp(1.691, 2.26, s), 0.596 + 0.061 * s), 0, 0.003), 0.0042, seam)
  }
  // Floor, central tunnel and sound-deadening on the cabin side of the firewall.
  b.block(0, 0.186, 0, 1.413, 0.106, 4.193, black, 63)
  b.block(0, 0.289, 0.172, 0.335, 0.228, 2.349, graphite)
  b.block(0, 0.503, 1.517, 1.47, 0.57, 0.413, black)
  b.block(0, 0.514, -1.174, 1.464, 0.449, 0.439, black)
}

const roof = spline([
  [-1.096, 0.755, 0.832],
  [-0.907, 0.873, 0.813],
  [-0.561, 1.138, 0.735],
  [-0.349, 1.267, 0.685],
  [-0.181, 1.331, 0.651],
  [0.067, 1.364, 0.642],
  [0.37, 1.359, 0.649],
  [0.721, 1.308, 0.681],
  [1.12, 1.166, 0.737],
  [1.353, 1.076, 0.761],
  [1.658, 0.899, 0.843],
])
function windowBase(z, k) {
  const u = 0.842 + 0.019 * ease(z, 0.572, 1.574)
  return add(top(z, u, k), 0, 0.004)
}
function lid(z, u, k) {
  const tangent = windowBase(z, k)
  const blend = ease(z, -1.096, -0.539) * (1 - ease(z, 1.112, 1.658))
  const rise = 0.067 * blend
  const crest = roof(z, 1)
  const peak = lerp(sections(z, 2) + 0.016, crest, ease(z, -1.096, -0.862) * (1 - ease(z, 1.456, 1.658)))
  const w = lerp(Math.abs(tangent.x), roof(z, 2), blend)
  const edge = Math.max(tangent.y, lerp(tangent.y, peak - rise, blend))
  return V(k * u * w, lerp(peak, edge, 0.43 * u * u + 0.57 * u ** 5), z)
}
function flank(z, u, k) {
  const p = mid(windowBase(z, k), lid(z, 1, k), u)
  p.x += k * 0.018 * Math.sin(Math.PI * u)
  return p
}

export function greenhouse(b, panes, detail = true) {
  for (const k of sides) {
    const side = V(k, 0.347, 0)
    const form = (s, t) => lid(s, t, k)
    const sidewall = (s, t) => flank(s, t, k)
    const left = -0.166,
      end = 0.675
    for (const [a, c, mat, n] of [
      [-1.096, left, glass, 18],
      [left, end, graphite, 15],
      [end, 1.658, tint, 22],
    ]) {
      const g = mat === graphite ? b : panes
      g.patch(detail ? n : 8, detail ? 13 : 7, (s, t) => form(lerp(a, c, s), 0.982 * t), mat, up)
      b.patch(detail ? n : 8, 3, (s, t) => form(lerp(a, c, s), 0.969 + 0.031 * t), black, up)
      const lip = (s) => form(lerp(a, c, s), 0.986)
      b.hose(detail ? n : 8, lip, 0.0158, c <= left ? lacquer : graphite, 6)
    }
    b.hose(
      37,
      (s) => form(lerp(-1.096, 1.658, s), 1),
      (s) => 0.0205 + 0.014 * ease(s, 0.66, 0.859),
      lacquer,
      8,
    )
    b.hose(18, (s) => add(form(-0.164, s), 0, 0.004), 0.0086, seam)
    b.hose(18, (s) => add(form(0.673, s), 0, 0.004), 0.0078, seam)
    b.band(
      6,
      (s) => form(-1.096, s),
      (s) => add(form(-1.096, s), 0, -0.071),
      black,
      up,
    )
    b.band(
      6,
      (s) => form(1.658, s),
      (s) => add(form(1.658, s), 0, -0.091),
      black,
      up,
    )
    for (let [a, c, mat] of [
      [-1.096, -0.737, lacquer],
      [-0.737, -0.626, graphite],
      [-0.626, 0.452, tint],
      [0.452, 0.535, black],
      [0.535, 1.108, tint],
      [1.108, 1.658, lacquer],
    ]) {
      const g = mat === tint ? panes : b
      g.patch(
        detail ? 16 : 7,
        detail ? 9 : 4,
        (s, t) => {
          const z = lerp(a, c, s)
          return sidewall(z + t * 0.032 * ease(z, -1.096, -0.526) * (1 - ease(z, 1.17, 1.658)), t)
        },
        mat,
        side,
      )
    }
    b.hose(27, (s) => add(sidewall(lerp(-0.762, 1.172, s), 0.047), k * 0.004), 0.012, graphite, 6)
    b.hose(22, (s) => add(sidewall(lerp(-0.712, 1.162, s), 0.035), k * 0.009), 0.0056, metal(0xc3c4c7))
    b.hose(26, (s) => add(sidewall(lerp(-0.794, 1.178, s), 0.967), k * 0.002), 0.011, black)
    if (detail) {
      // C pillar louvres, weatherstrip and rimless side mirrors.
      for (let j = 0; j < 3; j++) {
        const trim = (t) => add(sidewall(1.166 + j * 0.066 + t * 0.037, t * 0.57 + 0.159), k * 0.016)
        b.hose(6, trim, 0.009, graphite, 6)
      }
      for (let z of [-0.626, 0.456, 0.531, 1.114])
        b.hose(6, (s) => add(sidewall(z + 0.032 * s, s), k * 0.006), 0.011, black)
      for (let s of [0.821, 0.861])
        b.hose(15, (t) => add(form(lerp(-0.134, 0.631, t), s), 0, 0.002), 0.0031, alloy)
      // Wipers and rear-window demister.
      b.hose(12, (s) => add(form(-1.033 + 0.103 * s, 0.091 + 0.818 * s), 0, 0.024), 0.0082, rubber)
      b.hose(7, (s) => add(form(-1.079 + 0.099 * s, 0.19 + 0.376 * s), 0, 0.017), 0.011, alloy)
      for (let j = 0; j < 9; j++)
        b.hose(12, (s) => add(form(0.856 + j * 0.071, 0.879 * s), 0, 0.003), 0.0012, metal(0x5c4a34))
    }
    const origin = flank(-0.656, 0.361, k)
    const hub = V(k * 0.961, 0.958, -0.624)
    b.hosePath([origin, add(origin, k * 0.076, -0.015, 0.029), add(hub, 0, 0.0, -0.016)], 0.03, graphite, 6)
    b.squash(add(hub, k * 0.03, -0.012, 0), 0.128, 0.064, 0.091, carbon)
    b.squash(add(hub, k * 0.037, 0.009, -0.017), 0.122, 0.058, 0.091, lacquer)
    b.squash(add(hub, k * 0.047, -0.003, 0.068), 0.104, 0.047, 0.01, chrome)
    b.hose(
      10,
      (s) => V(k * (0.923 + 0.172 * s), 0.954 + 0.008 * Math.sin(Math.PI * s), -0.705 + 0.037 * s),
      0.0056,
      light(0xffb057, 0.45),
    )
  }
}
