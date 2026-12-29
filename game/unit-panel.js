import { nightShots } from './gala-book.js'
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
const clampMap = (x) => Math.max(-481, Math.min(411, x)).toFixed(1)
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
  const [ic, weather] = owner.gala ? ['moon', '夜景'] : hours[g.state.day]
  return (
    button('gala', 'spark', owner.onSet ? '收场' : owner.gala ? '观秀' : '灯光秀', 'L', 'showUnit') +
    button('day', ic, weather, 'N', 'hrUnit') +
    button('quality', 'focus', grades[g.quality], 'Q', 'gradeUnit') +
    button(
      'sound',
      g.p.settings.sound ? 'volume' : 'mute',
      g.p.settings.sound ? '静音' : '开启音效',
      '0',
      'soundUnit',
      false,
    ) +
    button('hide', 'view', '隐藏界面', 'H', 'hideUnit', false) +
    button('pause', 'pause', '暂停', 'Enter', 'pauseUnit', false)
  )
}
function gamepad(fly) {
  const steer = hold('left', icon('back', 25), '向左') + hold('right', icon('forward', 25), '向右')
  const up = hold('ascend', icon('up', 21), '升高')
  const down = hold('descend', icon('down', 21), '下降')
  const run =
    hold('brake', fly ? '后退' : '刹车', fly ? '后退' : '刹车或倒车') +
    hold('accelerate', fly ? '前进' : '油门', fly ? '前进' : '油门')
  return (
    '<div>' +
    steer +
    (fly ? down : '') +
    '</div><div>' +
    (fly ? up : hold('park', '手刹', '手刹')) +
    run +
    '</div>'
  )
}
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
       <button data-act="unit:quit" title="${d.campusCamera ? '回到园区原机位' : '返回园区'} [J]" aria-label="${d.campusCamera ? '回到园区原机位' : '返回园区'}">${icon('back', 19)}<span>${d.campusCamera ? '原机位' : '园区'}</span></button>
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
       ${button('air', 'drone', '航拍', 'G', 'airUnit')}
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
     ${gamepad(false)}
   </div>
   <div id="unitPaused" hidden><button data-act="unit:pause">${icon('play', 20)}<span>继续行驶</span><kbd>Enter</kbd></button></div>
   <div id="unitCall" hidden></div>`
    el.hidden = false
    this.panel = $('unitCall')
    this.arrows = [...el.querySelectorAll('[data-held]')]
    this.ui = Object.fromEntries([...el.querySelectorAll('[id]')].map((v) => [v.id, v]))
    this.cmd = Object.fromEntries(
      ['auto', 'view', 'shot', 'air'].map((k) => [k, el.querySelector('[data-act="unit:' + k + '"]')]),
    )
    this.controls()
    this.tip(
      matchMedia('(pointer:coarse)').matches
        ? '已巡航 · 轻触油门接管'
        : '自动巡航中  ·  WASD 接管，按 M 查看外景通告',
      4100,
    )
  }
  aerial(fly) {
    const el = this.el,
      ui = this.ui
    el.classList.toggle('isAir', fly)
    el.classList.remove('useLCD')
    ui.unitPads.innerHTML = gamepad(fly)
    this.arrows = [...ui.unitPads.querySelectorAll('[data-held]')]
    this.wasHeld = false
    this.status = ''
    this.zone = -1
    this.lastRig = this.lastCruise = null
    this.cmd.shot.classList.remove('ready')
    const option = (key, ic, title, letter) => {
      const control = this.cmd[key]
      control.innerHTML = icon(ic, 19) + '<span>' + title + '</span><kbd>' + letter + '</kbd>'
      control.setAttribute('title', title + ' [' + letter + ']')
      control.setAttribute('aria-label', title)
    }
    option('auto', fly ? 'compass' : 'car', fly ? '跟拍' : '巡航', 'P')
    option('view', 'view', fly ? '换景' : '跟车', 'V')
    option('air', fly ? 'car' : 'drone', fly ? '回车上' : '航拍', 'G')
    el.querySelector('.unitName em').innerHTML = fly ? 'CAM 02 <i></i> 江面航拍' : 'CAM 01 <i></i> 江岸追光'
    el.querySelector('.unitDigits span').textContent = fly ? 'm' : 'km/h'
    el.querySelector('#unitPaused span').textContent = fly ? '继续飞行' : '继续行驶'
  }
  controls() {
    this.el.classList.toggle('onSet', this.owner.onSet)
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
    const tasks = (d.onSet ? nightShots : assignments)
      .map((a, i) => {
        const shot = d.takes[i] && g.gallery.find(d.takes[i])
        return `<button data-act="unit:${d.onSet ? 'cue' : 'take'}${i}" class="unitTask ${shot ? 'done' : ''}">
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
       <header><div><small>${d.onSet ? '夜景组  /  江上灯阵　·　56 秒循环' : '公路组  /  虚构外景　·　2.64 km 封闭环线'}</small><h2>${d.onSet ? '天鲸夜航' : '江岸追光'}</h2></div>${button('map', 'x', '关闭', '', 'circular', false)}</header>
       <section class="unitBook"><div>
         <h3>三镜短片<span>${d.takes.filter(Boolean).length} / 3</span></h3>
         <div class="takeList">${tasks}</div>
         <p>选一个镜头，抵达机位后按 F 拍照。三张拍齐就能送到 5 号楼剪辑。</p>
       </div><div>
         <h3>${d.air ? '江面航拍' : '自由驾驶'}<span>${button('air', d.air ? 'car' : 'drone', d.air ? '返回摄影车' : '江面航拍', 'G', 'flyMark')}</span></h3>
         <div class="unitMarks">${locations}</div>
         <div class="unitPilotGuide">
           ${
             d.air
               ? `<p><b>W S</b>推拉　<b>A D</b>横移或环绕</p>
           <p><b>空格 / C</b>升降　<b>Shift</b>加速</p>
           <p><b>P</b>跟拍或自由　<b>1 – 5</b>换景　<b>R</b>复位</p>`
               : `<p><b>W S</b>油门、刹车，停稳后长按 S 倒车</p>
           <p><b>A D</b>转向　<b>Shift</b>加速　<b>空格</b>手刹</p>
           <p><b>P</b>巡航　<b>R</b>回正　<b>1 – 5</b>切换机位</p>`
           }
           <p><b>拖动</b>环顾　<b>滚轮</b>变焦　<b>H</b>隐藏界面</p>
         </div>
         <div class="unitBus">${controls(d)}</div>
       </div></section>
       <footer>${button('quit', 'home', '回园区') + button('album', 'album', '相册')}<i></i>${d.takes.every(Boolean) ? button('edit', 'film', '去剪辑', '', 'unitGo') : button('map', 'play', d.air ? '继续飞行' : '继续行驶', '', 'unitGo')}</footer>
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
  nightRoll(d) {
    const next = this.ui.nextTake
    if (!d.onSet) {
      this.cmd.shot.classList.remove('ready')
      return
    }
    const ready = d.exposed,
      target = d.night.indexOf(0)
    const key = 'show/' + ready + '/' + target + '/' + d.night.filter(Boolean).length
    if (key === this.status) return
    this.status = key
    const shooting = ready >= 0 && !d.night[ready]
    const done = target < 0
    next.dataset.act = done ? 'unit:edit' : shooting ? 'unit:shot' : 'unit:focus'
    next.classList.toggle('ready', shooting)
    this.cmd.shot.classList.toggle('ready', shooting)
    next.innerHTML = done
      ? icon('check', 16) + ' 已拍齐 · 去剪辑'
      : shooting
        ? icon('camera', 16) + ' 拍下' + nightShots[ready].name + ' <kbd>F</kbd>'
        : icon('spark', 16) + ' 下一幕 · ' + nightShots[target].name + ' <kbd>Z</kbd>'
  }
  update() {
    const { g, owner: d, ui } = this,
      h = g.chassis,
      a = h.road
    if (d.bare || this.shown) return
    const paused = d.paused
    ui.unitPaused.hidden = !paused
    if (g.input.held.size || this.wasHeld) {
      const keys = [...g.input.held.values()]
      this.arrows.forEach((el) => el.classList.toggle('held', keys.includes(el.dataset.held)))
      this.wasHeld = keys.length > 0
    }
    if (d.air) {
      this.nightRoll(d)
      const air = d.air,
        eye = air.eye
      const set = (el, value) => {
        if (el.textContent !== value) el.textContent = value
      }
      set(ui.unitLocation, air.label)
      set(ui.unitKM, String(Math.round(air.altitude)))
      set(ui.unitGear, 'ALT')
      set(ui.laneState, air.space.adjusted ? '已避让' : air.locked ? '目标跟随' : '自由飞行')
      set(ui.unitLap, Math.round(air.lens) + ' mm')
      set(ui.takeCount, d.takes.filter(Boolean).length + '/3')
      ui.revStrip.firstElementChild.style.transform =
        'scaleX(' + Math.min(1, air.altitude / 223).toFixed(3) + ')'
      ui.unitCompass.setAttribute(
        'transform',
        'translate(' +
          clampMap(eye.x) +
          ' ' +
          eye.z.toFixed(1) +
          ') rotate(' +
          (air.heading * 57.2958).toFixed(2) +
          ')',
      )
      if (this.lastCruise !== air.locked) {
        this.lastCruise = air.locked
        this.cmd.auto.setAttribute('aria-pressed', String(air.locked))
        this.cmd.auto.querySelector('span').textContent = air.locked ? '跟拍' : '自由'
      }
      return
    }
    const lcd = this.lcd
      .set(-0.391, 0.849, -0.505)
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
  }
  dispose() {
    for (const id of Object.values(this.timers)) clearTimeout(id)
    this.el.className = ''
    this.el.innerHTML = ''
    this.el.hidden = true
  }
}
