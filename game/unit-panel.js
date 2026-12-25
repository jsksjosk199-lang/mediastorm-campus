import { V } from './kit.js'
import { $, pad } from './hud.js'
import { icon } from './icons.js'
import { rigs } from './chase.js'
import { assignments, sets, locationOf, opportunity } from './roadbook.js'

const hours = [
  ['sun', '晴日'],
  ['sunset', '落日'],
  ['moon', '雨夜'],
]
const grades = ['轻量', '标准', '电影']
function button(act, ic, title, key = '', cls = '', label = true) {
  return `<button class="${cls}" data-act="unit:${act}" title="${title}${key ? ' [' + key + ']' : ''}" aria-label="${title}">${ic ? icon(ic, 19) : ''}${label ? '<span>' + title + '</span>' : ''}${key ? '<kbd>' + key + '</kbd>' : ''}</button>`
}
function hold(act, value, title) {
  return `<button aria-label="${title}" data-held="${act}">${value}</button>`
}
function trace(road) {
  const p = (s) => {
    const a = road.sample(s)
    return Math.round(a.p.x) + ' ' + Math.round(a.p.z)
  }
  const loop = Array.from({ length: 161 }, (_, j) => p((j * road.length) / 160)).join(' ')
  const setsOnRoad = assignments
    .map(
      ({ entry }) =>
        `<g transform="translate(${p(entry)})"><circle r="23" fill="#fbb765"/><circle r="10" fill="#283344"/></g>`,
    )
    .join('')
  return `<svg viewBox="-550 8 1020 756" aria-hidden="true"><polyline points="${loop}" fill="none" stroke="#061320" stroke-opacity=".59" stroke-width="50"/><polyline points="${loop}" fill="none" stroke="#e8faff" stroke-width="18"/>${setsOnRoad}<g id="unitCompass"><circle r="66" fill="#1dcef6" opacity=".38"/><path d="M0 -55 41 37 0 24 -41 37Z" fill="#62f4ff" stroke="#142429" stroke-width="9"/></g></svg>`
}
function controls(owner) {
  const g = owner.g
  const [ic, weather] = hours[g.state.day]
  return (
    button('day', ic, weather, 'N', 'hrUnit') +
    button('quality', 'focus', grades[g.quality], 'Q', 'gradeUnit') +
    button('hide', 'view', '隐藏界面', 'H', 'hideUnit', false) +
    button('pause', 'pause', '暂停', 'Enter', 'pauseUnit', false)
  )
}
const heldNames = ['left', 'right', 'brake', 'accelerate', 'park']
export class UnitPanel {
  constructor(owner) {
    this.owner = owner
    this.g = owner.g
    this.el = $('unitUI')
    this.shown = false
    this.timers = {}
    this.status = ''
    this.zone = -1
    this.panel = null
    this.arrows = []
    this.lcd = V()
  }
  open() {
    const d = this.owner
    const el = this.el
    el.innerHTML = `
   <div class="unitBar">
     <div class="unitZone">
       <button data-act="unit:quit" title="返回园区 [J]" aria-label="返回园区">${icon('back', 19)}<span>园区</span></button>
       <div class="unitName"><em>CAM 01 <i></i> 江岸追光</em><b id="unitLocation"></b></div>
     </div>
     <nav class="unitOptions"></nav>
   </div>
   <div class="unitLower">
     <button data-act="unit:map" id="unitMap" title="外景通告和操作 [M]" aria-label="外景通告和操作">
        ${trace(d.road)}<span>${icon('clap', 15)} 外景 <b id="takeCount"></b> <kbd>M</kbd></span>
     </button>
     <nav class="unitTools">
       ${button('auto', 'car', '巡航', 'P', 'autoUnit')}
       ${button('view', 'view', '跟车', 'V', 'viewUnit')}
       ${button('shot', 'camera', '拍照', 'F', 'stillUnit')}
       ${button('map', 'clap', '通告', 'M', 'mapUnit')}
     </nav>
     <div class="unitSpeed">
       <div class="unitDigits"><em id="unitGear"></em><b id="unitKM"></b><span>km/h</span></div>
       <div id="revStrip"><i></i></div>
       <div class="unitLap"><b id="laneState"></b><span id="unitLap"></span></div>
     </div>
   </div>
   <div id="unitTip" role="status" aria-live="polite" hidden></div>
   <button id="nextTake" data-act="unit:map"></button>
   <div id="unitPrint" hidden></div>
   <div id="unitPads">
     <div>${hold('left', icon('back', 25), '向左') + hold('right', icon('forward', 25), '向右')}</div>
     <div>${hold('park', '手刹', '手刹') + hold('brake', '刹车', '刹车或倒车') + hold('accelerate', '油门', '油门')}</div>
   </div>
   <div id="unitPaused" hidden><button data-act="unit:pause">${icon('play', 20)}<span>继续行驶</span><kbd>Enter</kbd></button></div>
   <div id="unitCall" hidden></div>`
    el.hidden = false
    this.panel = $('unitCall')
    this.arrows = heldNames.map((name) => el.querySelector('[data-held="' + name + '"]'))
    this.ui = Object.fromEntries([...el.querySelectorAll('[id]')].map((v) => [v.id, v]))
    this.cmd = Object.fromEntries(
      ['auto', 'view', 'shot'].map((k) => [k, el.querySelector('[data-act="unit:' + k + '"]')]),
    )
    this.controls()
    this.tip(
      matchMedia('(pointer:coarse)').matches
        ? '已巡航 · 轻触油门接管'
        : '自动巡航中  ·  WASD 接管，按 M 查看外景通告',
      4100,
    )
  }
  controls() {
    this.el.querySelector('.unitOptions').innerHTML = controls(this.owner)
    if (this.shown) this.build()
  }
  delay(k, fn, duration) {
    clearTimeout(this.timers[k])
    this.timers[k] = setTimeout(fn, duration)
  }
  tip(txt, ms = 2290) {
    const tip = $('unitTip')
    tip.textContent = txt
    tip.hidden = false
    this.delay('tip', () => (tip.hidden = true), ms)
  }
  print(photo, title, complete) {
    const el = this.ui.unitPrint
    el.innerHTML = `<div><img src="${photo.thumb}" alt="刚拍的底片"><span>${title}</span></div>${complete ? button('edit', 'film', '去剪辑') : button('album', 'album', '已存入相册')}`
    el.hidden = false
    this.delay('print', () => (el.hidden = true), complete ? 4900 : 2190)
    this.status = ''
  }
  hide(bare) {
    this.el.classList.toggle('unitBare', bare)
  }
  build() {
    const d = this.owner,
      g = this.g
    const { s } = g.chassis
    const tasks = assignments
      .map((a, i) => {
        const shot = d.have[i] && g.gallery.find(d.have[i])
        return `<button data-act="unit:take${i}" class="unitTask ${shot ? 'done' : ''}">
        <i>${shot ? '<img src="' + shot.thumb + '" alt="已拍摄">' : '0' + (i + 1)}</i>
        <span><b>${a.name}</b><small>${a.direction}</small></span>
        ${icon(shot ? 'check' : 'right', 19)}
       </button>`
      })
      .join('')
    const locations = sets
      .map(({ name }, i) => button('mark' + i, '', name, '', i === locationOf(s) ? 'current' : ''))
      .join('')
    this.panel.innerHTML = `<article role="dialog" aria-modal="true" aria-label="江岸追光外景通告">
       <header><div><small>公路组  /  虚构外景　·　2.64 km 封闭环线</small><h2>江岸追光</h2></div>${button('map', 'x', '关闭', '', 'circular', false)}</header>
       <section class="unitBook"><div>
         <h3>三镜短片<span>${this.owner.have.filter(Boolean).length} / 3</span></h3>
         <div class="takeList">${tasks}</div>
         <p>选一个镜头，抵达机位后按 F 拍照。三张拍齐就能送到 5 号楼剪辑。</p>
       </div><div>
         <h3>自由驾驶</h3>
         <div class="unitMarks">${locations}</div>
         <div class="unitPilotGuide">
           <p><b>W S</b>油门、刹车，停稳后长按 S 倒车</p>
           <p><b>A D</b>转向　<b>Shift</b>加速　<b>空格</b>手刹</p>
           <p><b>P</b>巡航　<b>R</b>回正　<b>1 – 5</b>切换机位</p>
           <p><b>拖动</b>环顾　<b>滚轮</b>变焦　<b>H</b>隐藏界面</p>
         </div>
         <div class="unitBus">${controls(d)}</div>
       </div></section>
       <footer>${button('quit', 'home', '回园区') + button('album', 'album', '相册')}<i></i>${d.have.every(Boolean) ? button('edit', 'film', '去剪辑', '', 'unitGo') : button('map', 'play', '继续行驶', '', 'unitGo')}</footer>
    </article>`
  }
  map(show) {
    this.owner.bare = false
    this.hide(false)
    this.shown = show
    this.panel.hidden = !show
    this.el.classList.toggle('unitOverlay', show)
    if (show) {
      this.build()
      this.panel.querySelector('.circular')?.focus({ preventScroll: true })
    } else this.panel.innerHTML = ''
  }
  update() {
    const { g, owner: d, ui } = this,
      h = g.chassis,
      a = h.road
    if (d.bare || this.shown) return
    const paused = d.paused
    const lcd = this.lcd
      .set(0, 0.78, -0.517)
      .applyMatrix4(g.vehicle.suspension.matrixWorld)
      .project(g.camera)
    const clear =
      d.chase.driver &&
      Math.abs(lcd.x) < 0.78 &&
      Math.abs(lcd.y) < 0.839 &&
      lcd.z < 1 &&
      lcd.z > 0 &&
      !(lcd.y < -0.71 && Math.abs(lcd.x) * innerWidth < 428) &&
      innerWidth >= 720
    this.el.classList.toggle('useLCD', clear)
    ui.unitPaused.hidden = !paused
    const zone = locationOf(h.s),
      mode = d.chase.mode
    if (this.zone !== zone) {
      this.zone = zone
      ui.unitLocation.textContent = sets[zone].name
    }
    if (this.lastRig !== mode) {
      this.lastRig = mode
      this.cmd.view.querySelector('span').textContent = rigs[mode]
    }
    const set = (el, v) => {
      if (el.textContent !== v) el.textContent = v
    }
    set(ui.unitKM, String(Math.round(Math.abs(h.speed) * 3.6)))
    set(ui.unitGear, h.gear < 0 ? 'R' : h.gear === 0 ? 'N' : 'D' + h.gear)
    set(
      ui.laneState,
      h.cruise ? '自动巡航' : h.handbrake > 0.33 ? '手刹' : h.brake > 0.37 ? '制动' : '手动',
    )
    set(ui.unitLap, 'LAP ' + pad(1 + h.laps))
    ui.revStrip.firstElementChild.style.transform = 'scaleX(' + h.rpm.toFixed(3) + ')'
    ui.unitCompass.setAttribute(
      'transform',
      'translate(' +
        a.p.x.toFixed(1) +
        ' ' +
        a.p.z.toFixed(1) +
        ') rotate(' +
        ((Math.atan2(a.f.x, -a.f.z) + h.yaw) * 57.2958).toFixed(2) +
        ')',
    )
    if (this.lastCruise !== h.cruise) {
      this.lastCruise = h.cruise
      this.cmd.auto.setAttribute('aria-pressed', String(h.cruise))
      this.cmd.auto.querySelector('span').textContent = h.cruise ? '巡航中' : '巡航'
    }
    const ready = opportunity(h.s, mode)
    const count = d.have.filter(Boolean).length
    const here = assignments.findIndex((v, i) => !d.have[i] && v.zone === zone)
    const target = ready >= 0 && !d.have[ready] ? ready : here >= 0 ? here : d.have.indexOf(0)
    const ask = target === ready && target >= 0
    const tag = [count, target, ask, mode, here].join('/')
    if (tag !== this.status) {
      this.status = tag
      const task = assignments[target]
      const next = ui.nextTake
      next.dataset.act = 'unit:' + (ask ? 'shot' : target < 0 ? 'edit' : 'map')
      next.classList.toggle('ready', ask)
      this.cmd.shot.classList.toggle('ready', ask)
      set(ui.takeCount, count + '/3')
      next.innerHTML =
        target < 0
          ? icon('check', 14) + ' 已拍齐 · 去剪辑'
          : ask
            ? icon('camera', 16) + ' 拍下' + task.name + ' <kbd>F</kbd>'
            : icon('clap', 15) +
              ' ' +
              (here >= 0 ? task.direction + ' <kbd>' + (task.mode + 1) + '</kbd>' : '下一镜 · ' + task.name)
    }
    if (g.input.held.size || this.wasHeld) {
      const keys = [...g.input.held.values()]
      this.arrows.forEach((el, i) => el.classList.toggle('held', keys.includes(heldNames[i])))
      this.wasHeld = keys.length > 0
    }
  }
  dispose() {
    for (const id of Object.values(this.timers)) clearTimeout(id)
    this.el.className = ''
    this.el.innerHTML = ''
    this.el.hidden = true
  }
}
