import { $, tool } from './hud.js'
import { icon } from './icons.js'
import { houses, firstOrbit, firstPitch, skyFrame, placards, address } from './visit-frame.js'
import { stops } from './stops.js'
import { times } from './story.js'
import { Sundial } from './sundial.js'

const clamp = (v, l, r) => Math.max(l, Math.min(r, v))
const shape = (x, y) => 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)'
const scale = 'http://www.w3.org/2000/svg'
const fill = (el, s) => {
  if (el.textContent !== s) el.textContent = s
}
// The original stills are often low tripods with vertical perspective
// correction. Walk-in views start at the actual player's eye height. Keep
// every floor mark fixed, then aim at the subject visible from that mark.
export function roomFacing(mark, view, ratio) {
  const q = clamp((1.1 - ratio) / 0.55, 0, 1)
  const facing = {
    1: [0.035 + 0.107 * q, -0.052],
    3: [0.126 + 0.118 * q, -0.057],
    4: [0.123 * q, 0.049],
    6: [-0.14 * q, -0.029],
    7: [0.026 + 0.205 * q, 0.134],
    9: [0.053 * q, 0.081],
    10: [0.094 * q, 0.04],
    15: [0.078 + 0.159 * q, 0.167],
    22: [0.122 * q, 0.077],
  }[mark]
  if (!facing) return view
  return { ...view, yaw: view.yaw + facing[0], pitch: facing[1], rise: 0 }
}

