import { FLOOR } from './data.js'
import { T, V, clamp } from './kit.js'
import { $, btn } from './hud.js'
import { shades } from './sample-room.js'
import { plateHash, readPlate, takeAddress } from './entrance.js'
import { lineCast, lastFrame, entranceFrame, centre, front } from './entrance.js'

// This is an outfit preview, not a change to the roster or saved clothes.
// The four actors already belong to the six playable roles.
const fabric = [0x862637, 0xb8b3a5, 0, 0xdfadbc]
const startFrame = (g) => (g.p.settings.reduce ? lastFrame : 0)
const atTime = (g, s) => (s.paused ? s.frame : entranceFrame(g.t - s.start))
const held = (s, frame) => {
  s.frame = clamp(frame, 0, lastFrame)
  s.paused = true
}
export function readGroup(g, value) {
  const pick = readPlate(value)
  if (!pick) return false
  g.board()
  g.wardrobeAction('role', pick.role)
  g.wardrobeAction('outfit', shades[pick.shade][1])
  enterGroup(g)
  const s = g.fit.take
  s.side = pick.side
  held(s, pick.frame)
  g.cameraPose(0, true)
  g.draw(0)
  return true
}
export function fourCode(f) {
  const shade = shades.findIndex(([, v]) => v === (f.colors[f.role] || 0))
  return plateHash({ role: f.role, shade, side: f.take.side, frame: f.take.frame })
}
async function shareTake(g) {
  const f = g.fit,
    s = f.take
  held(s, s.frame)
  drawControls(g)
  const field = $('fourAddress'),
    message = $('fourMemo'),
    tag = fourCode(f)
  if (!tag) {
    message.textContent = '请先选一个样衣间的颜色'
    return
  }
  const url = takeAddress(tag, location)
  const send = ++s.send
  field.hidden = true
  message.textContent = ''
  try {
    await navigator.clipboard.writeText(url)
    if (g.fit?.take !== s || s.send !== send) return
    message.textContent = '机位已复制 · 不含照片和存档'
    clearTimeout(s.timer)
    s.timer = setTimeout(() => {
      if (s.send === send) message.textContent = ''
    }, 2400)
  } catch {
    if (g.fit?.take !== s || s.send !== send) return
    message.textContent = '长按复制这个机位'
    field.value = url
    field.hidden = false
    field.select()
  }
}

