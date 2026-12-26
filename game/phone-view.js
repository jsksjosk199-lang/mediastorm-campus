// A photographic inspection of the first shelf. Poses are ordinary playable
// camera marks, so F and the free camera can start at precisely the same spot.
import { originalSet, wallX, wallZ } from './archive-wall.js'
import { centreAt } from './pocket-phones.js'
import { lerp } from './kit.js'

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
  const cam = { ...pose(view), handset: 0, view }
  let elapsed = 0,
    start = null,
    duration = 0,
    goal = null
  cam.select = (n, instant = false) => {
    if (!Number.isInteger(n) || n < 0 || n > 7) return false
    start = { ...cam }
    cam.handset = n
    cam.view = phoneView(view, n)
    goal = pose(cam.view)
    elapsed = 0
    duration = instant
      ? 0
      : 0.36 + 0.22 * Math.min(1, Math.abs(goal.z - start.z) / 0.29) + 0.12 * (n === 0 || !start.handset)
    cam.advance(0)
    return true
  }
  cam.advance = (dt) => {
    if (!goal) return false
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
  return `<nav class="shelfStrip" aria-label="第一排手机"><button type="button" data-act="shelf:0" aria-label="查看整排" aria-pressed="true">整排</button>${buttons}</nav>`
}
export function browsePhone(game, card, n, el) {
  const camera = game.focus
  if (!card?.phones || game.mode !== 'stops' || !camera?.select) return
  const index = n === camera.handset ? 0 : n
  if (!camera.select(index, game.p.settings.reduce)) return
  for (const [i, button] of [...el.querySelectorAll('.shelfStrip button')].entries())
    button.setAttribute('aria-pressed', String(i === index))
  el.querySelector('.station footer h2').textContent = index ? '左起第 ' + index + ' 台' : card.name
  el.querySelector('.station footer p').textContent = index ? details[index - 1] : card.tip
  game.redraw = true
  game.cameraPose(0, true)
}
