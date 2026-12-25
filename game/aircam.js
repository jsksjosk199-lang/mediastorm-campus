import { MathUtils, Vector3 } from 'three'
const { clamp } = MathUtils
const V = () => new Vector3()
const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x))
import { Airspace, low, high } from './airspace.js'
import { nightShots } from './gala-book.js'
import { waterY } from './riverway.js'

export const airNames = ['白鹭号', '江港货轮', '快艇', '巡游艇', '逐光桥畔', '自由航拍', '天鲸夜航']
// Metres relative to the subject, then aim height and vertical field of view.
const angles = [
  [32.55, 11.2, 26, 4.2, 46],
  [-36, 13, 29, 3.84, 49],
  [19, 7.2, 7, 1.45, 48],
  [-6, 6.2, -20, 2.04, 48],
  [105, 118, 89, 22, 49],
]
export class AirCam {
  constructor(g, subject = 0) {
    this.g = g
    this.space = new Airspace(g.district.route)
    this.eye = V()
    this.aim = V()
    this.velocity = V()
    this.previous = V()
    this.move = V()
    this.wish = V()
    this.space.update(g.t)
    this.select(subject)
  }
  get label() {
    return airNames[this.locked ? this.subject : 5]
  }
  get altitude() {
    return this.eye.y - waterY
  }
  get lens() {
    return 10.125 / Math.tan((this.field * Math.PI) / 360)
  }
  select(n, cue = 0) {
    this.cue = cue
    this.subject = n
    this.locked = true
    this.ship = this.space.closest(n)
    const [x, h, z, level, fov] = n === 6 ? nightShots[cue].pose : angles[n]
    this.distance = Math.hypot(x, z)
    this.height = h + waterY
    this.level = level
    this.heading = Math.atan2(-x, z)
    this.pitch = 0
    this.field = fov
    this.hold = this.g.p.settings.reduce || n === 6 ? Infinity : 2.9
    this.space.cut()
    this.move.set(0, 0, 0)
    this.velocity.set(0, 0, 0)
    this.instant = true
  }
  toggle() {
    if (!this.locked) return this.select(this.subject, this.cue)
    this.locked = false
    const a = this.aim,
      p = this.eye
    this.heading = Math.atan2(a.x - p.x, p.z - a.z)
    this.pitch = Math.atan2(a.y - p.y, Math.hypot(a.x - p.x, a.z - p.z))
    this.move.set(0, 0, 0)
  }
  turn(x, y) {
    this.heading = wrap(this.heading + x)
    if (this.locked) {
      this.height = clamp(this.height + y * this.distance, low, high)
      this.hold = Infinity
    } else this.pitch = clamp(this.pitch - y, -1.548, 1.357)
  }
  magnify(amt) {
    this.field = clamp(this.field * Math.exp(clamp(amt, -185, 185) * 0.00124), 9, 72)
  }
  pose(dt, _force = false, input = {}) {
    const g = this.g,
      c = g.camera,
      p = this.eye,
      a = this.aim
    this.space.update(g.t)
    this.previous.copy(p)
    const x = input.turn || 0,
      z = (input.gas || 0) - (input.brake || 0),
      up = input.vertical || 0
    const speed = input.push ? 62 : 17.9
    const accel = 1 - Math.exp(-7.81 * dt)
    this.wish.set(x, up, z).clampLength(0, 1).multiplyScalar(speed)
    this.move.lerp(this.wish, accel)
    const delta = this.move
    if (this.locked) {
      if (this.ship && Math.abs(this.ship.x) > 654) {
        const next = this.space.closest(this.subject)
        if (next !== this.ship) {
          this.ship = next
          this.instant = true
          this.space.cut()
        }
      }
      if (x || z || up) this.hold = Infinity
      this.hold -= dt
      const auto = this.hold > 0 ? 0 : this.subject === 4 ? -0.063 : 0.056
      this.heading = wrap(this.heading + (auto - delta.x / Math.max(15, this.distance)) * dt)
      this.height = clamp(this.height + delta.y * dt, low, high)
      this.distance = clamp(
        this.distance - delta.z * dt,
        this.ship ? this.ship.boat.config.width * 0.87 + 2.6 : 35,
        this.subject === 6 ? 350 : 231,
      )
      if (this.ship) a.set(this.ship.x, waterY + this.level, this.ship.z)
      else if (this.subject === 6) a.set(0, waterY + this.level, 362)
      else a.set(405, waterY + this.level, 364)
      p.set(
        a.x - Math.sin(this.heading) * this.distance,
        this.height,
        a.z + Math.cos(this.heading) * this.distance,
      )
      this.space.resolve(p, true)
    } else {
      const sin = Math.sin(this.heading),
        cos = Math.cos(this.heading)
      p.x += (delta.z * sin + delta.x * cos) * dt
      p.z += (-delta.z * cos + delta.x * sin) * dt
      p.y += delta.y * dt
      this.space.resolve(p, false)
      a.set(sin * Math.cos(this.pitch), Math.sin(this.pitch), -cos * Math.cos(this.pitch)).add(p)
    }
    if (dt > 0 && !this.instant)
      this.velocity
        .subVectors(p, this.previous)
        .multiplyScalar(1 / dt)
        .clampLength(0, 68)
    else if (this.instant) this.velocity.set(0, 0, 0)
    this.instant = false
    c.position.copy(p)
    c.near = 0.124
    c.up.set(0, 1, 0)
    c.lookAt(a)
    // Preserve the subject on narrow screens by expanding vertically.
    const vertical =
      2 * Math.atan(Math.tan((this.field * Math.PI) / 360) * clamp(1.367 / c.aspect, 1, 2.44))
    c.fov = clamp((vertical * 180) / Math.PI, 9, 94)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }
}
