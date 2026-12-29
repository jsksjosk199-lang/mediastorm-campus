import { idlePrep } from './head-start.js'
import { icon } from './icons.js'
import { passes } from './press-pass.js'
import { BadgeRoom } from './id-room.js'
import { readPose, subjectIndex, firstPose } from './sitting-spec.js'
import { restoreHeadshots } from './headshots.js'
import { PortraitSet } from './portrait-set.js'
import { acceptFilms } from './ep-invite.js'
import { Episode } from './episode.js'
import { syncLibrary } from './issuer.js'
import { EditShot } from './edit-shot.js'
import { Relay } from './relay.js'
import { readRelay } from './turnover.js'
import { LocationSound } from './location-sound.js'
import { Drive } from './drive.js'
import { setCrewTier } from './detail-level.js'
import { setPortraitDetail } from './portrait-light.js'
import { speak } from './expression.js'
import { readGroup } from './four.js'
import { Fitting } from './fitting.js'
import { Meeting } from './meeting.js'
import { Prints } from './keepsakes.js'
import { Pool } from './pool.js'
import { Lunch } from './lunch.js'
import { Rest } from './rest.js'
import { Stretch } from './stretch.js'
import { Companions } from './companion.js'
import { Match } from './focus-game.js'
import { Saves } from './archives.js'
import { Stage } from './render.js'
import { checkWall } from './wall-check.js'
import { roles, places, people, reels, spots, briefs, elevators } from './data.js'
import { PI, V, dist } from './kit.js'
import { HUD, $, btn } from './hud.js'

import { Gallery } from './gallery.js'
import { Controls } from './controls.js'
import { Credits } from './credits.js'
import { Exchange } from './exchange.js'
import { Company, officeMark } from './company.js'
import { OnLocation } from './company-camera.js'
import { Council } from './company-council.js'
import { readExchange } from './call-camera.js'
import { Scout } from './scout.js'
import { enterOverview } from './rooftops.js'
import { readWalk } from './walk-link.js'
import { SpaceWalk } from './space-walk.js'
import { locate as visitLink, plateLink } from './visit-frame.js'
import { storage, times, zone, zones, unique, projectGoal, visit, shotPlace, captures } from './story.js'
import { Menus } from './menus.js'
import { Studio } from './studio.js'
import { Pastimes } from './pastimes.js'
import { readTruckView } from './vehicle-view.js'
import { readPhoneAddress } from './phone-link.js'
import { stops, comparison } from './stops.js'

