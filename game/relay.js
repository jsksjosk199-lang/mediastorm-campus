// One roll, two roles. Shots come from the WebGL canvas at shutter time.
// The card and editor use the same frame. Nothing here writes to a real device.
import { saveBlob } from './gallery.js'
import { $, tool } from './hud.js'
import { icon } from './icons.js'
import { stops } from './stops.js'
import {
  CardRun,
  progress,
  lensIds,
  trayPose,
  walkEnd,
  tapTime,
  cameraRole,
  editRole,
  stages,
} from './turnover.js'
import { MediaBench } from './media-props.js'
import { PI, canvas, V } from './kit.js'
import { syncLibrary } from './issuer.js'
import { showSheet } from './drop-sheet.js'

const slots = ['A1', 'A2', 'A3']
const contexts = ['中庭一楼', '中庭二楼', '5 号楼']
const directions = [
  '留一张样片',
  '取出存储卡',
  '贴好场记签',
  '扣上保护盒',
  '扫码还卡',
  '合上 037 号柜',
  '哪张是你拍的？',
  '样片已上屏',
]
const moves = ['拍照', '退卡', '贴签', '装盒', '扫码', '还卡', '确认', '留在剪辑室']
const knocks = [null, 'change', 'friction', 'button', 'light', 'lock']
const deskDoor = { x: 27.91, z: -14.427, y: 0, yaw: 3.018, pitch: 0.204 }
const workspace = (x, y, z) => V(27.7545 - z, y, -12.358 + x)
const btn = (id, label, key = '', type = '', cls = '') =>
  `<button data-act="relay:${id}" class="${cls}">${type ? icon(type, 17) : ''}<span>${label}</span>${key ? '<kbd>' + key + '</kbd>' : ''}</button>`
const position = (i) => stops[lensIds[i]].view
const focal = (i) => 10.125 / Math.tan((position(i).fov * PI) / 360)
const letter = (i) => 'ABC'[i]

function renderRoll(g, relay) {
  // Keep the perspective shift of the architectural still even on a phone.
  // All three images are taken at the same world time, without a DOM grab.
  const c = g.camera,
    R = g.renderer,
    ratio = c.aspect,
    dpr = R.getPixelRatio()
  const wide = [1280, 1600, 1920][g.quality]
  const frames = []
  try {
    R.setPixelRatio(1)
    for (let i = 0; i < 3; i++) {
      const w = i === relay.run.slot ? wide : 512
      R.setSize(w, (w * 9) / 16, false)
      c.aspect = 16 / 9
      relay.mark = i
      g.cameraPose(0, true)
      c.updateProjectionMatrix()
      g.draw(0)
      frames.push(canvas(w, (w * 9) / 16, (p) => p.drawImage(g.el, 0, 0)))
    }
  } finally {
    relay.mark = null
    R.setPixelRatio(dpr)
    R.setSize(innerWidth, innerHeight, false)
    c.aspect = ratio
    g.cameraPose(0, true)
    c.updateProjectionMatrix()
    g.draw(0)
  }
  return frames
}

function overview(frames, order) {
  return canvas(1024, 576, (p, w, h) => {
    p.fillStyle = '#10171b'
    p.fillRect(0, 0, w, h)
    p.fillStyle = '#e1e5eb'
    p.font = '600 28px sans-serif'
    p.fillText('A CAM    /    037', 39, 60)
    p.fillStyle = '#323b42'
    p.fillRect(36, 92, 952, 2)
    for (const [i, n] of order.entries()) {
      const x = 30 + i * 326
      p.drawImage(frames[n], x, 173, 310, 174.375)
      p.fillStyle = '#fcda53'
      p.font = '600 39px monospace'
      p.fillText(letter(i), x + 138, 414)
    }
  })
}

