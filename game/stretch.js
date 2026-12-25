import { T, PI, lerp, clamp } from './kit.js'
import { FLOOR, spots } from './data.js'
import { marks, soles } from './stretch-set.js'
import { beatAt, bar, stretchPose, delay } from './stretch-pose.js'
import { radiansPerMetre } from './stride.js'
import { tracksuit } from './gym-kit.js'
import { watchPractice } from './passers.js'
import { rehearsal, elapsed, dropFollow } from './follow-take.js'
import { gymFrame, shots } from './stretch-frame.js'
import { $, kicker, tool, btn } from './hud.js'

const approach = 2.236
const ease = T.MathUtils.smoothstep
function place(actor, slot, time, live, mix = 1) {
  const m = marks[slot]
  actor.group.visible = true
  actor.group.position.set(m.x, FLOOR + soles, m.z)
  actor.group.rotation.set(0, -PI * 0.5, 0)
  const pose = beatAt(time + delay[slot])
  if (pose.up) pose.up *= mix
  pose.lift *= mix
  pose.lean *= mix
  stretchPose(actor, live + 14.7, pose)
}
function enter(actor, dt) {
  // Cross the free side of both mats, then turn towards the camera.
  // Decelerate the last step and walk the remaining centimetres up the mat.
  const p = clamp(dt / approach, 0, 1)
  const t = p < 0.76 ? p / 0.88 : 1 - (1 - p) ** 2 / (2 * 0.24 * 0.88)
  const m = marks[1]
  const x = m.x - 0.985 * (1 - ease(t, 0.31, 1)),
    z = m.z + (1 - t) * 3.656
  const turn = ease(t, 0.829, 1),
    body = -PI - 0.461 * Math.sin(PI * ease(t, 0.31, 1))
  const travel = t * 3.809
  actor.group.position.set(x, FLOOR + lerp(0.012, soles, ease(t, 0.645, 0.876)), z)
  actor.group.rotation.set(0, lerp(body, -PI * 0.5, turn), 0)
  const speed = 1.932 * clamp((1 - p) / 0.24, 0, 1)
  actor.pose(dt + 14.7, travel * radiansPerMetre(speed), speed, turn * (1 - turn), 0, { handsFree: true })
}
export const Stretch = {
  openStretch() {
    this.stroll?.release()
    const point = spots.find((p) => p.action === 'stretch')
    this.warp({ ...point, yaw: PI * 0.587, pitch: 0.221 })
    this.open('stretch')
    const player = this.population.player[this.state.role]
    const members = ['li', 'yan', 'lin'].map((id) => this.staff.find((o) => o.id === id))
    const visitor =
      this.buddy && !members.includes(this.buddy) ? this.buddy : this.staff.find((o) => o.id === 'zhi')
    const guests = [visitor, this.staff.find((o) => o.id === (visitor.id === 'ke' ? 'zhi' : 'ke'))]
    const actors = [player, ...members.map((o) => o.actor), ...guests.map((o) => o.actor)]
    const hangers = actors.map((actor, i) => tracksuit(actor, [1, 0, 2, 3, 4, 5][i]))
    this.stretch = {
      player,
      guests,
      members,
      hangers,
      shot: 0,
      start: this.t - 2.42,
      quiet: !!this.p.settings.reduce,
      still: 2.638,
      oldLens: this.photoLens,
    }
    this.world.gymScreen.visible = true
    this.stretchPage()
    this.cameraPose(0, true)
    this.keep()
  },
  stretchPage() {
    const l = this.stretch,
      el = $('overlay')
    const waiting = l.join === undefined
    const action = waiting ? '站进空位' : l.quiet ? '换一边' : l.pause === undefined ? '定格' : '继续'
    const icon = waiting ? 'walk' : l.quiet ? 'view' : l.pause === undefined ? 'pause' : 'play'
    el.className = 'watchback windowRest'
    el.hidden = false
    el.innerHTML = `<div class="watchTop">${kicker('role', '三号楼　/　工间操合照')}${tool('close', 'x', '离开健身区', 'Esc')}</div>
   <section class="restActions" role="dialog" aria-label="工间操合照">
    <span id="castCaption" aria-live="polite">${shots[l.shot]}</span>
    ${btn('castView', '换机位', 'outline', 'view', 'V')}
    ${l.quiet ? '' : btn('castFollow', l.follow === undefined ? '跟拍' : '手动', 'outline', l.follow === undefined ? 'play' : 'view', 'G')}
    ${btn('castPhoto', '拍照', 'outline', 'camera', 'F')}
    ${btn('joinCast', action, 'primary', icon, 'E')}
   </section>`
    this.redraw = true
  },
  stretchView() {
    const l = this.stretch,
      cut = rehearsal(this)
    if (l.shot !== cut.shot) {
      l.shot = cut.shot
      const title = $('castCaption')
      if (title) title.textContent = shots[l.shot]
    }
    if (cut.finished) {
      dropFollow(this)
      this.stretchPage()
    }
    this.focus = gymFrame(
      this.stretch.shot,
      this.camera.aspect,
      beatAt(cut.time).up,
      this.stretch.player.look.tall * 1.782,
    )
    const fov = this.focus.fov
    this.focus.allowPlayer = true
    this.photoLens = Math.round(10.125 / Math.tan((fov * PI) / 360))
  },
  joinPose() {
    const l = this.stretch
    l.player.group.visible = l.join !== undefined
    if (!l.player.group.visible) return
    const live = elapsed(this)
    const dt = live - l.join
    if (dt < approach) enter(l.player, dt)
    else place(l.player, 1, rehearsal(this).time, live, ease(dt, approach, approach + 0.765))
  },
  stretchCast() {
    const l = this.stretch,
      time = rehearsal(this).time
    for (const o of this.staff) o.actor.group.visible = false
    for (let i = 0; i < 3; i++) place(l.members[i].actor, [0, 2, 3][i], time, elapsed(this))
    for (let i = 0; i < 2; i++) watchPractice(l.guests[i].actor, i, time)
  },
  stretchAction(key) {
    if (this.mode !== 'stretch' || key === 'fullscreen') return false
    const l = this.stretch
    if (key === 'joinCast') {
      if (l.join === undefined) l.join = l.quiet ? -100 : elapsed(this)
      else if (l.quiet) l.still = l.still > bar ? l.still - bar : l.still + bar
      else if (l.pause === undefined) l.pause = this.t
      else {
        l.start += this.t - l.pause
        l.pause = undefined
      }
      this.stretchPage()
      this.cameraPose(0, true)
    }
    if (key === 'castFollow' && !l.quiet) {
      if (l.follow !== undefined) dropFollow(this)
      else {
        if (l.pause !== undefined) {
          l.start += this.t - l.pause
          l.pause = undefined
        }
        l.follow = elapsed(this)
        l.shot = 1
      }
      this.stretchPage()
      this.cameraPose(0, true)
    }
    if (key === 'castView') {
      dropFollow(this)
      l.shot = (l.shot + 1) % shots.length
      this.stretchPage()
      this.cameraPose(0, true)
    }
    if (key === 'castPhoto') {
      this.cameraPose(0, true)
      this.draw(0)
      const item = this.gallery.take()
      if (item) {
        const time = rehearsal(this).time
        const sync =
          l.join !== undefined &&
          elapsed(this) - l.join > approach + 0.73 &&
          delay.every((offset) => beatAt(time + offset).lean > 0.93)
        this.hud.flash()
        this.hud.hint(sync ? '四个人，刚好同一拍！已存到相册' : '照片已存到相册', 'camera', 1650)
      }
    }
    return true
  },
  leaveStretch() {
    const l = this.stretch
    if (!l) return
    for (const restore of l.hangers) restore()
    for (const o of [...l.members, ...l.guests]) {
      o.actor.group.position.set(o.x, o.y + 0.016, o.z)
      o.actor.group.rotation.y = o.angle
    }
    this.world.gymScreen.visible = false
    this.photoLens = l.oldLens
    this.stretch = null
  },
}
