import { nightShots, nightAlbum, sequenceAt, framed } from './gala-book.js'
import { T } from './kit.js'
import { Chassis } from './chassis.js'
import { trackingCar } from './coupe.js'
import { AirCam } from './aircam.js'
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
  KeyG: 'air',
  KeyL: 'gala',
  Digit6: 'lens5',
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
  'KeyC',
])
export class Drive {
  constructor(g, zone = 2, day = 2, mode = 0) {
    this.g = g
    this.road = g.district.route
    this.flow = g.district.traffic.flow
    this.walkState = g.state
    this.oldNear = g.camera.near
    this.scenePick = waterfront(g)
    this.air = null
    this.chase = new Chase(g, mode)
    this.paused = false
    this.bare = false
    this.dirty = true
    this.taking = false
    this.lastShot = -1
    this.have = collected(g.p.album)
    this.gala = null
    this.night = nightAlbum(g.p.album)
    this.lastLaps = 0
    this.zone = zone
    this.hour = day
  }
  start(fly = false) {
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
    if (fly === 'show') this.openGala()
    else if (fly) this.fly(true)
    this.tick(0)
    g.prev = 0
  }
  get onSet() {
    return !!(this.gala && this.air)
  }
  get takes() {
    return this.onSet ? this.night : this.have
  }
  get liveCue() {
    return this.gala ? sequenceAt(this.g.t - this.gala.start) : -1
  }
  get exposed() {
    const cue = this.liveCue
    return cue >= 0 && framed(this.air, cue, this.g.t - this.gala.start) ? cue : -1
  }
  openGala() {
    const g = this.g
    this.gala = { start: g.t, day: g.state.day, flying: !!this.air }
    g.changeDay(2)
    this.fly(true)
    this.panel.tip(
      matchMedia('(pointer:coarse)').matches
        ? '拍齐三幕 · 轻触上方提示换场'
        : '拍齐三幕  ·  F 拍照，Z 下一幕，H 隐藏界面',
      4600,
    )
  }
  endGala(changeDay = false) {
    const { day, flying } = this.gala
    this.gala = null
    this.g.changeDay(changeDay ? 0 : day)
    if (this.air && this.air.subject === 6) this.fly(flying || changeDay)
    this.g.vehicle.driverRig.reverse.cut()
    this.panel.controls()
    this.panel.status = ''
  }
  setCue(i) {
    if (!nightShots[i]) return
    this.menu(false)
    if (!this.gala) this.openGala()
    if (!this.air) this.fly(true)
    this.gala.start = this.g.t - nightShots[i].time
    this.air.select(6, i)
    this.lastShot = -1
    this.panel.tip(nightShots[i].direction + '  ·  F 拍照')
  }
  fly(value) {
    const g = this.g
    this.dirty = true
    g.input.clear()
    g.vehicle.driverRig.reverse.cut()
    if (value) {
      this.air = new AirCam(g, this.gala ? 6 : 0)
      g.chassis.setCruise(true)
      this.panel.tip(
        matchMedia('(pointer:coarse)').matches
          ? '拖动环绕 · 轻触跟拍可自由飞行'
          : 'WASD 推拉环绕　空格 / C 升降　P 自由飞行',
        4760,
      )
    } else {
      this.air = null
      g.vehicle.group.visible = true
      this.chase.instant = true
      this.panel.tip('回到摄影车  ·  自动巡航中')
    }
    this.panel.aerial(value)
    this.panel.controls()
  }
  place(s, mode = 0, speed = 24) {
    if (this.air) this.fly(false)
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
    const cmd = code === 'KeyC' && this.air ? null : actions[code]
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
      vertical:
        +(keys.has('Space') || pad.includes('ascend')) - +(keys.has('KeyC') || pad.includes('descend')),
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
      const unit = this.air ? 4 : locationOf(h.s),
        rig = this.air ? 5 : this.chase.mode
      const i = this.air ? -1 : opportunity(h.s, rig)
      const event = this.onSet ? this.exposed : -1
      const data = g.gallery.take({
        gala: event,
        unit,
        rig,
        take: i >= 0,
        subject: this.air?.locked ? this.air.subject : 5,
      })
      if (!data) return
      this.lastShot = h.clock
      this.have = collected(g.p.album)
      this.night = nightAlbum(g.p.album)
      g.hud.flash()
      const tag =
        event >= 0
          ? nightShots[event].name + '  ✓'
          : this.air
            ? '江面航拍 · ' + this.air.label
            : i < 0
              ? sets[unit].name + ' · ' + rigs[rig]
              : assignments[i].name + '  ✓'
      this.panel.print(data.photo, tag, this.takes.every(Boolean))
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
      if (this.air) return this.fly(false)
      return this.close()
    }
    if (act === 'hide') return this.hide(!this.bare)
    if (act === 'map') return this.menu(!this.panel.shown)
    if (act === 'pause') return this.panel.shown ? this.menu(false) : this.pause(!this.paused)
    if (act === 'album') {
      this.close()
      return g.album()
    }
    if (act === 'gala') {
      if (this.panel.shown) this.menu(false)
      if (!this.gala) return this.openGala()
      if (!this.air) return this.fly(true)
      return this.endGala()
    }
    if (act === 'focus' && this.onSet) return this.setCue(Math.max(0, this.night.indexOf(0)))
    if (act.startsWith('cue')) return this.setCue(n)
    if (act === 'edit' && this.takes.every(Boolean)) {
      const ids = this.takes.slice()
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
    if (act === 'air') {
      if (this.panel.shown) this.menu(false)
      return this.fly(!this.air)
    }
    if (act === 'quality') {
      g.setQuality((g.quality + 1) % 3)
      g.keep()
      this.panel.tip(['轻量画质', '标准画质', '电影画质'][g.quality])
      this.panel.controls()
      return
    }
    if (act === 'day') {
      if (this.gala) return this.endGala(true)
      g.changeDay((g.state.day + 1) % 3)
      g.vehicle.driverRig.reverse.cut()
      this.panel.controls()
      return
    }
    if (this.panel.shown) return
    const air = this.air
    if (air) {
      if (act === 'auto') {
        air.toggle()
        this.panel.tip(air.locked ? '重新跟拍  ·  ' + air.label : '自由飞行  ·  拖动转向，P 恢复跟拍')
        return
      }
      if (act === 'reset' || act === 'view' || act.startsWith('lens') || act === 'prev' || act === 'next') {
        const modes = this.gala ? [0, 1, 2, 3, 4, 6] : [0, 1, 2, 3, 4]
        const j =
          act === 'reset'
            ? air.subject
            : act.startsWith('lens')
              ? modes[n]
              : modes[(modes.indexOf(air.subject) + (act === 'prev' ? modes.length - 1 : 1)) % modes.length]
        if (j === undefined) return
        air.select(j, j === 6 && act === 'reset' ? air.cue : 0)
        this.panel.tip(air.label + '  ·  拖动环绕')
        return
      }
    }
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
    const rig = this.air || this.chase
    rig.turn(-dx * s.look, dy * s.look * (s.invert ? -1 : 1))
    this.dirty = true
  }
  magnify(n) {
    const rig = this.air || this.chase
    rig.magnify(n)
    this.dirty = true
  }
  tick(dt) {
    const g = this.g,
      h = g.chassis
    if (this.paused && !this.dirty && !g.redraw) return
    if (this.paused) dt = 0
    const cruise = h.cruise
    const hits = h.hits
    const input = this.paused ? {} : this.input()
    h.advance(dt, this.air ? {} : input, g.state.day)
    if (cruise && !h.cruise) this.panel.tip('已接管  ·  P 恢复巡航')
    if (!this.air && h.hits > hits)
      this.panel.tip(h.impact === 'traffic' ? '注意车距' : '碰到护栏  ·  R 回正')
    if (h.laps > this.lastLaps) {
      this.lastLaps = h.laps
      if (!this.air)
        this.panel.tip('第 ' + h.laps + ' 圈完成  ·  ' + (h.hits ? h.hits + ' 次碰撞' : '零碰撞'))
    }
    g.t += dt
    h.driver = !this.air && this.chase.driver
    g.vehicle.place(h)
    g.vehicle.wetGlass.update(h, h.driver, this.gala ? 0 : g.state.day, g.t, g.quality, g.p.settings.reduce)
    if (this.air) {
      this.air.pose(dt, false, input)
      g.vehicle.group.visible = g.camera.position.distanceToSquared(g.vehicle.group.position) < 156 * 156
      if (!g.vehicle.group.visible) g.district.street.cars[0].w = 0
    } else this.chase.pose(dt)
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
