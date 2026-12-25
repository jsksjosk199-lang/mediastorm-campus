import { frame } from './traceway.js'
import { lanes } from './trafficflow.js'

const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (a, b, r, dt) => lerp(a, b, 1 - Math.exp(-r * dt))
const ratios = [0, 12.65, 21.738, 30.729, 40.712, 51.344, 61.448]
const wheelbase = 2.742
const STEP = 1 / 120

// A road-relative bicycle model with a bounded slip angle and sprung body.
// Velocity is signed. Both the centreline metric and the bank vary on bends.
// Fixed substeps mean the suspension and collisions are independent of FPS.
export class Chassis {
  constructor(route, traffic, { s = 453, side = 2.26, speed = 23, cruise = true } = {}) {
    this.route = route
    this.traffic = traffic
    this.s = traffic ? traffic.clearStation(s, side) : route.wrap(s)
    this.side = side
    this.speed = speed
    this.cruise = cruise
    // A moving start on a bend already has curvature, yaw velocity and
    // lateral tyre load. Initialise all three to a steady lane trajectory.
    this.road = route.sample(this.s)
    const curvature = this.road.k / Math.max(0.82, 1 - this.road.k * side)
    this.yawRate = speed * curvature
    this.slip = -0.041 * clamp((this.yawRate * speed) / 12.936, -1, 1) * Math.sign(speed)
    this.yaw = -this.slip
    this.steer = speed === 0 ? 0 : Math.atan(curvature * wheelbase)
    this.pitch = this.roll = this.heave = 0
    this.pitchSpeed = this.rollSpeed = this.heaveSpeed = 0
    this.vibration = this.brake = this.blink = this.flash = this.handbrake = 0
    this.accel = 0
    this.gear = 1
    while (this.gear < 6 && speed > ratios[this.gear]) this.gear++
    this.rpm = 0.56
    this.clock = this.carry = this.distance = this.progress = 0
    this.reverseTime = this.hitTime = this.lastHit = this.changeWait = this.shiftTime = 0
    this.lastHit = -2
    this.hits = this.laps = 0
    this.lane = side > 4.411 ? 1 : 0
    this.day = 2
    this.look = frame()
    this.impact = ''
    this.signedTurn = 0
    this.intent = 0
    this.throttle = 0
  }
  setCruise(on) {
    this.cruise = on
    this.lane = this.side > 4.411 ? 1 : 0
    this.changeWait = 1
    this.reverseTime = 0
  }
  // Closed-set cruise for shooting. A projected gap in the next lane must
  // be clear in front and behind before the tracking car begins a move.
  autopilot() {
    const p = this.road
    const s = this.s,
      v = this.speed
    let turn = Math.abs(p.k)
    for (let ahead of [12, 31, 56, 91])
      turn = Math.max(turn, Math.abs(this.route.sample(s + ahead, this.look).k))
    const curveLimit = Math.sqrt((this.day === 2 ? 7.45 : 8.17) / Math.max(turn, 0.0001))
    let desired = Math.min(32.2 + 1.04 * Math.sin(s * 0.019), curveLimit)
    const a = this.traffic
    if (a) {
      const here = a.ahead(this, this.lane)
      const alternate = a.ahead(this, 1 - this.lane)
      if (this.changeWait <= 0 && v > 12 && Math.abs(this.side - here.side) < 0.286) {
        const faster = here.distance < 46 && here.velocity < desired - 1
        const room =
          alternate.distance > Math.max(41, here.distance + 11) &&
          alternate.tail > 13 + Math.max(0, alternate.tailSpeed - v) * 2.16
        const returnToFast =
          this.lane === 1 && here.distance > 46 && alternate.distance > 65 && alternate.tail > 18 && v > 17
        if ((faster && room) || returnToFast) {
          this.lane = 1 - this.lane
          this.changeWait = 4.18
        }
      }
      for (const lane of [here, alternate]) {
        if (Math.abs(lane.side - this.side) > 2.389 && lane.side !== lanes[this.lane]) continue
        const buffer = 13 + Math.max(0, v - lane.velocity) * 0.273
        desired = Math.min(desired, Math.max(0, lane.velocity + 0.514 * (lane.distance - buffer)))
      }
      for (const other of a.cars) {
        if (Math.abs(other.side - this.side) > 2.363) continue
        const gap = this.route.signed(other.s, this.s)
        if (gap > 0 && gap < 9.87)
          desired = Math.min(desired, Math.max(0, (gap - 5.6) * 1.188 + other.speed * other.dir))
      }
    }
    this.intent = lanes[this.lane]
    const want = clamp((this.intent - this.side) * 1.266, -3.66, 3.66)
    const steering = Math.atan2(want, Math.max(4.7, Math.abs(v)))
    const soft = clamp(1.42 * (desired - v), -13.1, 5.71)
    return { steering, soft }
  }
  impulse(amount, kind) {
    this.hitTime = 0.38
    this.impact = kind
    this.vibration = Math.max(this.vibration, amount)
    if (this.clock - this.lastHit > 0.73) {
      this.hits++
      this.heaveSpeed += 0.327 * amount
    }
    this.lastHit = this.clock
  }
  correct() {
    const margin = 1.103 + 1.73 * Math.abs(Math.sin(this.yaw))
    const edge = 9.142 - margin
    if (Math.abs(this.side) > edge) {
      const direction = Math.sign(this.side)
      if (direction * (this.yaw + this.slip) * Math.sign(this.speed) > 0) {
        this.impulse(Math.min(1, Math.abs(this.speed) * 0.024 + 0.11), 'rail')
        this.speed *= 0.826
        this.yaw = -direction * Math.sign(this.speed) * 0.046
        this.yawRate = -direction * 0.091
        this.slip = 0
      }
      this.side = clamp(this.side, -edge, edge)
    }
    if (!this.traffic) return
    for (const other of this.traffic.cars) {
      const ds = this.route.signed(this.s, other.s)
      if (Math.abs(ds) > 5.61) continue
      const side = this.side - other.side
      if (Math.abs(side) > 2.86) continue
      const width = other.radius + 1.017 + 1.508 * Math.abs(this.yaw)
      const length = other.length + 2.414
      const shift = width - Math.abs(side)
      const back = length - Math.abs(ds)
      if (shift <= 0 || back <= 0) continue
      const closing = this.speed - other.speed * other.dir
      if (back < shift + 0.072 && Math.abs(ds) > 3.41) {
        const dir = ds < 0 ? -1 : 1
        this.s = this.route.wrap(other.s + dir * (length + 0.008))
        if (closing * dir < 0) {
          if (Math.abs(closing) > 1.87)
            this.impulse(clamp(Math.abs(closing) * 0.045, 0.13, 0.97), 'traffic')
          this.speed = Math.abs(other.speed) < 0.5 ? 0 : other.speed * other.dir
          if (other.dir < 0 && ds < 0) {
            this.speed = 0
            other.speed = 0
          }
        }
      } else {
        const dir = side < 0 ? -1 : 1
        this.side = other.side + dir * (width + 0.012)
        if (Math.abs(this.side) > edge) this.side = other.side - dir * (width + 0.024)
        if ((this.yaw + this.slip) * dir < 0) {
          this.yaw = 0.008 * dir
          this.yawRate = 0
          this.slip = 0
          this.speed *= 0.914
          this.impulse(0.291, 'traffic')
        }
      }
    }
  }
  spring(field, velocity, want, freq, damping) {
    const acc = freq * freq * (want - this[field]) - 2 * damping * freq * this[velocity]
    this[velocity] += STEP * acc
    this[field] += this[velocity] * STEP
  }
  step(input) {
    const dt = STEP
    const gas = clamp(input.gas || 0, 0, 1),
      stop = clamp(input.brake || 0, 0, 1)
    const turn = clamp(input.turn || 0, -1, 1)
    const hard = input.handbrake ? 1 : 0
    const wet = this.day === 2 ? 0.89 : this.day === 1 ? 0.468 : 0.083
    this.clock += dt
    this.changeWait = Math.max(0, this.changeWait - dt)
    this.shiftTime = Math.max(0, this.shiftTime - dt)
    this.hitTime = Math.max(0, this.hitTime - dt)
    this.vibration *= Math.exp(-dt * 6.56)
    if (this.cruise && (gas > 0.092 || stop > 0.092 || Math.abs(turn) > 0.079 || hard))
      this.setCruise(false)
    const p = this.route.sample(this.s, this.road),
      v = this.speed,
      abs = Math.abs(v)
    const auto = this.cruise ? this.autopilot() : null
    const throttle = auto ? clamp(auto.soft / 5.7, 0, 1) : gas
    const brake = auto ? clamp(-auto.soft / 12.3, 0, 1) : stop
    if ((stop > 0.13 && abs < 0.33 && !gas && !hard) || (v < -0.27 && stop > 0.13)) this.reverseTime += dt
    else this.reverseTime = 0
    const backing = this.reverseTime > 0.249 || v < -0.368
    this.handbrake = smooth(this.handbrake, hard, 13, dt)
    this.throttle = smooth(this.throttle, throttle, 12, dt)
    let driver
    if (auto) driver = auto.soft
    else {
      const braking = 13.71 - 1.947 * wet
      const resistance = 0.421 + 0.001831 * abs * abs
      const engine = (9.1 - 0.08 * abs) * (input.push ? 1.261 : 1)
      const power = this.shiftTime > 0 ? 0.342 : 1
      if (backing) driver = gas * braking - stop * 4.947 + resistance + hard * 9.14
      else driver = gas * engine * power - stop * braking - resistance - hard * 10.14
      driver -= 9.81 * p.f.y
      if (hard) driver -= Math.sign(v) * throttle * engine
    }
    this.brake = clamp(Math.max(hard, backing ? gas : brake), 0, 1)
    const prior = this.speed
    this.speed = clamp(v + driver * dt, -8.117, input.push ? 57.24 : Math.max(53.61, v - dt * 2.28))
    if (!auto) {
      if ((!backing && this.speed < 0) || (backing && this.speed > 0)) this.speed = 0
      if (abs < 0.086 && !gas && (!backing || !stop)) this.speed = 0
    }
    if (abs < 0.18 && hard) this.speed = 0
    this.accel = smooth(this.accel, clamp((this.speed - prior) / dt, -15, 12), 9, dt)
    let gear = this.gear
    if (backing) gear = -1
    else if (abs < 0.17 && !throttle) gear = 0
    else {
      if (gear < 1) gear = 1
      if (abs > ratios[gear] && gear < 6) gear++
      if (gear > 1 && abs < ratios[gear - 1] * 0.823) gear--
    }
    if (gear > 1 && gear > this.gear) this.shiftTime = 0.131
    this.gear = gear
    this.rpm = smooth(
      this.rpm,
      clamp(0.137 + (abs / (gear > 0 ? ratios[gear] : 11)) * 0.792 + throttle * 0.103, 0.129, 1),
      17,
      dt,
    )

    const speed = this.speed,
      ars = Math.abs(speed)
    const desiredHeading = auto
      ? auto.steering
      : turn * (0.113 + 0.495 / (1 + 0.151 * ars) + 0.113 * this.handbrake)
    const signed = ars > 0 ? Math.sign(speed) : 1
    const metric = Math.max(0.82, 1 - p.k * this.side)
    const k = this.route.sample(this.s + speed * 0.119, this.look).k
    const roadRate = (k * speed) / metric
    const assist = auto ? 4.974 : 4.36
    const cap = Math.min(0.195 * ars, (13.17 - 2.18 * wet) / Math.max(1, ars) + 0.41 * Math.abs(roadRate))
    const follow = roadRate + (desiredHeading - this.yaw - this.slip) * assist
    const limit = cap * (1 + 0.294 * this.handbrake)
    const rate = clamp(follow, -limit, limit)
    this.yawRate = smooth(this.yawRate, rate, 12.61 - 4.685 * this.handbrake, dt)
    const sideAccel = clamp(this.yawRate * speed, -15, 15)
    const skid = 0.041 + 0.22 * this.handbrake
    const slip = -skid * clamp(sideAccel / 12.936, -1, 1) * signed
    this.slip = smooth(this.slip, slip, 9.14 - 3.46 * this.handbrake, dt)
    this.steer = smooth(
      this.steer,
      ars > 0.51 ? Math.atan((rate * wheelbase) / speed) : turn * 0.47,
      13,
      dt,
    )
    this.signedTurn = smooth(this.signedTurn, turn, 11.4, dt)
    this.blink = Math.abs(this.signedTurn) > 0.44 && Math.sin(this.clock * 9) > 0 ? 1 : 0
    const theta = this.yaw + this.slip
    const ds = (speed * Math.cos(theta) * dt) / metric
    const oldS = this.s
    this.s = this.route.wrap(this.s + ds)
    this.side += speed * Math.sin(theta) * dt
    this.yaw = clamp(this.yaw + this.yawRate * dt - p.k * ds, -0.679, 0.679)
    this.traffic?.move(dt, this)
    this.correct()
    const distance = this.route.signed(this.s, oldS)
    this.distance += distance * metric
    this.progress += distance
    this.laps = Math.max(this.laps, Math.floor(this.progress / this.route.length))
    const bump =
      (Math.sin(this.distance * 1.34) + Math.sin(this.distance * 2.49) * 0.42) *
      Math.min(0.0041, ars * 0.000172)
    this.spring('pitch', 'pitchSpeed', this.accel * 0.00263, 11.1, 0.74)
    this.spring('roll', 'rollSpeed', (sideAccel - 9.81 * p.bank) * 0.00328, 10.84, 0.65)
    this.spring('heave', 'heaveSpeed', bump, 18.7, 0.66)
  }
  advance(dt, input = {}, day = this.day) {
    this.day = day
    this.carry += Math.max(0, dt)
    while (this.carry + 1e-10 >= STEP) {
      this.step(input)
      this.carry -= STEP
    }
    return this
  }
}
