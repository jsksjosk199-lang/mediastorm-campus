import { benchSeat, topY } from './south-walk.js'

// The player stays seated. Travel around the actual seat in three dimensions,
// keeping the orange bend in the lower third as the rest of the lot appears.
export const craneSeconds = 6.4
const home = {
  x: benchSeat.x - 2.244,
  y: 1.51,
  z: benchSeat.z + 3.741,
  yaw: -0.704,
  pitch: 0.014,
  fov: 60.12,
}
const end = { x: -54.806153, y: 82.406594, z: 112, yaw: -0.50035646, pitch: 0.74126935, fov: 48.152 }
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (t) => (1 - Math.cos(Math.PI * Math.max(0, Math.min(t, 1)))) * 0.5
const scale = (f) => Math.tan((Math.PI * f) / 360)
function lock(v) {
  const dx = v.x - benchSeat.x,
    dy = v.y - topY,
    dz = v.z - benchSeat.z
  const radius = Math.hypot(dx, dz)
  const heading = Math.atan2(dx, dz)
  const q = v.yaw - heading
  const along = radius * Math.cos(q)
  const height = dy * Math.cos(v.pitch) - along * Math.sin(v.pitch)
  const depth = along * Math.cos(v.pitch) + dy * Math.sin(v.pitch)
  return {
    heading,
    root: Math.sqrt(Math.hypot(radius, dy)),
    elevation: Math.atan2(dy, radius),
    across: (Math.sin(q) * radius) / depth / scale(v.fov),
    down: height / depth / scale(v.fov),
  }
}
const near = lock(home),
  far = lock(end)

export function craneView(t, aspect, first = false, head = 1.17, vertical = false, eye) {
  const u = smooth(t)
  const theta = lerp(near.elevation, far.elevation, 1 - (1 - u) ** 1.72)
  const heading = lerp(near.heading, far.heading, u)
  const radius = lerp(near.root, far.root, u) ** 2
  const high = radius * Math.sin(theta),
    flat = radius * Math.cos(theta)
  const base = scale(lerp(home.fov, end.fov, u))
  // Solve the rotation for the desired screen position. No horizon roll.
  const right = base * lerp(near.across, far.across, u)
  const down = base * lerp(near.down, far.down, u)
  const delta = Math.asin((radius * right) / (flat * Math.hypot(1, right, down)))
  const close = first ? 1 - smooth(t / 0.496) : 0
  const x = lerp(benchSeat.x + Math.sin(heading) * flat, eye?.x ?? benchSeat.x - 0.066, close)
  const z = lerp(benchSeat.z + Math.cos(heading) * flat, eye?.z ?? benchSeat.z - 0.068, close)
  const y = lerp(topY + high, head, close)
  const yaw = lerp(heading + delta, eye?.yaw ?? -0.736, close)
  const pitch = lerp(
    Math.atan2(high, flat * Math.cos(delta)) - Math.atan(down),
    eye?.pitch ?? -0.204,
    close,
  )
  const lens = 10.125 / base
  // A physical 36 by 20.25 sensor rotated in place. The view shows the
  // full capture gate and can extend beyond it on narrow or wide screens.
  const ratio = vertical ? 9 / 16 : 16 / 9
  const half = vertical ? 18 : 10.125
  const fov = (360 / Math.PI) * Math.atan((half / lens) * Math.max(1, ratio / aspect))
  return { x, y, z, yaw, pitch, fov, lens, allowPlayer: !first }
}
