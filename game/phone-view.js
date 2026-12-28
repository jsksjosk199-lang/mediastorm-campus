import { phoneAddress } from './phone-link.js'
import { syncStationAddress } from './station-address.js'

// A photographic inspection of the first shelf. Poses are ordinary playable
// camera marks, so F and the free camera can start at precisely the same spot.
import { originalSet, wallX, wallZ } from './archive-wall.js'
import { centreAt } from './pocket-phones.js'
import { T, V, lerp } from './kit.js'

const smooth = (t) => t * t * t * (10 + t * (-15 + t * 6))
export const shelfCamera = {
  x: -10.662,
  eye: 1.6651,
  z: -13.26982,
  yaw: -1.695,
  pitch: -0.074835,
  fov: 35.35,
}
export function labelPoint(serial) {
  const p = originalSet[serial - 1]
  if (!p) throw new RangeError('case number')
  const h = p.h * (serial === 1 ? 0.204 : serial === 7 ? 0.464 : 0.42),
    c = centreAt(p)
  const vector = V(0, h, p.d * 0.5).applyEuler(new T.Euler(-p.lean, p.yaw, 0, 'YXZ'))
  const point = V(c.sx + vector.x, c.sy + vector.y, c.sz + vector.z).multiplyScalar(0.001)
  // Stay a palm width clear of the glass, along the viewing ray. This
  // keeps the pad over the same feature in landscape and portrait.
  const eye = V(shelfCamera.z - wallZ, shelfCamera.eye, wallX - shelfCamera.x)
  return point.lerp(eye, 0.092 / (eye.z - point.z))
}
const stepAside = 0.423
const home = V(-0.99 + stepAside, 1.398, 0.193)
export function pointPath(serial, instant, previous) {
  const target = serial ? labelPoint(serial) : home
  const initial = previous ? previous.at.clone() : home.clone()
  const span = initial.distanceTo(target)
  const from = previous?.gaze.clone() || labelPoint(serial || 4)
  const duration = instant
    ? 0
    : !serial || !previous?.serial
      ? 0.768
      : Math.min(0.719, 0.274 + 0.676 * span)
  const start = previous?.strength || 0,
    end = +!!serial
  const stroke = {
    at: initial.clone(),
    gaze: from.clone(),
    shift: 0,
    strength: start,
    duration,
    elapsed: 0,
    serial,
    advance(dt) {
      this.elapsed = Math.min(duration, this.elapsed + dt)
      const t = duration ? smooth(this.elapsed / duration) : 1
      const arc = 4 * t * (1 - t)
      this.at.lerpVectors(initial, target, t)
      // Take the pad away from the cases before passing the lenses.
      this.at.z += arc * Math.min(0.019, 0.12 * span)
      this.at.y -= arc * Math.min(0.028, 0.07 * span)
      this.strength = lerp(start, end, t)
      this.shift = (1 - this.strength) * stepAside
      this.gaze.lerpVectors(from, target, smooth(Math.min(1, (1.367 * this.elapsed) / (duration || 1))))
      if (!duration) this.gaze.copy(target)
      return this.elapsed < duration
    },
  }
  stroke.advance(0)
  return stroke
}

const details = [
  '银背下沿，只有这台是黑色的。',
  '沿着背壳走，反光到边缘时会弯。',
  '也有弧度，这台往后靠得更斜。',
  '先看银边，再看平整的玻璃。',
  '上一台的邻居。两道反光对得上吗？',
  '白线绕过圆角，一直延伸到侧面。',
  '粉色的背壳，最下面也保留了粉色。',
]
export function phoneView(view, n) {
  if (n === 0) return view
  const phone = originalSet[n - 1]
  const c = centreAt(phone)
  const x = wallX - 1.071,
    z = wallZ + phone.x * 0.001 - 0.067 + phone.yaw * 0.38
  const y = 1.79
  const dz =
    wallZ +
    (phone.x + Math.sin(phone.yaw) * (phone.d / 2 - phone.h * 0.5 * Math.sin(phone.lean))) * 0.001 -
    z
  const dx = wallX - (c.sz + phone.d * 0.5 - phone.h * 0.5 * Math.sin(phone.lean)) * 0.001 - x
  const dy = (c.sy + phone.h * 0.5 * Math.cos(phone.lean)) * 0.001 - y
  const distance = Math.hypot(dx, dz)
  const field = phone.h * 0.001 + 0.072
  return {
    x,
    z,
    eye: y,
    yaw: Math.atan2(-dx, -dz),
    pitch: -Math.atan2(dy, distance),
    fov: (Math.atan2(field * 0.5, Math.hypot(dx, dy, dz)) * 360) / Math.PI,
  }
}

