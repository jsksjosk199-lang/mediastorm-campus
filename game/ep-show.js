import { badge, btn, tool } from './hud.js'
import { icon } from './icons.js'
import { people } from './data.js'
import { clamp } from './kit.js'
import { timecode } from './ep-move.js'
import { Negative } from './ep-render.js'
import { Audition } from './ep-audio.js'
import { House } from './ep-house.js'
import { notes } from './ep-notes.js'
import { Marker, markerControls } from './ep-marker.js'
import { Delivery } from './ep-delivery.js'
import { filmHeader, mountFilm } from './ep-unit.js'
import { epTitle, frameRate, totalFrames, atFrame, shots } from './episode-spec.js'
import { startOf } from './ep-splice.js'
const press = (id, label, ic, k = '') => btn('cam:' + id, label, 'camGhost', ic, k)
const modes = ['自动推近', '中间座', '看全片', '后排']
const middle = 1
export class Premiere {
  constructor(g, guest = null) {
    this.guest = guest
    this.g = g
    this.ep = guest || g.p.episode
    this.draft = this.ep.print
    this.total = totalFrames(this.draft)
    this.notes = notes(this.ep, this.draft)
    this.audio = new Audition(g)
    this.pass = false
    this.negative = new Negative(g, this.ep, [720, 992, 1248][g.quality])
    this.house = new House(g, this.notes, this.negative.cv)
    this.t = 0
    this.k = 0
    this.running = true
    this.mode = g.p.settings.reduce ? 2 : 0
    this.first = 0
    this.now = -1
    this.review = false
    this.redraw = true
    this.audio.prepare(this.ep, this.draft)
    const el = (this.el = mountFilm(
      g,
      'epPremiere',
      filmHeader(
        '03',
        guest ? '客座放映' : '下沉客厅',
        epTitle,
        tool('sound', g.sound.enabled ? 'volume' : 'mute', '放映声音', '0', 'epSound'),
      ) +
        `<div class="prStage">
      <div class="prPhoto"><button data-act="cam:play" aria-label="放映或暂停" class="prImage"></button>
          <div class="prSeat">
            <button data-act="cam:sit">坐中间 <kbd>V</kbd></button>
            <div class="prTurn" hidden>
              <button data-act="cam:photog" aria-pressed="false"><kbd>Z</kbd> 左边摄影</button>
              <button data-act="cam:front">看银幕</button>
              <button data-act="cam:editor" aria-pressed="false">右边剪辑 <kbd>X</kbd></button>
            </div>
          </div>
        </div>
     </div>
     <section class="prArea">
      <div class="prList"><header><b>${epTitle}</b><span>24 fps　/　${timecode(this.total)}</span></header>
        ${shots.map((s, i) => `<button data-act="cam:chapter:${i}"><strong>${s.tag}</strong><div><span>${s.title}</span><small>${s.rig}</small></div><b>${timecode(startOf(this.draft, i))}</b></button>`).join('')}
      </div>
      <div class="prScrub"><input type="range" aria-label="放映进度" min="0" max="${this.total - 1}" value="0"><span></span></div>
      <div class="prTools">
       ${btn('cam:play', '暂停', 'epOk prPlay', 'pause', 'E')}
       <b class="prTC"></b>
       <span class="prShot"></span>
       <div class="spacer"></div>
       ${press('mark', '圈帧', 'target', 'M')}
       ${btn('cam:mode', modes[this.mode], 'camGhost prWatch', 'view', 'V')}
       ${press('edit', '重剪', 'film', 'R')}
       ${btn('cam:deliver', '导出', 'epOutline prExport', 'download', 'D')}
      </div>
      ${markerControls}
     </section>
     <section class="prFinish" hidden>
      <div class="prNotes"></div>
      <div class="prActions">
       ${press('ask', '再听一位', 'talk', 'Q')}
       ${press('edit', '重剪', 'film', 'R')}
       ${press('play', '重播', 'refresh', 'E')}
       ${btn('cam:deliver', '导出短片', 'epOk', 'download', 'D')}
       ${press('walk', '收工', 'walk')}
      </div>
     </section>
     <div class="prDialog" hidden></div>`,
    ))
    const at = (s) => el.querySelector('.pr' + s)
    this.finish = at('Finish')
    this.area = at('Area')
    this.opinion = at('Notes')
    this.seat = at('Seat')
    this.sit = this.seat.firstElementChild
    this.turn = at('Turn')
    this.delivery = new Delivery(this, at('Dialog'))
    this.soundButton = el.querySelector('.epSound')
    this.im = at('Image')
    this.im.appendChild(this.house.surface)
    this.button = at('Play')
    this.watch = at('Watch')
    this.counter = at('TC')
    this.items = [...el.querySelectorAll('.prList button')]
    this.info = at('Shot')
    this.rail = at('Scrub input')
    this.marker = new Marker(this)
    this.rail.addEventListener('input', () => {
      if (!this.delivery.open) this.seek(this.rail.valueAsNumber)
    })
    at('Scrub span').innerHTML = [1, 2, 3]
      .map((i) => `<i style="left:${(100 * startOf(this.draft, i)) / this.total}%"></i>`)
      .join('')
    this.controls()
  }
  locate(point) {
    if (!point) this.seek(startOf(this.draft, 2))
    this.marker.open(point)
  }
  invite() {
    // Hold the first shot on the real screen. A visitor who joins from
    // a post can take their time choosing before the film rolls.
    this.mode = 3
    this.seek(frameRate)
    this.prompt = true
    this.sit.innerHTML = '坐下看片 <kbd>V</kbd>'
    this.sit.classList.add('invite')
  }
  takeSeat() {
    this.seek(0)
    this.running = true
    this.pass = false
  }
  get walk() {
    return this.negative.stage.walk
  }
  resize() {
    this.redraw = true
  }
  controls() {
    const on = this.running
    this.button.innerHTML = icon(on ? 'pause' : 'play') + (on ? '暂停' : '播放') + '<kbd>E</kbd>'
    this.watch.innerHTML = icon('view') + modes[this.mode] + '<kbd>V</kbd>'
    this.seatView()
    this.finish.hidden = !this.review
    this.area.hidden = this.review
    this.el.classList.toggle('prWrap', this.review)
    this.im.setAttribute('aria-label', this.review ? '重播' : on ? '暂停' : '播放')
    this.redraw = true
  }
  seatView() {
    const inSeat = !this.review && this.mode === middle
    this.seat.hidden = this.review || (!inSeat && this.running && (this.mode !== 0 || this.t > 2.27))
    this.sit.hidden = inSeat
    this.turn.hidden = !inSeat
    if (!inSeat || !this.house.center) this.house.watch(inSeat)
    const side = this.house.target
    const left = this.turn.firstElementChild
    const right = this.turn.lastElementChild
    left.setAttribute('aria-pressed', String(side === 1))
    right.setAttribute('aria-pressed', String(side === -1))
    left.innerHTML = '<kbd>Z</kbd>' + (side === 1 ? '先听摄影' : '左边摄影')
    right.innerHTML = (side === -1 ? '先听剪辑' : '右边剪辑') + '<kbd>X</kbd>'
  }
  choose(side) {
    if (this.prompt) this.takeSeat()
    this.mode = middle
    if (side && side === this.house.target) side = 0
    this.house.watch(true, side)
    if (side) this.first = side === 1 ? 1 : 0
    this.controls()
  }
  pause() {
    this.audio.hush()
    this.running = false
    this.controls()
  }
  seek(n) {
    if (this.prompt) {
      this.prompt = false
      this.sit.classList.remove('invite')
      this.sit.innerHTML = '坐中间 <kbd>V</kbd>'
    }
    if (this.review) this.house.reaction(-1)
    this.review = false
    this.k = clamp(Math.floor(n), 0, this.total - 1)
    this.t = this.k / frameRate
    this.pause()
    this.marker.refresh()
  }
  ask(i) {
    const index = i % this.notes.length
    const [id, line] = this.notes[index]
    const p = people[id]
    this.house.reaction(index)
    this.opinion.innerHTML = `${badge(this.g.faces[id], 56)}<div><b>${p.name} <small>${p.job}　/　${((index + this.notes.length - this.first) % this.notes.length) + 1} · ${this.notes.length}</small></b><p>${line}</p></div>`
    this.redraw = true
  }
  end() {
    this.k = this.total - 1
    this.review = true
    this.pause()
    this.ep.shown = true
    if (!this.guest) this.g.keep()
    this.ask(this.first)
  }
  keydown(e) {
    const k = e.code
    if (this.marker.active) return this.marker.keydown(e)
    if (this.delivery.open && e.target.matches('input') && k !== 'Escape') return false
    if (k === 'Tab' || (e.target === this.rail && /Arrow|Home|End/.test(k))) return false
    const fn = {
      Escape: 'escape',
      Space: 'play',
      KeyE: 'play',
      Enter: 'play',
      NumpadEnter: 'play',
      KeyB: 'book',
      KeyI: 'book',
      KeyQ: 'ask',
      KeyM: 'mark',
      KeyZ: 'photog',
      KeyX: 'editor',
      KeyC: 'front',
      KeyR: 'edit',
      KeyD: 'deliver',
      KeyV: 'mode',
      KeyF: 'fullscreen',
      ArrowLeft: 'left',
      ArrowRight: 'right',
      Home: 'first',
    }[k]
    e.preventDefault()
    if (fn && (!e.repeat || fn === 'left' || fn === 'right')) this.command(fn)
    return true
  }
  command(key, n = 0) {
    const { g } = this
    if (this.delivery.open) return this.delivery.command(key)
    if (this.marker.active && this.marker.command(key)) return
    if (key === 'mark' && !this.review) return this.marker.open()
    if (key === 'escape' || key === 'walk') return g.close()
    if (key === 'book') return g.episodeBook()
    if (key === 'fullscreen') return g.action('fullscreen')
    if (key === 'edit' && this.guest) {
      const frame = this.marker.active ? this.k : null
      g.sampleEdit(this.ep)
      if (frame !== null) g.unit.seek(frame)
      return
    }
    if (key === 'edit') return this.ep.card === 2 ? g.episodeGo('warp', 7) : g.episodeBook()
    if (key === 'deliver') return this.delivery.show()
    if (key === 'ask' && this.review) return this.ask(this.house.speaker + 1)
    if (!this.review) {
      if (key === 'sit' || key === 'front') return this.choose(0)
      if (key === 'photog') return this.choose(1)
      if (key === 'editor') return this.choose(-1)
    }
    if (this.prompt && (key === 'mode' || key === 'play')) return this.choose(0)
    if (key === 'mode' && !this.review) {
      this.mode = (this.mode + 1) % modes.length
      if (this.mode === middle) this.house.watch(true)
      this.controls()
    }
    if (key === 'play') {
      if (this.running) return this.pause()
      if (this.review || this.k >= this.total - 1) this.seek(0)
      this.running = true
      this.controls()
    }
    if (key === 'first') this.seek(0)
    if (key === 'chapter' && shots[n]) {
      this.seek(startOf(this.draft, n))
      this.running = true
      this.controls()
    }
    if (key === 'left' || key === 'right') this.seek(this.k + (key === 'left' ? -1 : 1))
  }
  tick(dt) {
    const { g, house: h } = this
    if (this.delivery.open) return
    h.t += dt
    if (this.running) {
      if (this.pass) this.t += dt
      this.pass = true
      const k = Math.floor(this.t * frameRate + 1e-5)
      if (k >= this.total) this.end()
      else if (k !== this.k) {
        this.k = k
        this.redraw = true
      }
    }
    this.audio.update(this.t, this.running)
    if (!this.seat.hidden && this.running && this.mode === 0 && this.t > 2.27) this.seat.hidden = true
    const inRoom =
      this.review || this.mode === 3 || this.mode === middle || (this.mode === 0 && this.t < 3.019)
    const seats = inRoom && (h.turning || h.t >= (this.next ?? 0)) && (!g.p.settings.reduce || this.running)
    if (this.redraw || seats || g.redraw) {
      if (this.now !== this.k || this.redraw) {
        this.marker.prepare()
        this.negative.picture(this.draft, this.k)
        this.now = this.k
      }
      const cv = this.negative.cv
      if (inRoom) {
        h.frame(cv, this.review || this.mode !== 0 ? 0 : this.t)
        this.next = h.t + 0.061
      } else h.ctx.drawImage(cv, 0, 0, h.surface.width, h.surface.height)
      this.marker.draw()
      this.counter.textContent = timecode(this.k) + ' / ' + timecode(this.total)
      const i = atFrame(this.draft, this.k).i
      if (i !== this.chapter) {
        this.items.forEach((b, k) => b.setAttribute('aria-pressed', i === k))
        this.chapter = i
      }
      this.info.textContent = shots[i].tag + '　' + shots[i].title
      this.rail.value = this.k
      this.rail.parentNode.style.setProperty('--pos', (100 * this.k) / (this.total - 1) + '%')
      this.redraw = g.redraw = false
    }
  }
  dispose() {
    this.delivery.dispose()
    this.audio.hush()
    this.house.dispose()
    this.negative.release()
  }
}