export class Relay {
  constructor(g, delivery = null) {
    g.open('relay')
    this.g = g
    this.origin = { role: g.state.role }
    g.relay = this
    this.bench = g.mediaBench ??= new MediaBench(g)
    this.el = $('overlay')
    this.el.hidden = false
    this.el.className = 'sentRoom'
    this.el.innerHTML = `<section id="sRig" role="dialog" aria-labelledby="sTitle">
      <header><b>${icon('film', 18)} <span id="sStaff"></span></b><div id="sCrumbs"></div>
      ${tool('sound', 'volume', '声音', '0', 'sSound')}${tool('close', 'x', '离开', 'Esc')}</header>
      <div id="sWindow" aria-hidden="true"></div>
      <div id="sText"><h2 id="sTitle" aria-live="polite"></h2><p id="sHint"></p></div>
      <div id="sRoll"></div>
      <div id="sTouch"><div id="sTrack" role="slider" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100" aria-label="向右拖动，松手提交" tabindex="0">
        <i></i><strong>向右拖动</strong><b>${icon('forward', 19)}</b>
      </div></div>
      <footer id="sButtons"></footer>
    </section>`
    this.track = $('sTrack')
    this.bind()
    this.sound()
    this.restart(delivery?.slot ?? 0)
    g.cameraPose(0, true)
    if (delivery) this.receive(delivery)
  }
  receive(ticket) {
    const f = this.run
    // Film all three plates before the desk comes up. The editor receives
    // exactly one set, including when the sample is reviewed a second time.
    this.frames = renderRoll(this.g, this)
    if (!f.receive(ticket)) return this.restart(0)
    this.received = true
    this.photo = this.frames[f.slot]
    this.day = this.g.state.day
    this.stage()
    this.g.cameraPose(0, true)
    showSheet(this, false)
  }
  dismissNote() {
    if (this.dialog?.open) this.dialog.close()
    this.dialog?.remove()
    this.dialog = null
  }
  restart(slot) {
    this.dismissNote()
    this.received = false
    this.cancel()
    this.mark = null
    this.closeUp = false
    this.photo = this.clip = this.frames = this.sheet = this.saved = null
    this.run = new CardRun(slot)
    this.bench.clear()
    syncLibrary(this.g)
    this.stage()
  }
  bind() {
    const slider = this.track
    const seek = (e) => {
      const b = slider.getBoundingClientRect()
      const edge = slider.clientHeight / 2
      this.run.scrub((e.clientX - b.left - edge) / (b.width - edge * 2))
      this.meter()
    }
    slider.onpointerdown = (e) => {
      if (this.drag != null || e.button !== 0 || !this.run.physical || this.run.play) return
      e.preventDefault()
      slider.setPointerCapture(e.pointerId)
      this.drag = e.pointerId
      seek(e)
    }
    slider.onpointermove = (e) => {
      if (e.pointerId === this.drag) seek(e)
    }
    slider.onpointerup = (e) => {
      if (e.pointerId !== this.drag) return
      seek(e)
      this.drag = null
      this.run.drop()
    }
    slider.onpointercancel = slider.onlostpointercapture = (e) => {
      if (e.pointerId === this.drag) this.cancel()
    }
    slider.onkeydown = (e) => {
      const f = this.run
      if (!f.physical || this.drag != null) return
      const k = e.key
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter', ' '].includes(k)) {
        e.preventDefault()
        e.stopPropagation()
        if (k === ' ' || k === 'Enter') f.advance()
        else if (!f.play)
          f.scrub(k === 'Home' ? 0 : k === 'End' ? 1 : f.move + (k === 'ArrowRight' ? 0.05 : -0.05))
        this.meter()
      }
    }
  }
  cancel() {
    if (this.drag != null) {
      const key = this.drag
      this.drag = null
      if (this.track.hasPointerCapture(key)) this.track.releasePointerCapture(key)
      this.run.scrub(0)
    }
  }
  sound() {
    const on = this.g.sound.enabled
    const b = this.el.querySelector('[data-act=sound]')
    b.innerHTML = icon(on ? 'volume' : 'mute', 19)
    b.setAttribute('aria-pressed', String(on))
  }
  meter() {
    const value = Math.round(this.run.move * 100)
    if (this.value === value) return
    this.value = value
    this.track.style.setProperty('--frac', value / 100)
    this.track.style.setProperty('--travel', value + '%')
    this.track.setAttribute('aria-valuenow', String(value))
    this.track.classList.toggle('commit', value >= 72)
  }
  compose() {
    const g = this.g,
      r = g.camera.aspect,
      f = this.run
    if (f.key === 'photo') {
      const s = position(this.mark ?? f.slot)
      const scale = Math.max(1, 16 / 9 / r)
      const fov = (360 / PI) * Math.atan(Math.tan((PI * s.fov) / 360) * scale)
      g.focus = { ...s, y: (s.y || 0) + (s.eye ?? 1.61), rise: (s.rise || 0) / scale, fov }
      return
    }
    if (f.physical) {
      g.focus = this.bench.view(g, f.key, f.move)
      return
    }
    const slim = 1 - progress(r, 0.54, 1.49)
    const asScreen = this.closeUp
    const a = asScreen
      ? [-0.758 - 0.09 * slim, 1.255, 0.196]
      : [-1.57128 - 0.55 * slim, 1.01462 + 0.189 * slim, 0.37213]
    const t = asScreen
      ? [f.key === 'done' ? -0.107 + 0.061 * slim : -0.339 + 0.029 * slim, 1.096, -0.847]
      : [-0.0301 - 0.25 * slim, 1.01808, -0.55779]
    const fov = asScreen ? (f.key === 'done' ? 31.68 + 42 * slim : 40.3 + 39 * slim) : 60.739 + 23 * slim
    g.focus = g.lookBetween(workspace(...a), workspace(...t), fov)
    g.focus.pitch += Math.atan(
      Math.tan((fov * PI) / 360) * (f.key === 'find' ? 0.213 + 0.093 * slim : 0.085 + 0.131 * slim),
    )
  }
  focusModel() {
    const c = this.g.camera
    const s = this.run
    const point = V()
    if (s.key === 'scan' && s.move < walkEnd) return { focus: 2.065, lens: 31, f: 7.8 }
    const reading = s.key === 'scan' && tapTime(s.move) < 0.62
    const tray = s.key === 'pass' || (s.key === 'scan' && !reading)
    const target = reading ? this.bench.phone : tray ? this.bench.lib.item : this.bench.card
    target.getWorldPosition(point)
    point.applyMatrix4(c.matrixWorldInverse)
    const lens = Math.min(55, Math.max(34, 10.125 / Math.tan((c.fov * PI) / 360)))
    return { focus: Math.max(0.167, -point.z - 0.003), lens, f: tray ? 5.6 : reading ? 4.78 : 6.13 }
  }
  update(dt) {
    const f = this.run
    if (!f.physical) return
    const index = f.index
    if (f.tick(dt, this.g.p.settings.reduce)) {
      this.g.sound.play(knocks[index], 0.37)
      this.stage()
    }
    if (f.physical) {
      const [door, lift] = trayPose(f.key, f.move)
      const writing = f.key === 'pass' && f.move > 0.926
      this.g.world.cardLibrary.pose(writing ? 3 : 2, door, lift)
      this.bench.sync(f.key, f.move)
      this.meter()
    }
  }

  stage() {
    const f = this.run,
      g = this.g,
      i = f.index,
      k = f.key
    g.state.role = f.role
    if (!f.physical) {
      this.bench.clear()
      if (f.role === editRole) {
        g.world.cardLibrary.pose(3)
        this.clip = k === 'find' ? (this.sheet ??= overview(this.frames, f.order)) : this.photo
      }
    } else {
      this.g.world.cardLibrary.pose(2, ...trayPose(k, 0))
      this.bench.sync(k, 0)
    }
    const spot = contexts[f.slot]
    const wrong = f.selected >= 0 && k === 'find'
    $('sRig').dataset.stage = k
    $('sRig').classList.toggle('movingCard', f.physical)
    const area = i === 0 ? spot : i < 6 ? '主楼器材区' : '5 号楼剪辑室'
    $('sStaff').textContent = (f.role === cameraRole ? '摄影师' : '剪辑师') + ' · ' + area
    $('sCrumbs').innerHTML = stages
      .map((_, n) => `<i class="${n < i ? 'passed' : n === i ? 'now' : ''}"></i>`)
      .join('')
    $('sWindow').hidden = i !== 0
    $('sTouch').hidden = !f.physical
    $('sTitle').textContent = wrong ? letter(f.selected) + ' 不是这张，再看看' : directions[i]
    const tips = [
      '换机位挑一张，记住你拍了什么。',
      '按住滑块，慢慢拔出 512 GB 的卡。',
      '把 ' + slots[f.slot] + ' 贴在卡背，留出触点。',
      '左手托住，右手按下透明盖。',
      '走到柜前，核对卡号和容量。',
      '还卡后，换你当剪辑师。',
      wrong ? '你在' + spot + '按下了快门。' : '在三张素材里找回刚才的镜头。',
      '037 号柜  /  ' +
        slots[f.slot] +
        '  ·  ' +
        spot +
        '  ·  ' +
        (f.tries === 1 ? '一次找对' : '第 ' + f.tries + ' 次找对'),
    ]
    $('sHint').textContent = tips[i]
    if (this.received && k === 'find') {
      if (!wrong) {
        $('sTitle').textContent = '哪一张是交给你的？'
        $('sHint').textContent = '点一张素材，或按 1、2、3。'
      } else {
        $('sHint').textContent = '顺序没变，重看样片，留意机位和背景。'
      }
    }
    const deck = $('sRoll')
    deck.hidden = k !== 'find'
    if (k === 'find') {
      if (!deck.childElementCount) {
        deck.innerHTML = f.order
          .map(
            (_, j) =>
              `<button data-act="relay:pick${j}" aria-label="选 ${letter(j)} 号素材"><canvas width="320" height="180"></canvas><b>${letter(j)}</b><kbd>${j + 1}</kbd></button>`,
          )
          .join('')
        deck
          .querySelectorAll('canvas')
          .forEach((cv, j) => cv.getContext('2d').drawImage(this.frames[f.order[j]], 0, 0, 320, 180))
      }
      for (const [j, card] of Array.from(deck.children).entries()) {
        card.classList.toggle('chosen', j === f.pick)
        card.classList.toggle('wrong', j === f.selected)
      }
    } else deck.replaceChildren()
    const go = btn(
      'next',
      moves[i],
      i === 0 ? '空格' : 'E',
      i === 0 ? 'camera' : i === 7 ? 'walk' : 'forward',
      'sPrime',
    )
    const alternate = btn('angle', this.closeUp ? '看全景' : '看屏幕', 'V', 'focus')
    const redo = btn(
      'again',
      this.received ? (k === 'find' ? '重看样片' : '换我拍') : '重拍',
      'R',
      'refresh',
    )
    const pass = btn('share', '交给朋友', 'C', 'link', 'passShift')
    const bar = this.el.querySelector('#sRig header')
    if (k === 'done' && !bar.querySelector('.passShift')) {
      bar
        .querySelector('.sSound')
        .insertAdjacentHTML('beforebegin', tool('relay:share', 'link', '分享接班题', '', 'passShift'))
    } else if (k !== 'done') bar.querySelector('.passShift')?.remove()
    const save = this.saved ? btn('album', '看相册', 'F', 'album') : btn('save', '存相册', 'F', 'album')
    $('sButtons').innerHTML =
      k === 'photo'
        ? btn('left', '上一个', '←') + go + btn('right', '下一个', '→')
        : f.physical
          ? redo + go
          : k === 'find'
            ? redo + alternate + pass
            : redo + alternate + save + go
    this.meter()
    g.redraw = true
  }
  shoot() {
    const f = this.run,
      g = this.g
    if (f.key !== 'photo') return
    this.frames = renderRoll(g, this)
    this.photo = this.frames[f.slot]
    this.day = g.state.day
    this.sheet = null
    g.sound.play('expose', 0.45)
    f.capture(Math.random())
    this.bench.bind(this.photo, slots[f.slot])
    this.stage()
  }
  store() {
    const g = this.g,
      p = g.p,
      f = this.run
    if (this.saved || f.key !== 'done') return
    if (p.album.length >= 48) {
      $('sHint').textContent = '相册满了，先下载留存。'
      $('sButtons').innerHTML += this.el.querySelector('[data-act="relay:download"]')
        ? ''
        : btn('download', '下载', '', 'download')
      return
    }
    const thumb = canvas(304, 171, (ctx) => ctx.drawImage(this.photo, 0, 0, 304, 171)).toDataURL(
      'image/jpeg',
      0.807,
    )
    const full = this.photo.toDataURL('image/jpeg', 0.938)
    const id = Math.max(Date.now(), p.stamp + 1)
    if (full.length < 1400) return
    p.stamp = id
    const stop = lensIds[f.slot],
      area = stops[stop].pl
    const photo = {
      id,
      thumb,
      day: this.day,
      lens: focal(f.slot),
      area,
      role: cameraRole,
      brief: -1,
      target: -1,
      scout: stop,
    }
    this.saved = g.gallery.archive(photo, full).photo
    this.stage()
    $('sHint').textContent = '已存入摄影师的相册。'
  }
  decide(index) {
    const outcome = this.run.identify(index)
    if (outcome === null) return
    this.closeUp = outcome
    this.g.sound.play(outcome ? 'light' : 'button', 0.34)
    this.stage()
  }
  keydown(e) {
    if (this.dialog?.open) return
    const key = {
      KeyC: 'share',
      ArrowLeft: 'left',
      KeyA: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
      Space: 'next',
      KeyE: 'next',
      Enter: 'next',
      KeyR: 'again',
      KeyV: 'angle',
      KeyF: this.saved ? 'album' : 'save',
      Escape: 'close',
      Digit1: 'pick0',
      Digit2: 'pick1',
      Digit3: 'pick2',
    }[e.code]
    if (!key || e.ctrlKey || e.altKey || e.metaKey) return
    e.preventDefault()
    if (!e.repeat) this.command(key === 'close' ? 'close' : 'relay', key)
  }
  command(key, arg) {
    const g = this.g,
      f = this.run,
      k = f.key
    if (this.dialog?.open) return
    if (key === 'close') return g.close()
    if (key !== 'relay') return
    if (arg === 'share') return showSheet(this, true)
    if (arg === 'again' && this.received && k === 'find') return showSheet(this, false)
    if (arg === 'again') return this.restart(f.slot)
    if (this.drag != null || f.play) return
    if (arg === 'left' || arg === 'right') {
      if (k === 'find' || k === 'photo') {
        f.turn(arg === 'left' ? -1 : 1)
        this.stage()
      }
      return
    }
    if (arg === 'angle' && f.role === editRole) {
      this.closeUp = !this.closeUp
      this.stage()
      return
    }
    if (arg?.startsWith('pick')) return this.decide(Number(arg.slice(-1)))
    if (k === 'done') {
      if (arg === 'album' && this.saved) {
        g.close()
        g.action('album')
      } else if (arg === 'save') this.store()
      else if (arg === 'download')
        this.photo.toBlob(
          (b) => {
            if (b) saveBlob(b, '开机日-037-' + slots[f.slot] + '.jpg')
          },
          'image/jpeg',
          0.945,
        )
      else if (arg === 'next') {
        if (!g.warp(deskDoor)) {
          $('sHint').textContent = '前面有点挤，请从地图前往剪辑室。'
          return
        }
        g.open('play')
        g.switchRole(editRole)
        g.cameraPose(0, true)
        g.hud.sync()
        g.keep()
        g.hud.hint('你现在是剪辑师，靠近齐远聊一聊。', 'walk')
      }
      return
    }
    if (arg !== 'next') return
    if (k === 'photo') return this.shoot()
    if (k === 'find') {
      if (f.pick >= 0) return this.decide(f.pick)
      $('sHint').textContent = '点一张图，或按 1、2、3 选择。'
      return
    }
    f.advance()
  }
  dispose() {
    this.dismissNote()
    this.cancel()
    this.bench.clear()
    this.frames = this.sheet = this.photo = this.clip = null
    this.g.state.role = this.origin.role
    this.g.relay = null
    if (this.g.depthPass) this.g.closeOptics()
    syncLibrary(this.g)
  }
}
