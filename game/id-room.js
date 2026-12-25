import { $, badge, pad } from './hud.js'
import { icon } from './icons.js'
import { clamp } from './kit.js'
import { saveBlob } from './gallery.js'
import { readPose, frameLink, firstPose, photoAddress, pair } from './sitting-spec.js'
import { thumbnail, resetPhoto, usePhoto } from './headshots.js'
import { afterDrag } from './after-drag.js'
import { PortraitSet } from './portrait-set.js'

const textOf = (o) => o.byline || o.name
const position = (x) => (x > 0 ? '右 ' + x + '°' : x < 0 ? '左 ' + -x + '°' : '正面')
const label = (i) => ['日光', '暖棚', '夜班'][i]
const answer = (el, y) => el.setAttribute('aria-pressed', String(y))
const gelButton = (i) =>
  `<button data-act="gel:${i}" id="idGel${i}">${icon(['sun', 'sunset', 'moon'][i], 16)}${label(i)}</button>`
const steps = `<button data-act="sitter:-1" aria-label="上一位">${icon('back', 19)}</button>
<button data-act="sitter:1" aria-label="下一位">${icon('forward', 19)}</button>`
const shell = `<header class="idBar">
 <span>${icon('camera', 19)}<strong>人像台</strong><i></i>器材区</span>
 <button data-act="close" aria-label="退出人像台"><span id="idExit"></span>${icon('x', 17)}</button>
 </header>
 <section class="idDesk" role="dialog" aria-label="人像台" aria-describedby="idHelp">
 <div class="idStage">
 <div class="idWindow" id="idWindow" role="group" tabindex="0" aria-label="拖动画面或按方向键控制主灯">
 <div class="idProof" id="idProof" hidden></div>
 <div class="idInfo"><span>85 MM</span><small id="idSetting"></small></div>
 <div id="idSun" aria-hidden="true">${icon('sun', 18)}</div>
 <div class="idHelp" id="idHelp"><span>${icon('mouse', 15)}拖动画面移动主灯</span></div>
 </div>
 </div>
 <aside class="idConsole">
 <div class="idHead">
  <button data-act="pick" id="idBadge" title="选择同事" aria-label="选择同事" aria-expanded="false"></button>
  <div class="idSubject"><div><b id="idName"></b><span id="idRoll"></span></div><small id="idJob"></small></div>
  <div class="idSteps">${steps}</div>
 </div>
 <div class="idPick" id="idPick" data-scroll hidden>
  <div><strong>选择同事</strong><button data-act="pick">收起 ${icon('up', 13)}</button></div>
  <div class="idGrid" id="idGrid"></div>
 </div>
 <div class="idLive" id="idLive">
  <div class="idPeople"><button data-act="pick">${icon('role', 16)}全部同事</button><span></span>${pair.map((i) => `<button data-act="pickId:${i}" id="idQuick${i}"></button>`).join('')}</div>
  <div class="idGels">${[0, 1, 2].map(gelButton).join('')}</div>
  <div class="idTurn">
   <label for="idTurn">转身</label><input type="range" id="idTurn" min="-24" max="24" step="1">
   <output for="idTurn" id="idAngle"></output>
   <button data-act="smile" id="idSmile">${icon('heart', 14)}微笑</button>
  </div>
  <div class="idButtons">
   <button data-act="lightZero" aria-label="还原灯位与姿势" title="还原灯位与姿势">${icon('refresh', 18)}</button>
   <button data-act="expose" class="idPrimary" id="idShoot"><i></i>拍一张<kbd>E</kbd></button>
   <button data-act="shareLight" aria-label="复制灯位链接" title="复制灯位链接">${icon('link', 19)}</button>
  </div>
 </div>
 <div class="idPrint" id="idPrint" hidden>
  <p id="idPreview"></p>
  <div class="idButtons"><button data-act="again">重拍</button><button data-act="wear" id="idWear" class="idPrimary"></button></div>
  <div class="idSave"><button data-act="print">${icon('download', 18)}保存照片</button><button data-act="shareLight">${icon('link', 18)}复制灯位</button></div>
 </div>
 <div class="idFoot"><span aria-live="polite" id="idStatus"></span><button data-act="idReset" id="idReset" hidden>恢复原头像</button></div>
 <input readonly id="idLink" aria-label="灯位链接" hidden>
 </aside>
 </section>`

