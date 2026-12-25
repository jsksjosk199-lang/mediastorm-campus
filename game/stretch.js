import { V, T, PI, lerp, clamp } from './kit.js'
import { FLOOR, spots } from './data.js'
import { marks, soles } from './stretch-set.js'
import { beatAt, bar, stretchPose } from './stretch-pose.js'
import { radiansPerMetre } from './stride.js'
import { gymKit } from './gym-kit.js'
import { stowKit } from './detail-level.js'
import { $, kicker, tool, btn } from './hud.js'

const shots = ['四人广角', '前排双人', '斜侧合照']
const delay = [0.106, -0.079, -0.21, 0.043]
const approach = 2.236
const ease = T.MathUtils.smoothstep
function now(g) {
  const l = g.stretch
  return l.quiet ? l.still : (l.pause ?? g.t) - l.start
}
function place(actor, slot, time, mix = 1) {
  const m = marks[slot]
  actor.group.visible = true
  actor.group.position.set(m.x, FLOOR + soles, m.z)
  actor.group.rotation.set(0, -PI * 0.5, 0)
  const pose = beatAt(time + delay[slot])
  pose.lift *= mix
  pose.lean *= mix
  stretchPose(actor, time + 14.7, pose)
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
    const kit = [player, ...members.map((o) => o.actor)].map((actor) => ({
      actor,
      stowed: !!actor.mesh.userData.stowed,
    }))
    for (const { actor } of kit) stowKit(actor, true)
    const hangers = kit.map(({ actor }, i) => gymKit(actor, [1, 0, 2, 3][i]))
    this.stretch = {
      player,
      members,
      kit,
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
    <span aria-live="polite">${shots[l.shot]}</span>
    ${btn('castView', '换机位', 'outline', 'view', 'V')}
    ${btn('castPhoto', '拍照', 'outline', 'camera', 'F')}
    ${btn('joinCast', action, 'primary', icon, 'E')}
   </section>`
    this.redraw = true
  },
  stretchView() {
    const l = this.stretch
    const aspect = this.camera.aspect
    const narrow = clamp((1.142 - aspect) * 1.862, 0, 1)
    let fov
    if (l.shot === 0) {
      fov = (360 / PI) * Math.atan(Math.max(0.655, 0.738 / aspect))
      this.focus = {
        x: -39.812,
        y: FLOOR + 0.751,
        z: 37.439,
        yaw: -PI / 2,
        pitch: lerp(-0.2488, -0.091, narrow),
        fov,
      }
    } else {
      const duo = l.shot === 1
      const eye = duo ? V(-38.326, FLOOR + 1.422, 37.553) : V(-38.543, FLOOR + 1.928, 40.369)
      const target = duo
        ? V(-36.4, FLOOR + 1.403 - 0.193 * narrow, 36.712)
        : V(-35.749, FLOOR + 1.071, 37.844)
      fov = (360 / PI) * Math.atan(duo ? Math.max(0.318, 0.567 / aspect) : Math.max(0.425, 0.707 / aspect))
      this.focus = this.lookBetween(eye, target, fov)
    }
    this.focus.allowPlayer = true
    this.photoLens = Math.round(10.125 / Math.tan((fov * PI) / 360))
  },
  joinPose() {
    const l = this.stretch
    l.player.group.visible = l.join !== undefined
    if (!l.player.group.visible) return
    const clock = now(this)
    const dt = clock - l.join
    if (dt < approach) enter(l.player, dt)
    else place(l.player, 1, clock, ease(dt, approach, approach + 0.765))
  },
  stretchCast() {
    const l = this.stretch,
      time = now(this)
    for (const o of this.staff) o.actor.group.visible = false
    for (let i = 0; i < 3; i++) place(l.members[i].actor, [0, 2, 3][i], time)
  },
  stretchAction(key) {
    if (this.mode !== 'stretch' || key === 'fullscreen') return false
    const l = this.stretch
    if (key === 'joinCast') {
      if (l.join === undefined) l.join = l.quiet ? -100 : now(this)
      else if (l.quiet) l.still = l.still > bar ? l.still - bar : l.still + bar
      else if (l.pause === undefined) l.pause = this.t
      else {
        l.start += this.t - l.pause
        l.pause = undefined
      }
      this.stretchPage()
      this.cameraPose(0, true)
    }
    if (key === 'castView') {
      l.shot = (l.shot + 1) % shots.length
      this.stretchPage()
      this.cameraPose(0, true)
    }
    if (key === 'castPhoto') {
      this.cameraPose(0, true)
      this.draw(0)
      const item = this.gallery.take()
      if (item) {
        const time = now(this)
        const sync =
          l.join !== undefined &&
          time - l.join > approach + 0.73 &&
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
    for (const { actor, stowed } of l.kit) stowKit(actor, stowed)
    for (const o of l.members) {
      o.actor.group.position.set(o.x, o.y + 0.016, o.z)
      o.actor.group.rotation.y = o.angle
    }
    this.world.gymScreen.visible = false
    this.photoLens = l.oldLens
    this.stretch = null
  },
}