function mountHome(g) {
  const place = $('place')
  if (!place || document.getElementById('visitBack')) return
  const token = document.createElement('button')
  token.title = '回到三栋楼上空'
  token.setAttribute('aria-label', token.title)
  token.id = 'visitBack'
  token.dataset.act = 'backToVisit'
  token.innerHTML = icon('map', 21)
  place.prepend(token)
}
export function enterOverview(g, origin) {
  if (g.trip || g.flight || g.lost || g.busy) return
  g.open('visit')
  const focus = new Rooftops(g, origin)
  g.focus = focus
  g.rooftops = focus
  focus.draw()
  g.cameraPose(0, true)
  if (origin?.proof) focus.openProof(origin)
}
class Rooftops {
  constructor(g, { house = 0, index = 0, yaw = firstOrbit, pitch = firstPitch, returning = false } = {}) {
    this.g = g
    this.homeDay = g.state.day
    this.house = house
    this.index = index
    this.az = yaw
    this.el = pitch
    this.pause = returning || !!g.p.settings.reduce
    this.drag = null
    const root = $('overlay')
    root.className = 'visitOverlay'
    root.hidden = false
    const roofs = houses
      .map(
        (b, k) =>
          `<button class="vtPin" data-act="selectHouse:${k}" aria-label="选择${b.name}" aria-pressed="false"><i></i>${b.label}</button>`,
      )
      .join('')
    root.innerHTML = `<section class="vtPage" aria-label="园区导览">
  <div class="vtGrab" aria-label="拖动旋转园区"></div>
  <div class="vtTop">
   <div class="vtBrand"><div class="vtMark">${icon('logo', 30)}</div><div><b>影视飓风</b><small>开机日　/　非官方同人</small></div></div>
   <div class="vtTools"><button class="tool" data-act="visitProof" title="昼夜对照（K）" aria-label="昼夜对照（K）">${icon('camera', 18)}<span>昼夜对照</span></button>${tool('visitLight', 'sun', '预览天色')}${tool('visitSpin', 'pause', '暂停环绕')}${tool('visitReset', 'refresh', '还原视角')}${tool('fullscreen', 'full', '全屏')}${tool('close', 'x', '回到游戏')}</div>
  </div>
  <svg class="vtLeads" aria-hidden="true"></svg>
  <div class="vtPins">${roofs}</div>
  <footer class="vtBar">
    <div class="vtHint"><span>${icon('mouse', 17)} 拖动旋转 · 点楼名选择目的地</span><span>参观视频估测　/　游戏场景</span><button data-act="walkSpace" class="vtEmpty" title="从所选房间开始，随时可以显示人物">${icon('view', 17)} 空镜漫游</button></div>
    <div class="vtPanel">
      <div class="vtChoose"><span class="vtWhere"></span><small class="vtZone"></small></div>
      <nav aria-label="选择一个机位"></nav>
      <button data-act="visitEnter" class="vtGo">${icon('walk', 21)}走进去<span aria-hidden="true">↗</span></button>
    </div>
  </footer>
  </section>`
    this.root = root
    const svg = root.querySelector('.vtLeads')
    this.pins = Array.from(root.querySelectorAll('.vtPin'), (b) => {
      const stem = document.createElementNS(scale, 'path'),
        dot = document.createElementNS(scale, 'circle')
      dot.setAttribute('r', '4')
      svg.appendChild(stem)
      svg.appendChild(dot)
      // Stop the camera as the pointer reaches the label. The user should
      // never have to chase a moving target, even with a trackpad.
      for (const k of ['pointerenter', 'focus', 'pointerdown'])
        b.addEventListener(k, () => this.setSpin(false))
      return { b, stem, dot }
    })
    const area = root.querySelector('.vtGrab')
    area.addEventListener('pointerdown', (e) => {
      if (this.drag || !e.isPrimary || e.button !== 0) return
      this.drag = [e.pointerId, e.clientX, e.clientY, this.az, this.el]
      area.setPointerCapture(e.pointerId)
      area.classList.add('grip')
    })
    area.addEventListener('pointermove', (e) => {
      if (!this.drag || e.pointerId !== this.drag[0]) return
      const [, x, y, a, p] = this.drag
      if (Math.abs(e.clientX - x) + Math.abs(e.clientY - y) < 3) return
      this.az = a - ((e.clientX - x) * Math.PI) / Math.max(285, innerWidth * 0.77)
      this.el = clamp(p + ((e.clientY - y) / Math.max(420, innerHeight)) * 1.3, 0.52, 1.08)
      this.setSpin(false)
      this.draw()
    })
    const end = (e) => {
      if (this.drag?.[0] === e.pointerId) {
        this.drag = null
        area.classList.remove('grip')
      }
    }
    for (let k of ['pointerup', 'lostpointercapture', 'pointercancel']) area.addEventListener(k, end)
    this.choose(house, index, false)
    this.setSpin(!this.pause)
    this.syncLight()
  }
  syncLight() {
    const day = this.g.state.day
    const b = this.root.querySelector('[data-act=visitLight]')
    const [ic, clock, name] = times[day]
    const next = times[(day + 1) % times.length][2]
    const text = name + ' ' + clock + ' · 预览' + next + '（N）'
    b.title = text
    b.setAttribute('aria-label', text)
    b.dataset.hour = String(day)
    b.innerHTML = icon(ic, 20) + '<span aria-hidden="true">' + clock + '</span>'
  }
  previewLight() {
    const g = this.g
    // Hold the exact angle so the roof and all three pins stay in register.
    this.setSpin(false)
    g.changeDay((g.state.day + 1) % times.length)
    this.syncLight()
    this.draw()
  }
  setSpin(enabled) {
    this.pause = !enabled
    const b = this.root.querySelector('[data-act=visitSpin]')
    const title = this.pause ? '开始环绕' : '暂停环绕'
    if (b.dataset.mode === title) return
    b.dataset.mode = title
    b.innerHTML = icon(this.pause ? 'play' : 'pause', 20)
    b.title = title
    b.setAttribute('aria-label', title)
  }
  choose(k, idx = 0, update = true) {
    const house = houses[k],
      where = house?.marks[idx]
    if (!where) return
    this.house = k
    this.index = idx
    const dest = stops[where[0] - 1]
    fill(this.root.querySelector('.vtWhere'), house.name)
    fill(this.root.querySelector('.vtZone'), dest.name)
    for (const [i, p] of this.pins.entries()) {
      p.b.setAttribute('aria-pressed', String(k === i))
      p.stem.classList.toggle('picked', k === i)
      p.dot.classList.toggle('picked', k === i)
    }
    const nav = this.root.querySelector('.vtPanel nav')
    if (nav.dataset.house !== String(k)) {
      nav.innerHTML = house.marks
        .map(
          ([id, alias], i) =>
            `<button data-act="visitRoom:${i}" title="${stops[id - 1].name}">${alias}</button>`,
        )
        .join('')
      nav.dataset.house = String(k)
    }
    Array.from(nav.children).forEach((b, i) => b.setAttribute('aria-pressed', String(i === idx)))
    this.root.querySelector('.vtGo').setAttribute('aria-label', '走进去 · ' + dest.name)
    if (update) {
      this.setSpin(false)
      const hash = address(k, idx)
      if (location.hash !== hash)
        try {
          history.replaceState(history.state, '', hash)
        } catch {}
    }
    this.draw()
  }
  enter() {
    const g = this.g
    const mark = houses[this.house].marks[this.index][0] - 1
    g.visitHome = { house: this.house, index: this.index, yaw: this.az, pitch: this.el, returning: true }
    // Entering accepts the lighting preview. Closing cancels it.
    this.homeDay = g.state.day
    g.stopNo = mark
    g.stepIn(false, roomFacing(mark + 1, stops[mark].view, innerWidth / innerHeight))
    mountHome(g)
    g.hud.hint(stops[mark].name + ' · 点左上角地图回到三栋楼', 'map', 2900)
  }
  openProof(choice) {
    if (this.sheet || this.drag || this.g.lost) return
    this.setSpin(false)
    this.sheet = new Sundial(this, choice)
  }
  command(key, n) {
    if (this.sheet) {
      if (key === 'visitExitProof' || key === 'close') this.sheet.leave()
      else if (key === 'visitSaveProof') this.sheet.save()
      else if (key === 'visitShape') this.sheet.switchFormat()
      else if (key === 'visitPlate') this.sheet.switchPlate(n)
      else if (key === 'visitLink') this.sheet.copyView()
      else if (key === 'visitDismissLink') this.sheet.hideLink(true)
      return
    }
    if (key === 'visitProof') this.openProof()
    else if (key === 'selectHouse') this.choose(n)
    else if (key === 'visitRoom') this.choose(this.house, n)
    else if (key === 'visitLight') this.previewLight()
    else if (key === 'visitSpin') this.setSpin(this.pause)
    else if (key === 'visitReset') {
      this.az = firstOrbit
      this.el = firstPitch
      this.setSpin(false)
      this.draw()
    } else if (key === 'visitEnter') this.enter()
    else if (key === 'close') this.g.close()
  }
  keydown(e) {
    if (this.sheet) {
      if (e.code === 'Escape') {
        e.preventDefault()
        if (!e.repeat) {
          if (this.sheet.linkPanel.hidden) this.sheet.leave()
          else this.sheet.hideLink(true)
        }
      }
      return
    }
    if (e.code === 'KeyK') {
      e.preventDefault()
      if (!e.repeat) this.openProof()
      return
    }
    if (e.code === 'KeyN') {
      e.preventDefault()
      if (!e.repeat) this.previewLight()
      return
    }
    if (e.code === 'Escape') {
      this.g.close()
      return
    }
    if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'NumpadEnter') {
      e.preventDefault()
      if (!e.repeat) this.enter()
      return
    }
    if (/^Digit[356]$/.test(e.code)) {
      this.choose(houses.findIndex((k) => k.id === Number(e.code.at(-1))))
      return
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'].includes(e.code)) {
      e.preventDefault()
      if (e.code === 'Space') {
        if (!e.repeat) this.setSpin(this.pause)
        return
      }
      this.setSpin(false)
      if (e.code === 'ArrowLeft') this.az += 0.112
      if (e.code === 'ArrowRight') this.az -= 0.112
      if (e.code === 'ArrowUp') this.el = clamp(this.el + 0.054, 0.52, 1.08)
      if (e.code === 'ArrowDown') this.el = clamp(this.el - 0.054, 0.52, 1.08)
      this.draw()
    }
  }
  advance(dt) {
    if (this.pause || this.drag) {
      if (this.w === innerWidth && this.h === innerHeight) return false
    } else this.az += dt * 0.069
    this.draw()
    return true
  }
  draw() {
    const w = (this.w = innerWidth),
      h = (this.h = innerHeight)
    if (!w || !h) return
    this.sheet?.syncLabels()
    const f = skyFrame(w, h, this.az, this.el)
    Object.assign(this, f.camera)
    const q = placards(w, h, f.pins, this.house)
    for (const [i, line] of this.pins.entries()) {
      const { left, top, w: width, h: height, x, y } = q[i],
        mid = left + width * 0.5
      line.b.style.width = width + 'px'
      line.b.style.height = height + 'px'
      line.b.style.transform = shape(left, top)
      line.stem.setAttribute('d', 'M' + mid + ' ' + (top + height * 0.5) + 'L' + x + ' ' + y)
      line.dot.setAttribute('cx', x)
      line.dot.setAttribute('cy', y)
    }
    this.g.redraw = true
  }
}
