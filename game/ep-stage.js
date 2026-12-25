import { Bench } from './camera-kit.js'
import { PI } from './kit.js'
import { waterfront, renderExterior } from './waterfront.js'
import { framePose } from './ep-move.js'

function tabletop(g, v) {
  const b = (g.bench ??= new Bench(g))
  if (!b.lens || b.lens.name !== v.prime + ' mm') b.choose(v.prime, false)
  const { cam, lens, scene, base, sun } = b
  if (lens.position.z !== 7.92 || lens.rotation.z !== 0) sun.shadow.needsUpdate = true
  lens.position.set(0, 0, 7.92)
  lens.rotation.z = 0
  lens.userData.wheel.rotation.z = ((0.5 + 2 * Math.log2(1 / v.opening)) * PI) / 8
  for (const o of lens.userData.optics) o.uniforms.opening.value = v.opening
  const distance = 563
  const a = v.heading,
    e = v.elev,
    c = Math.cos(e) * distance
  const h = (lens.userData.front * v.height) / v.zoom
  const plane = lens.userData.length + 7.92 + 1.044
  cam.position.set(c * Math.sin(a), Math.sin(e) * distance, plane + c * Math.cos(a))
  cam.near = 110
  cam.far = 2252
  cam.fov = (360 / PI) * Math.atan((0.5 * h) / distance)
  cam.rotation.set(-e, a, v.roll, 'YXZ')
  cam.setViewOffset(16, 9, v.dx * 16, v.dy * 9, 16, 9)
  cam.updateMatrixWorld()
  base.material.opacity = Math.max(0, Math.min(0.71, e * 4.47 + 0.124))
  g.renderer.toneMappingExposure = 1.012 * v.shade
  g.renderer.render(scene, cam)
}

export function camera(g, v) {
  const c = g.camera
  if (c.view?.enabled) c.clearViewOffset()
  c.aspect = 16 / 9
  c.position.set(v.x, v.y, v.z)
  c.rotation.set(-v.pitch, v.yaw, v.roll, 'YXZ')
  c.near = v.near
  c.fov = v.fov
  c.updateProjectionMatrix()
  c.updateMatrixWorld()
}

export function wheelClock(m, v) {
  m.board = 0
  m.last = v.time
  if (v.clock === undefined) {
    m.mode = 'free'
    m.turn = 0.01 + v.t * 0.084
    m.gap = 0
    m.speed = 0.084
    m.acceleration = 0
  } else {
    m.mode = 'ride'
    m.duration = 78
    m.base = 0
    m.gap = 0
    m.clock = v.clock
  }
  m.update(v.time)
}

export const previewWidth = (g) => [832, 1088, 1440][g.quality]
export class Soundstage {
  constructor(g, episode) {
    this.episode = episode
    this.g = g
    this.walk = g.state
    this.time = g.t
    this.movement = g.district.wheel.motion
    this.before = { ...this.movement }
    this.pick = waterfront(g)
    this.door = g.world.doors.find((d) => Math.abs(d.x + 7.781) < 0.01 && Math.abs(d.z - 12.6) < 0.01)
    this.previous = g.scriptView
    this.hadLight = g.world.headlights.visible
    g.state = { ...g.state }
    g.actorShadows?.off()
    this.width = 0
    this.last = -1
    this.resize()
  }
  resize(width = previewWidth(this.g)) {
    this.width = width
    const g = this.g
    g.renderer.setPixelRatio(1)
    g.renderer.setSize(width, (width * 9) / 16, false)
    g.camera.aspect = 16 / 9
    g.camera.updateProjectionMatrix()
    g.redraw = true
  }
  frame(i, m, k, values) {
    const g = this.g,
      r = g.renderer
    const v = framePose(i, m, k, values)
    if (i !== 1 && g.state.day !== m.day) g.changeDay(m.day)
    const previous = r.toneMappingExposure
    g.t = v.time
    try {
      if (i === 1) tabletop(g, v)
      else {
        r.toneMappingExposure = previous * v.shade
        if (i === 0) {
          // A clean set, no unpredictable walk-ons. Recompute the same door
          // position for a reverse scrub as for a forward move.
          g.scriptView = { ...v, cleanSet: true }
          this.door?.sync(v.x, v.z, v.y, 0, true, v.door)
          g.world.headlights.visible = m.day !== 0
          g.cameraPose(0, true)
          camera(g, v)
          g.draw(0)
        } else {
          camera(g, v)
          wheelClock(this.movement, v)
          g.actorShadows?.off()
          const cleared = g.clearSet
          g.clearSet = false
          try {
            g.district.wheel.swapPlate(this.episode?.plate)
            renderExterior(g, this.pick(g.camera.position))
          } finally {
            g.district.wheel.swapPlate(2)
            g.clearSet = cleared
          }
        }
      }
    } finally {
      r.toneMappingExposure = previous
      g.t = this.time
    }
    this.last = i
    return v
  }
  dispose() {
    if (this.released) return
    this.released = true
    const g = this.g
    Object.assign(this.movement, this.before)
    g.world.headlights.visible = this.hadLight
    g.t = this.time
    const day = g.state.day
    g.state = this.walk
    if (day !== this.walk.day) g.changeDay(this.walk.day)
    g.scriptView = this.previous
    for (const d of g.world.doors) d.sync(this.walk.x, this.walk.z, this.walk.y, 1, true)
    g.resize()
    g.cameraPose(0, true)
    g.redraw = true
  }
}
