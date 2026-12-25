// The rubber follows the actual camber of the glass. Work in a metric
// coordinate system on its mean plane, shared with the rain simulation.
import { T, V, lerp, clamp, TAU } from './kit.js'
import { lid } from './coachwork.js'

export const ratio = 1.216
export const arms = [
  { x: -0.566, y: 0.018, angle: 0.186, sweep: 1.455, lo: 0.169, hi: 0.973 },
  { x: 0.003, y: 0.008, angle: 0.073, sweep: 1.264, lo: 0.183, hi: 0.778 },
]
export const duty = 0.764
export function lift(phase) {
  return phase >= duty ? 0 : 0.5 - 0.5 * Math.cos((TAU * phase) / duty)
}
export function onScreen(x, h) {
  const z = clamp(-1.096 + h / ratio, -1.096, -0.166)
  const edge = lid(z, 1, 1)
  return lid(z, Math.min(0.979, Math.abs(x) / edge.x), x < 0 ? -1 : 1)
}
export function sweepCage(parent, material) {
  const pieces = []
  const geo = new T.BufferGeometry()
  const around = 6,
    indices = []
  const points = [],
    normals = [],
    colours = [],
    props = []
  for (let arm of arms) {
    // Wiping edge, spine, sprung linkage and a heavier pivot block.
    for (const [lo, hi, count, radius, level, style] of [
      [arm.lo, arm.hi, 16, 0.0087, 0.011, 0],
      [arm.lo + 0.033, arm.hi - 0.033, 14, 0.0062, 0.023, 1],
      [0.006, (arm.lo + arm.hi) * 0.5, 9, 0.0102, 0.044, 2],
      [(arm.lo + arm.hi) * 0.5 - 0.047, (arm.lo + arm.hi) * 0.5 + 0.043, 3, 0.015, 0.031, 1],
      [0.004, 0.063, 2, 0.018, 0.043, 2],
    ]) {
      const base = points.length / 3
      for (let j = 0; j <= count; j++) {
        for (let i = 0; i < around; i++) {
          const idx = points.length / 3
          points.push(0, 0, 0)
          normals.push(0, 1, 0)
          colours.push(
            ...(style === 0
              ? [0.004, 0.006, 0.008]
              : style === 1
                ? [0.017, 0.024, 0.032]
                : [0.032, 0.044, 0.051]),
          )
          props.push(style === 0 ? 0 : 2, style === 0 ? 0.69 : 0.36, 0, 0)
          if (j > 0) {
            const next = idx + (i === around - 1 ? 1 - around : 1)
            indices.push(idx - around, idx, next, next, next - around, idx - around)
          }
        }
      }
      pieces.push({ arm, base, lo, hi, radius, count, level, style })
    }
  }
  const linked = (n, data, k) => geo.setAttribute(n, new T.Float32BufferAttribute(data, k))
  linked('position', points, 3)
  linked('normal', normals, 3)
  linked('ink', colours, 3)
  linked('part', props, 4)
  linked('uv', new Float32Array((points.length / 3) * 2), 2)
  geo.setIndex(indices)
  geo.boundingSphere = new T.Sphere(V(0, 1.075, -0.723), 1.17)
  const obj = new T.Mesh(geo, material)
  obj.name = '前风挡 · 雨刷片与连杆'
  parent.add(obj)
  const p = geo.attributes.position.setUsage(T.DynamicDrawUsage)
  const n = geo.attributes.normal.setUsage(T.DynamicDrawUsage)
  const slope = V(0, 1, -0.627).normalize(),
    tangent = V(),
    u = V(),
    v = V(),
    normal = V()
  const taps = Array.from({ length: around }, (_, i) => [
    Math.cos((TAU * i) / around),
    Math.sin((TAU * i) / around),
  ])
  let last = -1
  function set(amount) {
    if (Math.abs(amount - last) < 0.00004) return
    last = amount
    for (const { arm, lo, hi, count, radius, level, base, style } of pieces) {
      const angle = arm.angle + arm.sweep * amount,
        x = Math.cos(angle),
        y = Math.sin(angle)
      tangent.set(x, (0.63 * y) / ratio, y / ratio).normalize()
      u.crossVectors(tangent, slope).normalize()
      v.crossVectors(u, tangent).normalize()
      const shift = arm === arms[0] ? 0.0075 : 0
      for (let j = 0; j <= count; j++) {
        const s = j / count,
          d = lerp(lo, hi, s)
        const c = onScreen(arm.x + x * d, arm.y + y * d)
        c.addScaledVector(slope, level + shift + (style === 2 ? 0.012 * Math.sin(Math.PI * s) : 0))
        for (let i = 0; i < around; i++) {
          const id = base + j * around + i,
            [r, h] = taps[i]
          normal.copy(u).multiplyScalar(r).addScaledVector(v, h)
          n.setXYZ(id, normal.x, normal.y, normal.z)
          const width = radius * (j === 0 || j === count ? 0.755 : 1)
          p.setXYZ(id, c.x + normal.x * width, c.y + normal.y * width, c.z + normal.z * width)
        }
      }
    }
    p.needsUpdate = n.needsUpdate = true
  }
  set(0)
  return { obj, set }
}
