// In game metres. The letterboard is estimated from two visitor views,
// one at the glass doors and one across the sunken lounge. In the latter,
// the centre pier hides the middle of the nine bays.
export const barScreen = Object.freeze({
  centre: -18.618,
  width: 10.956,
  face: 30.95,
  head: 3.145,
  drop: 1.964,
  glyph: 2.15,
  glyphHeight: 0.614,
  count: 88,
  gap: 0.018,
  pier: -18.594,
  z: 32.834,
  breadth: 0.495,
  thickness: 0.571,
  atRest: 1,
  open: 0.065,
})
export const nameplate = 'STORMBASE'
export const pitch = barScreen.width / nameplate.length
export const letterX = (index) => barScreen.centre + (index - 4) * pitch

// The printed material is inextensible. Use distance along the strip, not a
// vertical scale. Beyond the headrail, the roll follows a spiral inside the
// hood. Each turn has enough radial separation to clear the previous layer.
const radius = 0.129
const k = 0.005 / (2 * Math.PI)
const excess = radius - 0.045
export const lip = (val) => barScreen.head - val * barScreen.drop

// Distance on an Archimedean spiral from the lip. Integrate the magnitude
// of the tangent, then invert it with two Newton corrections.
function primitive(r) {
  return (r * Math.hypot(r, k) + k * k * Math.asinh(r / k)) / (2 * k)
}
const zero = primitive(radius)
export function fold(t, r = {}) {
  if (t <= 0) {
    r.y = barScreen.head + t
    r.z = barScreen.face
    r.ny = 0
    r.nz = 1
    return r
  }
  let a = (2 * t) / (radius + Math.sqrt(Math.max(excess * excess, radius * radius - 2 * k * t)))
  for (let i = 0; i < 2; i++) {
    const edge = radius - a * k
    a += (t - (zero - primitive(edge))) / Math.hypot(edge, k)
  }
  const inside = radius - k * a,
    ca = Math.cos(a),
    sa = Math.sin(a),
    slope = 1 / Math.hypot(inside, k)
  r.y = barScreen.head + inside * sa
  r.z = barScreen.face + inside * ca - radius
  r.ny = (inside * sa + k * ca) * slope
  r.nz = (inside * ca - k * sa) * slope
  return r
}

// Half-pitch stations retain a separate crease and broad face for each
// slat. The material coordinate of a letter never changes while opening.
export function slat(row, amount, result = {}) {
  const edge = barScreen.drop * (1 - amount - row / (barScreen.count * 2))
  const r = fold(edge, result)
  if (row % 2) {
    r.z += 0.00188 * r.nz
    r.y += 0.00188 * r.ny
  }
  return r
}

// The requested direction can change between frames. Limit the acceleration
// and brake before the end stops. Split at the turning point, cruise speed and braking point so hits at
// different frame rates describe the same travel.
export class ShutterDrive {
  constructor(open = false) {
    this.reset(open)
  }
  reset(open) {
    this.value = open ? barScreen.open : barScreen.atRest
    this.velocity = 0
    return this.value
  }
  advance(open, dt) {
    const goal = open ? barScreen.open : barScreen.atRest
    if (!(dt > 0) || !Number.isFinite(dt) || (this.value === goal && !this.velocity)) return this.value
    const a = 2.6,
      limit = 0.695
    const dir = open ? -1 : 1
    let dist = (goal - this.value) * dir
    let speed = dir * this.velocity
    // A reversal first decelerates to rest under the same bounded acceleration.
    if (speed < 0) {
      const stop = -speed / a
      const h = Math.min(stop, dt)
      dist -= h * (speed + 0.5 * a * h)
      speed = h === stop ? 0 : speed + a * h
      dt -= h
    }
    if (dt > 0) {
      const peak = Math.min(limit, Math.sqrt(Math.max(0, a * dist + 0.5 * speed * speed)))
      if (speed < peak) {
        const ramp = (peak - speed) / a
        const h = Math.min(dt, ramp)
        dist -= h * (speed + 0.5 * a * h)
        speed = h === ramp ? peak : speed + a * h
        dt -= h
      }
      // What is left after setting aside the braking distance is the cruise.
      if (dt > 0 && speed > 0) {
        const coast = Math.max(0, (dist - (speed * speed) / (2 * a)) / speed)
        const h = Math.min(dt, coast)
        dist -= h * speed
        dt -= h
      }
      if (dt > 0) {
        if (dt >= speed / a) return this.reset(open)
        speed -= a * dt
        dist = (speed * speed) / (2 * a)
      }
    }
    this.velocity = dir * speed
    this.value = Math.max(barScreen.open, Math.min(barScreen.atRest, goal - dir * dist))
    return this.value
  }
}

// Service counter, model coordinates. The glass doors and the opposite
// steps give two views of the same outer edges. Preserve the walking strip
// between the shutters and the equipment, including the host's standing mark.
export const service = Object.freeze({
  left: -23.164,
  right: -14.017,
  customerZ: 33.125,
  aisleZ: 32.427,
  topY: 1.175,
  jamb: 0.438,
  returnWidth: 0.295,
})
