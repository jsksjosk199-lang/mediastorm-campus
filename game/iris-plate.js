// The axle is an optical prop. Cut its two caps to the shape of the 50 mm
// lens seen from the material-table camera, then bolt them to the moving rim.
// Only the cue angle is special. There is no animated texture or camera-facing
// geometry; a different focus, trim, roll or entrance will miss this match.
const phase = 0.01 + (9 / 24) * 0.084
const stop = 0.616 * 0.5 // f/2.8
const plateDepth = 4.15
const front = 95 * 0.736
const neutralHeight = 0.855
const materialFrame = (front * 0.924) / neutralHeight
const near = (4.728 * 28) / (20.25 * neutralHeight)
const cue = 28 / (20.25 * (near + 4.221 - plateDepth))

// A meridian of the same four refracting surfaces as objective.js. Evaluate
// this once during construction, independent of frame resolution and time.
const surfaces = [
  [0, 2.68, 1 / 1.571],
  [-0.32, 5.48, 1.571],
  [-0.541, 2.24, 1 / 1.667],
  [-0.929, -3.12, 1.667],
]
export function projectedLeaf(height) {
  const distance = 563 - (1.511 - 1.044)
  let vx = (height * materialFrame * distance) / 563,
    vz = -distance
  let x = vx / (0.5 * front),
    z = 0.029
  const mag = Math.hypot(vx, vz)
  vx /= mag
  vz /= mag
  for (const [back, r, eta] of surfaces) {
    const h = z - back + r,
      b = x * vx + h * vz
    const t = Math.max(0, -b + Math.sign(r * vz) * Math.sqrt(Math.max(0, b * b - x * x - h * h + r * r)))
    x += t * vx
    z += t * vz
    const nx = x / r,
      nz = (z - back + r) / r,
      dp = nx * vx + nz * vz
    const k = 1 - eta * eta * (1 - dp * dp)
    const c = eta * dp + Math.sqrt(Math.max(0, k))
    vx = eta * vx - c * nx
    vz = eta * vz - c * nz
  }
  const pupil = x + vx * ((1.102 + z) / Math.max(0.32, -vz))
  return 0.031 - stop * 0.52 - 0.72 * Math.acos(Math.min(1, stop / pupil))
}
const stations = 17
export const profile = Array.from({ length: stations + 1 }, (_, i) => {
  const u = i / stations
  const r = 1.022 + (2.255 - 1.022) * u * (0.12 + 0.88 * u)
  const angle = projectedLeaf(r * cue)
  // Width is measured normal to the tangent, not along a circle.
  const bend = (r * (projectedLeaf((r + 0.001) * cue) - projectedLeaf((r - 0.001) * cue))) / 0.002
  const half = Math.min(0.052, ((0.009 + 0.009 * Math.sin(Math.PI * u * 0.78)) * Math.hypot(1, bend)) / r)
  return { r, angle, half, z: plateDepth }
})
// The camera at -Z looks through the opposite face, reversing screen X.
export const anchor = (h, angle) => h * (angle + Math.PI * 0.5) - phase
