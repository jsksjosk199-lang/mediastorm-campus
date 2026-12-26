// A horizontal strip is cut from 2.43 m of cloth. Sliding the rings
// changes the spacing of the pleats, not the amount of fabric.
// The upper edge moves first. Each row below it follows on a delay.
export const fittingRails = [12.845, 14.551, 16.257, 17.963]
export const curtainZ = -23.476
export const topY = 2.227
export const drop = 2.201
export const folds = 8,
  steps = 12,
  nx = folds * steps,
  ny = 22
export const length = 2.43
const closed = 1.186,
  stack = 0.221,
  range = closed - stack
const clamp = (x) => Math.max(0, Math.min(x, 1))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const TAU = 2 * Math.PI
const sample = (i) => Math.cos((TAU * i) / steps)
// Solve the arclength of a single pleat along its tessellated path.
// One table is shared by all four bays, both winding orders and all hems.
function estimate(spread) {
  let lo = 0,
    hi = 0.1
  for (let iteration = 0; iteration < 20; iteration++) {
    const a = (lo + hi) * 0.5
    let s = 0
    for (let i = 0; i < steps; i++) s += Math.hypot(spread / nx, a * (sample(i + 1) - sample(i)))
    if (s * folds < length) lo = a
    else hi = a
  }
  return 0.5 * (lo + hi)
}
const radius = Float32Array.from({ length: 129 }, (_, i) => estimate(closed - (range * i) / 128))
export function pleat(q) {
  const x = clamp(q) * 128,
    i = Math.min(127, x | 0)
  return { span: closed - range * clamp(q), amp: radius[i] + (radius[i + 1] - radius[i]) * (x - i) }
}
export const start = -0.593
export function hem(q, i, j, bay, out) {
  const t = i / nx,
    h = j / ny,
    phase = (i * TAU) / steps
  // A small, deterministic sideways bias grows towards the hem. The header
  // stays aligned with the hanging rings with no changes to the cut.
  const { span, amp } = q
  const b = (closed - span) / range
  const bow = 0.047 * Math.sin(3.15 * h + 0.77 * bay) + 0.027 * Math.sin(5 * t + 1.42 * bay)
  const wave = 0.311 * h * Math.sin(9.33 * t + h + bay) + 0.162 * h * Math.sin(17.4 * t - 2.6 * h)
  const vertical = (1 - Math.cos(TAU * h)) * 0.5
  const lip = smooth((h - 0.872) / 0.128)
  const edge = smooth((t - 0.91) / 0.09)
  const cord = smooth(1 - h / 0.076)
  out[0] =
    start +
    t * span +
    (1 - 0.53 * b ** 2) *
      (h * t * (1 - t) * bow + 0.008 * h * Math.sin(t * 21 + bay) * Math.sin(Math.PI * t))
  out[1] =
    topY -
    drop * h -
    0.0047 * (1 - Math.cos(phase)) * (1 - h) +
    lip * (0.015 + 0.014 * Math.sin(phase + 0.17) + 0.008 * Math.sin(11 * t + bay) + 0.016 * edge) +
    0.071 * h * h * b * (0.62 + 0.38 * Math.cos(8 * t))
  const swell =
    Math.sin(20.1 * h - 15 * t + bay) * (0.003 + 0.006 * lip) + 0.007 * Math.sin(12 * h + 21 * t)
  out[2] =
    amp * (Math.cos(phase + wave) - cord) +
    swell * h +
    0.044 * vertical * (0.4 + 0.6 * t) +
    0.019 * edge * h * Math.sin(6.37 * h + bay) -
    0.014 * lip
  return out
}

