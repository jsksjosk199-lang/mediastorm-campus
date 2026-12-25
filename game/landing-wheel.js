// Metres and seconds throughout. In the park, the carriage that serves as
// a camera platform follows the same suspension as all of the moving cars.
export const WHEEL = Object.freeze({
  x: 153.42,
  y: 31.39,
  z: 193.08,
  r: 27.92,
  floor: 2.502,
  hub: 1.817,
  cars: 30,
})
export const DOCK = WHEEL.y - WHEEL.r - WHEEL.floor
export const ROUND = Math.PI * 2
export const PITCH = ROUND / WHEEL.cars
const clamp = (t) => Math.min(1, Math.max(0, t))
const sin = Math.sin,
  cos = Math.cos
const id = (k) => ((k % WHEEL.cars) + WHEEL.cars) % WHEEL.cars
export function fromAngle(a, length = WHEEL.r, out = {}) {
  out.x = length * sin(a)
  out.y = -length * cos(a)
  return out
}
export function carrier(index, turn, speed = 0, accel = 0, to = {}) {
  const angle = index * PITCH + turn
  const s = sin(angle),
    c = cos(angle)
  const r = WHEEL.r
  to.angle = angle
  to.x = r * s
  to.y = -r * c
  // A hanging compartment is level in a uniform gravitational field.
  // Effective gravity includes the acceleration of the pivot. The swing
  // is small even on a compressed sightseeing run. The roll is independent
  // of the height of the camera or the display refresh rate.
  const k = -(r * c * accel - r * s * speed * speed)
  const l = 9.80665 + r * (s * accel + c * speed * speed)
  to.roll = Math.atan2(k, l)
  return to
}
export function seatLocation(cabin, x, y, z, out = {}) {
  const s = sin(cabin.roll),
    c = cos(cabin.roll)
  out.x = WHEEL.x + cabin.x + c * x - s * y
  out.y = WHEEL.y + cabin.y + s * x + c * y
  out.z = WHEEL.z + z
  return out
}
export const cabinAtDock = (turn) => id(-Math.round(turn / PITCH))

// Angle is the integral of a smoothed trapezoidal speed profile. Depart,
// look down on the market, and brake back to exactly the same dock.
export function roundTrip(clock, duration = 78, ramp = 6.5) {
  const rate = ROUND / (duration - ramp)
  if (clock <= 0) return { turn: 0, speed: 0, acceleration: 0 }
  if (clock >= duration) return { turn: ROUND, speed: 0, acceleration: 0 }
  const end = clock > duration * 0.5
  const t = end ? duration - clock : clock
  const x = clamp(t / ramp)
  const speed = rate * x * x * (3 - 2 * x)
  const a = (rate * (6 * x - 6 * x * x)) / ramp
  const turn = rate * (t < ramp ? ramp * (x * x * x - 0.5 * x * x * x * x) : t - 0.5 * ramp)
  return { turn: end ? ROUND - turn : turn, speed, acceleration: end ? -a : a }
}

export class Rim {
  constructor() {
    this.turn = 0
    this.speed = ROUND / 314
    this.acceleration = 0
    this.mode = 'free'
    this.last = null
    this.clock = 0
    this.board = 0
    this.gap = 0
  }
  get seat() {
    return carrier(this.board, this.turn, this.speed, this.acceleration)
  }
  align() {
    this.base = -this.board * PITCH
    this.turn = this.base
    this.speed = this.acceleration = 0
  }
  // Called on arrival at the ticket gate. Select the next car at the low
  // point so no proxy cabin or swap of pivot is needed for the ride.
  queue() {
    if (this.mode !== 'free') return
    this.board = cabinAtDock(this.turn)
    this.offset = this.turn - Math.round(this.turn / PITCH) * PITCH
    this.mode = 'loading'
    this.clock = 0
  }
  go(duration = 78) {
    if (this.mode === 'free') this.queue()
    this.align()
    this.duration = duration
    this.mode = 'ride'
    this.clock = 0
    this.gap = 0
  }
  resume() {
    this.speed = ROUND / 314
    this.acceleration = 0
    this.mode = 'free'
    this.gap = 0
  }
  update(time) {
    const dt = this.last === null ? 0 : Math.max(0, time - this.last)
    this.last = time
    this.clock += dt
    if (this.mode === 'free') {
      this.turn = (this.turn + dt * this.speed) % ROUND
      this.gap = 0
    } else if (this.mode === 'loading') {
      const x = clamp(this.clock / 2.6)
      const ramp = x * x * (3 - 2 * x)
      this.turn = -this.board * PITCH + this.offset * (1 - ramp)
      this.speed = (-this.offset * x * (6 - 6 * x)) / 2.6
      this.acceleration = 0
      this.gap = clamp((this.clock - 2.63) / 0.86)
    } else if (this.mode === 'ride') {
      const data = roundTrip(this.clock, this.duration)
      this.turn = this.base + data.turn
      this.speed = data.speed
      this.acceleration = data.acceleration
      if (this.clock >= this.duration) this.mode = 'landed'
    } else if (this.mode === 'landed') {
      this.gap = clamp((this.clock - this.duration) / 0.84)
    }
  }
}
