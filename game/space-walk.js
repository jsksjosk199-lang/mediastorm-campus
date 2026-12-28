import { $ } from './hud.js'
import { Finder } from './finder.js'
import { deferPose } from './finder-spec.js'
import { showOwnerLink, contactSheet } from './walk-contact.js'
import { icon } from './icons.js'
import { places } from './data.js'
import { stops } from './stops.js'
import { visit, times, zones, zone } from './story.js'
import { arrivalLabel, address } from './visit-frame.js'
import { enterOverview, roomFacing } from './rooftops.js'
import { walkRooms, walkHash, roomAt, walkCameras } from './walk-link.js'

const get = (id) => walkRooms.find((r) => r.id === id)
const anchors = [
  ['main', '经典主楼'],
  ['kit', '器材区'],
  ['5', '5 号楼'],
  ['3', '3 号楼'],
]
const attr = (button, pressed) => button.setAttribute('aria-pressed', String(pressed))
const label = (button, title) => {
  button.title = title
  button.setAttribute('aria-label', title)
}
const changeAddress = (hash) => {
  if (location.hash !== hash) {
    try {
      history.replaceState(history.state, '', hash || location.pathname + location.search)
    } catch {}
  }
}
function small(act, glyph, name) {
  return `<button type="button" data-act="${act}" aria-label="${name}" title="${name}">${icon(glyph, 19)}</button>`
}

// Touch browsers can suppress the compatibility click immediately after
// dragging the joystick. Resolve a tap once at release, keep real mouse
// clicks and keyboard activation, and never treat dragging off as a tap.
function bindWalkTouch(root, game) {
  const fingers = new Map()
  // On release the button can disappear. A delayed compatibility click
  // would otherwise reach the map or the game behind it. Stop only the
  // synthetic click at this contact, and stop listening at the next press.
  const consume = (up) => {
    const drop = () => {
      window.removeEventListener('click', after, true)
      window.removeEventListener('pointerdown', drop, true)
      clearTimeout(timer)
    }
    const after = (e) => {
      if (!e.detail || Math.hypot(e.clientX - up.clientX, e.clientY - up.clientY) > 16) return
      e.preventDefault()
      e.stopImmediatePropagation()
      drop()
    }
    const timer = setTimeout(drop, 560)
    window.addEventListener('click', after, true)
    window.addEventListener('pointerdown', drop, true)
  }
  root.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return
    const b = e.target.closest('button[data-act]')
    if (!b || b.disabled) return
    // A compatibility mousedown after pointerup would blur the freshly
    // selected link or close button. Native links and inputs stay untouched.
    if (e.cancelable) e.preventDefault()
    fingers.set(e.pointerId, { b, x: e.clientX, y: e.clientY })
  })
  root.addEventListener('pointercancel', (e) => fingers.delete(e.pointerId))
  root.addEventListener('pointerup', (e) => {
    const item = fingers.get(e.pointerId)
    if (!item) return
    fingers.delete(e.pointerId)
    const { b, x, y } = item
    consume(e)
    if (
      b.disabled ||
      Math.hypot(e.clientX - x, e.clientY - y) > 14 ||
      !b.contains(document.elementFromPoint(e.clientX, e.clientY))
    )
      return
    b.blur()
    game.action(b.dataset.act, e)
  })
}

