import { Audition } from './ep-audio.js'
import { icon } from './icons.js'
import { $, btn, tool, badge, pad } from './hud.js'
import { people } from './data.js'
import { clamp } from './kit.js'
import { filmHeader, mountFilm } from './ep-unit.js'
import { timecode, rails } from './ep-move.js'
import { Negative, looks, joins, soundNames } from './ep-render.js'
import { startOf, lengths, shotIn, trim, crop, diameter, centre, cleanFit } from './ep-splice.js'
import {
  epTitle,
  frameRate,
  sourceFrames,
  shots,
  atFrame,
  totalFrames,
  finishEdit,
  decodeEdit,
  freshEdit,
} from './episode-spec.js'

const tag = (i) => shots[i].tag
const showPct = (v) => Number((v / 10).toFixed(1)) + '%'
const toggle = (key, name, on, c = '') =>
  `<button class="${c}" data-act="cam:${key}" aria-pressed="${on}">${name}</button>`
const press = (key, name, ic = '', k = '') => btn('cam:' + key, name, 'camGhost', ic, k)
const group = (key, arr, sel) =>
  `<div class="cutChoice">${arr.map((s, i) => toggle(key + ':' + i, s, i === sel)).join('')}</div>`
const slider = (key, title, min, max) =>
  `<label class="cutLine"><span>${title}</span><input data-param="${key}" min="${min}" max="${max}" type="range" step="1" aria-label="${title}"><output></output></label>`
