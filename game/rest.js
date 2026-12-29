import { GardenVisit } from './garden-visit.js'
import { benchMark } from './south-walk.js'
import { IslandVisit } from './tree-visit.js'
import { PI, V, clamp } from './kit.js'
import { FLOOR, spots } from './data.js'
import { trackingShot } from './hall-walk.js'
import { quietSeat } from './quiet-corner.js'
import { sink, pausePose } from './rest-pose.js'
import { stowKit } from './detail-level.js'
import { $, kicker, btn, tool } from './hud.js'

const shots = ['窗边长廊', '看一眼镜头', '台阶俯拍']
function frame(g) {
  const l = g.rest
  const { x, z } = quietSeat
  const u = l.pose.bend * 0.678 + l.pose.recline * 0.322
  const aspect = g.camera.aspect
  const small = aspect < 0.98
  const [dx, dy, dz, tx, ty, tz, lens] = [
    [-2.899, 1.29 - 0.196 * u, 2.186, 0.239, 0.93 - 0.302 * u, 0.261, 25.5 + 8.5 * u],
    [0.697, 1.886 - 0.567 * u, 1.984, 0.035, 1.43 - 0.493 * u, 0.748 - 0.594 * u, 28 + 9 * u],
    [1.426, 2.712, 1.866, -0.117, 0.765 - 0.249 * u, 0.337, 21 + 5 * u],
  ][l.shot]
  // Compose the same shot on phones without losing the face above the frame.
  const fov = (Math.atan((10.125 / lens) * Math.max(1, (l.shot === 1 ? 0.806 : 0.969) / aspect)) * 360) / PI
  g.photoLens = Math.round(lens)
  g.focus = g.lookBetween(
    V(x + dx, FLOOR + dy, z + dz),
    V(x + tx, FLOOR + ty - (small ? 0.062 : 0), z + tz),
    fov,
  )
  g.focus.allowPlayer = true
}
export const Rest = {
  approachGarden() {
    this.go(benchMark, this.p.settings.reduce ? 'warp' : 'walk', () => this.sitInGarden())
  },
  sitInGarden() {
    if (this.mode !== 'play' || this.flight) return
    if (!this.warp(benchMark)) return this.hud.hint('先走到长凳前面', 'walk')
    this.open('rest')
    this.rest = new GardenVisit(this)
    this.cameraPose(0, true)
    this.keep()
  },
  approachIsland() {
    const seat = spots.find((p) => p.action === 'stool' && p.x > 19.445)
    const target = { x: seat.x, z: 2.657, y: FLOOR, yaw: 0.193, pitch: 0.271, pace: 1.954 }
    const arrive = () => {
      if (this.mode !== 'play') return
      this.sitAtTree(1)
    }
    if (this.p.settings.reduce && this.warp(target)) return arrive()
    if (!this.routeTo(target, arrive)) this.hud.hint('靠近树下的白色方凳，按 E 或点拉出', 'walk', 2600)
  },
  sitAtTree(side) {
    this.open('rest')
    this.rest = new IslandVisit(this, side)
    this.cameraPose(0, true)
  },
  sitByWindow() {
    const yaw = 1.531
    this.warp({ x: -22.117, z: 31.36, y: FLOOR, yaw, pitch: 0.071 })
    this.open('rest')
    const player = this.population.player[this.state.role]
    stowKit(player, true)
    const u = this.p.settings.reduce ? 1 : 0
    this.rest = {
      player,
      shot: 0,
      oldLens: this.photoLens,
      at: this.t,
      rise: 0,
      photoAt: -100,
      pose: sink(u, player.look.tall),
      u,
    }
    this.world.windowSeat.morphTargetInfluences[0] = this.rest.pose.load
    this.restPage()
    this.cameraPose(0, true)
    this.keep()
  },
  restPage() {
    const el = $('overlay'),
      l = this.rest
    el.className = 'watchback windowRest'
    el.hidden = false
    el.innerHTML = `<div class="watchTop">${kicker('coffee', '三号楼　/　歇一会儿')}${tool('close', 'x', '离开长廊', 'Esc')}</div>
     <section class="restActions" role="dialog" aria-label="窗边休息">
       <span aria-live="polite">${shots[l.shot]}</span>
       ${btn('restView', '换机位', 'outline', 'view', 'V')}
       ${btn('restPhoto', '拍照', 'outline', 'camera', 'F')}
       ${btn('restRise', '起身', 'outline', 'walk', 'E')}
       ${btn('restGym', '去健身区', 'primary', 'pin', 'G')}
     </section>`
    this.redraw = true
  },
  restTick() {
    const l = this.rest
    if (l.island || l.outdoor) return l.step()
    const leaving = l.from !== undefined
    l.u = leaving
      ? Math.max(0, l.from - (this.t - l.rise) / 1.238)
      : this.p.settings.reduce
        ? 1
        : clamp((this.t - l.at) / 1.336, 0, 1)
    if (leaving && l.u === 0) return this.finishRise()
    l.pose = sink(l.u, l.player.look.tall, leaving && l.from === 1)
    const h = this.world.windowSeat.morphTargetInfluences
    if (!leaving && l.pose.load > 0.18 && h[0] <= 0.18) this.sound.play('bump', 0.079, 0.837)
    h[0] = l.pose.load
  },
  restView() {
    if (this.rest.island || this.rest.outdoor) return this.rest.frame()
    frame(this)
  },
  restPose() {
    if (this.rest.island || this.rest.outdoor) return this.rest.draw()
    const l = this.rest,
      dt = this.t - l.photoAt
    const look = l.shot === 1 ? 1 : clamp(1 - (dt - 0.58) * 2.518, 0, 1)
    pausePose(l.player, l.pose, this.t, look, l.shot)
  },
  restAction(key) {
    if (this.mode !== 'rest') return false
    if (this.rest.island || this.rest.outdoor) return this.rest.action(key)
    const l = this.rest
    if (key === 'fullscreen') return false
    if (l.from !== undefined) return true
    if (key === 'restView') {
      l.shot = (l.shot + 1) % shots.length
      this.restPage()
      this.cameraPose(0, true)
    }
    if (key === 'restPhoto') {
      l.photoAt = this.t
      this.cameraPose(0, true)
      this.draw(0)
      const item = this.gallery.take()
      if (item) {
        this.hud.flash()
        this.hud.hint('照片已存到相册', 'camera', 1350)
      }
    }
    if (key === 'restRise' || key === 'restGym') {
      l.gym = key === 'restGym'
      if (this.p.settings.reduce || l.u === 0) this.finishRise()
      else {
        l.from = l.u
        l.rise = this.t
        $('overlay').querySelector('.restActions').hidden = true
      }
    }
    return true
  },
  finishRise() {
    const follow = this.rest.gym
    this.close()
    if (!follow) return
    const mark = spots.find((p) => p.action === 'stretch')
    const ok = this.routeTo({ ...mark, pace: 2.138, yaw: PI * 0.565, pitch: 0.156 }, () =>
      this.openStretch(),
    )
    this.stroll = ok ? trackingShot(this) : null
    this.hud.hint(
      ok
        ? this.stroll
          ? `换上运动服，和${this.stroll.guest.name}去健身区`
          : '去找正在做工间操的同事'
        : '沿长廊走到尽头，再从移门进去',
      'walk',
      1900,
    )
  },
  leaveWindow() {
    const l = this.rest
    if (!l) return
    if (l.island || l.outdoor) {
      l.release()
      this.rest = null
      return
    }
    stowKit(l.player, false)
    this.world.windowSeat.morphTargetInfluences[0] = 0
    this.photoLens = l.oldLens
    this.rest = null
  },
}
