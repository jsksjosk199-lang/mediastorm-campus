import { finishOutside } from './head-start.js'
import { bindShutter } from './shutter-touch.js'
import { $, pad } from './hud.js'
import { icon } from './icons.js'
import { clamp, lerp, V, PI } from './kit.js'
import { saveBlob } from './gallery.js'
import { GlassRail } from './glass-rail.js'
import { afterDrag } from './after-drag.js'
import { newTake, timeCode } from './attention.js'

const action = (id, label, i, key) =>
  `<button data-act="${id}">${icon(i, 17)}<span>${label}</span>${key ? ' <kbd>' + key + '</kbd>' : ''}</button>`
const button = (i, label, key) =>
  `<button data-act="pan:${i}" aria-pressed="false">${label}<kbd>${key}</kbd></button>`
const studio = `<div id="jitRig" role="dialog" aria-label="剪辑室抓拍" aria-describedby="jitNote">
  <div class="jitView" id="jitView" aria-label="左右摇镜，双指变焦，点人物或屏幕切换构图"></div>
  <div class="jitHeader">
    <div class="jitSlug"><i>05</i><span>剪辑室 04<small>影视飓风 · 开机日</small></span></div>
    <div class="jitMonitor" title="双屏时间码"><b id="jitLamp"></b><output id="jitStamp">01:00:00:00</output><small>24 FPS</small></div>
    <div class="jitExit"><button data-act="sound" id="jitAudio" aria-label="开关声音"></button><button data-act="walkIn" title="从这间剪辑室开始走" aria-label="走进剪辑室">${icon('walk', 19)}<span>走进房间</span></button><button data-act="close" aria-label="回到园区" title="回到原位  Esc">${icon('x', 20)}</button></div>
  </div>
  <div id="glassTools" hidden>
    <button id="glassSwitch" data-act="glint" title="拍倒影  G" aria-pressed="false">${icon('focus', 17)}拍倒影</button>
    <button id="glassLamp" data-act="deskLamp" title="剪辑室顶灯  L" hidden></button>
    <output id="glassRead" aria-label="拍进倒影的镜头数量" hidden><span aria-hidden="true"><i></i><i></i><i></i></span><b>0 / 3</b></output>
  </div>
  <div class="jitFocus" id="jitFocus" hidden><i></i><i></i><i></i><i></i></div>
  <section class="jitTail" id="jitTail">
    <div class="jitNote" id="jitNote" aria-live="polite"></div>
    <div class="jitKeys" id="jitKeys">
      <div class="jitPans">${button(-1, '双屏', 'A')}${button(0, '全景', 'W')}${button(1, '齐远', 'D')}</div>
      <button id="jitFire" data-act="shoot" aria-label="拍照" title="按住定格，松手拍照，滑出取消 · E / 空格"><i></i></button>
      <label class="jitZoom">${icon('focus', 16)}<input id="jitZoom" min="0" max="100" step="1" value="0" type="range" aria-label="变焦"><b id="jitFocal"></b></label>
    </div>
    <div id="jitPlay" hidden>${action('nextTake', '再拍一次', 'refresh', 'R')}<button data-act="echo" id="glassEcho" aria-pressed="false" hidden>${icon('focus', 17)}<span>看倒影</span><kbd>V</kbd></button>${action('album', '看相册', 'album')}${action('playback', '继续剪', 'play')}</div>
  </section>
  <div id="jitResult" hidden>
    <div class="jitProof">
      <div class="jitStill" id="jitStill"></div>
      <div class="jitScore"><p id="jitLabel"></p><h2 id="jitGrade"></h2><p id="jitGuide"></p></div>
      <div class="jitButtons">${action('retry', '重拍', 'refresh', 'R')}${action('savePrint', '下载', 'download')}${action('screen', '存相册并上屏', 'film', 'E')}</div>
    </div>
  </div>
  <div id="jitFlash"></div>
</div>`
const ease = (n, a, b) => {
  const s = clamp((n - a) / (b - a), 0, 1)
  return s * s * (3 - 2 * s)
}
const workspace = (x, y, z) => V(27.7545 - z, y, -12.358 + x)
// Three physical camera marks. The centre is matched to the desk edges,
// screen corners and chair in the public tour. No video frames are loaded.
const wide = [-1.57128, 1.01462, 0.37213, -0.0301, 1.01808, -0.55779, 60.739]
const actor = [-1.139, 1.25, -0.351, -0.243, 1.237, -0.056, 36.2]
const monitors = [-0.758, 1.255, 0.196, -0.424, 1.096, -0.847, 45.68]
const portrait = [-2.406, 1.274, 0.331, -0.362, 1.052, -0.393, 71.3]
const outside = { x: 27.91, z: -14.427, y: 0, yaw: 3.018, pitch: 0.204 }
const toFocal = (f) => 10.125 / Math.tan((f * PI) / 360)
const message = (s) => {
  const box = $('jitNote')
  if (box.textContent !== s) box.textContent = s
}