const brief = [
  '开门，带出红车。',
  '收住光圈，让圆形留在画面里。',
  '先给轮轴一个近景，再把远处的楼群拉进来。',
  '让窗框带出江面。',
]
const words = ['对圆', '截取', '风格']
const ids = ['scale', 'pan', 'tilt']
const stamp = (d, i) => tag(i) + pad(d.ids[i])
export class Cut {
  constructor(g, guest = null) {
    this.guest = guest
    this.g = g
    this.audio = new Audition(g)
    const ep = (this.ep = guest || g.p.episode)
    const d = (this.draft = decodeEdit(ep, ep.draft) || freshEdit(ep))
    this.negative = new Negative(g, ep, [736, 1024, 1216][g.quality])
    this.i = 1
    this.k = startOf(d, 2) - 1
    this.t = this.k / frameRate
    this.running = false
    this.redraw = true
    this.tab = guest ? 2 : 0
    this.split = 50
    this.onion = false
    this.check = true
    this.history = []
    this.redrawStrip = true
    this.last = -1
    const el = (this.el = mountFilm(
      g,
      'cutSession',
      filmHeader(
        '05',
        guest ? '试剪台' : '剪辑台',
        guest ? '副本　/　不改变自己的存档' : epTitle,
        press('undo', '撤销', 'back', 'U'),
      ) +
        `
    <main class="cutWorkspace">
      <div class="cutViewer">
        <div class="cutFilm"><div class="cutInner">
          <div class="cutCompare" data-touch>
            <i id="cutWipe"></i>
            <span id="negLeft"></span><span id="negRight"></span>
          </div>
        </div></div>
        <nav class="cutTransport">
          ${tool('cam:play', 'play', '播放或暂停', 'Space')}
          ${tool('cam:first', 'back', '回到片头', 'Home')}
          <b id="cutClock">00:00:00</b>
          <span> / </span><em id="cutFull"></em>
          <div>${press('junction', '看切点', 'view', 'J')}${press('run', '看全片', 'film', 'V')}</div>
        </nav>
      </div>
      <aside class="cutRail">
        <nav class="cutTabs">${words.map((s, i) => toggle('tab:' + i, s, i === 0)).join('')}</nav>
        <div class="cutDetails"></div>
      </aside>
      <section class="cutLineup" aria-label="剪辑时间线">
        <div class="cutTrack">
          <div class="cutRuler"></div>
          <div class="cutClips">${shots
            .map(
              (s, i) => `
            <button data-act="cam:select:${i}" class="cutClip" aria-label="剪辑镜头 ${s.tag} ${s.title}">
              <canvas width="296" height="108"></canvas>
              <b></b><small>${s.title}</small><span></span>
            </button>`,
            )
            .join('')}
          </div>
          <span class="cutCursor"></span>
          <input data-param="head" aria-label="成片进度" class="cutSeek" type="range" min="0" step="1">
        </div>
        <div class="cutDelivery">${badge(g.faces[4], 37)}
          <div><b>${people[4].name}　/　后期</b><p></p></div>
          ${btn('cam:lock', '定稿看片', 'epOk', 'forward', 'E')}
        </div>
      </section>
    </main>`,
    ))
    const at = (s) => el.querySelector(s)
    this.rail = at('.cutDetails')
    this.tickLine = at('.cutRuler')
    this.tip = at('.cutDelivery p')
    this.play = at('[data-act="cam:play"]')
    this.hand = at('[data-act="cam:undo"]')
    this.done = at('[data-act="cam:lock"]')
    this.clips = Array.from(el.querySelectorAll('.cutClip'))
    this.cursor = at('.cutCursor')
    this.jog = at('.cutSeek')
    this.compare = at('.cutCompare')
    this.wipe = at('#cutWipe')
    this.inner = at('.cutInner')
    this.inner.prepend(this.negative.cv)
    this.bind()
    this.panel()
    if (guest && !g.p.settings.reduce)
      this.preview(Math.max(0, startOf(d, 2) - 37), Math.min(totalFrames(d), startOf(d, 2) + 86))
  }
  get walk() {
    return this.negative.stage.walk
  }
  resize() {
    this.redraw = true
  }
  dispose() {
    this.events.abort()
    this.audio.hush()
    this.persist()
    this.negative.release()
  }
  persist() {
    const d = decodeEdit(this.ep, this.draft)
    if (!d) return
    this.ep.draft = d
    this.ep.picks = d.ids.slice()
    if (!this.guest) this.g.keep()
  }
  remember() {
    const snapshot = JSON.stringify(this.draft)
    if (snapshot !== this.history[this.history.length - 1]) this.history.push(snapshot)
    if (this.history.length > 20) this.history.shift()
    this.hand.disabled = false
  }
  bind() {
    this.events = new AbortController()
    const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: this.events.signal })
    let drag = null
    on(this.compare, 'pointerdown', (e) => {
      if (e.button !== 0) return
      this.compare.setPointerCapture(e.pointerId)
      drag = e.pointerId
      this.drag(e)
    })
    on(this.compare, 'pointermove', (e) => {
      if (drag === e.pointerId) this.drag(e)
    })
    on(this.compare, 'lostpointercapture', () => {
      drag = null
    })
    let field = null
    on(this.el, 'input', (e) => {
      const key = e.target.dataset.param
      const val = Number(e.target.value)
      if (key === 'head') return this.seek(val)
      if (key === 'split') {
        this.split = val
        this.changing()
        return
      }
      if (!key) return
      if (field !== key) this.remember()
      field = key
      const d = this.draft
      this.running = false
      this.loop = null
      if (key === 'in' || key === 'out') {
        this.check = false
        this.k = trim(d, this.i, key === 'out', val + (key === 'out' ? 1 : 0))
        this.t = this.k / frameRate
      } else if (ids.includes(key)) {
        this.check = true
        d.adjust[this.i - 1] = crop(d.adjust[this.i - 1], ids.indexOf(key), val)
      }
      this.changing()
    })
    on(this.el, 'change', () => {
      field = null
      this.persist()
    })
  }
  drag(e) {
    const r = this.compare.getBoundingClientRect()
    this.split = clamp(Math.round((100 * (e.clientX - r.left)) / r.width), 0, 100)
    this.changing()
  }
  panel() {
    const { draft: d, ep, i, tab, rail } = this
    const item = shotIn(ep, d, i)
    const choice = ep.rushes[i]
      .map((m) => toggle('choose:' + m.id, tag(i) + pad(m.id), m.id === d.ids[i]))
      .join('')
    for (const [j, elem] of this.el.querySelectorAll('.cutTabs button').entries())
      elem.setAttribute('aria-pressed', tab === j)
    if (tab === 0) {
      rail.innerHTML = `<div class="cutRead"><b>光圈 → 轮轴</b><span id="fitLabel"></span></div>
     <div class="cutChoice">${toggle('split', '左右对照', !this.onion)}${toggle('onion', '重叠', this.onion)}</div>
     ${slider('split', this.onion ? '上层' : '分界', 0, 100)}
     <div class="cutRead"><b>调整画面</b>
       ${toggle('side:1', stamp(d, 1), i === 1)}${toggle('side:2', stamp(d, 2), i === 2)}
     </div>
     ${slider('scale', '放大', 1000, 2000)}
     ${slider('pan', '左右', -500, 500)}
     ${slider('tilt', '上下', -500, 500)}
     <div class="cutTweak">${press('uncrop', '还原')}${btn('cam:fit', '自动对齐', 'epOutline', 'target', 'M')}</div>
     <p>先放大，再上下左右移动。自动对齐也会微调两边的剪切点。</p>`
    } else if (tab === 1) {
      rail.innerHTML = `<div class="cutRead"><b>${stamp(d, i)}　${shots[i].title}</b><span id="cutSpan"></span></div>
     <div class="cutNotes">${rails[i][item.rig]} · ${brief[i]}</div>
     ${slider('in', '入点', 0, sourceFrames - 24)}
     ${slider('out', '出点', 23, sourceFrames - 1)}
     <div class="cutTweak">${press('full', '留全 5 秒') + press('preview', '看本镜', 'play', 'L')}</div>
     <div class="cutRead"><b>卡内素材</b>${choice}</div>
     <p>点时间线切换镜头，拖动入点和出点。每条至少保留 1 秒。</p>
     ${this.guest ? press('book', '回自己的分镜', 'notebook') : this.ep.rushes[i].length < 3 ? press('reshoot', '回现场补拍', 'camera') : press('reshoot', '选条腾位', 'album')}`
    } else {
      const match = this.guest
        ? `<div class="cutRead"><b>同一刀，你会怎么剪？</b></div>
       <div class="cutChoice pairJoin">${toggle('join:0', 'A　硬切', d.join === 0)}${toggle('join:2', 'B　叠化', d.join === 2)}</div>
       <p>点 A 或 B 播一遍。切到「对圆」拖动中线，试试把两个圆拼起来。</p>`
        : ''
      rail.innerHTML = `${match}<div class="cutRead"><b>调色</b></div>${group('grade', looks, d.grade)}
     ${this.guest ? `<div class="cutRead"><b>第三种剪法</b>${toggle('join:1', '闪白', d.join === 1)}</div>` : `<div class="cutRead"><b>光圈与轮轴之间</b></div>${group('join', joins, d.join)}`}
     <div class="cutRead"><b>声音</b></div>${group('sound', soundNames, d.sound)}
     <div class="cutChoice">${toggle('bars', '宽银幕', d.bars)}${toggle('caption', '首尾片名', d.caption)}</div>
     <p>片名保留同人作品标识。声音随成片保存，按 0 可以切换设备监听。</p>`
    }
    rail.scrollTop = 0
    this.changing()
  }
  changing() {
    const { ep, draft: d, i, tab } = this
    const value = (key, n, label, range = null) => {
      const slider = this.rail.querySelector('[data-param="' + key + '"]')
      if (!slider) return
      if (range) {
        slider.min = range[0]
        slider.max = range[1]
        slider.disabled = range[0] === range[1]
      }
      slider.value = n
      slider.nextElementSibling.textContent = label
    }
    const state = diameter(ep, d)
    const precise = state.close
    if (tab === 0) {
      const [k, x, y] = d.adjust[i - 1]
      const m = Math.floor((k - 1000) * 0.5)
      value('scale', k, showPct(k))
      value('pan', x, showPct(x), [-m, m])
      value('tilt', y, showPct(y), [-m, m])
      value('split', this.split, this.split + '%')
      const a = $('fitLabel')
      a.textContent = precise
        ? '轮廓吻合'
        : state.oblique > 0.064
          ? '镜头有倾角'
          : '偏差 ' + (100 * state.error).toFixed(1) + '%'
      a.className = precise ? 'hit' : ''
    } else if (tab === 1) {
      const [a, b] = d.cuts[i]
      value('in', a, timecode(a), [0, b - 24])
      value('out', b - 1, timecode(b - 1), [a + 23, sourceFrames - 1])
      $('cutSpan').textContent = timecode(b - a)
    }
    this.tip.textContent = this.guest
      ? '只改这份副本。定稿后可导出或复制链接。'
      : precise
        ? '两个圆对上了。放一遍看转场。'
        : '试试把光圈最后一帧和轮轴第一帧对上。'
    const total = totalFrames(d),
      lens = lengths(d)
    $('cutFull').textContent = timecode(total)
    this.jog.max = total - 1
    this.tickLine.style.setProperty('--unit', 600 / total + '%')
    this.k = clamp(this.k, 0, total - 1)
    this.timecode()
    this.tickLine.innerHTML = Array.from(
      { length: Math.ceil(total / 48) },
      (_, i) => `<i style="left:${(100 * i * 48) / total}%">${pad(i * 2)}</i>`,
    ).join('')
    this.clips.forEach((b, n) => {
      b.style.width = (100 * lens[n]) / total + '%'
      b.setAttribute('aria-pressed', tab === 0 ? n === 1 || n === 2 : i === n)
      b.querySelector('b').textContent = stamp(d, n)
      b.querySelector('span').textContent = (lens[n] / frameRate).toFixed(1) + 's'
    })
    this.hand.disabled = !this.history.length
    this.redraw = true
  }

  timecode() {
    const { k, draft: d } = this
    this.jog.value = k
    $('cutClock').textContent = timecode(k)
    this.cursor.style.left = (100 * k) / totalFrames(d) + '%'
    const curr = atFrame(d, k)
    for (const [i, b] of this.clips.entries()) {
      b.classList.toggle('current', !this.check && curr.i === i)
    }
    this.play.innerHTML = icon(this.running ? 'pause' : 'play', 18)
  }
  seek(k) {
    this.running = false
    this.loop = null
    this.check = false
    this.audio.hush()
    this.k = clamp(k, 0, totalFrames(this.draft) - 1)
    this.t = this.k / frameRate
    const i = atFrame(this.draft, this.k).i
    if (this.tab === 1 && this.i !== i) {
      this.i = i
      this.panel()
    }
    this.timecode()
    this.redraw = true
  }
  preview(k, end) {
    this.check = false
    this.audio.prepare(this.ep, this.draft)
    this.k = k
    this.loop = end
    this.running = true
    this.t = k / frameRate
    this.redraw = true
    this.timecode()
  }
  keydown(e) {
    const k = e.code
    if (
      e.target.matches('input') &&
      ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'ArrowDown', 'ArrowUp'].includes(k)
    )
      return false
    e.preventDefault()
    if (/^(Digit|Numpad)[1-4]$/.test(k)) {
      if (!e.repeat) this.command('select', Number(k.slice(-1)) - 1)
      return true
    }
    if (this.guest && ['KeyA', 'KeyB'].includes(k)) {
      if (!e.repeat) {
        this.tab = 2
        this.command('join', k === 'KeyA' ? 0 : 2)
      }
      return true
    }
    const fn = {
      Space: 'play',
      KeyV: 'run',
      KeyJ: 'junction',
      KeyM: 'fit',
      KeyU: 'undo',
      KeyB: 'book',
      KeyI: 'book',
      Enter: 'lock',
      NumpadEnter: 'lock',
      KeyE: 'lock',
      Escape: 'escape',
      KeyL: 'preview',
      Home: 'first',
      KeyF: 'fullscreen',
      KeyQ: 'nextTab',
      ArrowLeft: 'left',
      ArrowRight: 'right',
      Comma: 'left',
      Period: 'right',
    }[k]
    if (fn && (!e.repeat || fn === 'left' || fn === 'right')) this.command(fn)
    return true
  }
  command(key, n = 0) {
    const { draft: d, ep, i, g, k } = this
    const joint = startOf(d, 2)
    const total = totalFrames(d)
    if (key === 'book') return g.episodeBook()
    if (key === 'escape') return g.close()
    if (key === 'fullscreen') return g.action('fullscreen')
    if (key === 'lock') {
      if (!finishEdit(ep, d)) {
        g.hud.hint('请检查入点和出点', 'film')
        return
      }
      this.persist()
      g.sound.play('change', 0.22, 1.244)
      return this.guest ? g.sampleEdit(ep, true) : g.episodeGo('warp', 8)
    }
    if (key === 'undo' && this.history.length) {
      this.draft = JSON.parse(this.history.pop())
      this.seek(Math.min(k, totalFrames(this.draft) - 1))
      this.check = this.tab === 0
      this.redrawStrip = true
      this.panel()
      this.persist()
      return
    }
    if (key === 'play') {
      if (this.running) return this.seek(this.k)
      return this.preview(k === total - 1 ? 0 : k, total)
    }
    if (key === 'first') return this.seek(0)
    if (key === 'run') return this.preview(0, total)
    if (key === 'junction') return this.preview(Math.max(0, joint - 37), Math.min(total, joint + 48))
    if (key === 'preview') return this.preview(startOf(d, i), startOf(d, i + 1))
    if (key === 'left' || key === 'right') return this.seek(k + (key === 'left' ? -1 : 1))
    if (key === 'reshoot' && this.guest) return
    if (key === 'reshoot') {
      this.persist()
      return g.episodeRolls(i)
    }
    this.running = false
    this.loop = null
    if (key === 'nextTab') return this.command('tab', (this.tab + 1) % 3)
    if (key === 'select' && shots[n]) {
      this.tab = 1
      this.i = n
      this.seek(startOf(d, n) + Math.floor(lengths(d)[n] * 0.32))
    }
    if (key === 'side' && (n === 1 || n === 2)) this.i = n
    if (key === 'split' || key === 'onion') {
      this.split = 50
      this.onion = key === 'onion'
    }
    if (key === 'tab' && words[n]) {
      this.tab = n
      if (n === 0) this.i = clamp(i, 1, 2)
      if (n === 1) this.i = atFrame(d, k).i
      if (n === 2 && this.k === 0) this.seek(Math.min(21, total - 1))
    }
    if (key === 'uncrop' && (i === 1 || i === 2)) {
      this.remember()
      d.adjust[i - 1] = cleanFit()
    }
    if (key === 'fit') {
      this.remember()
      this.tab = 0
      this.i = clamp(i, 1, 2)
      this.split = 50
      const aligned = centre(ep, d, true)
      this.seek(startOf(d, 2) - 1)
      if (!aligned.close) g.hud.hint('已靠近，试着移动切点或换一条素材', 'target')
      else g.sound.play('button', 0.246, 1.25)
    }
    if (key === 'full') {
      this.remember()
      d.cuts[i] = [0, sourceFrames]
      this.seek(startOf(d, i))
      this.redrawStrip = true
    }
    if (key === 'choose' && ep.rushes[i].some((a) => a.id === n)) {
      this.remember()
      d.ids[i] = n
      this.redrawStrip = true
      this.seek(startOf(d, i) + Math.trunc(lengths(d)[i] * 0.4))
    }
    if (key === 'caption' || key === 'bars') {
      this.remember()
      d[key] = !d[key]
      if (key === 'caption') this.seek(13)
    }
    if (
      (key === 'grade' && looks[n]) ||
      (key === 'join' && joins[n]) ||
      (key === 'sound' && soundNames[n])
    ) {
      this.remember()
      d[key] = n
      if (key === 'join') this.preview(Math.max(0, joint - 30), Math.min(total, joint + 39))
    }
    this.check = this.tab === 0
    if (this.check) {
      this.k = startOf(d, 2) - (this.i === 1 ? 1 : 0)
      this.t = this.k / frameRate
    }
    this.panel()
    this.persist()
  }
  ribbon() {
    for (const [i, b] of this.clips.entries()) {
      const c = b.querySelector('canvas'),
        d = this.draft
      const id = String(d.ids[i])
      if (c.dataset.id === id) continue
      const f = [7, 64, 107, 82][i]
      const raw = this.negative.expose(d, i, f)
      c.getContext('2d').drawImage(
        raw,
        0,
        (c.height - (c.width * 9) / 16) * 0.5,
        c.width,
        (c.width * 9) / 16,
      )
      c.dataset.id = id
      this.redraw = true
      return
    }
    this.redrawStrip = false
  }
  tick(dt) {
    const { g, draft: d } = this
    if (this.running) {
      this.t += dt
      const f = Math.floor(this.t * frameRate + 1e-5)
      if (f >= this.loop) this.seek(this.loop - 1)
      else if (f !== this.k) {
        this.k = f
        this.redraw = true
        this.timecode()
      }
    }
    if (this.redrawStrip && !this.running) this.ribbon()
    this.audio.update(this.t, this.running)
    if (this.redraw || g.redraw) {
      this.compare.hidden = !this.check
      if (this.check) {
        this.wipe.hidden = this.onion
        this.wipe.style.left = this.split + '%'
        $('negLeft').textContent = stamp(d, 1) + '　出点 ' + pad(d.cuts[1][1] - 1)
        $('negRight').textContent = stamp(d, 2) + '　入点 ' + pad(d.cuts[2][0])
        this.negative.inspect(d, this.split * 0.01, this.onion)
      } else this.negative.picture(d, this.k)
      this.last = this.k
      this.redraw = g.redraw = false
    }
  }
}
