import { btn, tool } from './hud.js'
import { timecode } from './ep-move.js'
import { screeningAddress } from './ep-link.js'
import { atFrame, shots } from './episode-spec.js'
import { clamp } from './kit.js'

const norm = (v) => Math.round(clamp(v * 1023, 0, 1023))
const act = (id, text, ic, key, cl = 'camGhost') => btn('cam:' + id, text, cl, ic, key)

export const markerControls = `<section class="pinBar" hidden>
  <div class="pinJog">${tool('cam:left', 'back', '上一帧', '←')}<output aria-label="标记时间"></output>${tool('cam:right', 'forward', '下一帧', '→')}</div>
  <div class="pinNote">
    <strong>点一下画面，圈出你看到的细节</strong>
    <small role="status">复制链接，对方点开就能停在这里。</small>
  </div>
  <div class="pinButtons">
    ${act('original', '原标记', 'refresh', 'T')}
    ${act('unmark', '看片', 'play', 'E')}
    ${act('edit', '重剪', 'film', 'R')}
    ${act('pinCopy', '复制这帧', 'link', 'C', 'epOk')}
  </div>
  <input type="text" hidden readonly dir="ltr" aria-label="带标记的影片链接">
</section>`

export class Marker {
  constructor(show) {
    this.show = show
    this.el = show.el
    this.bar = show.el.querySelector('.pinBar')
    this.seek = show.rail
    this.clock = this.bar.querySelector('output')
    this.head = this.bar.querySelector('strong')
    this.note = this.bar.querySelector('small')
    this.link = this.bar.querySelector('input')
    this.restore = this.bar.querySelector('[data-act="cam:original"]')
    this.hit = show.im
    this.plate = document.createElement('button')
    this.plate.type = 'button'
    this.plate.className = 'plateFlip'
    this.plate.hidden = true
    this.plate.dataset.act = 'cam:plate'
    this.plate.setAttribute('aria-keyshortcuts', 'H')
    this.plate.title = '对照同一帧里的新旧轮毂，按 H 切换'
    this.plate.innerHTML = '<span>旧轮毂</span><span>新轮毂</span><kbd>H</kbd>'
    this.el.querySelector('.filmHeader > div').before(this.plate)
    this.sourcePlate = show.ep.plate
    this.overlay = document.createElement('span')
    this.overlay.className = 'pinRing'
    this.overlay.setAttribute('aria-hidden', 'true')
    this.hit.after(this.overlay)
    this.overlay.hidden = true
    this.lens = document.createElement('canvas')
    this.lens.width = this.lens.height = 216
    this.lens.className = 'pinLoupe'
    this.lens.setAttribute('aria-hidden', 'true')
    this.hit.after(this.lens)
    this.lens.hidden = true
    const strip = (this.pair = document.createElement('div'))
    strip.className = 'pinDuo'
    strip.innerHTML =
      '<div><header><span></span><b></b></header><canvas width="384" height="320"></canvas></div>'.repeat(2)
    this.hit.parentNode.after(strip)
    this.panes = Array.from(strip.children).map((el) => ({
      canvas: el.querySelector('canvas'),
      stamp: el.querySelector('b'),
      label: el.querySelector('span'),
    }))
    this.link.onfocus = () => this.link.select()
    this.hit.addEventListener('click', (e) => {
      if (!this.active) return
      e.stopPropagation()
      if (e.detail || e.clientX || e.clientY) {
        const r = this.hit.getBoundingClientRect()
        this.x = norm((e.clientX - r.left) / r.width)
        this.y = norm((e.clientY - r.top) / r.height)
      }
      this.placed = true
      this.refresh()
      this.draw()
    })
  }
  open(point) {
    const s = this.show
    this.active = true
    this.original = point ? { ...point } : null
    this.x = point?.x ?? 512
    this.y = point?.y ?? 512
    this.placed = !!point
    this.bar.hidden = false
    this.restore.hidden = !point
    this.el.classList.add('marking')
    this.hit.removeAttribute('data-act')
    s.mode = 2
    s.seek(point?.frame ?? s.k)
    this.hit.focus({ preventScroll: true })
  }
  close() {
    if (!this.active) return
    this.active = false
    if (this.neighbour) {
      this.neighbour.width = this.neighbour.height = 1
      this.neighbour = null
    }
    this.el.classList.remove('marking', 'showPlate')
    this.plate.hidden = true
    this.bar.hidden = this.overlay.hidden = this.lens.hidden = true
    this.hit.setAttribute('data-act', 'cam:play')
    this.seek.removeAttribute('aria-valuetext')
    this.show.controls()
  }
  get point() {
    return { frame: this.show.k, x: this.x, y: this.y }
  }
  refresh() {
    const { show: s, original: o } = this
    if (!this.active) return
    this.revision = (this.revision || 0) + 1
    this.link.hidden = true
    this.link.value = ''
    this.hit.setAttribute('aria-label', '点一下圈出这一帧的细节，WASD 微调')
    this.clock.textContent = timecode(s.k)
    this.seek.setAttribute('aria-valuetext', timecode(s.k))
    this.overlay.hidden = !this.placed
    this.lens.hidden = !this.placed
    this.overlay.style.left = (100 * this.x) / 1023 + '%'
    this.overlay.style.top = (100 * this.y) / 1023 + '%'
    this.lens.classList.toggle('onRight', this.x < 512)
    const same = o && this.sourcePlate === s.ep.plate && this.x === o.x && this.y === o.y && s.k === o.frame
    this.restore.disabled = !!same
    const idx = atFrame(s.draft, s.k).i
    const shot = shots[idx]
    this.plate.hidden = !s.guest || idx !== 2
    this.el.classList.toggle('showPlate', !this.plate.hidden)
    this.plate.setAttribute('aria-pressed', s.ep.plate === 2)
    this.plate.setAttribute('aria-label', s.ep.plate === 2 ? '新轮毂，切回旧版' : '旧轮毂，切换新版')
    this.head.textContent = this.placed
      ? (same ? '对方圈在这里' : '已圈出') + ' · ' + shot.tag + ' ' + shot.title
      : '点一下画面，圈出你看到的细节'
    this.note.textContent = this.placed ? '可移动圆圈，或前后逐帧看。' : '复制链接，对方点开就能停在这里。'
    this.bar.querySelector('[data-act="cam:left"]').disabled = s.k === 0
    this.bar.querySelector('[data-act="cam:right"]').disabled = s.k === s.total - 1
  }
  // A phone has space below, but not beside, a widescreen image. Render the
  // neighbour before the actual frame. Cache it while scrubbing across pixels.
  prepare() {
    if (!this.active || !this.pair.offsetWidth) return
    const s = this.show
    const n = s.k === 0 ? 1 : s.k - 1
    if (n === this.side && this.neighbour) return
    const pic = s.negative.picture(s.draft, n)
    const other = (this.neighbour ??= document.createElement('canvas'))
    if (other.width !== pic.width || other.height !== pic.height) {
      other.width = pic.width
      other.height = pic.height
    }
    other.getContext('2d', { alpha: false }).drawImage(pic, 0, 0)
    this.side = n
  }
  draw() {
    if (!this.active) return
    const cv = this.show.negative.cv
    if (this.neighbour && this.pair.offsetWidth) {
      for (let i = 0; i < 2; i++) {
        const { canvas, stamp, label } = this.panes[i]
        const main = i === (this.show.k === 0 ? 0 : 1)
        const frame = main ? this.show.k : this.side
        this.magnify(main ? cv : this.neighbour, canvas, 0.559)
        label.textContent = main ? '这一帧' : frame < this.show.k ? '前一帧' : '后一帧'
        stamp.textContent = timecode(frame)
        label.parentNode.parentNode.classList.toggle('pinNow', main)
      }
    } else if (this.placed) this.magnify(cv, this.lens, 0.222)
  }
  magnify(cv, dest, scale) {
    const c = dest.getContext('2d')
    const size = cv.height * scale
    const w = dest.width,
      h = dest.height,
      r = (size * w) / h
    c.fillStyle = '#090e13'
    c.fillRect(0, 0, w, h)
    c.imageSmoothingEnabled = true
    c.imageSmoothingQuality = 'high'
    c.drawImage(
      cv,
      (cv.width * this.x) / 1023 - r * 0.5,
      (cv.height * this.y) / 1023 - size * 0.5,
      r,
      size,
      0,
      0,
      w,
      h,
    )
    c.beginPath()
    c.arc(w / 2, h / 2, h * 0.084, 0, Math.PI * 2)
    c.lineWidth = 5
    c.strokeStyle = '#0b131ccd'
    c.stroke()
    c.lineWidth = 2.5
    c.strokeStyle = '#ffcf6c'
    c.stroke()
  }
  async copy() {
    if (!this.placed) {
      this.placed = true
      this.refresh()
      this.draw()
    }
    const address = screeningAddress(this.show.ep, location, this.point)
    if (!address) return
    const rev = this.revision
    try {
      await navigator.clipboard.writeText(address)
      if (this.active && rev === this.revision) this.note.textContent = '已复制这帧的链接。可粘贴到回复里。'
    } catch {
      if (!this.active || rev !== this.revision) return
      this.link.hidden = false
      this.link.value = address
      this.link.focus()
      this.link.select()
      this.note.textContent = '链接已选中，长按或按 Ctrl+C 复制。'
    }
  }
  keydown(e) {
    if (e.target === this.link && e.code !== 'Escape') return false
    if (e.target === this.plate && /^(Enter|Space)$/.test(e.code)) return false
    const move = { KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }[e.code]
    if (move) {
      const step = e.shiftKey ? 1 : 12
      this.x = clamp(this.x + step * move[0], 0, 1023)
      this.y = clamp(this.y + step * move[1], 0, 1023)
      this.placed = true
      this.refresh()
      this.draw()
    } else {
      if (e.code === 'Tab' || (e.target === this.seek && /Arrow|Home|End/.test(e.code))) return false
      const fn = {
        Escape: 'leaveMark',
        KeyM: 'leaveMark',
        KeyC: 'pinCopy',
        KeyT: 'original',
        KeyH: 'plate',
        KeyR: 'edit',
        KeyE: 'unmark',
        Space: 'unmark',
        ArrowLeft: 'left',
        ArrowRight: 'right',
        KeyF: 'fullscreen',
        Home: 'first',
      }[e.code]
      if (fn && (!e.repeat || e.code.startsWith('Arrow'))) this.show.command(fn)
    }
    e.preventDefault()
    return true
  }
  command(key) {
    const s = this.show
    if (key === 'pinCopy') this.copy()
    else if (key === 'leaveMark') this.close()
    else if (key === 'original' && this.original) {
      if (s.guest) s.ep.plate = this.sourcePlate
      this.side = -1
      this.open(this.original)
    } else if (key === 'plate' && s.guest && !this.plate.hidden) {
      // The link and any later guest remix keep the inspected version.
      // Neither a borrowed cut nor a borrowed mark can change a player's save.
      s.ep.plate = 3 - s.ep.plate
      this.side = -1
      this.refresh()
      s.redraw = true
      this.note.textContent =
        s.ep.plate === 2 ? '新轮毂 · 顺着光圈的弧度重做' : '旧轮毂 · 留意叶片接缝的方向'
    } else if (key === 'unmark') {
      this.close()
      if (s.k === s.total - 1) s.seek(0)
      s.running = true
      s.pass = false
      s.controls()
    } else return false
    return true
  }
}