// The small sag of the header tape and the weight at the lower corners
// introduce an error if only the ideal cosine is sampled. Adjust the depth
// of the folds with the analytic derivative of the strip's arc length.
// A sample at a hanging ring (z=0) never moves.
export function fixWidth(buffer, j) {
  const start = 3 * j * (nx + 1),
    end = start + 3 * nx
  let scale = 1
  for (let it = 0; it < 4; it++) {
    let curve = 0,
      gradient = 0
    for (let k = start + 3; k <= end; k += 3) {
      const x = buffer[k] - buffer[k - 3],
        y = buffer[k + 1] - buffer[k - 2],
        z = buffer[k + 2] - buffer[k - 1]
      const segment = Math.sqrt(x * x + y * y + scale * scale * z * z)
      curve += segment
      gradient += (scale * z * z) / segment
    }
    if (Math.abs(curve - length) < 1e-7) break
    scale -= (curve - length) / gradient
  }
  for (let k = start; k <= end; k += 3) buffer[k + 2] *= scale
}
// Gather the hem in short folds above the low entrance. Estimate the
// forward bend of each fold using the same sampled height as the mesh.
// Re-solve for amplitude so the centre tape still has the original drop.
const mass = (j) => 0.5 * (1 - Math.cos(6 * Math.PI * (j / ny) ** 1.27))
const fullness = (lift) => {
  let lo = 0,
    hi = 0.51
  for (let step = 0; step < 21; step++) {
    const z = (lo + hi) * 0.5
    let total = 0
    for (let j = 1; j <= ny; j++) {
      const y = -drop / ny + lift * ((j / ny) ** 1.5 - ((j - 1) / ny) ** 1.5)
      total += Math.hypot(y, z * (mass(j) - mass(j - 1)))
    }
    if (total < drop) lo = z
    else hi = z
  }
  return 0.5 * (lo + hi)
}
const foldTable = Float32Array.from({ length: 129 }, (_, i) => fullness((i / 128) ** 2))
export function hemOffset(j, lift) {
  const p = Math.sqrt(lift) * 128
  const i = Math.min(127, Math.floor(p))
  return [lift * (j / ny) ** 1.5, (foldTable[i] + (p - i) * (foldTable[i + 1] - foldTable[i])) * mass(j)]
}
// Critically damped response for a step in the target. Each row samples a
// slightly older pull to keep the bottom from leading the rings.
export class CurtainPull {
  constructor(q = 0) {
    this.open = q
    this.rows = new Float64Array(ny + 1).fill(q)
    this.vel = new Float64Array(ny + 1)
    this.goal = q
    this.source = q
    this.age = 0
  }
  update(q, dt, still = false) {
    const goal = clamp(q)
    if (goal !== this.goal) {
      this.source = this.goal
      this.goal = goal
      this.age = 0
    }
    const last = this.age
    this.age += dt
    if (still) {
      const changed = this.vel.some((v) => v !== 0) || this.rows.some((r) => r !== goal)
      this.open = this.source = goal
      this.rows.fill(goal)
      this.vel.fill(0)
      return changed
    }
    let changed = false
    for (let j = 0; j <= ny; j++) {
      const h = j / ny
      const delay = 0.114 * h * h
      let x = this.rows[j],
        v = this.vel[j]
      const step = (to, time) => {
        if (time <= 0) return
        const w = (to > x ? 18.1 : 10.7) / (1 + 0.39 * h)
        const a = x - to,
          b = v + a * w,
          u = Math.exp(-w * time)
        x = to + (a + b * time) * u
        v = (v - w * b * time) * u
      }
      const pause = Math.max(0, Math.min(dt, delay - last))
      if (pause > 0) step(this.source, pause)
      step(goal, dt - pause)
      if (Math.abs(x - goal) < 0.00006 && Math.abs(v) < 0.001) {
        x = goal
        v = 0
      }
      if (x <= 0 || x >= 1) {
        v = 0
        x = clamp(x)
      }
      changed ||= x !== this.rows[j]
      this.rows[j] = x
      this.vel[j] = v
    }
    this.open = this.rows[0]
    return changed
  }
}
// An approaching player draws the curtain out of the way before reaching
// the rail. A fast-travel arrival inside the doorway always clears it.
export function insideBay(a, x, floor) {
  const dx = Math.abs(x - a.x),
    dz = Math.abs(curtainZ - a.z)
  return Math.abs(a.y - floor) < 0.68 && dx < 0.836 && dz < 3.083
}