const waitDraw = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))
// Resolve a saved shot before drawing anything. The walking checkpoint
// belongs to the player and is not the initial view on a shared shot link.
function linkedShot(hash) {
  const phone = readPhoneAddress(hash)
  if (phone) {
    const i = stops.findIndex((card) => card.phones)
    if (i >= 0) return [i, false, { phone }]
  }
  const spot = /^#spot-([1-9][0-9]?)$/.exec(hash)
  if (spot && +spot[1] <= stops.length) return [+spot[1] - 1]
  if (readTruckView(hash) > 0) return [6]
  const match = /^#compare(?:-([1-3]))?$/.exec(hash)
  if (match) return [comparison[Number(match[1] || 1) - 1], true]
  return null
}
export class Game extends Stage {
  constructor(el, store) {
    super(el, store)
    this.sound = new LocationSound(this)
    this.gallery = new Gallery(this)
    this.lastSave = 0
    this.lastDraw = 0
    this.current = 0
  }
  async setup() {
    const fromBay = ['#desk', '#glint'].includes(location.hash)
    const first = linkedShot(location.hash)
    const driveIn = /^#(?:drive(?:-day|-sunset|-rain|-cabin)?|river(?:-rain|-day)?|show)$/.test(
      location.hash,
    )
    const progress = async (s, n) => {
      $('load').textContent = s + '…'
      $('boot').style.setProperty('--progress', n)
      await waitDraw()
    }
    await this.prepare(progress, fromBay, first, driveIn)
    for (const [i, col] of Object.entries(this.p.outfits || {})) {
      if (roles[i] && Number.isSafeInteger(col) && col > 0 && col <= 0xffffff) this.colorPlayer(+i, col)
    }
    if (Object.values(this.p.outfits).some(Boolean)) this.population.refreshBadges()
    restoreHeadshots(this)
    this.restoreBuddy()
    syncLibrary(this)
    this.restoreOffice()
    this.hud = new HUD(this, this.p)
    this.input = new Controls(this, (a, e) => this.action(a, e))
    this.onStuck = () => this.hud.hint('前面有点窄，请挪动两步或从地图直接前往', 'walk')
    this.onArrival = (tr) => {
      $('rideUI').hidden = true
      document.body.classList.remove('riding')
      this.hud.sync()
      if (this.onTestLanding(tr)) return
      this.hud.hint(tr.slide ? '滑到一楼了' : '已到达' + (tr.dest.y > 1 ? '二楼' : '一楼'), tr.icon)
      this.keep()
    }
    this.el.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      this.keep()
      this.lost = true
      this.sound.hush()
      this.hud.hint('显卡正在恢复，进度已尝试保存', 'clock', 15000)
    })
    this.el.addEventListener('webglcontextrestored', () => location.reload())
    window.addEventListener('resize', () => {
      if (this.unit) return this.unit.resize()
      this.resize()
      if (this.drive) (this.drive.air || this.drive.chase).pose(0, true)
      else this.cameraPose(0, true)
      this.redraw = true
    })
    window.addEventListener('pagehide', () => this.keep())
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.input.clear()
        this.relay?.cancel()
        this.keep()
      } else {
        this.prev = 0
        this.redraw = true
      }
    })
    if (first) {
      // Capture the selected angle after the GPU-independent work. A new
      // hash can arrive while another link is still preparing its camera.
      const mark = linkedShot(location.hash)
      if (mark) {
        this.stop(...mark)
        this.openingShot = location.hash
      } else this.cameraPose(0, true)
      await progress('绘制分享机位的光影', 0.9)
      this.draw(0, true)
      await progress('校准分享画面', 0.97)
    } else if (fromBay) {
      new EditShot(this, location.hash === '#glint')
      await progress('接通双屏', 0.87)
      await this.draw(0, true, true)
      await progress('绘制日光和阴影', 0.924)
      this.draw(0, true)
      await progress('检查取景器', 0.96)
    }
    this.hud.frame(this.t, this.nearPin(), this.path, this.boost)
    if (!fromBay) {
      const sample = checkWall(this)
      if (__DEV__) this.wallTest = sample
    }
    this.draw(0)
    if (!this.store.warn) this.keep()
    else this.hud.hint('浏览器存储受限，进度可能只在本次游玩中有效', 'album', 4600)
  }
  keep() {
    this.saveOffice()
    // Touring a prospective route must not replace an existing checkpoint.
    if (this.wander) {
      this.lastSave = this.t
      return
    }
    const player = this.rooftops
      ? { ...this.state, day: this.rooftops.homeDay }
      : this.relay
        ? { ...this.state, ...this.relay.origin }
        : this.pairScene
          ? { ...this.state, ...this.pairScene.origin }
          : this.state
    if (!this.store.save(this.unit?.walk ?? this.drive?.walkState ?? player) && !this.warned) {
      this.warned = true
      this.hud?.hint('本地空间不足，请下载珍贵照片并清理相册', 'album', 5000)
    }
    this.lastSave = this.t
  }
  open(name) {
    if (this.exchange) this.exitExchange()
    if (
      this.operator &&
      ![
        'play',
        'photo',
        'lens',
        'credits',
        'people',
        'roles',
        'help',
        'duo',
        'map',
        'album',
        'chat',
        'deskChat',
        'project',
        'scout',
        'office',
        'officeShot',
        'officeTicket',
        'council',
        'saves',
        'saveExport',
        'savePreview',
        'drop',
        'reset',
        'fourth',
      ].includes(name)
    )
      this.leaveOffice()
    this.decisionKey = null
    this.officeFocus = null
    this.confirmSeason = false
    this.reopened = null
    this.lastRush = null
    this.bossCam = null
    this.rooftops?.sheet?.leave()
    if (this.rooftops && this.rooftops.homeDay !== this.state.day) this.changeDay(this.rooftops.homeDay)
    this.rooftops = null
    this.exhibitGuide?.dispose()
    this.exhibitGuide = null
    this.stroll?.release()
    this.breakShot?.leave()
    // The lens bench is a detour from the finder. Keep the same exposure
    // and tripod height when swapping a lens, release both on any other exit.
    const exchange =
      this.tableMatch?.entrance &&
      ((this.mode === 'photo' && name === 'lens') || (this.mode === 'lens' && name === 'photo'))
    if (this.tableMatch?.entrance && !exchange) this.tableMatch.leave()
    this.booth?.dispose()
    if (this.editShot) {
      while (this.dressing || this.exteriorTask) this.prepareNextGroup()
      this.editShot.dispose()
    }
    this.relay?.dispose()
    this.leaveEpisode()
    this.glass?.dispose()
    document.body.classList.remove('stillBare')
    if (this.mode === 'board') this.leaveFit()
    if (!exchange) {
      this.presetEye = null
      this.scoutAngle = null
    }
    this.study = null
    if (
      (['lens', 'photo'].includes(this.mode) ||
        this.meet?.pitch ||
        (['chat', 'deskChat'].includes(this.mode) && name !== this.mode)) &&
      this.depthPass
    )
      this.closeOptics()
    if (this.mode === 'groupPhoto') this.leavePair()
    if (this.mode === 'meeting' || this.mode === 'council') this.leaveMeeting()
    if (this.mode === 'rest') this.leaveWindow()
    if (this.mode === 'stretch') this.leaveStretch()
    if (this.mode === 'lunch') this.leaveLunch()
    if (this.mode === 'pool') {
      this.world.billiards.reset()
      this.pool = null
    }
    this.pendingImport = null
    if (this.mode === 'focusGame' && name !== 'focusGame') {
      this.world.match.panel.visible = false
      this.matchState = null
    }
    if (this.mode === 'arcade' && name !== 'arcade') this.resetPing()
    if (this.mode === 'film' && name !== 'film') {
      this.screening?.dispose()
      this.screening = null
    }
    this.input?.clear()
    if (name !== 'photo' && name !== 'play') this.input?.release()
    this.previewRoute = null
    this.focus = null
    this.chatId = null
    this.mode = name
    this.path = null
    this.hud.close()
    if (name !== 'play')
      document.body.classList.add(name === 'photo' || name === 'groupPhoto' ? 'photo' : 'dialog')
    else this.hud.sync()
    this.redraw = true
    this.nonce = (this.nonce || 0) + 1
  }
  close() {
    this.open('play')
    this.keep()
  }
  async reset() {
    if (this.mode !== 'reset') return
    this.busy = true
    try {
      await this.gallery.clear()
      if (!this.store.reset()) throw Error('Storage unavailable')
      this.store.lock()
      location.reload()
    } catch {
      this.busy = false
      this.saves('清空失败，请检查浏览器的站点存储权限。')
    }
  }
  frame(dt, rawDt = dt) {
    if (this.lost || this.editShot?.departing || this.editShot?.shutterHeld) return
    if (this.booth) {
      this.booth.tick()
      this.sound.update(dt)
      return
    }
    this.measure(rawDt)
    if (this.unit) {
      this.unit.tick(dt)
      this.sound.update(dt)
      return
    }
    if (this.mode === 'drive') {
      this.drive.tick(dt)
      this.sound.update(dt)
      return
    }
    // Short substeps keep the stair and collision solver stable on slow GPUs.
    const axes = this.input.read(dt)
    const count = Math.max(1, Math.ceil(dt / 0.024))
    for (let i = 0; i < count; i++) {
      this.update(dt / count, axes)
      if (this.mode === 'arcade') this.pingFrame(dt / count)
      if (this.mode === 'pool') this.poolFrame(dt / count)
    }
    this.sound.update(dt)
    if (this.mode === 'lens' && this.bench) {
      if (this.redraw || this.bench.active()) {
        this.redraw = false
        this.bench.render(dt)
      }
      return
    }
    const moving =
      (this.focus?.stroke && this.exhibitGuide?.stream && !this.p.settings.reduce) ||
      this.mode === 'epMedia' ||
      this.free ||
      this.mode === 'board' ||
      this.mode === 'pool' ||
      this.breakShot?.running ||
      this.tableMatch?.entrance?.running ||
      this.mode === 'council' ||
      this.mode === 'meeting' ||
      this.mode === 'rest' ||
      this.mode === 'stretch' ||
      this.mode === 'lunch' ||
      this.mode === 'groupPhoto' ||
      this.mode === 'chat' ||
      this.mode === 'deskChat' ||
      this.mode === 'desk' ||
      this.mode === 'relay' ||
      this.mode === 'arcade' ||
      this.mode === 'focusGame' ||
      this.mode === 'film' ||
      this.mode === 'light' ||
      this.trip
    if (this.t - this.lastSave > 6 && !this.trip) this.keep()
    if (this.mode === 'focusGame') this.matchFrame(dt)
    if (this.mode === 'photo') this.photoFrame()
    if (this.mode === 'film') this.filmFrame(dt)
    if (this.wander) this.wander.frame()
    else if (this.mode === 'play') this.hud.frame(this.t, this.nearPin(), this.path, this.boost)
    if (moving || this.redraw || this.t - this.lastDraw > 0.212) {
      this.draw(dt)
      this.lastDraw = this.t
      this.redraw = false
    }
  }
  loop(now) {
    const raw = this.prev ? (now - this.prev) / 1000 : 0.016
    this.prev = now
    if (!document.hidden) this.frame(Math.min(raw, 0.113), raw)
    idlePrep(this)
    requestAnimationFrame((t) => this.loop(t))
  }
  landing(o, r = 1.44) {
    if (o.action === 'slide') return { ...o, yaw: o.id === 's20' ? 0 : -PI / 2, pitch: 0.314 }
    if (!o.actor && o.action !== 'cat' && o.action !== 'roll') return o
    const angle = o.actor ? o.angle : Math.atan2(this.state.x - o.x, this.state.z - o.z)
    const h = o.y || 0
    for (const l of [r, 1.26, 0.914, 0.697]) {
      for (const b of [0, 0.47, -0.47, 1.01, -1.01, 1.52, -1.52, PI]) {
        const x = o.x + Math.sin(angle + b) * l,
          z = o.z + Math.cos(angle + b) * l
        if (!this.space.canStand(x, z, h, 0.337, 0.302)) continue
        const y = this.space.height(x, z, h)
        const eye = V(x, y + 1.349, z),
          end = V(o.x, h + 1.24, o.z)
        if (this.space.trace(eye, end, true, 0.074) < 0.963) continue
        return {
          x,
          z,
          y,
          yaw: Math.atan2(x - o.x, z - o.z),
          pitch: o.actor ? 0.069 : o.action === 'cat' ? 0.628 : 0.384,
        }
      }
    }
    return o
  }
  go(o, kind = 'walk', then = null) {
    if (!o) return this.hud.hint('这处机位暂不可用', 'pin')
    this.close()
    if (this.flight) {
      this.toggleDrone()
      this.hud.sync()
    }
    if (o === this.buddy) {
      if (dist(o, this.state) > 3.21 || Math.abs(o.y - this.state.y) > 0.97) this.regroup()
      this.pointAt(o, o.actor.eyes - 0.086)
      if (then) then()
      return
    }
    const point = this.landing(o)
    const faceEntry = o === places[0] && this.camera.aspect < 1
    const goal = faceEntry ? { ...point, yaw: this.entryYaw() } : point
    const finish = () => {
      if (o.actor && dist(this.state, o) < 4.42) this.pointAt(o, o.actor.eyes - 0.086)
      this.hud.sync()
      this.keep()
      if (then) then()
      else if (o.name) this.hud.hint('已到达 · ' + o.name, 'pin')
    }
    if (
      kind === 'walk' &&
      (dist(this.state, point) > 0.17 || Math.abs(this.state.y - (point.y || 0)) > 0.34)
    ) {
      if (o.actor) o.wait = Math.max(o.wait, Math.min(46, dist(this.state, o) / 2.55 + 10))
      if (!this.routeTo(goal, finish)) {
        this.hud.hint('当前位置没有连续步道，可以从地图选择直接前往', 'walk')
      }
    } else {
      if (this.warp(goal)) {
        finish()
      } else this.hud.hint('这里无法站立，试试旁边的机位', 'pin')
    }
  }
  advance(kind) {
    const g = projectGoal(this.p)
    const where = this.staff.find((q) => q.id === g.point) || g.target
    if (g.point === 'frame') return this.go(g.target, kind, () => this.photo(24))
    if (g.point?.startsWith('r'))
      return this.go(
        this.pins.find((v) => v.id === g.point),
        kind,
      )
    if (g.step === 7) return this.go(places[0], kind)
    this.go(where, kind, () => this.use(where))
  }
  interact(id) {
    if (id === 'frame') return this.advance('walk')
    const o = id ? this.pins.find((t) => t.id === id) : this.nearPin()
    if (!o) return this.hud.hint('靠近同事或设备后按 E，地图里可以带路', 'walk')
    const d = dist(this.state, o)
    if (
      d > (o.actor ? 4.16 : o.action === 'portraitCall' ? 3.22 : 2.47) ||
      Math.abs(this.state.y - (o.y || 0)) > 0.981
    ) {
      return this.go(o, 'walk', () => this.use(o))
    }
    this.use(o)
  }
  use(o) {
    this.path = null
    if (this.officeSpot(o)) return
    if (this.episodeSpot(o)) return
    if (o.desk) return this.deskChat(o)
    if (o.actor) return this.talk(o)
    const p = this.p
    switch (o.action) {
      case 'portraitCall':
        return this.enterExchange(o.camera)
      case 'media':
        return this.episodeMedia()
      case 'carGate':
      case 'boatGate': {
        if (this.flight || this.mode !== 'play') return
        const air = o.action === 'boatGate'
        return new Drive(this, air ? 2 : 0, this.state.day).start(air)
      }
      case 'photo':
        return this.photo()
      case 'mirror':
        return this.go(o, 'walk', () => {
          this.state.mode = 1
          this.pointAt({ x: 9.631, z: 15.933 }, 1.675)
          this.photo(28)
          this.hud.hint('圆镜里的自己 · 按快门留张纪念', 'camera')
        })
      case 'meeting':
        return this.startMeeting()
      case 'prints':
        return this.printRoom()
      case 'pool':
        return this.playPool()
      case 'rest':
        return this.sitByWindow()
      case 'stretch':
        return this.openStretch()
      case 'lunch':
        return this.sitForLunch()
      case 'rack':
        return this.sitDown(Number(o.id.slice(1)) - 27)
      case 'slide':
      case 'lift':
        this.close()
        this.input.release()
        if (o.action === 'lift') this.sound.play('button', 0.34)
        this.ride(o)
        this.hud.ride(this)
        if (p.settings.reduce) this.travel(0, true)
        return
      case 'roll':
        if (unique(p.reels, o.index)) {
          const all = p.reels.length === reels.length
          this.hud.hint(
            all
              ? '胶卷集齐，已解锁老胶片调色'
              : `拿到第 ${p.reels.length} 卷胶片，还有 ${6 - p.reels.length} 卷`,
            'film',
          )
        }
        break
      case 'car':
        p.lightOn = !p.lightOn
        this.hud.hint(p.lightOn ? '展车大灯已打开' : '展车大灯已关闭', 'sun')
        break
      case 'garden':
        return this.sitInGarden()
      case 'stool':
        return this.sitAtTree(o.x < 19.445 ? -1 : 1)
      case 'table':
        p.tableFolded = !p.tableFolded
        this.hud.hint(
          p.tableFolded ? '打样板收好了，靠近两边可以拉出方凳' : '打样板展开了，可以在这里对样衣',
          'role',
        )
        break
      case 'bar':
        p.barOpen = !p.barOpen
        this.hud.hint(p.barOpen ? '吧台开张了' : '卷帘已落下', 'coffee')
        break
      case 'cat':
        p.cat = true
        this.catLove = 2.41
        this.pointAt(o, 0.374)
        this.hud.hint('焦糖歪了歪头，蹭了蹭你。', 'heart')
        break
      case 'sun':
        return this.action('day')
      case 'screen':
        return this.playFilm(undefined, true)
      default:
        return this.action(o.action)
    }
    this.hud.sync()
    this.keep()
  }
  deskChat(o) {
    this.open('deskChat')
    this.chatId = o.id
    this.deskMate = o
    this.focus = this.deskView(o)
    const choices =
      btn('workTip', o.skill, 'primary', 'forward', 'E') + btn('close', '谢谢，回头聊', 'plain')
    const first = unique((this.p.chatted ??= []), o.id)
    speak(o, o.hi, this.t)
    this.hud.talk(o, o.index, o.hi, choices, !first)
    this.keep()
  }
  tryTip() {
    const o = this.deskMate
    this.close()
    if (o.tool === 'wide') return this.photo(14)
    if (o.tool === 'slide') return this.go(spots[20], 'walk')
    return this.action(o.tool)
  }
  talk(o, reply = false) {
    const p = this.p,
      visited = p.met.includes(o.id)
    this.open('chat')
    this.chatId = o.id
    this.speaker = o
    this.replied = reply
    this.focus = this.talkingTo(o)
    unique(p.met, o.id)
    if (reply) unique(p.talk, o.id)
    const role = this.state.role
    const line = this.roleLine(o, role)
    const buddy = this.buddy === o
    const main = reply
      ? o.reply
      : buddy
        ? this.wish()[this.p.partners.includes(o.id) ? 2 : 1]
        : visited && line
          ? line
          : o.hi
    const special =
      o.id === 'lin'
        ? btn('slideTop:20', '去快速滑梯', 'outline', 'down') +
          btn('slideTop:21', '去弯道滑梯', 'outline', 'down')
        : ''
    const choices =
      btn('accept:' + o.action, o.skill, 'primary', 'forward', 'E') +
      special +
      (reply ? '' : btn('ask', o.ask, 'outline', 'talk')) +
      (buddy
        ? btn('company', '同行安排', 'outline', 'walk') + btn('together', '合影', 'outline', 'camera')
        : btn('invite', this.buddy ? '换人同行' : '一起走走', 'outline', 'walk'))
    speak(o, main, this.t)
    this.hud.talk(o, o.index, main, choices, visited)
    this.keep()
  }
  roleLine(o, i) {
    if (o.id === 'he' && this.p.released)
      return '刚才那三镜我看了。下次试试换个时间来拍，同一条连廊，傍晚的颜色完全不同。'
    if (o.id === 'he' && this.p.brief >= 0)
      return (
        '你在拍《' + briefs[this.p.brief].name + '》。' + projectGoal(this.p).sub + '，完成后再来找我。'
      )
    const lines = {
      he: [
        '实习生，记得留意地上那些金色胶卷。老高说，他把最后一卷放在了三号楼。',
        '导演，今天拍什么？选好以后，我把机位和用灯要求都发给你。',
      ],
      miao: { 2: '同行啊！试试十四毫米和八十五毫米，用树冠做前景，站着别动，比较两张。' },
      yan: { 3: '你来控台吧。先把色温调到位，亮度留到最后，盯着屏幕上的白墙。' },
      qiu: { 5: '剪辑师来了。三张照片的先后顺序，就可以把同一天讲成两个故事。' },
      bo: { 4: '让咱俩的飞机错开高度吧。用空格升高，按 J 下降，拍完按 X 返航。' },
      gao: {
        0:
          this.p.reels.length === 6
            ? '六卷找齐了！老胶片预设已经在剪辑台里。'
            : '慢慢找，屋里屋外都走走。迷路的时候打开地图看楼层。',
      },
    }
    return lines[o.id]?.[i]
  }
  select(i) {
    if (!roles[i]) return
    this.leaveOffice()
    this.close()
    if (this.flight && i !== 4) this.toggleDrone()
    this.switchRole(i)
    this.hud.sync()
    this.keep()
    const actionHint = matchMedia('(pointer:coarse)').matches ? ' · 点右下角图标' : ' · 按 Q '
    this.hud.hint(roles[i].name + actionHint + roles[i].skill, roles[i].icon, 2600)
  }
  ability() {
    if (this.operator) return this.companyBook()
    const i = this.state.role,
      p = this.p
    if (i === 0) {
      const remain = this.pins
        .filter((o) => o.action === 'roll' && !p.reels.includes(o.index))
        .sort((o, q) => dist(o, this.state) - dist(q, this.state))
      if (!remain.length) return this.rolls()
      return this.guideReel(remain[0].index)
    }
    if (i === 1) return this.brief()
    if (i === 2) return this.photo()
    if (i === 3) return this.lightPage()
    if (i === 4) return this.action('drone')
    if (i === 5) return this.editPage()
  }
  async action(command, event) {
    if (!command || this.busy || this.lost) return
    const [key, arg, extra] = command.split(':'),
      n = Number(arg),
      m = this.mode
    if (key === 'sound' || ((key === 'setting' || key === 'unit') && arg === 'sound')) {
      const on = this.sound.toggle()
      const tip = !on
        ? '已静音  ·  0 开启音效'
        : this.sound.disabled
          ? '当前浏览器不支持音效'
          : '已开启音效  ·  0 静音'
      this.keep()
      this.relay?.sound()
      this.editShot?.sound()
      if (this.unit?.soundButton) this.unit.soundButton.innerHTML = icon(on ? 'volume' : 'mute')
      if (this.drive) {
        this.drive.panel.controls()
        this.drive.panel.tip(tip)
      } else {
        if (m === 'help') this.help()
        this.hud.hint(tip, on ? 'volume' : 'mute')
      }
      return
    }
    if (this.trip) {
      if (key === 'skip' || key === 'close') this.travel(0, true)
      else if (key === 'view' && this.trip.slide && !this.operator) this.trip.outside = !this.trip.outside
      return
    }
    try {
      if (this.wander && key !== 'fullscreen') return this.wander.command(key, arg)
      if (
        key === 'walkSpace' &&
        ['help', 'map', 'visit', 'play'].includes(m) &&
        !this.flight &&
        !this.rooftops?.sheet
      )
        return new SpaceWalk(this)
      if (this.rooftops && key !== 'fullscreen') return this.rooftops.command(key, n)
      if (key === 'backToVisit' && this.visitHome && m === 'play' && !this.flight)
        return enterOverview(this, this.visitHome)
      if (key === 'exploreSite' && !this.flight && ['play', 'help', 'map'].includes(m))
        return enterOverview(this, this.visitHome || {})
      if (this.relay && key !== 'fullscreen') return this.relay.command(key, arg)
      if (
        key === 'cardRun' &&
        ['play', 'help', 'epMedia'].includes(m) &&
        !this.flight &&
        ![1, 3].includes(this.issuing?.n)
      )
        return new Relay(this)
      if (this.editShot && key !== 'fullscreen') return this.editShot.command(key, arg)
      if (key === 'desk' && ['play', 'help', 'map'].includes(m) && !this.flight) return new EditShot(this)
      if (this.booth && key !== 'fullscreen') return this.booth.command(key, arg)
      if (
        key === 'headshot' &&
        (m === 'chat' || m === 'deskChat' || ((m === 'play' || m === 'help') && !this.flight))
      ) {
        const subject = m === 'chat' ? this.speaker : m === 'deskChat' ? this.deskMate : null
        return new BadgeRoom(this, firstPose(subjectIndex(subject)), subject)
      }
      if (m === 'drive' && key !== 'fullscreen')
        return this.drive.action(key === 'unit' ? arg : key === 'close' ? 'leave' : null)
      if (key === 'drive' && (m === 'play' || m === 'help') && !this.flight) return new Drive(this).start()
      if (key === 'riverFlight' && m === 'play' && this.flight)
        return new Drive(this, 2, this.state.day).start(true)
      if (this.exchange && key !== 'fullscreen') return this.exchangeAction(key, n)
      if (this.glass) return this.glass.command(key)
      if (this.councilAction(key, n)) return
      if (this.officeAction(key, arg, extra)) return
      if (!this.flight && ['play', 'people', 'credits', 'roles', 'help'].includes(m)) {
        if (key === 'duo') return this.enterExchange(n)
        if (key === 'photo' && m === 'play' && this.operator)
          return this.photo(this.operator === 1 ? 35 : 70)
      }
      if (this.episodeCommand(key, arg, extra)) return
      if (
        m === 'stops' &&
        (key === 'quiet' || (key === 'close' && document.body.classList.contains('stillBare')))
      ) {
        document.body.classList.toggle('stillBare')
        return
      }
      if (key === 'close') {
        if (m === 'tourIndex') return this.stop(this.stopNo, this.focus?.compare, { phone: this.focus })
        if (m !== 'play') {
          return this.close()
        }
        if (!this.p.settings.show) return this.action('quiet')
        if (this.flight) return this.action('leaveDrone')
        if (this.path) {
          this.stroll?.release()
          this.path = null
          return
        }
        if (this.input.lock) return this.input.release()
        return this.help()
      }
      if (this.wardrobeAction(key, n)) return
      if (this.meetingAction(key)) return
      if (this.printAction(key, n)) return
      if (this.poolAction(key, n)) return
      if (this.restAction(key)) return
      if (this.stretchAction(key)) return
      if (this.lunchAction(key, n)) return
      if (this.companionAction(key, n, arg)) return
      if (key === 'focusShot' && m === 'focusGame') return this.focusShot()
      if (key === 'scout') {
        if (m === 'scout') this.close()
        else if (['play', 'help', 'photo', 'stops', 'album', 'tourIndex', 'chat'].includes(m))
          this.fieldbook()
        return
      }
      if (this.studyAction(key, n)) return
      if (this.scoutAction(key, n)) return
      if (key === 'fullscreen') {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen)
          await document.documentElement.requestFullscreen()
        else if (document.fullscreenElement) await document.exitFullscreen()
        else this.hud.hint('可用浏览器菜单进入全屏', 'full')
        return
      }
      if (key === 'lock') {
        if (!this.free) this.close()
        if (this.input.lock) this.input.release()
        else this.input.request()
        return
      }
      if (key === 'skip') return
      if (m === 'deskChat' && ['workTip', 'interact', 'enter', 'talkNext'].includes(key))
        return this.tryTip()
      if (key === 'talkNext' || (key === 'enter' && m === 'chat'))
        return this.action('accept:' + this.speaker.action)
      if (key === 'accept') {
        this.close()
        return this.action(arg)
      }
      if (key === 'slideTop' && m === 'chat' && [20, 21].includes(n)) return this.go(spots[n], 'warp')
      if (key === 'ask') return this.talk(this.speaker, true)
      if (key === 'near' && m === 'play') return this.interact(arg)
      if (key === 'jump' && this.free) return this.leap()
      if (key === 'view' && m === 'play' && !this.flight) {
        if (this.stroll) this.stroll.manual = true
        const a = this.state
        this.leaveOffice()
        a.mode = (a.mode + 2) % 3
        this.hud.sync()
        this.keep()
        this.hud.hint(['第三人称', '第一人称', '高位跟随'][a.mode], 'view')
        return
      }
      if (key === 'quiet' && m === 'play') {
        this.p.settings.show = !this.p.settings.show
        this.hud.sync()
        if (!this.p.settings.show) this.hud.hint('已隐藏界面 · 按 H 或轻点画面恢复', 'view', 1690)
        return
      }
      if (key === 'day' && this.free) {
        this.changeDay((this.state.day + 1) % 3)
        this.hud.sync()
        this.keep()
        const [ic, time, name] = times[this.state.day]
        if (m === 'photo') {
          const clock = $('cameraUI').querySelector('.filmTop > span')
          if (clock) clock.textContent = time
          this.photoFrame()
        }
        this.hud.hint(name + ' · ' + time, ic)
        return
      }
      if (key === 'role' && (m === 'roles' || m === 'play')) return this.select(n)
      if (key === 'ability' && m === 'play') return this.ability()
      if (key === 'interact' || key === 'enter') {
        if (m === 'play' && !this.flight) return this.interact()
        if (m === 'stops') return this.stepIn()
        if (m === 'lens') return this.action('lensEquip')
        if (m === 'project') return this.advance('walk')
        if (m === 'map') return this.go(places[this.mapSelection])
        if (m === 'light') return this.confirmLight()
        return
      }
      if (key === 'fly' && m === 'play' && this.flight) {
        this.flyPreset(arg)
        return
      }
      if (key === 'drone' || key === 'leaveDrone') {
        this.close()
        if (key === 'leaveDrone' && !this.flight) return
        this.leaveOffice()
        const on = this.toggleDrone()
        this.hud.sync()
        this.hud.hint(
          on
            ? matchMedia('(pointer:coarse)').matches
              ? '用右侧箭头调整高度，点相机航拍'
              : '空格上升 · J 下降 · O 环绕 · F 航拍'
            : '已回到起飞位置',
          'drone',
          3200,
        )
        return
      }
      if (key === 'goal' && m === 'play') return this.advance('walk')
      if (key === 'screenShot' && m === 'play') return this.screenshot()
      if (
        !this.free &&
        ['ability', 'view', 'quiet', 'day', 'jump', 'role', 'screenShot', 'goal'].includes(key)
      )
        return
      if (m === 'stops' && key === 'stations') return this.close()
      if (m === 'stops' && key === 'photo') return this.fromMark()
      if (
        key === m &&
        ['lens', 'help', 'roles', 'album', 'map', 'photo', 'project', 'people', 'stops'].includes(key)
      )
        return this.close()
      if (await this.menuAction(key, n, arg, extra, event)) return
      if (await this.studioAction(key, n, arg, extra, event)) return
      await this.funAction(key, n, arg, extra, event)
    } catch (err) {
      this.busy = false
      if (__DEV__) console.error(err?.stack || err)
      this.hud.hint('操作未完成，请稍后再试', 'help')
    }
  }
}
Object.assign(
  Game.prototype,
  Episode,
  Credits,
  Exchange,
  Company,
  OnLocation,
  Council,
  Scout,
  Menus,
  Studio,
  Pastimes,
  Match,
  Saves,
  Companions,
  Rest,
  Stretch,
  Lunch,
  Pool,
  Prints,
  Meeting,
  Fitting,
)

