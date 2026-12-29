import { $, btn, tool } from './hud.js'
import { icon } from './icons.js'
import { canvas, clamp, dist, wrap } from './kit.js'
import { downloadUrl } from './gallery.js'
import { archiveTake } from './company-archive.js'
import { pending, duty, slotName } from './company-plan.js'
import { playMoves, decide } from './company-ledger.js'
import { stops } from './stops.js'

export function shootSetup(c) {
  const f = pending(c)
  const card = stops[f.spot - 1]
  const v = card.view
  // Do not crop the slide off the edge of the vertical delivery.
  const pitch =
    f.spot === 3
      ? f.tall
        ? -0.105
        : -0.186
      : v.pitch - Math.atan((v.rise || 0) * Math.tan((Math.PI * v.fov) / 360))
  const yaw = f.tall && f.spot === 3 ? 0.221 : v.yaw
  const eye = (v.y || 0) + (v.eye ?? 1.61)
  const sensor = f.tall ? 36 : 20.25
  const lens = clamp(Math.round(sensor / 2 / Math.tan((v.fov * Math.PI) / 360)), 14, 120)
  return {
    f,
    card,
    lens,
    eye,
    pose: { ...v, y: v.y || 0, pitch, yaw },
    sensor,
    ratio: f.tall ? 9 / 16 : 16 / 9,
  }
}

function aim(g) {
  const take = g.bossCam,
    a = g.state
  const hx = wrap(a.yaw - take.pose.yaw),
    hy = a.pitch - take.pose.pitch
  const range = dist(a, take.origin)
  const coverage = Math.atan(take.sensor / 2 / g.photoLens)
  const miss = Math.max(Math.abs(hx) / (coverage * take.ratio), Math.abs(hy) / coverage)
  const far = range > 2.15 || Math.abs(a.y - take.origin.y) > 0.95
  const quality = miss > 0.71 || far ? 0 : miss < 0.145 && range < 0.89 ? 3 : miss < 0.39 ? 2 : 1
  const note = far
    ? '离机位太远 · 点复位'
    : quality
      ? ['', '主体在边缘', '构图可用', '取景就绪'][quality]
      : Math.abs(hx) > Math.abs(hy)
        ? hx > 0
          ? '镜头向右'
          : '镜头向左'
        : hy > 0
          ? '镜头抬高'
          : '镜头压低'
  return { note, quality, hx, hy }
}

