import { T, canvas } from './kit.js'
import { icon } from './icons.js'
import { saveBlob } from './gallery.js'
import { skyFrame, plateAddress } from './visit-frame.js'
import { times } from './story.js'

const plates = [
  [0, '全景'],
  [6, '主楼'],
  [3, '3 号楼'],
  [5, '5 号楼'],
]
const marks = {
  3: [-80.6542, 83.7735, 101.7124, -0.71536, 0.71616, 27.16, 32.7],
  5: [41.16487, 16.45735, 33.3911, 0.878, 0.425, 62.2, 76.2],
  6: [-2.122, 1.355, 16.634, 0.657, -0.052, 50.751, 66.8],
}
function platePosition(tour, tall, plate) {
  if (!plate) return skyFrame(tall ? 1024 : 1280, tall ? 1280 : 720, tour.az, tour.el, true).camera
  const [x, y, z, yaw, pitch, wide, portrait] = marks[plate]
  return { x, y, z, yaw, pitch, fov: tall ? portrait : wide }
}

// Two real passes of the campus renderer. Both use the same lens matrix,
// scene clock and roof position. The reveal never changes the exposure.
export function proofPair(tour, w, tall, plate = 0) {
  const g = tour.g
  const h = tall ? (w * 5) / 4 : (w * 9) / 16
  const r = g.renderer
  const cam = g.camera
  const size = r.getSize(new T.Vector2())
  const ratio = r.getPixelRatio()
  const aspect = cam.aspect
  const day = g.state.day
  const before = g.focus
  // Frame once per sensor format, independently of output resolution.
  const view = platePosition(tour, tall, plate)
  const resize = size.x !== w || size.y !== h || ratio !== 1
  const pair = []
  try {
    if (resize) r.setDrawingBufferSize(w, h, 1)
    cam.aspect = w / h
    g.focus = { ...view, tripod: true }
    g.cameraPose(0, true)
    for (const i of [0, 2]) {
      g.changeDay(i)
      if (i === 2) g.light.balanceWindows(plate)
      g.draw(0)
      const c = canvas(w, h)
      const ctx = c.getContext('2d')
      if (!ctx || g.el.width !== w || g.el.height !== h || r.getContext().isContextLost())
        throw Error('No drawing buffer for the roof plate')
      ctx.drawImage(g.el, 0, 0)
      pair.push(c)
    }
  } finally {
    g.focus = before
    g.changeDay(day)
    cam.aspect = aspect
    if (resize) r.setDrawingBufferSize(size.x, size.y, ratio)
    g.cameraPose(0, true)
    g.redraw = true
  }
  return pair
}

