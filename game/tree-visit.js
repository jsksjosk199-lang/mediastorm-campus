import { glanceAtLens } from './sight-line.js'
import { PI, V, clamp, blob } from './kit.js'
import { FLOOR } from './data.js'
import { $, kicker, btn, tool } from './hud.js'
import { stowKit } from './detail-level.js'
import { gripHand } from './pinch.js'
import { pullAt, pullLens, stepAt, stoolX, fullZ, seatedAt } from './stool-path.js'
import { stoolBend, onStool, placePalm, resetStool } from './stool-pose.js'

const marks = ['树下侧面', '隔桌对坐', '树和天窗']
const lens = (deg, aspect, safe) =>
  (360 / PI) * Math.atan(Math.tan((deg * PI) / 360) * Math.max(1, safe / aspect))

// Use the normal seated mode, including V/F/E on the keyboard and the
// touch controls. The avatar stays out of the first-person hand shot.
export class IslandVisit {
  constructor(g, side) {
    this.island = true
    this.g = g
    this.side = side
    this.x = stoolX(side)
    this.bay = g.world.islandStools[side === -1 ? 0 : 1]
    this.player = g.population.player[g.state.role]
    stowKit(this.player, true)
    this.hand = gripHand(this.player.mesh.material, -side)
    this.hand.mount.userData.noBake = true
    this.hand.mount.name = '方凳拉手'
    g.scene.add(this.hand.mount)
    this.contact = blob(0.231, 0.082)
    this.contact.material = this.contact.material.clone()
    this.contact.rotation.set(0, 0, side * 0.127)
    this.bay.group.add(this.contact)
    this.at = g.t
    this.oldLens = g.photoLens
    this.shot = 0
    this.photoAt = -100
    this.leaving = false
    this.completed = false
    this.elapsed = 0
    this.step()
    this.page()
  }
  page() {
    const el = $('overlay')
    el.className = 'watchback windowRest atIsland'
    el.hidden = false
    const close = tool('close', 'x', '回到过道', 'Esc')
    el.innerHTML = `<div class="watchTop">${kicker('coffee', '5 号楼　/　树下见')}${close}</div>
      <section class="restActions" role="dialog" aria-label="树下歇脚">
        <span aria-live="polite">${marks[this.shot]}</span>
        ${btn('restView', '换机位', 'outline', 'view', 'V')}
        ${btn('restPhoto', '拍照', 'outline', 'camera', 'F')}
        ${btn('restRise', '起身', 'outline', 'walk', 'E')}
        ${btn('restGym', '问然然', 'primary', 'pin', 'G')}
      </section>`
    el.querySelector('.restActions').hidden = this.leaving || !this.completed
    this.g.redraw = true
  }
  step() {
    const g = this.g
    const elapsed = g.t - this.at
    const now = this.leaving ? this.from - elapsed : g.p.settings.reduce ? seatedAt : elapsed
    if (this.leaving && (g.p.settings.reduce || now <= 0)) {
      const ask = this.ask
      g.close()
      if (ask) g.interact('ran')
      return
    }
    const before = this.elapsed
    this.elapsed = clamp(now, 0, seatedAt)
    this.motion = pullAt(this.elapsed)
    const p = this.motion
    this.bay.move(p.z, p.wheel)
    placePalm(this.hand, this.side, p)
    this.contact.visible = !p.cut && p.grip > 0.15
    this.contact.material.opacity = 0.382 * p.grip ** 3
    this.contact.position.set(this.side * (-0.024 + (1 - p.grip) * 0.101), 0.346, 0.2194)
    this.pose = stoolBend(p.bend, this.player.look.tall, this.leaving)
    if (g.p.settings.reduce) this.completed = true
    if (!this.completed && this.elapsed === seatedAt) {
      this.completed = true
      this.page()
    }
    if (!g.p.settings.reduce) {
      if ((before < 0.24 && now >= 0.24) || (before > 1.05 && now <= 1.05)) {
        g.sound.play('friction', 0.063, 0.734)
      }
      if (before < 2.281 && now >= 2.281) g.sound.play('bump', 0.064, 0.869)
    }
  }
  frame() {
    const g = this.g,
      a = g.camera.aspect,
      p = this.motion
    const aim = (dx, y, dz, tx, ty, tz, fov, safe) => {
      const angle = safe ? lens(fov, a, safe) : fov
      g.focus = g.lookBetween(
        V(this.x + this.side * dx, FLOOR + y, dz),
        V(this.x + this.side * tx, FLOOR + ty, tz),
        angle,
      )
      // A taller screen needs extra preview space. Preserve the planned
      // horizontal shot and its lens when saving the 16:9 photograph.
      g.photoLens = clamp(Math.round(10.125 / Math.tan((fov * PI) / 360)), 14, 135)
    }
    if (!p.cut) {
      // The handle, fingers and wheels all use the same displacement curve.
      const [x, y, z, tx, ty, tz, fov] = pullLens(this.elapsed, a)
      aim(x, y, p.z + z, tx, ty, p.z + tz, fov)
      return
    }
    const settle = stepAt(p.bend, 0, 0.87)
    if (!this.shot) {
      aim(
        2.246,
        1.428 - 0.21 * settle,
        fullZ - 1.331,
        -0.162,
        0.975 - 0.172 * settle,
        fullZ - 0.333,
        44.5,
        0.746,
      )
    } else if (this.shot === 1) {
      aim(0.231, 1.317, fullZ - 1.388, -0.004, 1.048, fullZ - 0.134, 38.6, 0.809)
    } else {
      aim(1.725, 1.583, fullZ + 3.991, -1.132, 2.063, -0.417, 53, 0.746)
    }
    g.focus.allowPlayer = true
  }
  draw() {
    if (!this.motion.cut) return
    const dt = this.g.t - this.photoAt
    const look = this.shot === 1 ? 1 : this.shot === 2 ? 0 : clamp(1 - (dt - 0.48) * 2.13, 0, 1)
    onStool(this.player, this.side, this.pose, this.g.t, look, this.shot)
    glanceAtLens(this.player, this.g.camera.position, look)
  }
  action(key) {
    if (key === 'fullscreen') return false
    if (this.leaving) return true
    const g = this.g
    if (key === 'restRise' || key === 'restGym') {
      this.ask = key === 'restGym'
      this.leaving = true
      this.from = this.elapsed
      this.at = g.t
      this.page()
      this.step()
      return true
    }
    if (!this.completed) return true
    if (key === 'restView') {
      this.shot = (this.shot + 1) % marks.length
      this.page()
      g.cameraPose(0, true)
    }
    if (key === 'restPhoto') {
      this.photoAt = g.t
      g.cameraPose(0, true)
      g.draw(0)
      if (g.gallery.take()) {
        g.hud.flash()
        g.hud.hint('树下的照片已存到相册', 'camera', 1380)
      }
    }
    return true
  }
  release() {
    stowKit(this.player, false)
    resetStool(this.bay)
    this.hand.release()
    this.contact.removeFromParent()
    this.contact.material.dispose()
    this.g.photoLens = this.oldLens
  }
}