export const OnLocation = {
  companyShoot(retake = false) {
    const save = this.p.company
    if (this.operator !== 1 || !save) return
    if (retake && save.moves.at(-1)?.[0] !== 'shoot') return
    const story = retake ? playMoves(save.moves.slice(0, -1), save.v) : this.firm
    if (duty(story, 1) !== 'shoot') return
    const shot = shootSetup(story)
    shot.retake = retake
    shot.index = story.frames.indexOf(shot.f)
    this.open('photo')
    this.state.mode = 1
    if (!this.warp(shot.pose)) {
      this.close()
      this.hud.hint('机位被挡住了，回工作台换个入口', 'pin')
      return
    }
    this.presetEye = { x: shot.pose.x, z: shot.pose.z, y: shot.eye }
    this.photoLens = shot.lens
    this.iris = { f: 0, focus: 0 }
    shot.origin = { ...this.state }
    shot.emptySet = this.firm.day === 0 && this.firm.votes[0] === 0
    this.bossCam = shot
    const el = $('cameraUI')
    el.hidden = false
    el.innerHTML = `<div class="coFinder" aria-label="本期拍摄"><div class="coGate"><div class="coThirds"></div><i></i></div>
      <div class="coFilmTop">${btn('office', '工作台', 'outline', 'notebook', 'Q')}<div><b>${shot.retake ? '重拍 · ' : ''}${slotName(shot.f)}</b><small>${shot.card.name}</small></div></div>
      <div class="coFocus"></div>
      <div class="coFilmFoot">${btn('coReset', '复位', 'outline', 'focus')}<button class="coExpose" data-act="shutter" aria-label="拍摄交付镜头" title="拍摄 [F]">${icon('camera', 23)}</button>
      <div class="coZoom">${btn('zoom:-1', '−', '')}<span></span>${btn('zoom:1', '+', '')}</div></div></div>`
    this.cameraPose(0, true)
    this.meterOffice()
    this.keep()
  },
  productionView() {
    const s = this.bossCam
    if (s.w !== innerWidth || s.h !== innerHeight) {
      const shell = document.querySelector('.coFinder')
      const w = (s.w = innerWidth),
        h = (s.h = innerHeight)
      const avail = shell.clientHeight
      const short = avail < 425 && w > 500
      const top = short ? 10 : 67,
        foot = short ? 10 : w < 671 && w < h ? 126 : 87
      const height = Math.min(avail - top - foot, (w - (short ? 235 : 16)) / s.ratio)
      const width = height * s.ratio
      const y = top + (avail - foot - top - height) / 2
      s.scale = h / height
      s.rise = (2 * y + height) / h - 1
      shell.classList.toggle('coShort', short)
      Object.assign(shell.querySelector('.coGate').style, {
        top: y + 'px',
        left: (w - width) / 2 + 'px',
        width: width + 'px',
        height: height + 'px',
      })
    }
    const base = s.sensor / 2 / this.photoLens
    s.printFov = (Math.atan(base) * 360) / Math.PI
    s.fov = (Math.atan(base * s.scale) * 360) / Math.PI
    return s
  },
  meterOffice() {
    const cam = this.bossCam
    if (!cam) return
    const { quality, note } = aim(this)
    const key = note + Math.round(this.photoLens)
    if (cam.stamp === key) return
    cam.stamp = key
    const root = $('cameraUI')
    root.querySelector('.coFocus').innerHTML = icon(quality ? 'check' : 'focus', 15) + ' ' + note
    root.querySelector('.coFinder').classList.toggle('coReady', !!quality)
    root.querySelector('.coZoom span').textContent = Math.round(this.photoLens) + ' mm'
  },
  exposeOffice() {
    const take = this.bossCam
    if (!take || this.mode !== 'photo') return
    const { quality, note } = aim(this)
    if (!quality) {
      this.hud.hint(note, 'focus')
      return
    }
    this.cameraPose(0, true)
    this.draw(0)
    const img = this.gallery.frame(0, 0, false, false, take)
    const raw = img.toDataURL('image/jpeg', 0.946)
    if (raw.length < 1200) throw Error('empty exposure')
    const thumb = canvas(take.f.tall ? 162 : 288, take.f.tall ? 288 : 162, (g, w, h) =>
      g.drawImage(img, 0, 0, w, h),
    ).toDataURL('image/jpeg', 0.72)
    const i = take.index,
      exposure = { lens: Math.round(this.photoLens), thumb }
    let recorded = false
    if (take.retake) {
      // Stage a replacement without touching the accepted take on cancel.
      const prev = this.p.company
      const edit = { ...prev, moves: prev.moves.slice(0, -1) }
      const c = decide(edit, 1, 'shoot', quality, exposure)
      if (c && c.frames[i]?.photo) {
        this.p.company = edit
        this.firm = c
        this.hud.sync()
        this.keep()
        recorded = true
      }
    } else if (i >= 0) recorded = this.recordDecision('shoot', quality, exposure)
    if (!recorded) {
      this.hud.hint('未能入选，请重新取景', 'focus')
      return
    }
    this.sound.play('expose', 0.457)
    this.hud.flash()
    archiveTake(this, i, this.firm.frames[i], raw)
    this.previewRush(this.firm.frames[i], raw)
  },
  saveCompanyShot() {
    const { frame, url } = this.lastRush
    downloadUrl(url, '开机日-第' + (this.firm.day + 1) + '期-' + frame.why + '.jpg')
  },
}
