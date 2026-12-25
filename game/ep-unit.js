// Field monitor, reusable camera paths, and a three-take bin per setup.
import { $, pad, btn, tool, badge } from './hud.js'
import { icon } from './icons.js'
import { people, roles } from './data.js'
import { times } from './story.js'
import { Soundstage } from './ep-stage.js'
import {
  irisMarks,
  rails,
  kitLenses,
  negative,
  interpolated,
  setPoint,
  fillPath,
  timecode,
  timeAt,
} from './ep-move.js'
import {
  sourceSeconds,
  sourceFrames,
  frameRate,
  shots,
  reel,
  phase,
  record,
  retake,
  takeById,
  inUse,
  selectTake,
  removeTake,
} from './episode-spec.js'

const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const clamp = (x, min = -1, max = 1) => Math.max(min, Math.min(x, max))
const reverse = (v, n) => ((v % n) + n) % n
const variable = (x, s = 1) => (x > 0 ? '+' : '') + (x / 10).toFixed(s)
const rigs = [
  ['红廊', '近灯', '楼梯'],
  ['推进', '环绕', '特写'],
  ['正面', '横移', '上升'],
  ['右摇', '左摇', '俯拍'],
]
const tasks = [
  ['稳住门头，穿过大门后带出红车。', '绕过前灯，留一点木阶在画面左侧。', '从车身抬向楼梯，让天窗收尾。'],
  [
    '等光圈收拢后停半秒，方便接下一镜。',
    '从镜筒刻度绕到正面，收尾对准圆心。',
    '靠近镜片，看看叶片边缘的高光。',
  ],
  [
    '开头对准轮轴，再拉远看见整座摩天轮。',
    '从轮轴退到侧面，留下江面和灯火。',
    '沿着轴线倒退，再慢慢抬高视角。',
  ],
  [
    '从红座椅起镜，跟着窗框找到江面。',
    '让前面的座舱滑出画面，摇到桥灯。',
    '等邻舱离开画面，留意江上的船。',
  ],
]
const getName = (ep, i, m) => shots[i].tag + ' ' + pad(m.id)
const cmd = (id, name, key = '', ic = '') => btn('cam:' + id, name, 'camGhost', ic, key)
const tab = (id, name, active) => `<button data-act="cam:${id}" aria-pressed="${active}">${name}</button>`
function rocker(id, title, value) {
  return `<div class="camRocker"><span>${title}</span><div><button data-act="cam:${id}:-1" aria-label="${title}减小">${icon('minus', 14)}</button><output id="cam-${id}">${value}</output><button data-act="cam:${id}:1" aria-label="${title}增大">${icon('plus', 14)}</button></div></div>`
}
function dial(id, title, lo, hi, val, step = 1) {
  return `<label class="camRange"><span>${title}</span><input aria-label="${title}" data-cam="${id}" type="range" min="${lo}" max="${hi}" value="${val}" step="${step}"><output id="meter-${id}"></output></label>`
}

export function swapCanvas(g, slot) {
  const marker = document.createComment('campus')
  g.el.replaceWith(marker)
  slot.prepend(g.el)
  return () => marker.replaceWith(g.el)
}
export function mountFilm(g, className, html) {
  const el = $('overlay')
  el.hidden = false
  el.className = 'epFilm ' + className
  el.innerHTML = html
  return el
}
export function filmHeader(mark, title, detail, controls = '') {
  return `<header class="filmHeader">
 <strong>${mark}</strong><b>${title}</b><span>${detail}</span>
 <div>${controls}${btn('ep:book', '分镜', 'camGhost', 'notebook', 'I')}${tool('close', 'x', '离开', 'Esc')}</div>
 </header>`
}

