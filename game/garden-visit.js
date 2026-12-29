import { downloadUrl } from './gallery.js'
import { T, V, PI, clamp } from './kit.js'
import { $, kicker, btn, tool } from './hud.js'
import { stowKit } from './detail-level.js'
import { benchSeat, topY } from './south-walk.js'
import { craneView, craneSeconds } from './bench-camera.js'
import { pausePose } from './rest-pose.js'
import { stoolBend } from './stool-pose.js'
import { seatTop, stepAt } from './stool-path.js'

const sitTime = 1.268
// Per outfit: extra hip lift in mm relative to the showroom stool and
// the two palm offsets in mm above the thighs. The feet are still planted
// on the paving by the two-link solver. See qa/garden-fit.mjs.
const contact = [
  { lift: 9.98, palm: [135.48, 145.13] },
  { lift: 10.5, palm: [126.81, 122.62] },
  { lift: 11.84, palm: [135.05, 128.27] },
  { lift: 10.76, palm: [137.93, 138.23] },
  { lift: 11.15, palm: [128.82, 138.55] },
  { lift: 10.02, palm: [136.47, 141.28] },
]

export function benchPose(u, scale, leaving, style) {
  const pose = stoolBend(u, scale, leaving)
  const { lift, palm } = contact[style]
  pose.hipHeight += (topY - seatTop + lift * 0.001) * stepAt(u, 0.044, 0.789)
  pose.palmMm = palm
  return pose
}
const q = new T.Quaternion(),
  from = new T.Quaternion(),
  aim = new T.Euler()
const axis = V(),
  front = V(0, 0, 1)
function pupil(player) {
  const p = player.b.iris.position
  return axis.set(p.x, p.y - 0.057, 0.012).normalize()
}
// Face the far end of the colonnade. Limit the turn of the neck by
// finishing the glance with the eyes as the hips settle.
function watchDoorway(player, pose, t) {
  const { head, iris } = player.b
  const turn = stepAt(pose.recline, 0.023, 0.987)
  if (turn <= 0) return
  iris.position.x += (-0.00177 - iris.position.x) * turn
  iris.position.y += (0.05736 - iris.position.y) * turn
  const yaw = -0.736 + 0.038 * Math.cos(t * 0.473 + player.look.style)
  const pitch = -0.204 + 0.018 * Math.sin(t * 0.914)
  head.parent.getWorldQuaternion(q).invert()
  q.multiply(from.setFromEuler(aim.set(pitch, PI + yaw, 0, 'YXZ')))
  q.multiply(from.setFromUnitVectors(pupil(player), front))
  head.quaternion.slerp(q, turn)
}
export function seatedEye(player) {
  const eye = player.b.iris.getWorldPosition(V())
  const look = pupil(player).applyQuaternion(player.b.head.getWorldQuaternion(q))
  return {
    x: eye.x,
    y: eye.y,
    z: eye.z,
    yaw: Math.atan2(-look.x, -look.z),
    pitch: -Math.asin(clamp(look.y, -1, 1)),
  }
}

export function onBench(player, pose, t, high) {
  pausePose(player, pose, t, 0, 0)
  const { x, z, sx, sz, yaw } = benchSeat
  const d = pose.reach - 0.066
  player.group.position.set(x + sx * d, 0, z + sz * d)
  player.group.rotation.set(0, PI + yaw, 0)
  watchDoorway(player, pose, t + high * 0.74)
}