const pose = (v) => ({ x: v.x, y: v.eye, z: v.z, yaw: v.yaw, pitch: v.pitch, fov: v.fov })
export function inspector(view) {
  const cam = { ...pose(view), handset: 0, view, guide: false, stroke: null }
  let elapsed = 0,
    start = null,
    duration = 0,
    goal = null
  cam.select = (n, instant = false, guide = cam.guide) => {
    if (!Number.isInteger(n) || n < 0 || n > 7) return false
    start = { ...cam }
    cam.handset = n
    cam.guide = !!n && guide
    cam.stroke = cam.guide
      ? pointPath(n, instant, cam.stroke)
      : cam.stroke && !instant
        ? pointPath(0, false, cam.stroke)
        : null
    cam.view = cam.guide ? shelfCamera : phoneView(view, n)
    goal = pose(cam.view)
    elapsed = 0
    duration = instant
      ? 0
      : 0.36 + 0.22 * Math.min(1, Math.abs(goal.z - start.z) / 0.29) + 0.12 * (n === 0 || !start.handset)
    cam.advance(0)
    return true
  }
  cam.advance = (dt) => {
    const moving = cam.stroke && cam.stroke.elapsed < cam.stroke.duration
    if (moving) {
      const active = cam.stroke.advance(dt)
      if (!active && !cam.guide) cam.stroke = null
    }
    if (!goal) return !!moving
    elapsed += dt
    if (elapsed >= duration) {
      Object.assign(cam, goal)
      goal = null
      return true
    }
    const u = elapsed / duration
    const t = u * u * u * (10 + u * (-15 + u * 6))
    for (const k of ['x', 'y', 'z', 'pitch', 'yaw']) cam[k] = lerp(start[k], goal[k], t)
    // Ramp focal length in log space. This keeps the first part of a
    // move from spending most of its time at one extreme of the zoom.
    const tan = (f) => Math.tan((f * Math.PI) / 360)
    cam.fov =
      (360 / Math.PI) * Math.atan(Math.exp(lerp(Math.log(tan(start.fov)), Math.log(tan(goal.fov)), t)))
    return true
  }
  return cam
}
export function shelfStrip() {
  const buttons = originalSet
    .map((p) => {
      const colour = '#' + p.paint.toString(16).padStart(6, '0')
      return `<button type="button" data-act="shelf:${p.serial}" aria-pressed="false" aria-label="查看左起第${p.serial}台" title="左起第 ${p.serial} 台 · ${p.serial}"><i style="--body:${colour};--phone-h:${(p.h * 0.162).toFixed(1)}px"></i><span>${p.serial}</span></button>`
    })
    .join('')
  return `<nav class="shelfStrip" aria-label="第一排手机"><button type="button" data-act="shelf:0" aria-label="查看整排" aria-pressed="true">整排</button>${buttons}<button type="button" aria-label="请老高指给你看" class="shelfPoint" data-act="shelf:8" aria-pressed="false" title="请老高指给你看 (G)">指一指<kbd>G</kbd></button></nav>`
}
export function browsePhone(game, card, n, el) {
  const camera = game.focus
  if (!card?.phones || game.mode !== 'stops' || !camera?.select) return
  const toggle = n === 8
  const guide = toggle ? !camera.guide : camera.guide && n !== camera.handset && n !== 0
  const index = toggle ? camera.handset || 1 : !camera.guide && n === camera.handset ? 0 : n
  setPhoneView(game, card, index, guide, el, game.p.settings.reduce)
}
// Reopening a link restores a pose directly. It must not act like another tap.
export function setPhoneView(game, card, index, guide, el, instant = true) {
  const camera = game.focus
  if (!card?.phones || game.mode !== 'stops' || !camera?.select) return
  guide = !!guide && index !== 0
  if (!camera.select(index, instant, guide)) return
  syncStationAddress(phoneAddress(index, guide), el.querySelector('.station'))
  for (const [i, button] of [...el.querySelectorAll('.shelfStrip button')].entries())
    button.setAttribute('aria-pressed', String(i === 8 ? guide : i === index))
  el.querySelector('.station').classList.toggle('guidePoint', guide)
  const toggleBtn = el.querySelector('.shelfPoint')
  toggleBtn.firstChild.nodeValue = guide ? '看特写' : '指一指'
  toggleBtn.title = guide ? '切到这台的近景 (G)' : '请老高指给你看 (G)'
  toggleBtn.setAttribute('aria-label', toggleBtn.title)
  el.querySelector('.station footer h2').textContent = guide
    ? '老高 · 第 ' + index + ' 台'
    : index
      ? '左起第 ' + index + ' 台'
      : card.name
  el.querySelector('.station footer p').textContent = index ? details[index - 1] : card.tip
  game.exhibitGuide?.change()
  game.redraw = true
  game.cameraPose(0, true)
}