export async function boot() {
  try {
    const game = new Game($('game'), storage())
    await game.setup()
    if (__DEV__) {
      window.game = game
      window.debugGame = {
        passes,
        PortraitSet,
        setCrewTier,
        setPortraitDetail,
        roles,
        places,
        people,
        reels,
        spots,
        briefs,
        elevators,
        stops,
        captures,
        projectGoal,
        shotPlace,
        zone,
        zones,
        V,
        dist,
        visit,
      }
      game.manual = new URL(location.href).searchParams.has('manual')
    }
    const shelfSlot = stops.findIndex((card) => card.phones)
    const shot = linkedShot(location.hash)
    if (shot) {
      if (game.openingShot !== location.hash) {
        game.stop(...shot)
        game.draw(0)
      }
    } else {
      if (game.openingShot) game.close()
      const office = officeMark(location.hash)
      if (office === 0) game.companyBook()
      if (office > 0) game.takeOffice(office)
      const call = readExchange(location.hash)
      if (call) {
        game.enterExchange(...call)
        game.draw(0)
      }
      if (/^#(tim|siwei|credits)$/.test(location.hash)) game.creditBook(location.hash === '#siwei' ? 1 : 0)
      if (location.hash === '#episode') game.episodeBook()
      const walkChoice = readWalk(location.hash)
      if (walkChoice) {
        new SpaceWalk(game, walkChoice)
        game.draw(0)
      }
      const viewChoice = plateLink(location.hash) || visitLink(location.hash)
      if (viewChoice) enterOverview(game, viewChoice)
      const delivery = readRelay(location.hash)
      if (location.hash === '#relay' || delivery) new Relay(game, delivery)

      const motor = location.hash.match(/^#drive(?:-(day|sunset|rain|cabin))?$/)
      if (motor)
        new Drive(
          game,
          2,
          motor[1] === 'day' ? 0 : motor[1] === 'sunset' ? 1 : 2,
          motor[1] === 'cabin' ? 1 : 0,
        ).start()
      if (location.hash === '#show') new Drive(game, 2, 2).start('show')
      if (/^#river(?:-rain|-day)?$/.test(location.hash))
        new Drive(
          game,
          2,
          location.hash === '#river-rain' ? 2 : location.hash === '#river-day' ? 0 : 1,
        ).start(true)
      const route = location.hash.match(/^#scout(?:-([1-7]))?$/)
      if (route) game.fieldbook((Number(route[1]) || 1) - 1)
    }
    readGroup(game, location.hash)
    // Dropping a take link into an existing play tab may only change
    // the fragment. Never replace a running trip or an open editor.
    window.addEventListener('hashchange', () => {
      const office = officeMark(location.hash)
      if (office >= 0 && ['play', 'office', 'officeTicket', 'duo'].includes(game.mode))
        return office ? game.takeOffice(office) : game.companyBook()
      const call = readExchange(location.hash)
      if (call && (game.mode === 'play' || game.mode === 'duo')) return game.enterExchange(...call)
      if (game.exchange && !call) game.close()
      const phone = readPhoneAddress(location.hash)
      if (
        phone &&
        shelfSlot >= 0 &&
        !game.glass &&
        !game.wander &&
        !game.trip &&
        !game.flight &&
        !game.busy &&
        !game.path &&
        !game.lost &&
        (game.mode === 'stops' || game.mode === 'play') &&
        !document.querySelector('dialog[open]')
      ) {
        game.stop(shelfSlot, false, { phone })
        game.draw(0)
        return
      }
      if (game.mode !== 'play' || game.flight || game.trip || game.lost || game.busy) return
      const walk = readWalk(location.hash)
      if (walk) {
        if (game.wander) game.wander.receive(walk)
        else new SpaceWalk(game, walk)
      } else if (!game.wander) readGroup(game, location.hash)
    })
    acceptFilms(game)
    const portrait = readPose(location.hash)
    if (portrait) new BadgeRoom(game, portrait)
    if (shot && game.mode === 'stops' && $('boot').dataset.walk === location.hash) {
      game.stepIn()
      game.cameraPose(0, true)
      game.hud.frame(game.t, game.nearPin(), game.path, game.boost)
      game.draw(0)
    }
    document.body.dataset.ok = '1'
    performance.mark?.('campus-ready')
    $('boot').classList.add('ready')
    if (game.manual) $('boot').remove()
    else {
      setTimeout(() => $('boot')?.remove(), 525)
      requestAnimationFrame((t) => game.loop(t))
    }
  } catch (err) {
    if (__DEV__) console.error(err.stack)
    $('load').textContent = '未能建立 3D 画面。请使用开启硬件加速的新版浏览器，关闭高负载页面后重试。'
    const btn = document.createElement('button')
    btn.textContent = '重新载入'
    btn.onclick = () => location.reload()
    $('boot').appendChild(btn)
    document.body.dataset.ok = 'error'
  }
}
boot()
