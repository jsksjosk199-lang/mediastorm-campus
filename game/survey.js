// Game-space limits for the roof survey, not real-world flying instructions.
// Slow only the outward component over the last six metres. Turning along
// a boundary or heading back into the campus stays at full speed.
export const surveyBounds = { x0: -67, x1: 68, z0: -67, z1: 112 }
const approach = 6
function advance(pos, step, lo, hi) {
  const sign = Math.sign(step)
  if (!sign) return pos
  const remaining = Math.max(0, sign > 0 ? hi - pos : pos - lo)
  const distance = Math.abs(step)
  const free = Math.max(0, remaining - approach)
  if (distance <= free) return pos + step
  // Integrate the slowing region in distance, not frames. Keep a little
  // forward speed near the edge so the outside coordinate can be reached.
  const left = Math.max(0, (Math.min(remaining, approach) + 1) * Math.exp(-(distance - free) / 7) - 1)
  return sign > 0 ? hi - left : lo + left
}
export function surveyHeight(z, h) {
  return Math.min(83, Math.max(h, 15.56 + Math.max(0, z - 82) * 0.395))
}
export function moveSurvey(a, dx, dy, dz) {
  const { x0, x1, z0, z1 } = surveyBounds
  a.x = advance(a.x, dx, x0, x1)
  a.z = advance(a.z, dz, z0, z1)
  a.y = surveyHeight(a.z, a.y + dy)
  return (
    (dx < -1e-6 && a.x < x0 + approach) ||
    (dx > 1e-6 && a.x > x1 - approach) ||
    (dz < -1e-6 && a.z < z0 + approach) ||
    (dz > 1e-6 && a.z > z1 - approach)
  )
}

// Preserve composition only. A moving preset should not advance while the visitor is away.
export function parkedCamera({ x, y, z, yaw, pitch }) {
  return { x, y, z, yaw, pitch }
}