// A client can inspect an empty space and return to their game. The two
// controls change different things. A moving camera never toggles the cast.
export class SpaceWalk {
  constructor(g, shot = null) {
    this.g = g
    this.cast = false
    this.copySerial = 0
    this.poseSync = deferPose(
      () => location.hash,
      () => {
        if (g.wander === this && !this.finder) this.reflectLink()
      },
    )
    this.finishMotion = () => {
      if (g.wander !== this || this.finder) return
      this.trackMotion()
      this.poseSync.flush()
    }
    for (const event of ['pointerup', 'pointercancel', 'keyup', 'blur'])
      window.addEventListener(event, this.finishMotion)
    this.bare = false
    const roof = g.rooftops
    if (roof) {
      shot = { room: roomAt(roof.house, roof.index), mode: 1, cast: false, day: g.state.day }
      this.home = { house: roof.house, index: roof.index, yaw: roof.az, pitch: roof.el, returning: true }
    }
    this.priorHash = location.hash.startsWith('#space') ? '' : location.hash
    g.open('play')
    this.origin = { ...g.state }
    this.angle = g.angle
    this.originalSpeed = g.boost
    this.wasQuiet = document.body.classList.contains('quiet')
    g.wander = this
    g.input.release()
    g.input.clear()
    g.boost = 0
    this.root = document.createElement('section')
    this.root.className = 'walkShow'
    this.root.setAttribute('aria-label', '空间漫游')
    const hosted = showOwnerLink()
    if (hosted) this.root.classList.add('wsPublic')
    this.root.innerHTML = `
     <header class="wsHead">
      <div class="wsStamp">
       <span class="wsEmblem">${icon('logo', 25)}</span>
       <div><b>影视飓风<em> / 非官方</em></b><small class="wsPlace"></small></div>
      </div>
      <nav class="wsActions" aria-label="画面工具">
        <button data-act="day"></button>
        ${small('screenShot', 'download', '保存无界面实机图 (C)')}
        ${small('walkShare', 'link', '复制当前位置与视角')}
        ${small('quiet', 'full', '隐藏界面 (H)，轻点画面恢复')}
        ${small('walkBack', 'x', '退出漫游，恢复原进度 (Esc)')}
      </nav>
     </header>
     <button type="button" data-act="walkLens" class="wsTry" title="固定机位试镜头 (G)" aria-label="试镜头 (G)">${icon('camera', 18)}试镜头<kbd>G</kbd></button>
     <div class="wsControls">
      <div class="wsNote"><span>WASD 移动　拖动转向　V 视角　K 人物</span><span>左侧移动　拖动转向</span><i></i>空间按参观视频估测</div>
      <div class="wsRail">
        <nav class="wsRooms" aria-label="空间入口">
          <button data-act="walkMap" title="回到鸟瞰 (M)" aria-label="回到鸟瞰 (M)">${icon('map', 19)}</button>
          ${anchors.map(([id, name]) => `<button data-act="walkRoom:${id}">${name}</button>`).join('')}
        </nav>
        <section class="wsModes" aria-label="视角和人物">
          <button data-act="view"></button>
          <button data-act="walkCast"></button>
          <button data-act="walkGame" title="从当前位置开始游戏 (E)">开始游戏 ${icon('forward', 16)}</button>
          ${hosted ? '<button type="button" data-act="walkContact">联系作者</button>' : ''}
        </section>
      </div>
     </div>
     <div class="wsShare" role="dialog" aria-modal="true" aria-label="复制机位链接" hidden>
       <div><b>复制这个机位</b>${small('walkDismiss', 'x', '关闭链接')}</div>
       <input readonly type="text" aria-label="机位链接">
       <small>仅包含场景坐标、视角、人物开关和天色</small>
     </div>`
    $('ui').append(this.root)
    document.body.classList.remove('quiet')
    document.body.classList.add('walkingSet')
    this.place = this.root.querySelector('.wsPlace')
    this.panel = this.root.querySelector('.wsShare')
    if (hosted) this.contact = contactSheet(this)
    bindWalkTouch(this.root, g)
    this.onCopy = this.panel.querySelector('input')
    this.onCopy.addEventListener('click', () => this.onCopy.select())
    this.panel.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab') return
      event.preventDefault()
      const next = event.target === this.onCopy ? this.by('walkDismiss') : this.onCopy
      next.focus({ preventScroll: true })
    })
    if (shot) this.receive(shot)
    else {
      const area = zone(g.state)
      this.room = get(
        area === 3
          ? 'kit'
          : [6, 7, 8, 13].includes(area)
            ? '5'
            : [9, 10, 11, 14].includes(area)
              ? '3'
              : 'main',
      )
      g.state.mode = 1
      this.refresh()
    }
  }
  by(key) {
    return this.root.querySelector('[data-act="' + key + '"]')
  }
  receive(shot) {
    this.poseSync.cancel()
    const g = this.g
    this.hideLink()
    this.contact?.close(false)
    this.finder?.release()
    this.bare = false
    this.root.hidden = false
    document.body.classList.remove('walkBare')
    g.state.mode = shot.mode
    this.cast = shot.cast
    if (shot.day !== g.state.day) g.changeDay(shot.day)
    this.go(shot.room, shot.pose, !!shot.finder)
    if (shot.finder && this.exact) new Finder(this, shot.finder)
  }
  go(room, pose, openingFinder = false) {
    if (!room) return
    const g = this.g
    const mark = stops[room.number - 1]
    const aspect = innerWidth / innerHeight
    const angle = { ...roomFacing(room.number, mark.view, aspect) }
    if (room.id === '5') {
      // Step back from the facade so the whole sign fits above the doors.
      const narrow = aspect < 0.76
      angle.x = narrow ? 1.39 : 1.62
      angle.yaw = narrow ? -1.374 : -1.344
      angle.pitch = narrow ? -0.062 : -0.096
    }
    if (room.id === 'kit') {
      // The reference tripod is against a partition. Use the clear aisle so
      // there is also space for the over-the-shoulder camera at this mark.
      Object.assign(angle, { x: -14.25, z: -2.65, yaw: aspect < 0.76 ? -0.842 : -0.772, pitch: 0.055 })
    }
    const entry = mark.enterFacing ? { ...angle, ...mark.enterFacing } : angle
    this.room = room
    g.input.clear()
    const exact = pose && g.warp(pose)
    this.exact = !!exact
    if (!exact && !g.warp(entry)) g.warp(places[mark.pl])
    if (pose && !exact) g.hud.hint('机位在墙边，已移到最近的入口', 'pin')
    // A valid finder constructs and reflects the complete pose in one pass.
    if (!(openingFinder && exact)) this.refresh()
  }
  // Keep a hand-copied address in step with the copy button. A request
  // pending when a different link arrives cannot replace its fragment.
  rememberMotion() {
    const a = this.g.state
    this.previousPose = { x: a.x, y: a.y, z: a.z, yaw: a.yaw, pitch: a.pitch }
  }
  trackMotion() {
    const v = this.previousPose,
      a = this.g.state
    if (!v || this.finder || this.ownFragment !== location.hash) return
    if (v.x === a.x && v.y === a.y && v.z === a.z && v.yaw === a.yaw && v.pitch === a.pitch) return
    this.rememberMotion()
    this.poseSync.moved()
  }
  frame() {
    if (this.finder) this.finder.moved()
    else this.trackMotion()
    const a = this.g.state
    const area = zone(a)
    const place = arrivalLabel(a, area, zones[area])
    if (this.place.textContent !== place) this.place.textContent = place
    const room =
      area === 3
        ? 'kit'
        : [6, 7, 8, 13].includes(area) || place.startsWith('5 号楼')
          ? '5'
          : [9, 10, 11, 14].includes(area) || place.startsWith('3 号楼')
            ? '3'
            : area < 6
              ? 'main'
              : ''
    if (room === this.active) return
    this.active = room
    for (const [id] of anchors) attr(this.by('walkRoom:' + id), id === room)
  }
  refresh() {
    const g = this.g,
      a = g.state
    const v = this.by('view'),
      k = this.by('walkCast'),
      d = this.by('day')
    v.innerHTML = icon('view', 17) + '<span>' + walkCameras[a.mode] + '</span>'
    label(v, walkCameras[a.mode] + ' · 点击切换视角 (V)')
    k.innerHTML = icon('role', 17) + '<span>' + (this.cast ? '人物开' : '人物关') + '</span>'
    label(k, this.cast ? '隐藏人物 (K)' : '显示人物 (K)')
    attr(k, this.cast)
    const [glyph, time, name] = times[a.day]
    d.innerHTML = icon(glyph, 18) + '<span>' + name + '</span>'
    label(d, time + ' · 切换天色 (N)')
    this.frame()
    this.finder?.update()
    this.reflectLink()
    g.cameraPose(0, true)
    g.redraw = true
  }
  mark() {
    const base = walkHash(this.room, this.g.state, this.cast, true)
    return base && this.finder ? base + this.finder.suffix() : base
  }
  reflectLink() {
    const hash = this.mark()
    this.poseSync.cancel()
    this.rememberMotion()
    if (hash) changeAddress(hash)
    this.ownFragment = location.hash
  }
  // Only the open dialog should receive focus, including when a new
  // control is added beside the top bar or the lens finder is mounted.
  dialogOnly(dialog = null) {
    for (const el of this.root.children) el.inert = dialog !== null && el !== dialog
  }
  async share() {
    const g = this.g
    const hash = this.mark()
    if (!hash) {
      g.hud.hint('请在园区内站稳，再复制机位', 'pin')
      return
    }
    const serial = ++this.copySerial
    const room = this.room,
      finder = this.finder
    const current = () =>
      g.wander === this &&
      serial === this.copySerial &&
      !this.bare &&
      room === this.room &&
      finder === this.finder &&
      this.mark() === hash
    const url = 'https://jsksjosk199-lang.github.io/mediastorm-campus/play/' + hash
    this.reflectLink()
    try {
      await navigator.clipboard.writeText(url)
      if (current()) {
        if (this.finder) this.finder.copied()
        else g.hud.hint('已复制机位 · 对方可以从这里接着走', 'link', 2450)
      }
    } catch {
      if (!current()) return
      g.input.clear()
      this.dialogOnly(this.panel)
      this.panel.querySelector('small').textContent = this.finder
        ? '包含机位、朝向、机高、天色、人物开关、画幅和两支镜头，不包含账号或存档。'
        : '仅包含场景坐标、视角、人物开关和天色'
      this.panel.hidden = false
      this.onCopy.value = url
      this.onCopy.focus({ preventScroll: true })
      this.onCopy.select()
    }
  }
  hideLink(restore = false) {
    this.copySerial++
    if (this.panel.hidden) return
    this.panel.hidden = true
    this.dialogOnly()
    if (restore) this.by(this.finder ? 'finderShare' : 'walkShare').focus({ preventScroll: true })
  }
  toggleUI() {
    this.bare = !this.bare
    this.root.hidden = this.bare
    document.body.classList.toggle('walkBare', this.bare)
    $('toast').hidden = true
  }
  command(key, arg) {
    const g = this.g
    if (this.contact && !this.contact.el.hidden) return this.contact.command(key, arg)
    if (!this.panel.hidden) {
      if (key === 'close' || key === 'walkDismiss') this.hideLink(true)
      return
    }
    if (this.finder) return this.finder.command(key, arg)
    if (key === 'close' && this.bare) return this.toggleUI()
    if (key === 'walkLens' || key === 'lens') {
      if (this.bare) this.toggleUI()
      if (g.trip || g.flight || Math.abs(g.jump) > 0.002) return g.hud.hint('站稳后再试镜头', 'camera')
      return new Finder(this)
    }
    if (key === 'walkContact') return this.contact?.open()
    if (key === 'walkRoom') return this.go(get(arg))
    if (key === 'walkShare') return this.share()
    if (key === 'walkMap' || key === 'map' || key === 'exploreSite') return this.end('map')
    if (key === 'walkGame' || key === 'interact' || key === 'enter') return this.end('play')
    if (key === 'walkBack' || key === 'close') return this.end(this.home ? 'map' : 'back')
    if (key === 'quiet') return this.toggleUI()
    if (key === 'screenShot' || key === 'photo') return g.screenshot()
    if (key === 'jump') return g.leap()
    if (key === 'walkCast' || key === 'people') this.cast = !this.cast
    else if (key === 'view') g.state.mode = (g.state.mode + 2) % 3
    else if (key === 'role' && ['0', '1', '2'].includes(arg)) g.state.mode = [1, 0, 2][+arg]
    else if (key === 'day') g.changeDay((g.state.day + 1) % 3)
    else return
    this.copySerial++
    this.refresh()
  }
  end(next) {
    const g = this.g,
      play = next === 'play'
    this.copySerial++
    this.contact?.close(false)
    this.finder?.release()
    this.poseSync.cancel()
    for (const event of ['pointerup', 'pointercancel', 'keyup', 'blur'])
      window.removeEventListener(event, this.finishMotion)
    this.root.remove()
    document.body.classList.remove('walkingSet', 'walkBare')
    if (this.wasQuiet) document.body.classList.add('quiet')
    g.input.clear()
    if (!play) {
      if (g.state.day !== this.origin.day) g.changeDay(this.origin.day)
      Object.assign(g.state, this.origin)
      g.warp(this.origin)
      g.angle = this.angle
    } else visit(g.state, g.p)
    g.boost = this.originalSpeed
    g.wander = null
    g.hud.sync()
    g.cameraPose(0, true)
    g.redraw = true
    if (next === 'map') {
      const { house, index } = this.room
      changeAddress(address(house, index))
      return enterOverview(g, { ...this.home, house, index, returning: true })
    }
    changeAddress(play ? '' : this.priorHash)
    if (play) {
      g.keep()
      g.hud.hint('已进入游戏 · 菜单里可以再选空间漫游', 'walk', 2450)
    }
  }
}