export class Sundial {
  constructor(tour, { plate = 0, tall, reveal = 50 } = {}) {
    this.plate = plate
    this.copyId = 0
    this.tour = tour
    this.root = tour.root
    this.sheet = document.createElement('section')
    this.sheet.className = 'sdSheet'
    this.sheet.setAttribute('role', 'dialog')
    this.sheet.setAttribute('aria-modal', 'true')
    this.sheet.setAttribute('aria-label', '昼夜对照')
    this.sheet.innerHTML = `<header><div class="sdIntro"><b>同一个机位，两种天色</b><small>开机日　/　影视飓风非官方同人</small></div>
      <button data-act="visitExitProof" aria-label="返回导览">${icon('back', 18)}<span>返回导览</span></button>
      <div class="sdMarks" role="group" aria-label="拍摄机位">
        ${plates.map(([id, label]) => `<button data-act="visitPlate:${id}" aria-pressed="false">${label}</button>`).join('')}
      </div></header>
      <div class="sdPair" aria-busy="true">
        <div class="sdGlass" hidden>
          <span>${icon('sun', 17)}${times[0][1]}</span><span>${icon('moon', 16)}${times[2][1]}</span>
          <i class="sdLine"><em>${icon('swap', 20)}</em></i>
          <input aria-label="晴日画面占比" min="0" max="100" value="50" step="1" type="range">
        </div>
        <div class="sdLoading" role="status">正在拍摄晴日和夜景…</div>
      </div>
      <footer><span role="status">拖动分界线看开灯前后</span>
      <button data-act="visitShape" class="sdRatio" disabled>${icon('swap', 16)}<b></b></button>
      <button data-act="visitLink" class="sdShare" title="复制机位链接" aria-label="复制机位链接" disabled>${icon('link', 17)}<b>复制机位</b></button>
      <button data-act="visitSaveProof" disabled>${icon('download', 18)}存为图片</button></footer>
      <div class="sdCopyPanel" role="dialog" aria-modal="true" aria-label="手动复制机位" hidden>
        <div><b>复制这个机位</b>
          <p>长按或全选复制。对方可以从这里拖动看昼夜。</p>
          <input readonly aria-label="机位链接" spellcheck="false">
          <button data-act="visitDismissLink">返回看图</button>
        </div>
      </div>`
    const q = (x) => this.sheet.querySelector(x)
    this.frame = q('.sdPair')
    this.glass = q('.sdGlass')
    this.loading = q('.sdLoading')
    this.caption = q('footer span')
    this.field = q('.sdGlass input')
    this.field.value = String(reveal)
    this.linkButton = q('[data-act=visitLink]')
    this.linkPanel = q('.sdCopyPanel')
    this.linkField = q('.sdCopyPanel input')
    this.linkClose = q('[data-act=visitDismissLink]')
    this.controls = [q('header'), this.frame, q('footer')]
    this.saveButton = q('[data-act=visitSaveProof]')
    this.shapeButton = q('[data-act=visitShape]')
    this.back = q('[data-act=visitExitProof]')
    this.marks = [...this.sheet.querySelectorAll('.sdMarks button')]
    this.previous = this.root.querySelector('.vtPage')
    this.previous.inert = true
    this.previous.hidden = true
    this.root.append(this.sheet)
    this.back.focus({ preventScroll: true })
    this.field.addEventListener('input', () => this.display())
    this.sheet.addEventListener('keydown', (e) => {
      if (e.code === 'Tab') {
        if (!this.linkPanel.hidden) {
          e.preventDefault()
          const control = e.target === this.linkField ? this.linkClose : this.linkField
          control.focus({ preventScroll: true })
          if (control === this.linkField) control.select()
          return
        }
        const last = !this.saveButton.disabled
          ? this.saveButton
          : !this.shapeButton.disabled
            ? this.shapeButton
            : !this.glass.hidden
              ? this.field
              : this.back
        if ((!e.shiftKey && e.target === last) || (e.shiftKey && e.target === this.back)) {
          e.preventDefault()
          ;(e.shiftKey ? last : this.back).focus({ preventScroll: true })
        }
      }
    })
    this.prepare(tall ?? innerHeight > innerWidth * 1.18)
  }
  switchPlate(id) {
    if (this.shapeButton.disabled || !plates.some(([v]) => v === id)) return
    if (this.plate === id && this.pair) {
      this.field.focus({ preventScroll: true })
      return
    }
    this.plate = id
    this.prepare(this.tall)
  }
  lock(locked) {
    for (const b of this.marks) b.disabled = locked
    this.linkButton.disabled = this.shapeButton.disabled = this.saveButton.disabled = locked
    if (locked) this.copyId++
  }
  switchFormat() {
    if (this.shapeButton.disabled) return
    this.prepare(!this.tall)
  }
  prepare(tall) {
    this.tall = tall
    this.back.focus({ preventScroll: true })
    this.label = this.plate ? plates.find(([id]) => id === this.plate)[1].replaceAll(' ', '') : '三栋楼'
    this.marks.forEach((b, i) => b.setAttribute('aria-pressed', String(plates[i][0] === this.plate)))
    this.sheet.setAttribute('aria-label', this.label + '昼夜对照')
    this.sheet.classList.toggle('sdPortrait', tall)
    this.shapeButton.querySelector('b').textContent = tall ? '4:5' : '16:9'
    const cue = tall ? '竖图 4 比 5，切到横图' : '横图 16 比 9，切到竖图'
    this.shapeButton.title = cue
    this.shapeButton.setAttribute('aria-label', cue)
    this.lock(true)
    this.frame.setAttribute('aria-busy', 'true')
    this.glass.hidden = true
    this.loading.hidden = false
    this.loading.textContent = '正在拍摄' + this.label + '的晴日和夜景…'
    this.caption.textContent = '保留同一角度'
    this.clearPictures()
    this.job = requestAnimationFrame(() => {
      this.job = requestAnimationFrame(() => this.take())
    })
  }
  take() {
    if (this.tour.g.rooftops !== this.tour || this.tour.sheet !== this || !this.sheet.isConnected) return
    const g = this.tour.g
    try {
      const high = g.quality > 0 && !g.portraitFallback && innerWidth >= 880
      const w = this.tall ? (high ? 1280 : 1024) : high ? 1920 : 1280
      try {
        this.pair = proofPair(this.tour, w, this.tall, this.plate)
      } catch (error) {
        if (g.lost) throw error
        this.pair = proofPair(this.tour, this.tall ? 800 : 960, this.tall, this.plate)
      }
      this.frame.prepend(...this.pair)
      this.loading.hidden = true
      this.glass.hidden = false
      this.saveButton.disabled = false
      this.display()
      this.field.focus({ preventScroll: true })
    } catch {
      this.loading.textContent = '暂时拍不了，请返回导览后再试。'
      this.caption.textContent = '已保留原来的天色'
    } finally {
      this.frame.setAttribute('aria-busy', 'false')
      this.lock(false)
      this.saveButton.disabled = this.linkButton.disabled = !this.pair
    }
  }
  display() {
    const n = Number(this.field.value)
    this.frame.style.setProperty('--reveal', n + '%')
    this.syncLabels()
    this.field.setAttribute('aria-valuetext', '晴日 ' + n + '%，夜景 ' + (100 - n) + '%')
    this.caption.textContent = n === 100 ? '晴日全景' : n === 0 ? '夜间全景' : '拖动看昼夜'
  }
  syncLabels() {
    if (!this.pair) return
    const [sun, moon] = this.glass.querySelectorAll('span')
    const width = this.frame.clientWidth
    const min = innerWidth <= 590 || innerHeight <= 534 ? 92 : 129
    const pos = (width * Number(this.field.value)) / 100
    sun.hidden = pos < min
    moon.hidden = width - pos < min
  }
  address() {
    return plateAddress(this.plate, this.tall, Number(this.field.value), this.tour.az, this.tour.el)
  }
  async copyView() {
    if (!this.pair || this.linkButton.disabled) return
    const value = this.address()
    if (!value) return
    const id = ++this.copyId
    try {
      await navigator.clipboard.writeText(value)
      if (this.sheet.isConnected && id === this.copyId && value === this.address()) {
        this.caption.textContent = '已复制机位'
      }
    } catch {
      if (!this.sheet.isConnected || id !== this.copyId || value !== this.address()) return
      // Embedded players and offline pages may deny clipboard access.
      for (const el of this.controls) el.inert = true
      this.linkPanel.hidden = false
      this.linkField.value = value
      this.linkField.focus({ preventScroll: true })
      this.linkField.select()
    }
  }
  hideLink(restoreFocus) {
    this.linkPanel.hidden = true
    for (const el of this.controls) el.inert = false
    if (restoreFocus) this.linkButton.focus({ preventScroll: true })
  }
  save() {
    if (!this.pair || this.saveButton.disabled) return
    const [day, night] = this.pair
    const x = Math.round((day.width * Number(this.field.value)) / 100)
    const suffix = x === day.width ? '晴日' : x === 0 ? '夜间' : '昼夜对照'
    const write = (blob) => {
      if (!this.sheet.isConnected) return
      this.lock(false)
      if (!blob) {
        this.caption.textContent = '保存失败，请重试'
        return
      }
      saveBlob(blob, '开机日-' + this.label + '-' + suffix + '.jpg')
      this.caption.textContent = day.width + ' × ' + day.height
      this.saveButton.focus({ preventScroll: true })
    }
    this.lock(true)
    try {
      const image = canvas(day.width, day.height, (ctx, w, h) => {
        ctx.drawImage(night, 0, 0)
        if (x) ctx.drawImage(day, 0, 0, x, h, 0, 0, x, h)
      })
      image.toBlob(write, 'image/jpeg', 0.966)
    } catch {
      write(null)
    }
  }
  clearPictures() {
    if (this.pair)
      for (const c of this.pair) {
        c.remove()
        c.width = c.height = 1
      }
    this.pair = null
  }
  leave() {
    cancelAnimationFrame(this.job)
    this.sheet.remove()
    this.clearPictures()
    this.previous.hidden = false
    this.previous.inert = false
    this.tour.sheet = null
    this.tour.draw()
    this.root.querySelector('[data-act=visitProof]')?.focus({ preventScroll: true })
  }
}
