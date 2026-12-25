import { canvas } from './kit.js'
import { Soundstage } from './ep-stage.js'
import { frameRate, epTitle, totalFrames } from './episode-spec.js'
import { shotIn, playPlan } from './ep-splice.js'

export const looks = ['原色', '暖阳', '蓝调', '银盐']
export const joins = ['硬切', '闪白', '叠化']
export const soundNames = ['静音', '现场', '近景']
const grade = [
  'none',
  'contrast(1.038) saturate(1.093) sepia(.086) brightness(1.023)',
  'saturate(.92) contrast(1.043) hue-rotate(4deg)',
  'grayscale(1) contrast(1.105)',
]
const bound = (x) => Math.max(0, Math.min(1, x))
const ease = (x) => bound(x) ** 2 * (3 - 2 * bound(x))
const full = [1000, 0, 0]
export function fitLayer(ctx, src, width, height, fit = full, look = 0) {
  const [k, x, y] = fit
  ctx.save()
  ctx.imageSmoothingQuality = 'high'
  if (look) ctx.filter = grade[look]
  ctx.drawImage(
    src,
    ((500 - k * 0.5 + x) * width) / 1000,
    ((500 - k * 0.5 + y) * height) / 1000,
    (k * width) / 1000,
    (k * height) / 1000,
  )
  ctx.restore()
  if (look === 1 || look === 2) {
    ctx.save()
    ctx.globalCompositeOperation = 'soft-light'
    ctx.fillStyle = look === 1 ? '#ffa35520' : '#4d8ac744'
    ctx.fillRect(0, 0, width, height)
    ctx.restore()
  }
}
function titles(ctx, w, h, k, d) {
  const last = totalFrames(d)
  const remain = last - 1 - k
  // A straight eight-frame fade on either end. Letterbox and type are
  // added after both trims so they never creep with a reframing move.
  const shade = Math.max(0, 0.85 - ease(k / 8), 0.94 - ease(remain / 10))
  if (shade > 0) {
    ctx.fillStyle = 'rgba(5,8,10,' + shade + ')'
    ctx.fillRect(0, 0, w, h)
  }
  if (d.bars) {
    ctx.fillStyle = '#08090a'
    const bar = Math.round(h * 0.1014)
    ctx.fillRect(0, 0, w, bar)
    ctx.fillRect(0, h - bar, w, bar)
  }
  if (!d.caption) return
  const intro = Math.min(2 * frameRate, Math.floor(last * 0.21))
  const over = remain < intro
  if (!over && k >= intro) return
  const span = over ? remain : k
  const a = ease(span / 9) * ease((intro - span) / 9)
  if (!a) return
  const x = w * 0.059,
    y = h * (d.bars ? 0.749 : 0.811)
  ctx.save()
  ctx.globalAlpha = a
  ctx.translate(x, y + (1 - a) * 0.015 * h)
  const grd = ctx.createRadialGradient(0, 0, 1, 0, 0, 0.48 * w)
  grd.addColorStop(0, '#0b131cc9')
  grd.addColorStop(1, '#14192300')
  ctx.fillStyle = grd
  ctx.fillRect(-x, (d.bars ? 0.102 : 0) * h - y, w, h * (d.bars ? 0.796 : 1))
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fac75e'
  ctx.font = '600 ' + 0.023 * h + 'px Bahnschrift,"Microsoft YaHei",sans-serif'
  ctx.fillText(over ? 'MEDIASTORM   /   FAN GAME' : 'CAM   A037      /      ON LOCATION', 0, -0.048 * h)
  ctx.fillStyle = 'white'
  ctx.font = '750 ' + 0.047 * h + 'px "Microsoft YaHei",sans-serif'
  ctx.fillText(over ? '影视飓风 · 开机日   /   同人短片' : epTitle, 0, 0.008 * h)
  ctx.restore()
}

// A short bounded cache prevents a repeated trip through the whole 3D
// scene when adjusting a split, a crop or the grade on a paused frame.
export class Negative {
  constructor(g, ep, width) {
    this.ep = ep
    this.g = g
    this.stage = new Soundstage(g, ep)
    this.cache = []
    this.resize(width || this.stage.width)
  }
  resize(w = this.width) {
    this.width = w
    this.height = (w * 9) / 16
    this.cv = canvas(w, this.height)
    this.ctx = this.cv.getContext('2d')
    this.stage.resize(w)
    this.cache.length = 0
  }
  release() {
    this.cache.length = 0
    this.stage.dispose()
  }
  expose(d, i, f) {
    const m = shotIn(this.ep, d, i)
    const id = m.id + '-' + f + '-' + (i < 2 ? 0 : this.ep.plate)
    const found = this.cache.findIndex((a) => a.id === id)
    if (found >= 0) {
      const old = this.cache.splice(found, 1)[0]
      this.cache.push(old)
      return old.frame
    }
    const frame = this.cache.length >= 3 ? this.cache.shift().frame : canvas(this.width, this.height)
    this.stage.frame(i, m, f)
    frame.getContext('2d').drawImage(this.g.el, 0, 0)
    this.cache.push({ frame, id })
    return frame
  }
  layer(d, i, f) {
    const view = this.expose(d, i, f)
    fitLayer(this.ctx, view, this.width, this.height, d.adjust[i - 1], d.grade)
  }
  inspect(d, ratio = 0.5, onion = false) {
    const c = this.ctx,
      w = this.width,
      h = this.height
    this.layer(d, 1, d.cuts[1][1] - 1)
    c.save()
    if (onion) c.globalAlpha = 1 - ratio
    else {
      c.beginPath()
      c.rect(Math.round(w * ratio), 0, w, h)
      c.clip()
    }
    this.layer(d, 2, d.cuts[2][0])
    c.restore()
    return this.cv
  }
  picture(d, k) {
    const plan = playPlan(d, k)
    const c = this.ctx,
      w = this.width,
      h = this.height
    this.layer(d, plan.i, plan.frame)
    if (plan.mix) {
      c.save()
      c.globalAlpha = plan.mix
      this.layer(d, 1, d.cuts[1][1] - 1)
      c.restore()
    }
    if (plan.flash) {
      c.save()
      c.globalAlpha = plan.flash
      c.fillStyle = '#fff2d5'
      c.fillRect(0, 0, w, h)
      c.restore()
    }
    titles(c, w, h, plan.k, d)
    return this.cv
  }
}