export class BadgeRoom {
  constructor(g, v, origin = null) {
    this.g = g
    this.set = new PortraitSet(g)
    this.origin = origin
    this.reply = g.replied
    this.view = { ...v }
    g.open('portrait')
    g.booth = this
    const el = $('overlay')
    el.hidden = false
    el.className = 'badgeRoom'
    el.innerHTML = shell
    document.body.classList.add('sitting')
    $('idExit').textContent = origin ? '回到对话' : '回园区'
    this.pane = $('idWindow')
    afterDrag(el.querySelector('.idDesk'), this.pane)
    for (const i of pair) $('idQuick' + i).textContent = textOf(this.set.people[i])
    const move = (e) => {
      const p = this.drag
      if (!p || e.pointerId !== p.id) return
      this.light(p.x + ((e.clientX - p.left) / p.w) * 182, p.y - ((e.clientY - p.top) / p.h) * 96)
    }
    this.pane.onpointerdown = (e) => {
      if (this.drag || this.photo || this.busy || !e.isPrimary || e.button !== 0) return
      e.preventDefault()
      if (this.picking) this.pick(false)
      this.pane.setPointerCapture(e.pointerId)
      this.drag = {
        left: e.clientX,
        top: e.clientY,
        id: e.pointerId,
        w: this.pane.clientWidth,
        h: this.pane.clientHeight,
        x: this.view.pan,
        y: this.view.elevation,
      }
      this.meter()
    }
    this.pane.onpointermove = move
    this.pane.onlostpointercapture = () => {
      this.drag = null
      this.pane.classList.remove('dragging')
    }
    $('idTurn').oninput = (e) => {
      if (this.busy || this.photo) return
      this.view.turn = Number(e.target.value)
      this.pose()
    }
    this.select(v.id)
    this.notify(g.portraitWarning ? '有头像还未恢复，请重新拍摄。' : '')
  }
  pick(show) {
    this.picking = show
    $('idBadge').setAttribute('aria-expanded', String(show))
    $('idPick').hidden = !show
    if (show) {
      $('idGrid').innerHTML = this.set.people
        .map(
          (o, i) =>
            `<button aria-pressed="${i === this.view.id}" data-act="pickId:${i}">${badge(thumbnail(this.g, i))}${textOf(o)}</button>`,
        )
        .join('')
      $('idPick').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true })
      $('idGrid').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' })
    }
  }
  notify(message = '') {
    $('idLink').hidden = true
    $('idStatus').textContent =
      message || (this.photo ? '照片只在本机处理' : '4 ∶ 5　·　拖动布光，方向键微调')
    if (this.note) clearTimeout(this.note)
    if (message)
      this.note = setTimeout(() => {
        if (this.g.booth === this && $('idLink').hidden) this.notify()
      }, 4300)
  }
  select(id) {
    this.view.id = id
    this.pick(false)
    const o = this.set.people[id]
    $('idName').textContent = textOf(o)
    $('idJob').textContent = o.job
    $('idRoll').textContent = pad(id + 1) + ' / ' + this.set.people.length
    for (const i of pair) answer($('idQuick' + i), i === id)
    this.proof(null)
    this.updateBadge()
    this.pose()
  }
  updateBadge() {
    const id = this.view.id
    $('idBadge').innerHTML = badge(thumbnail(this.g, id), 54)
    const saved = this.g.p.headshots.find((h) => readPose(h)?.id === id)
    $('idReset').hidden = !saved
    const same = saved === frameLink(this.view)
    $('idWear').textContent = same ? '已换上' : id < 12 ? '换头像和工牌' : '换上头像'
    $('idWear').disabled = same
  }
  pose() {
    const v = this.view
    $('idTurn').value = v.turn
    $('idAngle').textContent = position(v.turn)
    $('idSetting').textContent = `${position(v.pan)}　↑ ${v.elevation}°`
    for (let i = 0; i < 3; i++) answer($('idGel' + i), v.gel === i)
    answer($('idSmile'), !!v.smile)
    this.needs = true
    this.notify()
  }
  light(x, y) {
    this.view.pan = clamp(Math.round(x), -74, 74)
    this.view.elevation = clamp(Math.round(y), 2, 58)
    this.meter()
    this.pose()
  }
  meter() {
    this.pane.classList.add('touchedLight', 'dragging')
    const el = $('idSun')
    el.style.left = 50 + (this.view.pan / 74) * 42 + '%'
    el.style.top = 68 - this.view.elevation + '%'
    if (this.delay) clearTimeout(this.delay)
    this.delay = setTimeout(() => {
      if (!this.drag) this.pane?.classList.remove('dragging')
    }, 850)
  }
  proof(cv) {
    this.photo = cv
    $('idLive').hidden = !!cv
    $('idPrint').hidden = !cv
    $('idProof').hidden = !cv
    $('idProof').replaceChildren(...(cv ? [cv] : []))
    this.pane.classList.toggle('done', !!cv)
    if (!cv) this.needs = true
    else $('idPreview').textContent = `${label(this.view.gel)}　·　${cv.width} × ${cv.height} px`
    this.updateBadge()
    this.notify()
  }
  async take() {
    this.busy = true
    this.g.sound.play('expose', 0.85)
    this.g.hud.flash()
    $('idShoot').disabled = true
    this.notify('正在冲印…')
    try {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      if (this.g.booth !== this || this.g.lost) return
      const narrow = this.g.renderer.capabilities.maxTextureSize < 2048
      const small = narrow || matchMedia('(max-width: 600px)').matches
      const cv = this.set.photo(this.view, narrow ? 640 : small ? 960 : 1200, small ? 7 : 10)
      this.proof(cv)
    } catch (e) {
      if (this.g.booth === this) {
        this.needs = true
        this.notify('冲印失败，请重试。')
        if (__DEV__) console.warn(e)
      }
    } finally {
      if (this.g.booth === this) $('idShoot').disabled = false
      this.busy = false
    }
  }
  async copy() {
    const url = photoAddress(this.view, location)
    try {
      await navigator.clipboard.writeText(url)
      if (this.g.booth === this) this.notify('已复制灯位，不含照片和进度')
    } catch {
      if (this.g.booth !== this) return
      this.notify('选中链接后复制')
      const el = $('idLink')
      el.value = url
      el.hidden = false
      el.select()
    }
  }
  async command(k, arg) {
    if (this.busy) return
    const v = this.view,
      g = this.g
    if (k === 'close') {
      if (this.picking) return this.pick(false)
      const o = this.origin
      if (!o) return g.close()
      return o.desk ? g.deskChat(o) : g.talk(o, this.reply)
    }
    if (k === 'pick') return this.pick(!this.picking)
    if (k === 'shareLight') return this.copy()
    if (k === 'idReset') {
      this.busy = true
      try {
        await resetPhoto(g, v)
        if (g.booth === this) {
          this.updateBadge()
          this.notify('已恢复原来的头像')
        }
      } catch {
        if (g.booth === this) this.notify('没有恢复成功，请重试。')
      } finally {
        this.busy = false
      }
      return
    }
    if (k === 'pickId' && this.set.people[+arg]) return this.select(+arg)
    if (k === 'sitter') {
      const n = this.set.people.length
      return this.select((v.id + (+arg > 0 ? 1 : -1) + n) % n)
    }
    if (this.photo) {
      if (k === 'again') return this.proof(null)
      if (k === 'wear') {
        usePhoto(g, v, this.photo)
        this.updateBadge()
        this.notify(g.store.warn || g.warned ? '已换上，本次更改可能无法存档' : '换好了，回到对话就能看到')
      }
      if (k === 'print') {
        const name = `开机日-${textOf(this.set.people[v.id])}-${label(v.gel)}.jpg`
        this.photo.toBlob(
          (blob) => {
            if (blob) saveBlob(blob, name)
            else if (g.booth === this) this.notify('保存失败，请重试。')
          },
          'image/jpeg',
          0.963,
        )
      }
      return
    }
    if (k === 'expose') return this.take()
    if (k === 'lightZero') Object.assign(v, firstPose(v.id))
    if (k === 'gel' && [0, 1, 2].includes(+arg)) v.gel = +arg
    if (k === 'smile') v.smile = 1 - v.smile
    this.pose()
  }
  keydown(e) {
    const key = e.code
    if (e.metaKey || e.altKey || e.ctrlKey || key === 'Tab') return
    if (key === 'Escape') return this.command('close')
    if (this.picking || this.busy) return
    const step = e.shiftKey ? 6 : 2
    const v = this.view
    const arrow = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[key]
    if (arrow && !this.photo) {
      e.preventDefault()
      this.light(v.pan + arrow[0] * step, v.elevation + arrow[1] * step)
      return
    }
    const act = {
      KeyE: 'expose',
      Space: 'expose',
      Enter: 'expose',
      KeyR: 'again',
      KeyA: 'sitter:-1',
      KeyD: 'sitter:1',
      Digit1: 'gel:0',
      Digit2: 'gel:1',
      Digit3: 'gel:2',
      KeyS: 'smile',
    }[key]
    if (act && !e.repeat) {
      e.preventDefault()
      this.command(...act.split(':'))
    }
  }
  tick() {
    if (this.photo || this.busy) return
    const rect = this.pane.getBoundingClientRect()
    const shape = [rect.left, rect.top, rect.width, rect.height].join('/')
    if (this.shape !== shape || this.g.redraw || this.needs) {
      this.g.redraw = false
      this.shape = shape
      this.needs = false
      const w = clamp(Math.round((rect.width * devicePixelRatio) / 4) * 4, 208, 768)
      this.set.expose(this.view, w)
    }
    if (this.set.count < 8) this.set.render(this.pane)
  }
  dispose() {
    clearTimeout(this.note)
    clearTimeout(this.delay)
    document.body.classList.remove('sitting')
    this.set.dispose()
    this.g.booth = null
    this.g.redraw = true
    this.photo = this.pane = null
  }
}
