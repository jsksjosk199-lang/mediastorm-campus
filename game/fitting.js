import { T, PI, clamp } from './kit.js'
import { roles, FLOOR } from './data.js'
import { icon } from './icons.js'
import { $, btn, tool, kicker } from './hud.js'

import { fourCode, exitGroup, groupAction, groupFrame } from './four.js'
import { shades } from './sample-room.js'
// Wardrobe changes stay on the preview mesh until the player accepts a look.
const toHex = (n) => '#' + n.toString(16).padStart(6, '0')
const x = 15.404,
  z = -20.23,
  distance = 3.946
const stops = [0, PI * 0.5, PI, PI * 1.5]
export const Fitting = {
  board() {
    this.population.preparePortrait()
    this.open('board')
    const f = (this.fit = {
      role: this.state.role,
      colors: { ...this.p.outfits },
      angle: 0.364,
      close: false,
      photo: false,
      zoom: 0,
      oldLens: this.photoLens,
    })
    f.environment = this.scene.environmentIntensity
    f.ambient = this.light.hemi.intensity
    this.scene.environmentIntensity *= 0.611
    this.light.hemi.intensity *= 0.63
    const el = $('overlay')
    el.hidden = false
    el.className = 'fitting'
    el.innerHTML = `<div class="fitPreview">
   <div class="fitTop">${kicker('role', '5 号楼　/　样衣间')}${btn('fitGroup', '四人出场', 'fitLaunch', 'film', 'G')}${tool('close', 'x', '取消试穿', 'Esc')}</div>
   <div data-touch id="turnModel" aria-label="左右拖动转身"></div>
   <div class="fitBar">${tool('fitTurn:-1', 'back', '向左转', '←')}<button id="fitScale" data-act="fitZoom">看细节</button>${tool('fitTurn:1', 'forward', '向右转', '→')}${btn('fitPhoto', '留张照', 'fitPicture', 'camera', 'F')}</div>
  </div>
  <aside class="fitPanel" aria-label="试穿工作服">
   <div class="fitTitle">${tool('fitRole:-1', 'back', '上一个岗位')}<div><small id="fitNo"></small><h2 id="fitName"></h2></div>${tool('fitRole:1', 'forward', '下一个岗位')}</div>
   <p id="fitTool"></p>
   <div class="fitSwatches">${shades.map(([name, k]) => `<button data-act="outfit:${k}" title="${name}" aria-label="${name}" style="--dye:${toHex(k || roles[f.role].coat)}"><i>${icon('check', 15)}</i><span>${name}</span></button>`).join('')}</div>
   <small class="fitCaption">拖动转身，按 V 看细节。只保存当前这套。</small>
   ${btn('wear', '穿这套', 'primary', 'check', 'E')}
  </aside>`
    const pad = $('turnModel')
    let grab
    pad.onpointerdown = (e) => {
      if (grab) return
      pad.setPointerCapture(e.pointerId)
      grab = { id: e.pointerId, x: e.clientX, angle: f.angle }
    }
    pad.onpointermove = (e) => {
      if (grab && e.pointerId === grab.id) {
        f.angle = grab.angle + ((e.clientX - grab.x) * PI) / clamp(pad.clientWidth * 0.47, 148, 451)
        this.redraw = true
      }
    }
    pad.onlostpointercapture = () => {
      grab = null
    }
    pad.onwheel = (e) => {
      e.preventDefault()
      this.fitZoom(e.deltaY < 0)
    }
    this.fitRefresh()
    this.cameraPose(0, true)
  },
  fitRefresh() {
    const f = this.fit,
      r = roles[f.role],
      col = f.colors[f.role] || 0
    $('fitNo').textContent = '0' + (f.role + 1) + ' / 06   ·   ' + r.en
    $('fitName').textContent = r.name
    $('fitTool').textContent = '随身装备 · ' + r.tool
    $('fitScale').textContent = f.close ? '看全身' : '看细节'
    const buttons = document.querySelectorAll('.fitSwatches button')
    buttons[0].style.setProperty('--dye', toHex(r.coat))
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(shades[i][1] === col)))
    this.colorPlayer(f.role, col)
    this.redraw = true
  },
  fitZoom(on = !this.fit.close) {
    const f = this.fit
    if (f.close === on) return
    f.close = on
    this.fitRefresh()
  },
  fitFrame(dt) {
    const f = this.fit
    if (!f) return
    if (f.take) return groupFrame(this)
    const r = roles[f.role]
    if (f.size !== innerWidth + '/' + innerHeight) {
      f.size = innerWidth + '/' + innerHeight
      f.view = $('turnModel').getBoundingClientRect()
    }
    const rect = f.view
    const w = innerWidth,
      h = innerHeight
    f.zoom =
      this.p.settings.reduce || f.photo
        ? +f.close
        : T.MathUtils.lerp(f.zoom, +f.close, 1 - Math.exp(-12 * dt))
    const q = f.zoom
    // A centered capture never inherits the asymmetric preview crop.
    const ratio = f.photo
      ? 1
      : Math.max(h / rect.height, ((1.039 - 0.108 * q) * h) / ((2.18 - 1.096 * q) * rect.width))
    const tall = r.height
    const center = T.MathUtils.lerp(tall * 0.51, tall - 0.377, q)
    const span = (tall + 0.381) * (1 - 0.476 * q) * ratio
    this.focus = {
      x,
      y: FLOOR + center,
      z: z + distance,
      yaw: 0,
      pitch: 0,
      fov: T.MathUtils.radToDeg(2 * Math.atan(span / (2 * distance))),
      allowPlayer: true,
    }
    f.mm = (20.25 * distance) / span
    if (!f.photo) f.shift = [w, h, (w - rect.width) / 2 - rect.x, (h - rect.height) / 2 - rect.y, w, h]
  },
  fitAvatar(o) {
    const f = this.fit
    o.group.position.set(x, FLOOR + 0.014, z)
    o.group.rotation.set(0, f.angle, 0, 'YXZ')
    o.pose(this.t, 0, 0, 0, 0, {
      ground: this.world.footing,
      clearance: 0.014,
      portrait: { yaw: -0.278 * Math.sin(f.angle * 2), tilt: -0.022 },
    })
    o.b.spine.rotation.y -= 0.061
    o.b.arm1.rotation.x += 0.084
    o.b.elbow1.rotation.x -= 0.179
    o.b['arm-1'].rotation.z -= 0.045
    o.b['elbow-1'].rotation.x -= 0.072
  },
  fitPicture() {
    const f = this.fit
    let result
    try {
      f.photo = true
      this.cameraPose(0, true)
      this.photoLens = f.mm
      this.draw(0)
      result = this.gallery.take({ fitting: f.role, entrance: f.take && fourCode(f) })
    } finally {
      f.photo = false
      this.photoLens = f.oldLens
      this.cameraPose(0, true)
      this.redraw = true
    }
    if (!result) return
    this.hud.flash()
    const b = document.querySelector(f.take ? '.groupSave' : '.fitPicture')
    b.classList.add('fitSaved')
    b.innerHTML = icon('check', 17) + '已存入'
    clearTimeout(f.timeout)
    f.timeout = setTimeout(() => {
      if (!b.isConnected) return
      b.classList.remove('fitSaved')
      b.innerHTML = icon('camera', 19) + '留张照<kbd>F</kbd>'
    }, 1640)
  },
  leaveFit() {
    if (!this.fit) return
    exitGroup(this)
    for (let i = 0; i < roles.length; i++)
      if ((this.fit.colors[i] || 0) !== (this.p.outfits[i] || 0)) this.colorPlayer(i, this.p.outfits[i])
    clearTimeout(this.fit.timeout)
    this.scene.environmentIntensity = this.fit.environment
    this.light.hemi.intensity = this.fit.ambient
    this.photoLens = this.fit.oldLens
    if (this.camera.view?.enabled) this.camera.clearViewOffset()
    this.fit = null
  },
  wardrobeAction(key, n) {
    if (key === 'board') {
      this.board()
      return true
    }
    if (this.mode !== 'board' || !this.fit) return false
    const f = this.fit
    if (groupAction(this, key, n)) return true
    if (key === 'fitRole' || key === 'role') {
      this.colorPlayer(f.role, this.p.outfits[f.role])
      f.role = key === 'role' ? n : (f.role + n + roles.length) % roles.length
      f.angle = 0.364
      this.fitRefresh()
    } else if (key === 'outfit') {
      if (!shades.some((a) => a[1] === n)) return true
      f.colors[f.role] = n
      f.pullTo = this.t + 1.087
      this.fitRefresh()
    } else if (key === 'fitTurn') {
      const index = Math.round((f.angle * 2) / PI)
      f.angle = stops[(((index + n) % 4) + 4) % 4]
      this.redraw = true
    } else if (key === 'fitZoom') {
      this.fitZoom()
      return true
    } else if (key === 'fitPhoto') {
      this.fitPicture()
      return true
    } else if (key === 'wear') {
      const i = f.role,
        name = roles[i].name
      exitGroup(this)
      this.p.outfits[i] = f.colors[i] || 0
      if (this.flight && i !== 4) this.toggleDrone()
      this.switchRole(i)
      this.close()
      this.population.refreshBadges()
      if (!this.flight) {
        this.state.mode = 0
        this.angle = this.state.yaw
      }
      this.hud.sync()
      this.keep()
      this.hud.hint('穿好了 · ' + name + '，开始走动就会转身', 'role')
    } else return false
    return true
  },
  colorPlayer(i, col) {
    const mesh = this.population.player[i]?.mesh
    if (!mesh) return
    const rgb = mesh.geometry.attributes.color
    const raw = mesh.userData.original ?? (mesh.userData.original = rgb.array.slice())
    const c = new T.Color(roles[i].coat),
      target = new T.Color(col || roles[i].coat)
    rgb.array.set(raw)
    if (col) {
      for (let j = 0; j < rgb.count; j++) {
        const r = raw[j * 3] / c.r,
          g = raw[j * 3 + 1] / c.g,
          b = raw[j * 3 + 2] / c.b
        if (r > 0.42 && r < 1.41 && Math.abs(r - g) < 0.002 && Math.abs(r - b) < 0.002) {
          rgb.setXYZ(j, target.r * r, target.g * r, target.b * r)
        }
      }
    }
    rgb.needsUpdate = true
  },
}
