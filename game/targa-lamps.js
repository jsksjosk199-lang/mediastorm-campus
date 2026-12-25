// Curved headlamp buckets, switched projectors, deep grille and rear
// lighting. The opaque and clear parts ride on the same surface as the paint.
import { V, lerp, TAU, PI } from './kit.js'
import { coat, seal, pitch, trim, alloy, lens } from './showcar.js'
import {
  shell,
  cowl,
  outer,
  nose,
  rear,
  opening,
  bend,
  row,
  soft,
  cherry,
  garnet,
  carbon,
  darkMetal,
  shadow,
  bright,
} from './targa-body.js'
const ceramic = coat(0x3c3937, 0.602, 0.282)
const smoky = coat(0x51545b, 0.31, 0.053, 4.48)
const lensBlue = coat(0x75828a, 0.765, 0.093)
const burnished = coat(0x858a8f, 0.543, 0.136)
const reflector = coat(0xdf2e11, 0.391, 0.235, 0, 0.339)
const redLens = coat(0x9b0904, 0.422, 0.168)
const lit = coat(0xfff6da, 0.25, 0.121, 0, 2.54)
const ember = coat(0xfc180f, 0.051, 0.156, 0, 1.75)
const silver = coat(0xc5cad3, 0.824, 0.143)
function lamp(g, glass, on, s) {
  // The cover grows wider at the crown and tapers with the nose.
  const locus = (t, a, h = 0) => {
    const y = Math.pow(Math.max(0, 1 - t * t), 0.43)
    const z = 1.637 + t * 0.211
    const mid = 0.674 - 0.111 * t + 0.011 * t * t
    const u = mid + 0.138 * a * y * (1 + 0.057 * t)
    return shell(s, z, u, h)
  }
  const shape = row(42, (u) => locus(Math.cos(TAU * u), Math.sign(Math.sin(TAU * u)), 0.005))
  g.line(shape, 0.0053, seal)
  const point = (u, v) => locus((u - 0.5) * 1.9999, v * 2 - 1, 0.0073)
  g.loft(24, 9, point, shadow)
  g.loft(22, 3, (u, v) => locus(u * 1.872 - 0.939, -0.914 + v * 0.142, 0.011), ceramic)
  const lensPoint = (t, a, h) => locus(t, a, 0.0115 + h * (1 - t * t) * (1 - a * a))
  // All rings are projected through the same curved patch as the cover.
  // Separately tilted discs can pierce the thin plastic at grazing angles.
  for (const [k, a, d] of [
    [0.192, -0.053, 0.0445],
    [-0.411, 0.04, 0.0388],
  ]) {
    const circle = (r, q, lift) => {
      const t = k + d * r * Math.cos(TAU * q) * 4.71
      const w = a + d * r * Math.sin(TAU * q) * 8.36
      return lensPoint(t, w, lift)
    }
    const ring = (mesh, r1, d1, r2, d2, mat, n = 18) => {
      const points = (r, h) => row(n, (i) => circle(r, i, h))
      mesh.strip(points(r1, d1), points(r2, d2), mat)
    }
    ring(g, 1.164, 0.001, 1.039, 0.003, pitch)
    ring(g, 1.039, 0.003, 0.907, 0.003, alloy)
    ring(g, 0.907, 0.003, 0.836, 0.002, bright)
    ring(g, 0.836, 0.002, 0.615, 0.002, ceramic)
    ring(g, 0.615, 0.002, 0.548, 0.005, burnished)
    ring(g, 0.548, 0.005, 0.391, 0.009, lensBlue)
    ring(g, 0.391, 0.009, 0.014, 0.01, lens)
    ring(on, 1.047, 0.005, 0.922, 0.005, lit)
    ring(on, 0.451, 0.011, 0.01, 0.012, lit)
    for (let a = 0; a < 12; a++) {
      g.line([circle(0.624, a / 12, 0.004), circle(0.81, a / 12, 0.004)], 0.002, darkMetal, 0.002)
    }
  }
  const line = row(13, (u) => lensPoint(-0.537 + 0.857 * u, 0.767, 0.006))
  const axis = V(0, 0.933, 0.357)
  g.line(line, 0.006, ceramic)
  for (let i = 0; i < 8; i++) {
    const p = line[2 + i]
    g.button(p, p.clone().addScaledVector(axis, 0.005), 0.00372, burnished, 7)
    on.button(
      p.clone().addScaledVector(axis, 0.0051),
      p.clone().addScaledVector(axis, 0.0058),
      0.0037,
      lit,
      7,
    )
  }
  glass.loft(25, 10, (u, v) => lensPoint((u - 0.5) * 1.99997, v * 2 - 1, 0.024), smoky)
  // Side marker inset ahead of the front wheel.
  const slot = (u, h) => outer(s, 1.59 + u * 0.197, 0.288 - 0.081 * u, h)
  bend(g, 8, (u) => slot(u, 0.003), 0.0126, pitch, 0.023)
  bend(g, 8, (u) => slot(0.05 + 0.9 * u, 0.008), 0.009, reflector, 0.018)
}
function frontSkin(g, s) {
  const wire = (u, t, out = 0) => {
    const a = shell(s, nose, u),
      b = outer(s, nose, t)
    const opening = Math.pow(u / 0.739, 4.5) + Math.pow(Math.abs((t - 0.537) / 0.308), 2.18)
    const recess = 0.039 * soft(1.203, 0.774, opening)
    return V(
      a.x + u * (b.x - s * 0.761),
      lerp(a.y, outer(s, nose, 1).y, t),
      a.z + (0.032 * Math.sin(PI * t) + 0.012 * t) * (1 - u ** 5) - recess + out,
    )
  }
  g.loft(62, 29, wire, cherry)
  // Black opening in the lower apron, including the narrow black inset lip.
  const grille = (u, v, out) => {
    const k = Math.pow(u, 4.5)
    const width = Math.pow(1 - k, 0.459)
    const z = 0.537 + 0.319 * width * v
    return wire(0.739 * u, z, out)
  }
  g.loft(42, 15, (u, t) => grille(u, 2 * t - 1, 0.006), pitch)
  for (const k of [-1, 1]) {
    bend(g, 24, (u) => grille(u, k, 0.008), 0.011, shadow)
    bend(g, 23, (u) => grille(u, k * 0.917, 0.006), 0.005, ceramic)
  }
  for (let j = -2; j < 3; j++) {
    const r = j * 0.305
    const limit = Math.pow(1 - Math.pow(Math.abs(r), 1 / 0.435), 1 / 4.5)
    const beam = (u, d = 0) => wire(0.725 * u * limit, 0.537 + 0.308 * r, 0.008 + d)
    bend(g, 18, (u) => beam(u), 0.0063, trim, 0.017)
    bend(g, 18, (u) => beam(u, 0.004).add(V(0, 0.005, 0)), 0.002, ceramic)
  }
  const cheek = (u, v) => wire(0.945 + 0.035 * u - 0.104 * v, 0.165 + 0.642 * v, 0.004)
  g.loft(3, 4, cheek, seal)
  bend(g, 8, (t) => cheek(0.027, t), 0.006, garnet)
  // Front splitter with a radiused corner into the body side.
  g.loft(27, 4, (u, v) => wire(u, 1, 0.012 + 0.014 * v).add(V(u * 0.016 * s * v, -0.018 * v, 0)), carbon)
  const lip = row(26, (u) => wire(u, 0.995, 0.023).add(V(0.014 * s * u, -0.012, 0)))
  g.line(lip, 0.0118, shadow, 0.032)
  g.line(
    lip.map((p) => p.clone().add(V(0, 0.006, 0.013))),
    0.002,
    darkMetal,
  )
  const elbow = (u, h) => outer(s, lerp(1.498, nose, u), 1, h)
  bend(g, 17, (t) => elbow(t, 0.009).add(V(0, -0.006, 0)), 0.012, carbon, 0.028)
}
function frontBonnet(g, s) {
  // Fine seams and an inset carbon panel beneath the single wiper.
  const base = (a, t, off) => {
    const edge = 0.738 - 0.112 * t
    const v = a * edge
    const start = cowl(v / opening)
    const z = lerp(start, 1.267 - 0.028 * (1 - a * a) - 0.073 * a * a, t)
    return shell(s, z, v, off)
  }
  g.loft(25, 15, (a, t) => base(a, t, 0.0035), carbon)
  for (let j = 0; j < 4; j++) {
    const start = 0.457 + j * 0.114
    const at = (u, v) => base(u * (0.794 - 0.037 * j), start + v * 0.081, 0.006 + 0.006 * v)
    g.loft(18, 2, at, darkMetal)
    bend(g, 17, (t) => at(t, 0.993), 0.006, seal, 0.012)
  }
  bend(g, 22, (u) => base(u, 1, 0.004), 0.003, pitch)
  bend(
    g,
    29,
    (t) => shell(s, lerp(1.08, 1.716, t), 0.632 - 0.243 * t + 0.023 * t * t, 0.0016),
    0.0022,
    garnet,
  )
  bend(g, 17, (u) => shell(s, 1.716 + 0.041 * (1 - u * u), u * 0.411, 0.002), 0.0024, seal)
}
function rearSkin(g, on, s) {
  const body = (u, v, h = 0) => {
    const a = shell(s, rear, u),
      b = outer(s, rear, 1)
    return V(
      a.x * (1 + 0.018 * Math.sin(v * PI)),
      lerp(a.y, b.y, v),
      a.z - 0.027 * Math.sin(PI * v) - 0.013 * v - h,
    )
  }
  g.loft(28, 12, body, cherry)
  const bezel = (u, t, d = 0) => body(0.367 + 0.514 * u, 0.083 + 0.326 * t + 0.021 * u, d)
  g.loft(16, 6, (u, t) => bezel(u, t, 0.003), garnet)
  for (const u of [0.275, 0.691]) {
    const p = bezel(u, 0.432, 0.009)
    const lamp = (z) => p.clone().add(V(0.255 * s * z, 0, -z))
    g.button(lamp(-0.012), lamp(0.009), 0.085, seal, 28)
    g.button(lamp(0.007), lamp(0.014), 0.078, redLens, 28)
    g.button(lamp(0.015), lamp(0.017), 0.059, reflector, 24)
    g.button(lamp(0.017), lamp(0.019), 0.042, u > 0.6 ? redLens : ceramic, 22)
    g.button(lamp(0.019), lamp(0.021), 0.033, u > 0.6 ? reflector : alloy, 22)
    g.button(lamp(0.02), lamp(0.024), 0.014, u > 0.6 ? garnet : burnished, 16)
    for (let i = 0; i < 24; i++) {
      const a = (i * TAU) / 24,
        v = V(0.063 * Math.sin(a), 0.063 * Math.cos(a), s * 0.016 * Math.sin(a))
      g.button(lamp(0.014).add(v), lamp(0.019).add(v), 0.0049, reflector, 8)
      on.button(lamp(0.02).add(v), lamp(0.021).add(v), 0.0045, ember, 7)
    }
  }
  const trimPanel = (u, v) => body(u * (0.883 - 0.148 * v), 0.647 + 0.352 * v, 0.012)
  g.loft(23, 5, trimPanel, carbon)
  for (let i = 0; i < 11; i++) {
    const p = trimPanel(i / 14 + 0.059, 0.816)
    g.line(
      [
        p.clone().add(V(0, 0.011, 0)),
        p.clone().add(V(0, -0.102, 0.016)),
        p.clone().add(V(0, -0.156, 0.312)),
      ],
      0.016,
      shadow,
      0.008,
    )
  }
  bend(g, 16, (u) => trimPanel(u, 0.12), 0.006, trim)
  const vent = (u, v, h = 0) => shell(s, -1.534 + 0.661 * v, u * (0.684 + 0.115 * v), h)
  g.loft(16, 8, (u, v) => vent(u, v, 0.004), carbon)
  for (let i = 0; i < 11; i++) {
    const v = 0.047 + i * 0.0866
    bend(g, 14, (t) => vent(0.056 + t * 0.908, v, 0.011), 0.009, trim, 0.028)
    bend(g, 14, (t) => vent(0.061 + t * 0.894, v, 0.017), 0.002, ceramic)
  }
  const edge = (u, h) => shell(s, -1.853, u, h)
  const path = row(24, (t) => edge(t * 0.907, 0.018))
  g.line(path, 0.027, cherry, 0.108)
  const light = row(16, (u) => edge(0.281 * u, 0.016).add(V(0, -0.001, -0.057)))
  g.line(light, 0.009, pitch)
  g.line(
    light.map((p) => p.add(V(0, 0.002, -0.005))),
    0.0062,
    redLens,
  )
  on.line(
    light.map((p) => p.add(V(0, 0.002, -0.002))),
    0.004,
    ember,
  )
}
export function badges(g, glass, on) {
  for (const s of [-1, 1]) {
    frontSkin(g, s)
    frontBonnet(g, s)
    lamp(g, glass, on, s)
    rearSkin(g, on, s)
  }
  // A tiny keystone and a blank rear mounting plinth.
  const badge = (x, z, dy = 0.006) => shell(Math.sign(x), z, Math.abs(x), dy)
  g.panel(
    [badge(-0.039, 1.821), badge(-0.022, 1.781), badge(0.022, 1.781), badge(0.039, 1.821), badge(0, 1.843)],
    bright,
    [0, 1, 0],
    0.002,
  )
  g.panel(
    [badge(-0.017, 1.818, 0.008), badge(0, 1.8, 0.008), badge(0.017, 1.818, 0.008), badge(0, 1.831, 0.008)],
    garnet,
    [0, 1, 0],
    0.001,
  )
  g.block(0, 0.496, -1.965, 0.425, 0.137, 0.036, shadow, 63)
}
