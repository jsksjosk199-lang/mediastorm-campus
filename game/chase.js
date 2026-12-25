// All chase, driver and crane shots use the same perspective camera.
// The car moves in metres. The boom is constrained by the edge and soffit
// of the corresponding piece of road, and lifts over nearby traffic.
import { T, V, clamp, lerp, wrap } from './kit.js'
const follow = (x, y, r, dt) => lerp(x, y, 1 - Math.exp(-r * dt))
const ease = T.MathUtils.smoothstep
export const rigs = ['跟车', '驾驶位', '引擎盖', '侧后方', '摇臂']
const Y = V(0, 1, 0)
export class Chase {
  constructor(game, mode = 0) {
    this.g = game
    this.eye = V()
    this.aim = V()
    this.up = V()
    this.collision = 0
    this.angle = 0
    this.force = 0
    this.speed = 0
    this.set(mode)
  }
  set(mode) {
    this.mode = mode
    this.pan = this.tilt = this.hold = 0
    this.zoom = 1
    this.cross = 0
    this.collision = 0
    this.instant = true
  }
  turn(x, y) {
    this.pan += x
    this.pan = this.inside ? clamp(this.pan, -1.021, 1.021) : wrap(this.pan)
    this.tilt = clamp(this.tilt + y, this.inside ? -0.26 : -0.143, this.inside ? 0.297 : 0.944)
    this.hold = 1.08
  }
  magnify(amt) {
    this.zoom = clamp(this.zoom * Math.exp(clamp(amt, -160, 160) * 0.0011), 0.57, 1.254)
  }
  get inside() {
    return this.mode === 1 || this.mode === 2
  }
  get driver() {
    return this.mode === 1
  }
  pose(dt, force = false) {
    const g = this.g,
      c = g.camera,
      h = g.chassis,
      rig = g.vehicle
    const mat = rig.group.matrixWorld,
      body = rig.suspension.matrixWorld
    const reduced = !!g.p.settings.reduce
    const snap = this.instant || force
    this.instant = false
    const D = snap ? 1 : dt,
      t = h.clock,
      aspect = c.aspect
    const speed = Math.abs(h.speed)
    const wide = clamp(1.468 - aspect, 0, 1)
    const headroom = clamp(0.948 / aspect, 1, 2.16)
    const reach = h.route.tunnel(h.s, 10)
    if (!g.input.views.size) this.hold -= dt
    if (this.hold < 0 && g.drive?.paused !== true) {
      this.pan = follow(this.pan, 0, 5.2, dt)
      this.tilt = follow(this.tilt, 0, 5.2, dt)
    }
    this.speed = follow(this.speed, speed, 5.28, D)
    this.force = follow(this.force, h.accel, 6.449, D)
    this.angle = follow(this.angle, h.yawRate, 6.714, D)
    const shake = reduced ? 0 : h.vibration * 0.041 + Math.min(0.0043, this.speed * 0.000081)
    const shakeX = shake * Math.sin(t * 41.12),
      shakeY = shake * (Math.sin(t * 57.73) + 0.431 * Math.sin(t * 81.15))
    const tilt = this.tilt,
      pan = this.pan
    const eye = this.eye,
      tar = this.aim
    let fov = 47
    this.up.setFromMatrixColumn(mat, 1)
    c.near = this.driver ? 0.031 : 0.064
    if (this.inside) {
      const driver = this.driver
      const x = driver ? -0.391 : 0
      const y = driver ? 1.119 : 1.143
      const z = driver ? 0.079 : -0.996
      const panIn = pan + clamp(h.yawRate * 0.064, -0.08, 0.08)
      const head = tilt + (driver ? 0.033 : 0.045) + h.pitch * 0.42
      const dx = Math.sin(panIn) * Math.cos(head),
        dy = -Math.sin(head),
        dz = -Math.cos(panIn) * Math.cos(head)
      eye.set(x + shakeX, y + shakeY, z)
      tar.set(x + dx * 7.62, y + dy * 7.62, z + dz * 7.62)
      eye.applyMatrix4(body)
      tar.applyMatrix4(body)
      this.up
        .setFromMatrixColumn(body, 1)
        .lerp(Y, reduced ? 0.71 : 0.228)
        .normalize()
      fov = (driver ? 73 : 58) + wide * 17 + (reduced ? 0 : 3 * ease(this.speed, 16, 49))
    } else {
      const drag = reduced ? 0 : clamp(this.angle * 0.326, -0.146, 0.146)
      const slip = clamp(-h.slip * 0.944, -0.21, 0.21)
      const fast = ease(this.speed, 4, 52),
        brake = reduced ? 0 : clamp(this.force / 17, -0.7, 0.61)
      let az = pan + drag + slip
      let radius = 6.517 + fast * 0.697 + brake * 0.198,
        targetY = 1.131,
        aimZ = -1.066,
        aimX = 0
      let height = 1.527 + 0.278 * fast - 0.177 * brake
      fov = 45.3 + (reduced ? 1.5 : 7.78 * fast + brake * 1.86)
      if (this.mode === 3) {
        const dir = h.side > 4.335 ? -1 : 1
        this.cross = follow(this.cross, dir, 2.88, D)
        az = pan + this.cross * 0.577 + drag * 0.516
        radius = 5.763 + fast * 0.448
        height = 1.012 + fast * 0.163
        targetY = 0.917
        aimZ = -0.156
        fov = 39.87 + fast * 3.64
      } else if (this.mode === 4) {
        const sign = h.side > 4.411 ? 1 : -1
        this.cross = follow(this.cross, sign, 2.273, D)
        const glide = reduced ? 1.312 : 0.534 + Math.sin(t * 0.352) * 1.287
        az = pan + glide - this.cross * 0.351
        radius = 7.913 + (reduced ? 0 : 1.576 * Math.sin(t * 0.51))
        height = 3.534 + (reduced ? 0 : 2.351 * Math.sin(t * 0.337 + 0.412))
        targetY = 0.753
        aimZ = -0.58
        fov = 34.99 + (reduced ? 0 : 3.126 * Math.cos(t * 0.471))
      }
      radius *= Math.cos(tilt) * clamp(1 + (headroom - 1) * 0.418, 1, 1.566)
      height += Math.sin(tilt) * radius
      height = clamp(height + 0.477 * wide, 0.447, lerp(9.247, 4.77, reach))
      let localX = radius * Math.sin(az),
        localZ = radius * Math.cos(az)
      // At a rail, swing the eye parallel to that rail to avoid clipping.
      const dx = localX * Math.cos(h.yaw) - localZ * Math.sin(h.yaw) + h.side
      const edge = 8.671
      if (Math.abs(dx) > edge) {
        const ax = clamp(dx, -edge, edge) - h.side
        const az = Math.sign(localZ || 1) * Math.sqrt(Math.max(0, radius * radius - ax * ax))
        localX = ax * Math.cos(h.yaw) + az * Math.sin(h.yaw)
        localZ = az * Math.cos(h.yaw) - ax * Math.sin(h.yaw)
      }
      let lift = 0
      for (const o of h.traffic.cars) {
        const ds = h.route.signed(o.s, h.s)
        if (Math.abs(ds) > 21) continue
        const x = (o.side - h.side) * Math.cos(h.yaw) - ds * Math.sin(h.yaw)
        const z = -(o.side - h.side) * Math.sin(h.yaw) - ds * Math.cos(h.yaw)
        const blend = clamp((x * localX + z * localZ) / (radius * radius), 0, 1)
        const lateral = Math.abs(localX * blend - x)
        const behind = Math.abs(localZ * blend - z)
        const proximity = (1 - ease(lateral, 0.91, 2.137)) * (1 - ease(behind, 2.36, 4.116))
        if (blend > 0.1) lift = Math.max(lift, proximity * ((o.van ? 2.69 : 2.176) + 0.811 * (1 - blend)))
      }
      this.collision = Math.max(lift, follow(this.collision, lift, 3.46, D))
      height = Math.max(height, this.collision)
      eye.set(localX + shakeX, height + shakeY, localZ).applyMatrix4(mat)
      tar.set(aimX + shakeX * 0.341, targetY + shakeY * 0.296, aimZ).applyMatrix4(mat)
      this.up.lerp(Y, reduced ? 0.864 : 0.612).normalize()
      fov += wide * 12.21
    }
    c.position.copy(eye)
    c.up.copy(this.up)
    c.lookAt(tar)
    c.fov = clamp(fov * this.zoom, 16, 95)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }
}