export class Unit {
  constructor(g, i, watch = false) {
    this.g = g
    this.i = i
    this.ep = g.p.episode
    this.shot = shots[i]
    this.basket = this.ep.rushes[i]
    this.phase = 'ready'
    this.t = 0
    this.guide = 1
    this.stick = [0, 0, 0, 0]
    this.ideal = this.stick.slice()
    this.last = -1
    this.redraw = true
    this.confirm = null
    this.pointer = new Map()
    this.stage = new Soundstage(g)
    const s = this.shot
    const el = (this.el = mountFilm(
      g,
      'camSession',
      filmHeader(
        s.tag,
        s.title,
        s.rig + '  /  ' + roles[g.state.role].name,
        tool('sound', g.sound.enabled ? 'volume' : 'mute', '环境音', '0', 'epSound'),
      ) +
        `
    <section class="camDesk">
     <article class="camBody">
      <div class="camSignal">
       <div class="camStatus"><i></i><b></b></div><span>A037</span><span>24 FPS</span><span>1/48</span>
       <strong>00:00:00</strong>
      </div>
      <div class="camWindow">
       <div class="camGlass" data-touch>
        <div class="camLines"><i></i><i></i><i></i><i></i><em></em></div>
        <div class="camRing"></div>
        <div class="camBracket"><i></i><i></i><i></i><i></i></div>
        <span class="camLiveCue"></span>
       </div>
      </div>
      <div class="camScrub">${tool('cam:view', 'play', '走一遍', 'V')}
       <input type="range" min="0" max="${sourceFrames - 1}" step="1" value="0" class="camJog" aria-label="查看镜头">
       <span>00:05:00</span>
       ${tool('cam:grid', 'target', '构图辅助线', 'G')}
      </div>
     </article>
     <aside class="camPanel"></aside>
     <footer class="camDeck"></footer>
    </section>`,
    ))
    const at = (s) => el.querySelector(s)
    this.window = at('.camGlass')
    this.restore = swapCanvas(g, this.window)
    this.info = at('.camSignal strong')
    this.bullet = at('.camStatus b')
    this.status = at('.camStatus')
    this.glow = at('.camLiveCue')
    this.bar = at('.camJog')
    this.ring = at('.camRing')
    this.right = at('.camPanel')
    this.controls = at('.camDeck')
    this.playBtn = at('[data-act="cam:view"]')
    this.guides = at('[data-act="cam:grid"]')
    this.soundButton = at('.epSound')
    this.bind()
    this.setGuide(this.i === 1 || this.i === 2 ? 2 : 1)
    if (watch && this.basket.length) this.review(reel(this.ep, i) || this.basket[0])
    else this.ready()
  }
  get walk() {
    return this.stage.walk
  }
  get locked() {
    return this.phase === 'record'
  }
  get live() {
    return this.phase === 'record' || this.running
  }
  dispose() {
    this.events.abort()
    this.restore()
    this.stage.dispose()
  }
  resize() {
    this.stage.resize()
    this.redraw = true
  }
  setGuide(value) {
    this.guide = value
    this.window.dataset.grid = value
    this.guides.setAttribute('aria-pressed', String(!!value))
  }
  bind() {
    this.bar.oninput = () => {
      if (this.locked) return
      this.running = false
      this.t = Number(this.bar.value) / frameRate
      this.redraw = true
      this.transport()
    }
    this.events = new AbortController()
    this.el.addEventListener(
      'input',
      (e) => {
        const field = e.target.dataset.cam
        if (this.phase !== 'ready' || !field) return
        const n = Number(e.target.value)
        if (field === 'zoom' || field === 'bank') {
          const index = field === 'zoom' ? 2 : 3
          this.ideal[index] = n * 0.01
          if (!this.live) this.stick[index] = n * 0.01
        } else if (field === 'rate' || field === 'bias') this.m[field] = n
        this.readMeters()
        this.redraw = true
      },
      { signal: this.events.signal },
    )
    const handle = this.window
    const dist = () => {
      const [a, b] = this.pointer.values()
      return b ? Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])) : 1
    }
    handle.onpointerdown = (e) => {
      if (this.phase === 'review' || e.button !== 0) return
      handle.setPointerCapture(e.pointerId)
      this.pointer.set(e.pointerId, [e.clientX, e.clientY])
      e.preventDefault()
    }
    handle.onpointermove = (e) => {
      const prev = this.pointer.get(e.pointerId)
      if (!prev) return
      const a = dist(),
        w = handle.offsetWidth,
        h = handle.offsetHeight
      const x = e.clientX,
        y = e.clientY
      this.pointer.set(e.pointerId, [x, y])
      if (this.pointer.size === 2) this.steer(2, Math.log2(dist() / a) * 1.16)
      else {
        this.steer(0, (-2.97 * (x - prev[0])) / w)
        this.steer(1, (-2.97 * (y - prev[1])) / h)
      }
    }
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
      handle.addEventListener(ev, (e) => this.pointer.delete(e.pointerId))
    handle.onwheel = (e) => {
      e.preventDefault()
      if (this.phase !== 'review') this.steer(2, -clamp(e.deltaY, -140, 140) * 0.00161)
    }
    handle.ondblclick = () => this.center()
  }
  steer(k, delta) {
    this.ideal[k] = clamp(this.ideal[k] + delta)
    if (!this.live) this.stick[k] = this.ideal[k]
    if (k > 1) this.readMeters()
    this.redraw = true
  }
  center() {
    if (this.phase === 'review') return
    this.ideal.fill(0)
    if (!this.live) this.stick.fill(0)
    this.readMeters()
    this.redraw = true
  }
  readMeters() {
    for (const [field, n, label] of [
      ['zoom', this.ideal[2] * 100, (2 ** (this.ideal[2] * 0.749)).toFixed(2) + '×'],
      ['bank', this.ideal[3] * 100, variable(Math.round(this.ideal[3] * 74)) + '°'],
      ['rate', this.m.rate, (this.m.rate / 100).toFixed(2) + '×'],
      ['bias', this.m.bias, variable(this.m.bias) + ' EV'],
    ]) {
      const a = this.right.querySelector('[data-cam="' + field + '"]')
      if (a) {
        if (Math.abs(a.value - n) > 0.5) a.value = Math.round(n)
        $('meter-' + field).textContent = label
      }
    }
  }
  transport() {
    const live = this.live
    this.playBtn.innerHTML = icon(live ? 'pause' : 'play', 19)
    this.playBtn.disabled = this.bar.disabled = this.locked
    this.playBtn.setAttribute('aria-label', live ? '暂停' : '预览')
    this.bullet.textContent = this.locked
      ? 'REC'
      : this.phase === 'review'
        ? '回看'
        : live
          ? '排练'
          : '待机'
    this.status.dataset.live = this.locked ? 'rec' : live ? 'preview' : ''
    this.window.dataset.locked = this.locked
    this.el.classList.toggle('camWriting', this.locked)
    this.last = -1
  }
  ready(source = null) {
    this.phase = 'ready'
    this.running = false
    this.confirm = null
    this.t = 0
    this.m = source ? { ...source, keys: negative(this.i).keys } : negative(this.i, this.ep.style)
    this.stick = source ? interpolated(source, 0) : [0, 0, 0, 0]
    this.ideal = this.stick.slice()
    this.pointer.clear()
    this.panel()
    this.transport()
  }
  panel() {
    const { ep, m, i, shot: s } = this,
      pc = people[s.crew]
    const full = this.basket.length >= 3
    this.right.innerHTML = `
   <section class="camCoach">${badge(this.g.faces[s.crew], 39)}
     <div><b>${pc.name}<span>${pc.job}</span></b><p>${tasks[i][m.rig]}</p></div>
   </section>
   <div class="camRig"><span>运镜</span>${range(3, (k) => tab('path:' + k, rigs[i][k], m.rig === k))}</div>
   ${i !== 1 ? `<div class="camRig"><span>时段</span>${range(3, (k) => tab('sun:' + k, icon(times[k][0], 15) + times[k][2], m.day === k))}</div>` : ''}
   ${rocker('lens', i === 1 ? '换镜头' : '基准焦距', kitLenses[m.lens] + ' mm')}
   ${i === 1 ? rocker('stop', '收尾光圈', 'ƒ/' + irisMarks[m.stop]) : ''}
   ${dial('zoom', '推拉', -100, 100, 0)}
   ${dial('bank', '横滚', -100, 100, 0)}
   ${dial('bias', '曝光', -15, 15, m.bias)}
   ${dial('rate', '起步', 50, 150, m.rate, 5)}
   <div class="camHint">${icon('mouse', 16)}<span>拖画面移轴，滚轮或双指推拉<br>按住方向键可在录制中微调</span></div>`
    this.controls.innerHTML = `<div class="camTakes">
   <button data-act="cam:bin" ${this.basket.length ? '' : 'disabled'}>${icon('album', 17)}<span>已拍</span> ${this.basket.length} / 3</button>
   ${cmd('reset', '复位', 'R')}</div>
   <div class="camAction">
    ${cmd('home', '回到片头', '', 'back')}
    ${full ? btn('cam:bin', '选条腾位', 'epOk', 'album', 'E') : `<button class="camRecord" data-act="cam:take"><i></i>录制 5 秒<kbd>E</kbd></button>`}
   </div>`
    this.readMeters()
    this.redraw = true
  }

  start() {
    if (this.phase !== 'ready') return
    if (this.basket.length >= 3) return this.review(reel(this.ep, this.i))
    this.running = false
    this.t = 0
    this.phase = 'record'
    this.stick = this.ideal.slice()
    setPoint(this.m, 0, this.stick)
    this.pointer.clear()
    this.transport()
    this.right.querySelectorAll('input,button').forEach((a) => (a.disabled = true))
    this.controls.innerHTML = `<div class="camPulse"><i></i><span>正在录制</span>　${this.shot.tag} ${pad(this.ep.serial + 1)}</div>
      <div class="camAction">${cmd('center', '回正', 'R', 'target')}${btn('cam:abort', '取消本条', 'epOutline', 'x', 'Esc')}</div>`
    this.g.sound.play('button', 0.19, 1.18)
    this.redraw = true
  }
  abort() {
    this.phase = 'ready'
    this.t = 0
    this.running = false
    this.panel()
    this.transport()
    this.g.hud.hint('已取消，本条未写入卡中', 'album')
  }
  complete() {
    const { g, ep, i, m } = this
    if (!record(ep, i, m)) {
      this.abort()
      g.hud.hint('本次录制未能写入，先检查卡上余量', 'album')
      return
    }
    this.stage.walk.role = g.state.role
    g.keep()
    g.hud.sync()
    g.sound.play('change', 0.199, 1.36)
    this.review(reel(ep, i), true)
  }
  review(take, saved = false) {
    if (!take) return this.ready()
    this.phase = 'review'
    this.running = false
    this.pointer.clear()
    this.confirm = null
    this.m = take
    this.t = 0
    this.panelReview(saved)
    this.transport()
    this.redraw = true
  }
  panelReview(saved = false) {
    const { m, i, ep, shot: s, basket } = this
    const use = ep.picks[i] === m.id
    const protectedTake = inUse(ep, i, m.id)
    const ready = basket.length < 3
    const next = phase(ep)
    const name = ep.card === 2 ? '回剪辑台' : next === 6 ? '归还卡盒' : '去拍 ' + shots[next - 2]?.tag
    const style = (t) => (i === 1 ? 'ƒ/' + irisMarks[t.stop] : times[t.day][2])
    this.right.innerHTML = `<div class="camBinHead"><b>${saved ? '已存入 037' : '挑一条送剪'}</b><span>${basket.length} / 3</span></div><div class="camBin">
   ${basket
     .map(
       (t) => `<button class="camStrip" aria-pressed="${m.id === t.id}" data-act="cam:review:${t.id}">
     <i>${getName(ep, i, t)}</i>
     <span><b>${rails[i][t.rig]}</b><small>${kitLenses[t.lens]} mm　${style(t)}</small></span>
     ${t.id === ep.picks[i] ? `<em>${icon('check', 16)}入选</em>` : ''}
   </button>`,
     )
     .join('')}</div>
   <div class="camMark"><span>${rails[i][m.rig]}</span><span>${variable(m.bias)} EV</span><span>${(m.rate / 100).toFixed(2)}×</span></div>
   <div class="camTakeNote">
    ${this.confirm ? '确定丢弃 ' + getName(ep, i, m) + ' 的运镜？' : protectedTake ? (ep.print?.ids[i] === m.id ? '旧成片正在使用这条，重剪定稿后可释放。' : '剪辑草稿正在使用这条，可先换一条入选。') : ready ? '拖动进度条逐帧看，满意就接着拍下一镜。' : '三条已满。丢弃一条不用的运镜，便可补拍。'}
   </div>`
    this.controls.innerHTML = this.confirm
      ? `<div class="camTakes">${cmd('cancel', '取消')}</div>${btn('cam:drop', '丢弃 ' + getName(ep, i, m), 'epOutline', 'x')}`
      : `<div class="camTakes">
     ${protectedTake ? '' : cmd('discard', '丢弃')}
     ${ready ? cmd('again', ep.card === 2 ? '重新借卡补拍' : '再拍', 'R', 'refresh') : ''}
    </div>
    <div class="camAction">
    ${use ? cmd('view', '回看', 'V', 'play') : cmd('pick', '选这条', 'E', 'check')}
    ${use ? btn('cam:next', name, 'epOk', 'forward', 'E') : ''}
    </div>`
  }
  rewind() {
    this.t = 0
    this.running = false
    this.transport()
    this.redraw = true
  }
  keydown(e) {
    if (e.code === 'Escape') {
      e.preventDefault()
      if (!e.repeat) this.command('escape')
      return true
    }
    if (
      e.target.matches('input') &&
      ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'ArrowDown', 'ArrowUp'].includes(e.code)
    )
      return false
    const key = e.code
    const action = {
      Space: this.phase === 'review' ? 'view' : 'take',
      KeyE: 'take',
      Enter: 'take',
      NumpadEnter: 'take',
      KeyV: 'view',
      KeyR: this.phase === 'review' ? 'again' : 'reset',
      KeyG: 'grid',
      KeyI: 'book',
      KeyB: 'book',
      KeyQ: 'rail',
      Home: 'home',
      Comma: 'prev',
      Period: 'nextFrame',
      KeyF: 'fullscreen',
    }[key]
    e.preventDefault()
    if (e.repeat) return true
    if (action) this.command(action)
    else this.g.input.keys.add(key)
    return true
  }
  jog(step) {
    const k = clamp(timeAt(this.t) + step, 0, sourceFrames - 1)
    this.t = k / frameRate
    this.running = false
    this.transport()
    this.redraw = true
  }
  command(k, n) {
    const { g, ep, m, i } = this
    if (k === 'fullscreen') return g.action('fullscreen')
    if (k === 'grid') return this.setGuide((this.guide + 1) % 3)
    if (this.locked) {
      if (k === 'reset' || k === 'center') this.center()
      if (k === 'escape' || k === 'abort') this.abort()
      return
    }
    if (this.confirm) {
      if (k === 'drop' && removeTake(ep, i, this.confirm)) {
        g.keep()
        g.hud.sync()
        if (this.basket !== ep.rushes[i]) this.basket = ep.rushes[i]
        return this.basket.length ? this.review(reel(ep, i)) : this.ready()
      }
      if (k === 'cancel' || k === 'escape') {
        this.confirm = null
        this.panelReview()
      }
      return
    }
    if (k === 'book') return g.episodeBook()
    if (k === 'escape') return g.close()
    if (k === 'view') {
      this.running = !this.running
      if (this.running && this.t >= (sourceFrames - 1) / frameRate) this.t = 0
      this.transport()
      return
    }
    if (k === 'home') return this.rewind()
    if (k === 'prev' || k === 'nextFrame') return this.jog(k === 'prev' ? -1 : 1)
    if (this.phase === 'review') {
      if (k === 'review') return this.review(takeById(ep, i, n) || m)
      if (k === 'discard' && !inUse(ep, i, m.id)) {
        this.confirm = m.id
        this.running = false
        this.panelReview()
        this.transport()
        return
      }
      if (k === 'again') {
        if (this.basket.length >= 3) return g.hud.hint('先丢弃一条未使用的运镜', 'album')
        if (ep.card === 2) retake(ep)
        g.keep()
        return g.episodeGo('warp', i + 2)
      }
      if (k === 'take') k = ep.picks[i] === m.id ? 'next' : 'pick'
      if (k === 'next') return g.episodeGo('warp', ep.card === 2 ? 7 : phase(ep))
      if (k === 'pick') {
        if (selectTake(ep, i, m.id)) {
          g.sound.play('button', 0.16, 1.31)
          g.keep()
          g.hud.sync()
          this.panelReview()
        }
      }
      return
    }
    if (k === 'take') return this.start()
    if (k === 'bin') return this.review(reel(ep, i))
    if (k === 'reset') return this.ready()
    if (k === 'rail') {
      k = 'path'
      n = (m.rig + 1) % 3
    }
    if (k === 'path' && rails[i][n]) {
      m.rig = n
      this.rewind()
    }
    if (k === 'sun' && i !== 1 && times[n]) m.day = n
    if (k === 'lens' && Math.abs(n) === 1) m.lens = reverse(m.lens + n, kitLenses.length)
    if (k === 'stop' && i === 1 && Math.abs(n) === 1) m.stop = reverse(m.stop + n, irisMarks.length)
    this.panel()
  }
  adjust(dt) {
    const keys = this.g.input.keys
    const axis = (a, b, c, d) => Number(keys.has(a) || keys.has(c)) - Number(keys.has(b) || keys.has(d))
    const direction = [
      axis('KeyD', 'KeyA', 'ArrowRight', 'ArrowLeft'),
      axis('KeyS', 'KeyW', 'ArrowDown', 'ArrowUp'),
      axis('Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract'),
      axis('KeyX', 'KeyZ'),
    ]
    const amount = Math.min(dt, 0.115) * 1.156 * (keys.has('ShiftLeft') ? 0.38 : 1)
    for (let k = 0; k < 4; k++) {
      if (direction[k]) this.steer(k, direction[k] * amount)
      this.stick[k] += (this.ideal[k] - this.stick[k]) * (1 - Math.exp(-dt * 9.167))
    }
  }
  tick(dt) {
    const { g, i, m } = this
    const prev = this.stick.slice()
    if (this.phase !== 'review') this.adjust(dt)
    const start = this.t
    if (this.live) this.t = clamp(this.t + dt, 0, sourceSeconds)
    if (this.locked) fillPath(m, start, this.t, prev, this.stick)
    const n = timeAt(this.t)
    if (n !== this.last || this.redraw || g.redraw || this.live) {
      const v = this.stage.frame(i, m, n, this.phase === 'review' ? undefined : this.stick)
      this.redraw = g.redraw = false
      this.last = n
      this.bar.value = n
      this.bar.style.setProperty('--extent', (100 * n) / (sourceFrames - 1) + '%')
      this.info.textContent = timecode(n)
      this.glow.textContent =
        i === 1
          ? kitLenses[m.lens] + ' mm   ƒ/' + (1.4 / v.opening).toFixed(1)
          : Math.round(v.mm) + ' mm  ' + times[v.day][2]
      if (this.phase === 'review')
        this.glow.textContent = getName(this.ep, i, m) + '　' + this.glow.textContent
      if (this.guide === 2)
        this.ring.style.opacity = v.ring && Math.abs(v.ring.h - 0.855) < 0.025 ? 1 : 0.54
    }
    if (this.t >= sourceSeconds - 1e-6) {
      if (this.locked) this.complete()
      else if (this.running) {
        this.running = false
        this.transport()
      }
    }
  }
}