export class EditShot {
  constructor(g, macro = false) {
    this.g = g
    this.person = g.population.seated.find((o) => o.keys.editing)
    g.open('desk')
    g.editShot = this
    if (g.world.district) g.world.district.parent.visible = false
    this.take = this.person.take = newTake(12)
    this.target = this.progress = 0
    this.lensShift = 0
    this.zoom = 0
    this.stage = 'live'
    this.baseFov = wide[6]
    this.serial = 0
    const el = $('overlay')
    el.hidden = false
    el.className = 'jitRoom'
    el.innerHTML = studio
    document.body.classList.add('atBay')
    this.track = $('jitView')
    const glass = this.person.actor.mesh.getObjectByName('Monitor glints')
    if (glass) {
      this.glass = new GlassRail(this, glass)
      $('glassTools').hidden = false
    }
    this.bind()
    this.sound()
    this.aim(0)
    if (macro) this.glass?.engage(true)
    this.compose()
    g.cameraPose(0, true)
    this.meter(this.take)
    g.redraw = true
  }
  sound() {
    const on = this.g.sound.enabled
    $('jitAudio').innerHTML = icon(on ? 'volume' : 'mute', 19)
    $('jitAudio').setAttribute('aria-pressed', String(on))
  }
  bind() {
    const p = this.track
    this.halfPress = bindShutter(this, $('jitFire'), $('jitNote'))
    afterDrag($('jitRig'), this.halfPress)
    const touches = new Map()
    const spacing = () => {
      const [a, b] = touches.values()
      return Math.max(8, Math.hypot(a.x - b.x, a.y - b.y))
    }
    const point = (e) => ({ x: e.clientX, y: e.clientY })
    p.onpointerdown = (e) => {
      if (this.stage !== 'live' || this.shutterHeld || e.button !== 0 || touches.size >= 2) return
      e.preventDefault()
      touches.set(e.pointerId, point(e))
      p.setPointerCapture(e.pointerId)
      if (touches.size === 2) {
        this.drag = { pinch: spacing(), zoom: this.zoom, moved: true }
      } else {
        this.drag = { id: e.pointerId, ...point(e), v: this.progress, moved: false }
      }
    }
    p.onpointermove = (e) => {
      const d = this.drag
      if (!d || !touches.has(e.pointerId) || this.stage !== 'live') return
      touches.set(e.pointerId, point(e))
      if (d.pinch) {
        if (touches.size === 2) this.setZoom(d.zoom + Math.log2(spacing() / d.pinch))
        return
      }
      if (d.id !== e.pointerId) return
      if (!d.moved && Math.abs(e.clientX - d.x) < 5) return
      d.moved = true
      this.aim(d.v + (2.63 * (e.clientX - d.x)) / innerWidth)
    }
    p.onpointerup = (e) => {
      if (!touches.delete(e.pointerId)) return
      const d = this.drag
      this.drag = null
      if (!d || d.id !== e.pointerId || d.moved || Math.abs(e.clientY - d.y) > 13) return
      this.point(e.clientX, e.clientY)
    }
    p.onlostpointercapture = p.onpointercancel = (e) => {
      if (touches.delete(e.pointerId)) this.drag = null
    }
    p.onwheel = (e) => {
      if (this.stage !== 'live') return
      e.preventDefault()
      this.setZoom(this.zoom - Math.sign(e.deltaY) * 0.09)
    }
    $('jitZoom').oninput = (e) => this.setZoom(+e.target.value * 0.01)
  }
  point(x, y) {
    if (this.glass?.active) return this.shoot()
    const points = [
      workspace(-0.75, 1.112, -0.836),
      workspace(-0.034, 1.112, -0.841),
      this.person.actor.focus(),
    ]
    const scores = points.map((p) => {
      const q = this.g.project(p.x, p.y, p.z)
      return Math.hypot(q.x - x, q.y - y)
    })
    const person = scores[2] < Math.min(scores[0], scores[1])
    if (person && this.target > 0.74 && this.progress > 0.66) return this.shoot()
    this.aim(person ? 1 : -1)
  }
  setZoom(n) {
    this.zoom = clamp(n, 0, 1)
    $('jitZoom').value = Math.round(this.zoom * 100)
  }
  aim(v) {
    this.target = clamp(v, -1, 1)
    const where = Math.round(this.target)
    for (const b of document.querySelectorAll('.jitPans button')) {
      b.setAttribute('aria-pressed', String(b.dataset.act === 'pan:' + where))
    }
  }
  update(dt) {
    if (this.stage === 'proof') return
    if (this.glass?.active) this.glass.update(dt)
    const a = this.target - this.progress
    // Pan speed is independent of the machine's refresh rate.
    const k = this.drag ? 22 : this.g.p.settings.reduce ? 25 : 6.8
    if (Math.abs(a) < 0.0006) this.progress = this.target
    else this.progress += a * (1 - Math.exp(-k * dt))
    this.lensShift += (this.zoom - this.lensShift) * (1 - Math.exp(-14 * dt))
  }
  compose() {
    if (this.glass?.active) return this.glass.compose()
    const g = this.g
    const r = g.camera.aspect
    const slim = ease(1.41 - r, 0, 0.826)
    const z = this.progress
    const focus = z < 0 ? monitors : actor
    const u = Math.abs(z)
    const marks = wide.map((k, i) => lerp(lerp(k, portrait[i], slim), focus[i], u))
    const [x, y, d, tx, ty, tz] = marks
    const reveal = this.stage === 'screen' ? 1 : 0
    const close = ease(u, 0, 0.88)
    const flat = z < 0 ? close * slim : 0
    const f = marks[6]
    this.baseFov = clamp(f / (1 + 0.946 * this.lensShift), 15.6, 69)
    this.lens = clamp(toFocal(this.baseFov), 14, 135)
    const grow = slim * (z < 0 ? 1.06 : 0.736)
    const fov = Math.min(
      105,
      (360 / PI) * Math.atan(Math.tan((this.baseFov * PI) / 360) * (1 + grow * u + 0.093 * slim)),
    )
    const px = x - 0.116 * flat
    const py = y + (z < 0 ? 0.042 * flat : 0)
    const ax = tx + 0.374 * reveal * flat - 0.114 * (1 - reveal) * flat
    const ay = ty + (z > 0 ? 0.017 * close * this.lensShift : 0.006 * flat)
    const az = tz + (z > 0 ? 0.031 * close * slim : 0)
    g.focus = g.lookBetween(workspace(px, py, d + 0.067 * flat), workspace(ax, ay, az), fov)
  }
  focusModel() {
    if (this.glass?.active) return { focus: this.glass.focus, lens: Math.min(this.lens, 105), f: 14 }
    const c = this.g.camera
    const at = this.person.actor.focus().applyMatrix4(c.matrixWorldInverse)
    const u = ease(this.progress, 0.01, 0.719)
    const panel = workspace(-0.379, 1.108, -0.834).applyMatrix4(c.matrixWorldInverse)
    return {
      focus: Math.max(0.34, lerp(-panel.z, -at.z - 0.006, u)),
      lens: Math.max(20, this.lens),
      f: lerp(3.88, 1.593, ease(this.progress, 0.076, 0.911)),
    }
  }
  meter(t) {
    const live = this.stage === 'live'
    const flag = $('jitLamp')
    const go = !t.hold
    if (this.seen !== go) {
      this.seen = go
      flag.innerHTML = icon(go ? 'play' : 'pause', 12)
      flag.parentElement.classList.toggle('paused', !go)
    }
    if (this.frame !== t.frame) {
      this.frame = t.frame
      $('jitStamp').textContent = timeCode(t.frame)
    }
    const lensTag = Math.round(this.lens) + ' mm'
    if (this.length !== lensTag) {
      $('jitFocal').textContent = lensTag
      this.length = lensTag
    }
    if (!live || this.glass?.active) return
    const lock = !!(t.aimed && t.contact)
    const r = $('jitFocus')
    r.hidden = !t.aimed
    $('jitFire').classList.toggle('ready', lock)
    if (this.drag?.pinch) message('变焦  ·  ' + lensTag)
    else if (this.drag && this.drag.moved) message('松手定机位，按快门抓拍')
    else if (lock) message('现在，按快门！')
    else if (t.aimed && t.elapsed > 1.23) message('切回双屏，等他继续剪再试')
    else if (t.aimed || this.target > 0.6) message('等他转过来…')
    else if (t.hold) message('剪辑停在了 ' + timeCode(t.frame))
    else if (t.count) message('他接着剪了。再拍，他会笑吗？')
    else message('点「齐远」，抓拍他回头的第一眼')
  }
  brackets() {
    if (this.glass?.active) return this.glass.finish()
    if (this.stage !== 'live' || !this.take.aimed) return
    const g = this.g
    const r = $('jitFocus')
    const point = this.person.actor.focus()
    point.y -= 0.024
    const head = g.project(point.x, point.y, point.z)
    point.applyMatrix4(g.camera.matrixWorldInverse)
    const scale = innerHeight / (-2 * point.z * Math.tan((g.camera.fov * PI) / 360))
    r.style.width = Math.round(Math.min(innerWidth * 0.84, Math.max(34, 0.251 * scale))) + 'px'
    r.style.height = Math.round(Math.min(innerHeight * 0.81, Math.max(44, 0.303 * scale))) + 'px'
    r.style.left = Math.round(head.x) + 'px'
    r.style.top = Math.round(head.y) + 'px'
    r.classList.toggle('locked', !!this.take.contact)
  }
  shoot() {
    if (this.stage !== 'live') return
    const g = this.g,
      t = this.take
    const lens = this.lens
    let frame
    try {
      frame = g.gallery.frame(lens)
    } catch {
      g.hud.hint('没有拍下来，请再试一次。', 'camera')
      return
    }
    let hit = !!(t.aimed && t.contact)
    const stamp = t.frame
    const ms = Math.round(t.elapsed * 1000)
    this.serial++
    const early = t.aimed && ms < 454
    let quality = hit ? '眼神对上了' : !t.aimed ? '没拍到回头' : early ? '再等一瞬' : '按晚了'
    let guide = hit
      ? '他发现镜头后 ' + (ms / 1000).toFixed(2) + ' 秒，你按下了快门。'
      : !t.aimed
        ? '点「齐远」，等他看过来再拍。'
        : early
          ? '比他看过来早了 ' + ((454 - ms) / 1000).toFixed(2) + ' 秒。'
          : '错过了 ' + ((ms - 1231) / 1000).toFixed(2) + ' 秒，下次盯住他的眼睛。'
    const reflection = this.glass?.active ? this.glass.result(stamp) : null
    if (reflection) ({ hit, quality, guide } = reflection)
    this.proof = {
      frame,
      lens,
      hit,
      stamp,
      ms,
      ...(reflection ? { glass: true, mask: reflection.mask } : {}),
    }
    $('glassTools').hidden = true
    g.sound.play('expose', 0.484)
    this.stage = 'proof'
    this.drag = null
    $('jitFocus').hidden = true
    $('jitTail').hidden = true
    $('jitStill').replaceChildren(frame)
    if (reflection) this.glass.compareStill(stamp)
    $('jitGrade').textContent = quality
    $('jitGuide').textContent = guide
    $('jitLabel').textContent = 'TAKE ' + pad(this.serial) + '   /   ' + timeCode(stamp)
    $('jitResult').classList.toggle('jitGood', hit)
    $('jitResult').hidden = false
    if (!g.p.settings.reduce)
      $('jitFlash').animate([{ opacity: 0.84 }, { opacity: 0 }], { duration: 188, easing: 'ease-out' })
  }
  download() {
    const shot = this.proof
    if (!shot) return
    shot.frame.toBlob(
      (b) => {
        if (b)
          saveBlob(
            b,
            (shot.glass ? '开机日-镜片里的镜头-' : '开机日-剪辑室-') +
              timeCode(shot.stamp).replaceAll(':', '-') +
              '.jpg',
          )
        else this.g.hud.hint('照片导出失败，请重试', 'camera')
      },
      'image/jpeg',
      0.962,
    )
  }
  screen() {
    const { g, proof } = this
    if (!proof || this.stage !== 'proof') return
    try {
      if (!g.gallery.deskPhoto(proof)) {
        $('jitGuide').textContent = '相册满了，请先下载这张照片。'
        return
      }
    } catch {
      $('jitGuide').textContent = '无法写入相册，可以先下载。'
      return
    }
    this.wasGlass = !!proof.glass
    $('glassEcho').hidden = !this.wasGlass
    this.glass?.engage(false)
    this.stage = 'screen'
    this.take.clip = proof.frame
    this.aim(-1)
    this.setZoom(innerWidth < innerHeight ? 0.034 : 0.096)
    $('jitStill').replaceChildren()
    $('jitResult').hidden = true
    $('jitTail').hidden = false
    $('jitKeys').hidden = true
    $('jitPlay').hidden = false
    message(g.warned || g.store.warn ? '已上屏，建议下载保留照片' : '已存相册，你拍的画面在右屏')
    g.sound.play('button', 0.266, 0.921)
  }
  // One optical return. The right panel contains the original shutter
  // image, never the current render target. Light can reflect it again
  // without feeding a texture back into its own render pass.
  lookAgain(on) {
    if (!this.wasGlass || this.stage !== 'screen' || !this.glass || !this.take.clip) return
    const button = $('glassEcho')
    if (on !== this.glass.active) {
      this.glass.engage(on)
      if (on) {
        this.echoLight = this.glass.dark
        this.glass.power(true)
        this.setZoom(0.96)
        this.lensShift = 0.96
      } else {
        this.glass.power(this.echoLight)
      }
    }
    button.setAttribute('aria-pressed', String(on))
    button.querySelector('span').textContent = on ? '看右屏' : '看倒影'
    $('jitView').setAttribute('aria-label', on ? '镜片里映着刚存到右屏的照片' : '编辑室双屏')
    message(on ? '右屏放着刚拍的照片。再数一次。' : '右屏上的照片已存入相册')
  }
  next(wide = false) {
    if (this.stage === 'screen' && this.glass?.active) this.lookAgain(false)
    if (this.stage === 'screen' && this.wasGlass && wide)
      $('jitView').setAttribute('aria-label', '左右摇镜，双指变焦，点人物或屏幕切换构图')
    this.stage = 'live'
    this.take.clip = null
    this.proof = null
    $('jitResult').hidden = true
    $('jitStill').replaceChildren()
    $('jitTail').hidden = false
    $('jitKeys').hidden = false
    $('jitPlay').hidden = true
    $('glassTools').hidden = !this.glass
    if (this.wasGlass && !wide) this.glass?.engage(true)
    this.wasGlass = false
    if (!this.glass?.active) {
      this.setZoom(0)
      this.aim(wide ? 0 : -0.86)
    }
    this.meter(this.take)
  }
  keydown(e) {
    if (this.shutterHeld) {
      e.preventDefault()
      if (e.code === 'Escape') this.halfPress.cancel()
      return
    }
    if (this.departing) {
      e.preventDefault()
      return
    }
    const k = e.code
    const live = this.stage === 'live'
    const c = {
      Escape: 'close',
      KeyA: 'pan:-1',
      ArrowLeft: 'pan:-1',
      KeyW: 'pan:0',
      KeyS: 'pan:0',
      KeyD: 'pan:1',
      ArrowRight: 'pan:1',
      KeyR: 'retry',
      KeyG: 'glint',
      KeyV: 'matchGlass',
      KeyL: 'deskLamp',
      KeyE: 'shutter',
      Space: 'shutter',
      Enter: 'shutter',
      ArrowUp: 'zoom:1',
      ArrowDown: 'zoom:-1',
    }[k]
    if (!c) return
    e.preventDefault()
    if (e.repeat && !k.startsWith('Arrow')) return
    if (c === 'shutter') {
      if (live) return this.shoot()
      if (this.stage === 'proof') return this.screen()
      return this.next()
    }
    this.command(...c.split(':'))
  }
  command(k, arg) {
    if (this.departing || this.shutterHeld) return
    if (
      (k === 'walkIn' || k === 'close' || (k === 'album' && this.stage === 'screen')) &&
      finishOutside(this, k, arg)
    )
      return
    if (k === 'close') return this.g.close()
    if (k === 'walkIn') {
      if (this.g.warp(outside)) {
        this.g.close()
        this.g.cameraPose(0, true)
        this.g.hud.hint('靠近齐远交谈，按 F3 再拍。', 'walk')
      } else this.g.hud.hint('暂时过不去，请从地图前往剪辑室。', 'map')
      return
    }
    if (k === 'retry' || k === 'nextTake' || k === 'playback') return this.next(k === 'playback')
    if (this.stage === 'proof') {
      if (k === 'screen') return this.screen()
      if (k === 'savePrint') return this.download()
      if (k === 'matchGlass' && this.proof?.glass) return this.glass.swapStill()
      return
    }
    if (this.stage === 'screen') {
      if ((k === 'matchGlass' || k === 'echo') && this.wasGlass) return this.lookAgain(!this.glass.active)
      if (k === 'album') {
        this.g.close()
        return this.g.action('album')
      }
      return
    }
    if (k === 'glint' && this.glass) return this.glass.engage(!this.glass.active)
    if (k === 'deskLamp' && this.glass?.active) {
      this.g.sound.play('button', 0.22, this.glass.dark ? 1 : 0.89)
      return this.glass.power(!this.glass.dark)
    }
    if (k === 'shoot') return this.shoot()
    if (k === 'pan') return this.aim(Number(arg))
    if (k === 'zoom') return this.setZoom(this.zoom + Number(arg) * 0.057)
  }
  dispose() {
    this.halfPress?.dispose()
    this.glass?.engage(false)
    this.take.clip = null
    this.proof = null
    this.g.editShot = null
    if (this.g.world.district) this.g.world.district.parent.visible = true
    this.g.closeOptics()
    document.body.classList.remove('atBay')
  }
}
