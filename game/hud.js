import { icon } from './icons.js'
import { timeLabel } from './company-plan.js'
import { mapDraw } from './map.js'
import { times, zone, zones, pinOfGoal, progress } from './story.js'
import { arrivalLabel } from './visit-frame.js'
import { dist, V } from './kit.js'
import { roles, reels, spots, places } from './data.js'

export const $ = (id) => document.getElementById(id)
export const btn = (act, label, cl = 'outline', ic = '', key = '') =>
  `<button class="${cl}" data-act="${act}">${ic ? icon(ic, 19) : ''}${label}${key ? '<kbd>' + key + '</kbd>' : ''}</button>`
export const tool = (act, ic, title, key = '', cl = '') =>
  `<button data-act="${act}" aria-label="${title}" title="${title}${key ? '  [' + key + ']' : ''}" class="tool ${cl}">${icon(ic)}${key ? '<kbd>' + key + '</kbd>' : ''}</button>`
export const kicker = (ic, x) => `<span class="kicker">${icon(ic, 16)}${x}</span>`
export const badge = (img, size = 44) => `<img src="${img}" width="${size}" height="${size}" alt="">`
export const notes = (a, b) => `<div class="line"><strong>${a}</strong><span>${b}</span></div>`
export const pad = (n) => String(n).padStart(2, '0')
export class HUD {
  constructor(game, p) {
    this.game = game
    this.p = p
    this.goal = this.game.goal()
    this.labels = new Map()
    this.t = 0
    $('ui').innerHTML = `<div id="shade"></div>
   <div id="hud">
    <div id="leftHud">
     <div id="place" class="frost"><i>${icon('logo', 24)}</i><button data-act="map" id="zone">主楼入口</button><span class="split"></span><button id="time" data-act="day" title="切换光照 [N]"></button></div>
    </div>
    <div id="buddy" class="frost" hidden></div>
    <button data-act="project" id="task" title="今日通告 [B]"></button>
    <div id="rightHud"><div id="utils">
     <button data-act="ep:book" class="tool epEntry" aria-label="拍一期" title="拍一期 [I]">${icon('clap')}<span>拍一期</span><kbd>I</kbd></button>
     <button data-act="drive" class="tool motorEntry" aria-label="江岸运镜车" title="江岸运镜车 [J]">${icon('car')}<span>出外景</span><kbd>J</kbd></button>
     ${tool('scout', 'notebook', '勘景本 · 拍六张同机位照片', '', 'scoutBook')}
     ${tool('fullscreen', 'full', '全屏', '', 'expand')}
     ${tool('help', 'menu', '操作和设置')}
    </div>
     <button id="mini" data-act="map" title="园区地图 [M]" aria-label="打开园区地图">
      <canvas id="miniMap" width="340" height="340"></canvas><b>N</b><kbd>M</kbd></button>
    </div>
    <button id="idcard" data-act="roles" title="切换身份 [R]"></button>
    <div id="tools">${tool('album', 'album', '相册和成片', 'P')}${tool('view', 'view', '切换视角', 'V')}${tool('photo', 'camera', '相机', 'F')}<span class="cut"></span><button id="ability" data-act="ability"></button></div>
    <div id="keys"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 移动</span><span>${icon('mouse', 16)} 拖动转向</span><span><kbd>Shift</kbd> 跑步</span><span><kbd>E</kbd> 互动</span></div>
    <div id="labels"></div><div id="centerDot"></div>
    <button id="interact" hidden></button>
    <div id="ribbon" hidden></div>
    <div id="droneUI" hidden><button data-act="leaveDrone">${icon('drone', 18)} <b id="height"></b><em>返航</em><kbd>X</kbd></button><nav class="flightModes"><button data-act="fly:wide">全景</button><button data-act="fly:top">俯视</button><button id="orbit" data-act="fly:orbit">环绕</button><button data-act="riverFlight" id="riverFlight" title="切到江面航拍 [G]" aria-label="切到江面航拍">江面</button></nav><div><button data-held="ascend" aria-label="上升">${icon('up')}</button><button data-held="descend" aria-label="下降">${icon('down')}</button></div></div>
    <button class="touchJump" data-held="jump" aria-label="跳跃">${icon('up')}</button>
   </div>
   <div id="joy"><div id="knob"></div></div>
   <div id="rideUI" hidden></div>
   <section id="unitUI" aria-label="江岸运镜车" hidden></section>
   <div id="cameraUI" hidden></div>
   <div id="overlay" hidden></div>
   <div id="toast" role="status" aria-live="polite" hidden></div>
   <div id="flash"></div>`
    this.sync()
  }
  sync() {
    const a = this.game.state,
      p = this.p,
      r = roles[a.role]
    this.goal = this.game.goal()
    document.querySelector('.motorEntry').hidden = !!this.game.flight
    const g = this.goal,
      [n, m] = g.episode ? [Math.min(8, g.step), 8] : progress(p)
    $('idcard').innerHTML =
      `<i>${badge(this.game.portraits[a.role], 56)}</i><span><b>${r.name}</b><small><kbd>R</kbd> 切换身份 ${icon('swap', 13)}</small></span>`
    const o = this.game.buddy,
      card = $('buddy')
    card.hidden = !o || !!this.game.flight
    if (o) {
      const [i] = this.game.wish()
      card.innerHTML = `<button data-act="company" title="同行安排">${badge(this.game.faces[o.index], 32)}<span><b>${o.name}</b><small>${p.partners.includes(o.id) ? '同行中' : places[i].name}</small></span></button><button data-act="together" title="合影 [Y]" aria-label="合影">${icon('camera', 19)}<kbd>Y</kbd></button>`
    }
    $('idcard').style.setProperty('--role', r.color)
    $('ability').innerHTML = icon(r.icon, 25) + '<kbd>Q</kbd>'
    $('ability').title = r.skill + '  [Q]'
    $('ability').setAttribute('aria-label', r.skill)
    if (this.game.operator) this.game.companyCard()
    $('task').innerHTML =
      `<div class="taskTop"><i>${icon(g.icon, 16)}</i> ${g.episode ? '拍一期' : g.step === 7 ? (g.icon === 'spark' ? '今天收工' : '自由探索') : '今日通告'} <em>${(g.episode ? g.step === 9 : g.step === 7) ? icon('check', 14) : pad(n) + ' / ' + pad(m)}</em>${icon('right', 12)}</div><strong>${g.title}</strong><div class="taskSub"><span>${g.sub}</span><i id="range"></i></div>`
    if (g.office) {
      const c = this.game.firm
      $('task').innerHTML =
        `<div class="taskTop"><i>${icon(g.icon, 16)}</i> 经营 · 第 ${c.day + 1} 期 <em>${c.funds} 点</em>${icon('right', 12)}</div><strong>${g.title}</strong><div class="taskSub"><span>${g.sub}</span><i id="range"></i></div>`
    }
    $('time').innerHTML =
      icon(times[a.day][0], 18) +
      '<span>' +
      (g.office ? timeLabel(this.game.firm.hours) : times[a.day][1]) +
      '</span>'
    $('centerDot').hidden = a.mode !== 1 || !!this.game.flight
    this.mapAt = -1
    this.syncPlace()
    this.lastInter = ''
    $('keys').classList.toggle('faded', p.brief !== -1 || p.met.length > 0)
    document.body.classList.toggle('drone', !!this.game.flight)
    document.body.classList.toggle('reduced', !!p.settings.reduce)
    document.body.classList.toggle('liftedTouch', p.settings.liftControls !== false)
    document.body.classList.toggle('quiet', !p.settings.show && this.game.mode === 'play')
    $('droneUI').hidden = !this.game.flight
    if (!this.game.flight) $('riverFlight').classList.remove('atEdge')
  }
  syncPlace() {
    const { flight, state } = this.game
    const area = flight ? -2 : zone(state)
    const name = flight ? '园区航拍' : arrivalLabel(state, area, zones[area])
    if (name !== this.placeText) {
      this.placeText = name
      $('zone').textContent = name
    }
  }
  hint(txt, ico = 'check', duration = 2300) {
    const el = $('toast')
    el.innerHTML = '<i>' + icon(ico, 17) + '</i><span>' + txt + '</span>'
    el.hidden = false
    el.classList.remove('pop')
    void el.offsetWidth
    el.classList.add('pop')
    clearTimeout(this.tm)
    this.tm = setTimeout(() => (el.hidden = true), duration)
  }
  modal(title, sub, body, cl = '', ic = 'logo', foot = '') {
    const el = $('overlay')
    el.hidden = false
    el.className = 'dialogback ' + cl
    el.innerHTML = `<section class="panel" role="dialog" aria-modal="true" aria-label="${title}"><header><div>${kicker(ic, sub)}<h1>${title}</h1></div>${tool('close', 'x', '关闭')}</header><div class="content">${body}</div>${foot ? '<footer>' + foot + '</footer>' : ''}</section>`
  }
  close() {
    clearTimeout(this.tm)
    $('toast').hidden = true
    $('overlay').hidden = true
    $('overlay').innerHTML = ''
    $('cameraUI').hidden = true
    $('cameraUI').innerHTML = ''
    $('hud').hidden = false
    $('rideUI').hidden = true
    document.body.classList.remove('dialog', 'photo', 'quiet', 'riding')
  }
  talk(p, i, greet, choices, amount) {
    const el = $('overlay')
    el.hidden = false
    el.className = 'chatback'
    el.innerHTML = `<section class="chat" role="dialog" aria-label="与${p.name}对话"><div class="chatFace">${badge(p.face || this.game.faces[i], 84)}</div><div class="chatCore"><div class="who"><h2 title="${p.name}">${p.byline || p.name}</h2><span>${p.job}</span> <small>${amount ? '再次见面' : '初次见面'}</small><button class="newPass" data-act="headshot" title="人像台 [F2]">${icon('camera', 15)}换头像</button></div><p>${greet}</p><div class="chatOptions">${choices}</div></div>${tool('close', 'x', '结束对话')}</section>`
  }
  flash() {
    let f = $('flash')
    f.className = ''
    void f.offsetWidth
    f.className = 'blink'
  }
  label(id, html, pt, cl) {
    let o = this.labels.get(id)
    if (!o) {
      let el = document.createElement('button')
      el.dataset.act = 'near:' + id
      $('labels').append(el)
      this.labels.set(id, (o = { el }))
    }
    if (o.val !== html) {
      o.el.innerHTML = html
      o.val = html
    }
    if (o.el.className !== cl) o.el.className = cl
    o.el.style.transform = `translate3d(${Math.round(pt.x)}px,${Math.round(pt.y)}px,0) translate(-50%,-100%)`
    o.el.hidden = false
    o.last = this.t
  }
  ride(G) {
    const t = G.trip
    const el = $('rideUI')
    if (el.hidden) {
      el.innerHTML = `<div>${icon(t.icon, 20)}<b>${t.name}</b><span><i id="rideMeter"></i></span>${t.slide && G.operator ? '<small id="rideClock">0.00 s</small>' : t.slide ? btn('view', '切视角', 'plain', 'view', 'V') : ''}${btn('skip', '跳过', 'plain', '', 'Esc')}</div>`
      el.hidden = false
      document.body.classList.add('riding')
    }
    if (t.slide && G.operator && $('rideClock'))
      $('rideClock').textContent = Math.max(0, Math.min(t.timedRun, t.time - t.releaseAt)).toFixed(2) + ' s'
    $('rideMeter').style.transform = 'scaleX(' + t.time / t.duration + ')'
  }
  frame(t, near, path, boost) {
    const { game: G, p, goal } = this,
      a = G.state
    this.t = t
    if (G.trip) return this.ride(G)
    const dest = pinOfGoal(goal, a, G.staff)
    this.syncPlace()
    if (t - this.mapAt > 0.119 || this.mapAt < 0) {
      mapDraw($('miniMap'), G, p, goal)
      $('range').textContent = goal.icon === 'spark' ? '' : Math.round(dist(a, dest)) + ' m'
      this.mapAt = t
      $('ribbon').hidden = (!path && !boost) || !!G.flight
      if (path || boost)
        $('ribbon').innerHTML = path
          ? icon('walk', 16) + ' 正在带路 · 移动即可取消'
          : icon('coffee', 15) + ' 轻快脚步 ' + Math.ceil(boost) + ' s'
      if (G.flight) {
        $('height').textContent = Math.round(G.flight.y) + ' m'
        const river = $('riverFlight')
        const edge = t < G.flight.edgeUntil
        if (
          edge &&
          !river.classList.contains('atEdge') &&
          p.settings.show &&
          (!this.warnRiver || t > this.warnRiver)
        ) {
          this.warnRiver = t + 8
          this.hint(
            matchMedia('(pointer:coarse)').matches
              ? '园区边界 · 点「江面」'
              : '到园区边了 · 按 G 切到江面航拍',
            'drone',
            2500,
          )
        }
        river.classList.toggle('atEdge', edge)
        const ring = $('orbit'),
          auto = !!G.flight.orbit
        if (ring.classList.contains('selected') !== auto) {
          ring.textContent = auto ? '停止' : '环绕'
          ring.classList.toggle('selected', auto)
        }
      }
    }
    const nearId = near ? near.id + near.name + (goal.episode ? goal.step : '') : ''
    if (nearId !== this.lastInter || (!$('interact').hidden && !near)) {
      const el = $('interact')
      el.hidden = !near
      if (near) {
        el.innerHTML = `<kbd>E</kbd> <span>${(goal.episode || goal.office) && goal.point === near.id ? goal.verb : near.actor ? '和' + near.name + '交谈' : near.name}</span>${icon('right', 16)}`
        el.dataset.act = 'near:' + near.id
      }
      this.lastInter = nearId
    }
    const newVisitor = !G.operator && !p.episode?.active && p.brief < 0 && !p.met.length && t < 15
    const showKeys = newVisitor && !path && !G.flight && a.mode === 1
    $('keys').hidden = !showKeys
    $('keys').classList.toggle('introKeys', !!near)
    if (G.flight || !p.settings.show) return
    const w = innerWidth,
      h = innerHeight
    const used = []
    const tag = (o, ht, html, cl = 'npc', far = 10.3, pri = false) => {
      if (!o || Math.abs((o.y || 0) - a.y) > 5.35) return
      const dis = dist(a, o)
      if (dis > far || dis < 0.53) return
      const pos = V(o.x, (o.y || 0) + ht, o.z)
      const pt = G.project(pos.x, pos.y, pos.z)
      if (pt.behind || pt.x < 50 || pt.x > w - 50 || pt.y < 57 || pt.y > h * 0.859) return
      if (pt.y < 119 && (pt.x < (w < 680 ? 172 : 245) || pt.x > w - (w < 680 ? 84 : 155))) return
      if (G.space.trace(G.camera.position, pos, true, 0.016) < 0.95) return
      if (!pri && used.some((j) => Math.abs(j.x - pt.x) < 116 && Math.abs(j.y - pt.y) < 51)) return
      used.push(pt)
      this.label(o.id, html, pt, cl)
    }
    for (const o of G.staff) {
      const pri = o.id === goal.point
      if (!pri && near?.id !== o.id && dist(o, a) > 7.85) continue
      const active = near?.id === o.id
      const label = `<span>${pri ? '<i class="questMark"><b>!</b></i>' : ''}${o.name} <small>${o.job}</small></span>`
      tag(
        o,
        o.actor.eyes + 0.254,
        label,
        'npc' + (pri ? ' priority' : '') + (active ? ' on' : ''),
        pri ? 25 : 10,
        pri,
      )
    }
    if (near?.desk)
      tag(
        near,
        near.actor.eyes + 0.252,
        '<span>' + near.name + ' <small>' + near.job + '</small></span>',
        'npc on',
        3.2,
      )
    if (!dest.actor && goal.icon !== 'spark') {
      const id = dest.id || goal.point,
        o = { ...dest, id }
      const hs = id.startsWith('r') ? 1.48 : goal.point === 'frame' ? 1.36 : 1.841
      tag(
        o,
        hs,
        `<i class="targetIcon">${icon(dest.icon || goal.icon, 17)}</i><span>${(goal.episode || goal.office) && goal.point === id ? goal.verb : dest.name || goal.verb}</span>`,
        'npc waypoint',
        26,
        true,
      )
    }
    for (const o of spots) {
      if (o.id === dest.id || (o.action === 'rack' && o.id !== near?.id)) continue
      const dis = dist(o, a)
      if (dis > 4.32 || dis < 0.81) continue
      if (near?.id === o.id || (!near && dis < 3.621))
        tag(
          o,
          o.action === 'cat' ? 0.788 : 1.421,
          `<i class="targetIcon">${icon(o.icon, 15)}</i>`,
          'spot',
          5.46,
        )
    }
    for (let i = 0; i < reels.length; i++) {
      if (p.reels.includes(i) || a.role !== 0 || goal.point === 'r' + i) continue
      tag(
        { ...reels[i], id: 'r' + i },
        1.333,
        '<i class="targetIcon">' + icon('film', 14) + '</i>',
        'spot',
        7.1,
      )
    }
    for (const e of this.labels.values()) if (e.last !== t) e.el.hidden = true
  }
}
