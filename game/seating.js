import { clamp } from './kit.js'

// The knee pivots are 9 mm in front of the hip. The ankle lies 16 mm
// behind the knee. Solve the vertical reach before adding a slight splay.
export function plantSoles(b, scale, floorDelta = 0, feet) {
  const pelvis = b.root.position.y + floorDelta / scale
  const upper = Math.hypot(0.411, 0.009),
    offset = Math.atan2(0.009, 0.411)
  for (let k of [-1, 1]) {
    const shin = 0.119 + 0.045 * k
    const reach = pelvis - 0.092 - 0.412 * Math.cos(shin) + 0.016 * Math.sin(shin)
    const thigh = offset - Math.acos(clamp(reach / upper, -0.985, 0.985))
    b['hip' + k].rotation.set(thigh - b.root.rotation.x, 0.078 * k, k * 0.025)
    b['knee' + k].rotation.set(shin - thigh, 0, 0)
    b['ankle' + k].rotation.set(-shin, 0.038 * k, 0)
    if (feet) {
      const p = feet[k === 1 ? 1 : 0]
      p.position.y = 0.009 - floorDelta
      p.position.z = (-0.411 * Math.sin(thigh) - 0.412 * Math.sin(shin) + 0.024) * scale
    }
  }
}
