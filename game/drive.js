import { T } from './kit.js'
import { Chassis } from './chassis.js'
import { trackingCar } from './coupe.js'
import { Chase, rigs } from './chase.js'
import { UnitPanel } from './unit-panel.js'
import { sets, locationOf, assignments, opportunity, collected } from './roadbook.js'

// Two render lists share the actual outdoor meshes. Long shots to the north
// still see the campus. The stage interiors and the crew simulation are
// suspended while the camera unit is on location.
function waterfront(g) {
  const far = new T.Scene(),
    near = new T.Scene()
  const exterior =
    /主体结构|侧高窗|自动移门|玻璃厂房|廊顶天窗|金属立面|天窗|^水院 · 门廊|^园区 · |^街道与河面|^庭院 · |^树林 · |^远景 · /
  const base = g.scene
  far.userData.distant = true
  far.children.push(g.light.dome, g.district.parent)
  // All primary passes share fog and the campus light layout. Crossing
  // back into view of the gate then needs no new car or road programs.
  for (const o of base.children) {
    if (o.isLight || o.type === 'Object3D') far.children.push(o)
    if (o.isLight || o.type === 'Object3D' || far.children.includes(o) || exterior.test(o.name))
      near.children.push(o)
  }
  far.environment = near.environment = base.environment
  far.fog = near.fog = base.fog
  return (eye) => {
    far.environmentIntensity = near.environmentIntensity = base.environmentIntensity
    return eye.z < 236 && Math.abs(eye.x) < 352 ? near : far
  }
}
const actions = {
  Escape: 'leave',
  KeyJ: 'quit',
  KeyP: 'auto',
  KeyV: 'view',
  KeyC: 'view',
  KeyN: 'day',
  KeyT: 'day',
  KeyH: 'hide',
  KeyM: 'map',
  KeyF: 'shot',
  KeyE: 'shot',
  KeyB: 'map',
  KeyQ: 'quality',
  Slash: 'map',
  F1: 'map',
  KeyR: 'reset',
  Enter: 'pause',
  NumpadEnter: 'pause',
  KeyO: 'album',
  Digit1: 'lens0',
  Digit2: 'lens1',
  Digit3: 'lens2',
  Digit4: 'lens3',
  Digit5: 'lens4',
  BracketLeft: 'prev',
  BracketRight: 'next',
  KeyZ: 'focus',
  Equal: 'zoomIn',
  Minus: 'zoomOut',
}
const held = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ShiftLeft',
  'ShiftRight',
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
])
export class Drive {
  constructor(g, zone = 2, day = 2, mode = 0) {
    this.g = g
    this.road = g.district.route
    this.flow = g.district.traffic.flow
    this.walkState = g.state
    this.oldNear = g.camera.near
    this.scenePick = waterfront(g)
    this.chase = new Chase(g, mode)
    this.paused = false
    this.bare = false
    this.dirty = true
    this.taking = false
    this.lastShot = -1
    this.have = collected(g.p.album)
    this.lastLaps = 0
    this.zone = zone
    this.hour = day
  }
  start() {
    const g = this.g,
      d = g.district
    if (!g.vehicle) g.vehicle = trackingCar(g, d.reflectSet, d.route, d.street, d.waves)
    g.vehicle.group.visible = true
    g.open('drive')
    g.drive = this
    g.state = { ...this.walkState }
    g.changeDay(this.hour)
    document.body.classList.add('motoring')
    g.speed = 0
    this.panel = new UnitPanel(this)
    this.place(sets[this.zone].entry, this.chase.mode)
    this.panel.open()
    this.tick(0)
    g.prev = 0
  }
  place(s, mode = 0, speed = 24) {
    const g = this.g
    const h = (g.chassis = new Chassis(this.road, this.flow, { s, speed, cruise: true }))
    h.day = g.state.day
    g.vehicle.driverRig.reverse.cut()
    this.chase.set(mode)
    this.lastLaps = 0
    this.dirty = true
    this.lastShot = -1
    g.input.clear()
  }
  close() {
    const g = this.g
    this.panel.dispose()
    g.vehicle.group.visible = false
    g.vehicle.driverRig.reverse.active = false
    g.vehicle.wetGlass.release()
    g.district.street.cars[0].w = 0
    g.state = this.walkState
    g.changeDay(this.walkState.day)
    g.drive = g.chassis = null
    document.body.classList.remove('motoring')
    g.camera.up.set(0, 1, 0)
    g.camera.near = this.oldNear
    g.close()
    g.cameraPose(0, true)
    g.draw(0)
    g.prev = 0
  }
  keydown(e) {
    const code = e.code
    const cmd = actions[code]
    if (!cmd && !held.has(code)) return
    e.preventDefault()
    if (e.repeat) return
    if (cmd) this.g.action('unit:' + cmd)
    else if (!this.paused) this.g.input.keys.add(code)
  }
  input() {
    const { keys, held } = this.g.input
    const pad = [...held.values()]
    const down = (a, b, c) => keys.has(a) || keys.has(b) || pad.includes(c)
    return {
      turn: +down('KeyD', 'ArrowRight', 'right') - down('KeyA', 'ArrowLeft', 'left'),
      gas: +down('KeyW', 'ArrowUp', 'accelerate'),
      brake: +down('KeyS', 'ArrowDown', 'brake'),
      handbrake: keys.has('Space') || pad.includes('park'),
      push: down('ShiftLeft', 'ShiftRight', 'boost'),
    }
  }
  pause(value) {
    this.paused = value
    this.g.input.clear()
    this.g.prev = 0
    this.dirty = true
  }
  menu(value) {
    this.pause(value)
    this.panel.map(value)
  }
  photo() {
    const g = this.g,
      h = g.chassis
    if (this.taking || this.panel.shown || Math.abs(h.clock - this.lastShot) < 0.179) return
    this.taking = true
    try {
      if (this.dirty) this.tick(0)
      const unit = locationOf(h.s),
        rig = this.chase.mode
      const i = opportunity(h.s, rig)
      const data = g.gallery.take({ unit, rig, take: i >= 0 })
      if (!data) return
      this.lastShot = h.clock
      this.have = collected(g.p.album)
      g.hud.flash()
      const tag = i < 0 ? sets[unit].name + ' · ' + rigs[rig] : assignments[i].name + '  ✓'
      this.panel.print(data.photo, tag, this.have.every(Boolean))
      this.dirty = true
    } finally {
      this.taking = false
    }
  }
  action(act) {
    const g = this.g,
      h = g.chassis
    if (!act) return
    this.dirty = true
    const n = Number(act.slice(-1))
    if (act === 'quit') return this.close()
    if (act === 'leave') {
      if (this.panel.shown) return this.menu(false)
      if (this.bare) return this.hide(false)
      if (this.paused) return this.pause(false)
      return this.close()
    }
    if (act === 'hide') return this.hide(!this.bare)
    if (act === 'map') return this.menu(!this.panel.shown)
    if (act === 'pause') return this.panel.shown ? this.menu(false) : this.pause(!this.paused)
    if (act === 'album') {
      this.close()
      return g.album()
    }
    if (act === 'edit' && this.have.every(Boolean)) {
      const ids = this.have.slice()
      this.close()
      return g.editPage(ids)
    }
    if (act.startsWith('mark') && sets[n]) {
      this.menu(false)
      this.place(sets[n].entry)
      return
    }
    if (act === 'focus' || act.startsWith('take')) {
      const i = act === 'focus' ? Math.max(0, this.have.indexOf(0)) : n
      const task = assignments[i]
      if (!task) return
      this.menu(false)
      this.place(task.entry, task.mode, 19.57)
      this.panel.tip(task.direction + '  ·  按 F 拍摄')
      return
    }
    if (act === 'quality') {
      g.setQuality((g.quality + 1) % 3)
      g.keep()
      this.panel.tip(['轻量画质', '标准画质', '电影画质'][g.quality])
      this.panel.controls()
      return
    }
    if (act === 'day') {
      g.changeDay((g.state.day + 1) % 3)
      g.vehicle.driverRig.reverse.cut()
      this.panel.controls()
      return
    }
    if (this.panel.shown) return
    if (act === 'auto') {
      h.setCruise(!h.cruise)
      this.panel.tip(h.cruise ? '自动巡航  ·  方向键可随时接管' : '手动驾驶  ·  W 加速，S 刹车')
      return
    }
    if (act === 'reset') {
      this.place(h.s, this.chase.mode, 13)
      this.panel.tip('已回到顺行车道')
      return
    }
    if (act === 'shot') return this.photo()
    if (act === 'view' || act.startsWith('lens')) {
      const index = act === 'view' ? (this.chase.mode + 1) % rigs.length : n
      if (!rigs[index]) return
      this.chase.set(index)
      this.panel.tip(rigs[index] + '  ·  拖动环顾')
      return
    }
    if (act === 'zoomIn' || act === 'zoomOut') this.magnify(act === 'zoomIn' ? -140 : 140)
    if (act === 'next' || act === 'prev') {
      const j = (locationOf(h.s) + (act === 'prev' ? -1 : 1) + sets.length) % sets.length
      this.place(sets[j].entry, this.chase.mode)
    }
  }
  hide(bare) {
    if (this.panel.shown) this.menu(false)
    this.bare = bare
    this.panel.hide(bare)
  }
  look(dx, dy) {
    if (this.panel.shown) return
    const g = this.g
    const s = g.p.settings
    this.chase.turn(-dx * s.look, dy * s.look * (s.invert ? -1 : 1))
    this.dirty = true
  }
  magnify(n) {
    this.chase.magnify(n)
    this.dirty = true
  }
  tick(dt) {
    const g = this.g,
      h = g.chassis
    if (this.paused && !this.dirty && !g.redraw) return
    if (this.paused) dt = 0
    const cruise = h.cruise
    const hits = h.hits
    h.advance(dt, this.paused ? {} : this.input(), g.state.day)
    if (cruise && !h.cruise) this.panel.tip('已接管  ·  P 恢复巡航')
    if (h.hits > hits) this.panel.tip(h.impact === 'traffic' ? '注意车距' : '碰到护栏  ·  R 回正')
    if (h.laps > this.lastLaps) {
      this.lastLaps = h.laps
      this.panel.tip('第 ' + h.laps + ' 圈完成  ·  ' + (h.hits ? h.hits + ' 次碰撞' : '零碰撞'))
    }
    g.t += dt
    h.driver = this.chase.driver
    g.vehicle.place(h)
    g.vehicle.wetGlass.update(h, h.driver, g.state.day, g.t, g.quality, g.p.settings.reduce)
    this.chase.pose(dt)
    this.draw()
    this.panel.update()
    this.dirty = false
    g.redraw = false
    g.lastDraw = g.t
  }
  draw() {
    const g = this.g,
      c = g.camera
    this.scene = this.scenePick(c.position)
    g.frustum.setFromProjectionMatrix(
      g.cameraMatrix.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse),
    )
    g.world.moveStreet?.(g.t, c.position, false)
    g.light.update(g.t, c)
    g.district.update(g, false)
    // The campus sun is static. Preserve its previous map out of sight,
    // but never overwrite it with an empty list of bridge casters.
    const sun = g.light.sun.shadow
    const update = sun.needsUpdate
    if (sun.map && this.scene.userData.distant) sun.needsUpdate = false
    try {
      const depth = g.composite()
      g.vehicle.wetGlass.display(depth)
    } finally {
      if (this.scene.userData.distant && update) sun.needsUpdate = true
    }
  }
}