// The camera moves independently. The player's walking checkpoint stays
// in front of the bench, even if the page is reloaded half-way up.
export class GardenVisit {
  constructor(g) {
    this.g = g
    this.outdoor = true
    this.player = g.population.player[g.state.role]
    this.oldLens = g.photoLens
    this.vertical = false
    this.first = false
    this.above = false
    this.level = 0
    this.bend = g.p.settings.reduce ? 1 : 0
    this.since = g.t
    this.leaving = false
    this.pose = benchPose(this.bend, this.player.look.tall, false, this.player.look.style)
    stowKit(this.player, true)
    this.page()
  }
  page() {
    const el = $('overlay')
    el.className = 'watchback windowRest southSeat' + (this.vertical ? ' upright' : '')
    el.hidden = false
    const close = tool('close', 'x', '回到步道', 'Esc')
    const place = this.above ? '园区全景' : this.first ? '坐着看三号楼' : '三号楼前'
    const crops =
      this.leaving || this.bend < 1
        ? ''
        : `<div class="cropSwitch" role="group" aria-label="选画幅，B 键切换">
        <button data-act="cropWide" aria-pressed="${!this.vertical}">16:9 横图</button>
        <button data-act="cropVertical" aria-pressed="${this.vertical}">9:16 竖图</button>
        <kbd>B</kbd>
      </div>`
    el.innerHTML = `<div class="watchTop">${kicker('coffee', '三号楼　/　橙色长凳')}${crops}${close}</div>
      <div class="stillArea" aria-hidden="true"></div>
      <section class="restActions" role="dialog" aria-label="橙色长凳">
        <span aria-live="polite">${place}</span>
        ${btn('restView', this.first ? '看背影' : '看楼', 'outline', 'view', 'V')}
        ${btn('restPhoto', this.vertical ? '存竖图' : '存相册', 'outline', this.vertical ? 'download' : 'camera', 'F')}
        ${btn('restRise', '起身', 'outline', 'walk', 'E')}
        ${btn('restCrane', this.above ? '回长凳' : '升空', 'primary', 'drone', 'G')}
      </section>`
    el.querySelector('.restActions').hidden = this.leaving || this.bend < 1
    this.g.redraw = true
  }
  step() {
    const g = this.g
    const dt = Math.max(0, g.t - this.since)
    this.since = g.t
    const was = this.bend
    this.bend = g.p.settings.reduce
      ? this.leaving
        ? 0
        : 1
      : clamp(was + (this.leaving ? -dt : dt) / sitTime, 0, 1)
    if (this.leaving && this.bend === 0) return g.close()
    if (!this.leaving && was < 0.824 && this.bend >= 0.824 && !g.p.settings.reduce)
      g.sound.play('bump', 0.049, 0.898)
    if (was < 1 && this.bend === 1) this.page()
    this.pose = benchPose(this.bend, this.player.look.tall, this.leaving, this.player.look.style)
    this.level = g.p.settings.reduce
      ? Number(this.above)
      : clamp(this.level + (this.above ? dt : -dt) / craneSeconds, 0, 1)
  }
  frame() {
    const g = this.g
    g.focus = craneView(this.level, g.camera.aspect, this.first, this.eye?.y, this.vertical, this.eye)
    g.photoLens = g.focus.lens
  }
  draw() {
    onBench(this.player, this.pose, this.g.t, this.level)
  }
  action(key) {
    if (key === 'fullscreen') return false
    if (this.leaving) return true
    const g = this.g
    if (key === 'restRise') {
      this.above = this.first = false
      this.level = 0
      this.leaving = true
      this.page()
      this.step()
      return true
    }
    if (this.bend < 1) return true
    if (['cropWide', 'cropVertical', 'cropFlip'].includes(key)) {
      const next = key === 'cropFlip' ? !this.vertical : key === 'cropVertical'
      if (this.vertical !== next) {
        this.vertical = next
        this.page()
        g.cameraPose(0, true)
        g.hud.hint(next ? '竖图下载到设备' : '横图存进场记相册', next ? 'download' : 'album', 1320)
      }
      return true
    }
    if (key === 'restView' || key === 'restCrane') {
      if (key === 'restView') {
        this.first = !this.first
        if (this.first) this.eye = seatedEye(this.player)
      } else this.above = !this.above
      this.step()
      this.page()
      g.cameraPose(0, true)
    }
    if (key === 'restPhoto') {
      g.cameraPose(0, true)
      g.draw(0)
      if (this.vertical) {
        // A user-requested portrait is a separate, unletterboxed exposure.
        // Keep the 16:9 edit timeline and its archive format unchanged.
        try {
          const still = g.gallery.frame(g.photoLens, 0, true)
          const jpg = still.toDataURL('image/jpeg', 0.947)
          if (jpg.length < 2200) throw Error('Empty still')
          const where = this.level > 0.85 ? '园区上空' : '橙色长凳'
          downloadUrl(jpg, '开机日-' + where + '-' + Date.now() + '.jpg')
          g.sound.play('expose', 0.457)
          g.hud.flash()
          g.hud.hint('已请求下载竖图', 'download', 1370)
        } catch {
          g.hud.hint('竖图未导出，请重试', 'download', 1950)
        }
      } else if (g.gallery.take()) {
        g.hud.flash()
        g.hud.hint('照片已保存到相册', 'camera', 1250)
      }
    }
    return true
  }
  release() {
    stowKit(this.player, false)
    this.g.photoLens = this.oldLens
  }
}