function drawControls(g) {
  const f = g.fit,
    s = f.take
  if (!s) return
  const label = $('fourPlay')
  const card = $('fourAddress')
  if (s.lastCode && s.lastCode !== fourCode(f)) {
    card.hidden = true
    $('fourMemo').textContent = ''
    s.send++
  }
  s.lastCode = fourCode(f)
  const done = s.frame >= lastFrame
  const name = done ? '再来一次' : s.paused ? '继续' : '暂停'
  if (label.textContent !== name) label.textContent = name
  const mode = s.side ? '正面' : '侧面'
  if ($('fourView').textContent !== mode) $('fourView').textContent = mode
  const field = $('fourCursor')
  if (+field.value !== s.frame) field.value = s.frame
  const clock = $('fourTime')
  const count = String((s.frame / 60) | 0).padStart(2, '0') + ' : ' + String(s.frame % 60).padStart(2, '0')
  if (clock.textContent !== count) {
    clock.textContent = count
    field.style.setProperty('--pct', (s.frame / lastFrame) * 100 + '%')
    field.setAttribute('aria-valuetext', '第 ' + (s.frame + 1) + ' 帧')
  }
}
export function enterGroup(g) {
  const f = g.fit
  if (f.take) return
  const frame = startFrame(g)
  const s = (f.take = {
    cast: lineCast(f.role),
    start: g.t,
    frame,
    paused: frame === lastFrame,
    side: false,
    send: 0,
  })
  for (const [i, id] of s.cast.entries()) if (i !== 2) g.colorPlayer(id, fabric[i])
  const el = $('overlay')
  el.classList.add('fourView')
  const div = document.createElement('section')
  div.id = 'four'
  div.setAttribute('aria-label', '四人出场')
  div.innerHTML = `<div class="fourTop">${btn('fitGroup', '返回试穿', 'fourExit', 'back', 'G')}
 <button class="copyTake" data-act="fitLink">复制机位</button><span class="fourRead"><i></i>你在左起第三间<span id="fourTime"></span></span></div>
 <div class="fourBottom"><output id="fourMemo" role="status"></output><input id="fourAddress" readonly hidden aria-label="复制机位链接" />
 <input id="fourCursor" data-touch type="range" step="1" min="0" max="${lastFrame}" value="${frame}" aria-label="逐帧查看四人出场" />
 <div class="fourKeys"><button data-act="fitRun" id="fourPlay"></button><button data-act="fitSide" id="fourView"></button>${btn('fitPhoto', '留张照', 'groupSave', 'camera', 'F')}${btn('wear', '穿这套', 'fourWear', 'check', 'E')}</div>
 </div>`
  el.append(div)
  const field = $('fourCursor')
  field.oninput = () => {
    if (g.fit?.take !== s) return
    held(s, +field.value)
    g.cameraPose(0, true)
    g.redraw = true
  }
  field.onpointerup = () => field.blur()
  g.cameraPose(0, true)
  g.redraw = true
}
export function exitGroup(g) {
  const f = g.fit
  if (!f?.take) return
  for (const id of f.take.cast) if (id !== f.role) g.colorPlayer(id, g.p.outfits[id])
  clearTimeout(f.take.timer)
  f.take = null
  f.pullTo = 0
  $('four')?.remove()
  $('overlay').classList.remove('fourView')
  g.world.curtains.update(g, 0, true)
}
export function groupAction(g, key, n) {
  const f = g.fit
  const s = f.take
  if (key === 'fitGroup') {
    if (s) {
      exitGroup(g)
      g.cameraPose(0, true)
    } else enterGroup(g)
    return true
  }
  if (!s) return false
  if (key === 'fitLink') {
    void shareTake(g)
    return true
  }
  if (key === 'fitPhoto' || key === 'wear') return false
  if (key === 'fitTurn') held(s, s.frame + n)
  else if (key === 'fitRun') {
    if (s.paused || s.frame >= lastFrame) {
      if (s.frame >= lastFrame) s.frame = 0
      s.start = g.t - s.frame / 60
      s.paused = false
    } else held(s, atTime(g, s))
  } else if (key === 'fitSide' || key === 'fitZoom') s.side = !s.side
  else if (key === 'fitReset') {
    s.start = g.t
    s.paused = false
    s.frame = 0
  } else return true
  g.cameraPose(0, true)
  g.redraw = true
  return true
}
export function groupFrame(g) {
  const f = g.fit,
    s = f.take
  s.frame = atTime(g, s)
  if (s.frame === lastFrame) s.paused = true
  g.world.curtains.update(g, 0)
  drawControls(g)
  // The album always exposes a horizontal 16:9 negative, including on a phone.
  const aspect = f.photo ? 16 / 9 : g.camera.aspect
  const tight = s.side
  const y = FLOOR + (tight ? 1.243 : 1.247)
  const camera = tight ? V(19.938, y, -15.962) : V(centre, y, front.z)
  const look = tight ? V(15.953, FLOOR + 1.192, -22.768) : V(centre, y, front.aim)
  const width = tight ? 7.294 : front.width
  const span = Math.max(width / aspect, tight ? 3.944 : 3.704)
  const distance = camera.distanceTo(look)
  f.mm = (20.25 * distance) / span
  const fov = T.MathUtils.radToDeg(2 * Math.atan(span / (2 * distance)))
  g.focus = { ...g.lookBetween(camera, look, fov), allowPlayer: true }
}
