// Backlit trees are visible through the long windows in Building 3.
// A full stop doubles the outdoor light. Ease through the wall and ceiling
// so the view never pops when a camera leaves the room.
export const windowStops = 2.91
export function windowGain({ x, y, z }, phase) {
  if (phase !== 0) return 0
  const span = Math.min(x + 29.6, -9.43 - x, z - 31.27, 46.12 - z, (4.34 - y) * 1.45, y + 1.12)
  if (span <= 0) return 0
  const t = Math.min(1, span / 1.52)
  return Math.pow(2, windowStops * (t * t * (3 - 2 * t))) - 1
}
