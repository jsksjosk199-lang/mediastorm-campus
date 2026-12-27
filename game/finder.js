import { downloadUrl } from './gallery.js'
import { icon } from './icons.js'
import { times } from './story.js'
import {
  deferPose,
  glass,
  heights,
  setup,
  recipe,
  tripodPose,
  gateBox,
  selectFocal,
  fovFor,
  heightText,
  ratioName,
  cycleGate,
} from './finder-spec.js'

const pressed = (node, yes) => node.setAttribute('aria-pressed', String(yes))
const tool = (act, glyph, title, text) =>
  '<button type="button" data-act="' +
  act +
  '" title="' +
  title +
  '" aria-label="' +
  title +
  '">' +
  icon(glyph, 17) +
  '<span>' +
  text +
  '</span></button>'
const setLabel = (b, title) => {
  b.title = title
  b.setAttribute('aria-label', title)
}
const tag = (slot, key) =>
  '<button type="button" data-act="finderSlot:' +
  slot +
  '"><b>' +
  slot.toUpperCase() +
  '</b><strong></strong><small>mm</small><kbd>' +
  key +
  '</kbd></button>'

export class Finder {
  constructor(walk, start = setup()) {
    const g = walk.g
    this.walk = walk
    this.g = g
    this.before = g.state.mode
    this.spec = { ...start }
    if (!this.reachable(this.spec.height)) delete this.spec.height
    this.shadowGrid = false
    this.prevYaw = g.state.yaw
    this.prevPitch = g.state.pitch
    this.route = deferPose(
      () => location.hash,
      () => {
        if (walk.finder === this) walk.reflectLink()
      },
    )
    this.finishTurn = () => {
      if (walk.finder !== this) return
      this.moved()
      this.route.flush()
    }
    g.input.clear()
    g.input.release()
    g.state.mode = 1
    g.speed = 0
    walk.finder = this
    document.body.classList.add('scouting')
    const el = document.createElement('section')
    el.className = 'finder'
    el.setAttribute('aria-label', '拍摄预演')
    el.innerHTML = `
    <div class="walkFinderTop">
      <button class="finderBack" type="button" data-act="finderBack" aria-label="退出取景，回到漫游" title="返回漫游 (Esc)">${icon('back', 18)}<span>漫游</span></button>
      <div class="finderRoom"><b></b><small>游戏内试镜头 · 场地按公开画面估测</small></div>
      <nav class="finderTools" aria-label="取景工具">
        <button type="button" data-act="finderFormat" title="转动画幅 (X)"></button>
        <button type="button" data-act="finderGrid" title="构图线" aria-label="显示或隐藏三分线">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M9 4v16m6-16v16M2 9.3h20M2 14.7h20"/></svg>
        </button>
        ${tool('finderPhoto', 'camera', '保存当前镜头的单张照片 (C)', '存单张')}
        <button type="button" data-act="finderCast"></button>
        <button type="button" data-act="finderDay"></button>
      </nav>
    </div>
    <div class="finderSlot">
      <div class="finderPicture"><div class="finderLines" hidden></div><i></i><i></i><i></i><i></i></div>
    </div>
    <div class="walkFinderFoot">
      <div class="finderReadout"><strong aria-live="polite"></strong><span>固定机位 · 拖动画面转向</span><small></small>
        <button type="button" data-act="finderHeight" aria-label="切换机高"></button>
      </div>
      <div class="finderRow">
        <nav class="finderAB" aria-label="两支镜头">${tag('a', 1)}${tag('b', 2)}</nav>
        <nav class="finderFocal" aria-label="更换当前镜头的焦段">${glass
          .map(
            (mm) =>
              '<button type="button" data-act="finderLens:' +
              mm +
              '" aria-label="' +
              mm +
              ' 毫米">' +
              mm +
              '</button>',
          )
          .join('')}<small>mm</small></nav>
        <nav class="finderSend" aria-label="交给同伴">
          ${tool('finderPair', 'download', '存一张 A 和 B 的对照图', '存对照')}
          ${tool('finderShare', 'link', '复制带两支镜头的机位链接', '复制机位')}
        </nav>
      </div>
    </div>`
    this.el = el
    walk.root.appendChild(el)
    this.slot = el.querySelector('.finderSlot')
    this.picture = el.querySelector('.finderPicture')
    this.onResize = new ResizeObserver(() => {
      if (walk.finder === this && !walk.root.hidden) this.fit()
    })
    this.onResize.observe(this.slot)
    window.addEventListener('pointerup', this.finishTurn)
    window.addEventListener('pointercancel', this.finishTurn)
    walk.refresh()
    this.fit()
  }
  get lens() {
    return this.spec[this.spec.active]
  }
  reachable(h = 160) {
    if (h === 160 || !this.g.space) return true
    const a = this.g.state
    return this.g.space.trace(tripodPose(a), tripodPose(a, h), false, 0.035) >= 0.9999
  }
  nextHeight() {
    const index = heights.indexOf(this.spec.height ?? 160)
    for (let i = 1; i <= heights.length; i++) {
      const h = heights[(index + i) % heights.length]
      if (this.reachable(h)) {
        if (h === 160) delete this.spec.height
        else this.spec.height = h
        return
      }
    }
  }
  camera() {
    return {
      ...tripodPose(this.g.state, this.spec.height),
      fov: fovFor(this.lens, this.spec.vertical, this.spec.cinema),
    }
  }
  // A real image gate, not a crop of a wider, device-dependent FOV.
  layout() {
    const r = this.slot.getBoundingClientRect()
    if (!r.width || !r.height) return this.box
    const q = gateBox(r.width, r.height, this.spec.vertical, this.spec.cinema)
    const x = Math.round(r.left + (r.width - q.width) / 2)
    const y = Math.round(r.top + (r.height - q.height) / 2)
    const style = this.g.el.style
    for (const [key, v] of Object.entries({ x, y, w: q.width, h: q.height })) {
      const name = '--gate-' + key
      if (style.getPropertyValue(name) !== v + 'px') style.setProperty(name, v + 'px')
      this.picture.style.setProperty(name, v + 'px')
    }
    this.box = q
    return q
  }
  fit() {
    if (!this.el.isConnected) return
    const before = this.box
    const next = this.layout()
    if (next && (before?.width !== next.width || before?.height !== next.height)) this.g.resize()
    this.g.cameraPose(0, true)
    this.g.redraw = true
  }
  by(key) {
    return this.el.querySelector('[data-act="' + key + '"]')
  }
  update() {
    const { spec: s, g, walk } = this
    const ratio = ratioName(s)
    const day = times[g.state.day]
    const time = this.by('finderDay')
    time.innerHTML = icon(day[0], 18) + '<span>' + day[2] + '</span>'
    setLabel(time, day[1] + ' · 切换天色 (N)')
    const cast = this.by('finderCast')
    cast.innerHTML = icon('role', 17) + '<span>' + (walk.cast ? '人物开' : '人物关') + '</span>'
    pressed(cast, walk.cast)
    setLabel(cast, walk.cast ? '隐藏人物 (K)' : '显示人物 (K)')
    const format = this.by('finderFormat')
    format.textContent = ratio
    setLabel(format, '当前画幅 ' + ratio + ' · 切换到 ' + ratioName(cycleGate(s)) + ' (X)')
    const height = this.by('finderHeight')
    height.textContent = '↕ 机高 ' + heightText(s)
    setLabel(height, '机高 ' + heightText(s) + ' · 切换低机位、人眼或高机位 (R)')
    this.el.querySelector('.finderReadout small').textContent = s.cinema
      ? '36 × 18 mm'
      : s.vertical
        ? '20.25 × 36 mm'
        : '36 × 20.25 mm'
    pressed(this.by('finderGrid'), this.shadowGrid)
    this.el.querySelector('.finderLines').hidden = !this.shadowGrid
    this.el.querySelector('.finderRoom b').textContent = walk.place.textContent
    this.el.querySelector('.finderReadout strong').textContent =
      s.active.toUpperCase() + '  /  ' + this.lens + ' mm  ·  ' + ratio
    for (const slot of ['a', 'b']) {
      const button = this.by('finderSlot:' + slot)
      button.querySelector('strong').textContent = s[slot]
      setLabel(button, '镜头 ' + slot.toUpperCase() + ' · ' + s[slot] + ' 毫米')
      pressed(button, slot === s.active)
    }
    for (const mm of glass) {
      const btn = this.by('finderLens:' + mm)
      pressed(btn, mm === this.lens)
      const other = s[s.active === 'a' ? 'b' : 'a'] === mm
      btn.classList.toggle('listed', other)
      btn.title = other ? '切到另一支镜头' : '把 ' + s.active.toUpperCase() + ' 换成 ' + mm + ' mm'
    }
  }
  copied() {
    // Use the button itself so a transient confirmation can never obscure any lens.
    const node = this.by('finderShare')
    const caption = node.querySelector('span')
    clearTimeout(this.copiedTimer)
    caption.setAttribute('aria-live', 'polite')
    caption.textContent = '已复制'
    node.setAttribute('aria-label', '已复制两支镜头的机位')
    node.classList.add('hasLink')
    this.copiedTimer = setTimeout(() => {
      caption.textContent = '复制机位'
      node.classList.remove('hasLink')
      node.setAttribute('aria-label', node.title)
    }, 2100)
  }
  moved() {
    const { yaw, pitch } = this.g.state
    if (this.prevYaw === yaw && this.prevPitch === pitch) return
    this.prevYaw = yaw
    this.prevPitch = pitch
    this.route.moved()
  }
  command(key, arg) {
    if (['close', 'lens', 'walkLens', 'finderBack'].includes(key)) return this.release(true)
    if (key === 'finderShare') return this.walk.share()
    if (key === 'finderPair') return this.export(true)
    if (key === 'photo' || key === 'screenShot' || key === 'finderPhoto') return this.export(false)
    const s = this.spec
    if (key === 'finderSlot' && ['a', 'b'].includes(arg)) s.active = arg
    else if (key === 'role' && ['0', '1'].includes(arg)) s.active = arg === '0' ? 'a' : 'b'
    else if (key === 'view') s.active = s.active === 'a' ? 'b' : 'a'
    else if (key === 'finderLens') this.spec = selectFocal(s, Number(arg))
    else if (key === 'finderFormat' || key === 'leaveDrone') this.spec = cycleGate(s)
    else if (key === 'finderHeight' || key === 'roles') this.nextHeight()
    else if (key === 'finderGrid') this.shadowGrid = !this.shadowGrid
    else if (key === 'finderCast' || key === 'people') this.walk.cast = !this.walk.cast
    else if (key === 'finderDay' || key === 'day') this.g.changeDay((this.g.state.day + 1) % 3)
    else return
    this.walk.copySerial++
    this.walk.refresh()
    this.fit()
  }
  release(refresh = false) {
    const { g, walk } = this
    window.removeEventListener('pointerup', this.finishTurn)
    window.removeEventListener('pointercancel', this.finishTurn)
    this.route.cancel()
    clearTimeout(this.copiedTimer)
    this.onResize?.disconnect()
    this.el.remove()
    walk.finder = null
    if (!g.linearDisplay && g.quality < 2 && g.fxPass) g.fxPass.release()
    g.state.mode = this.before
    g.input.clear()
    document.body.classList.remove('scouting')
    for (const k of ['x', 'y', 'w', 'h']) g.el.style.removeProperty('--gate-' + k)
    g.resize()
    if (refresh) {
      walk.refresh()
      walk.by('walkLens').focus({ preventScroll: true })
    }
  }
  suffix() {
    return recipe(this.spec)
  }
  export(pair) {
    const { g, spec: s, walk } = this
    if (this.saving) return
    this.saving = true
    const selected = s.active
    try {
      g.cameraPose(0, true)
      g.draw(0)
      const focus = this.lens
      // Recompute lens-specific visibility for both images without advancing time.
      const snap = (mm) => {
        s.active = mm === s.a ? 'a' : 'b'
        g.cameraPose(0, true)
        g.draw(0)
        return g.gallery.frame(mm, 0, s.vertical, s.cinema)
      }
      const title = '开机日-' + walk.place.textContent.replace(/[ /]/g, '') + '-'
      if (pair) {
        const out = lensSheet(s, walk.place.textContent, snap, times[g.state.day][2], walk.cast)
        downloadUrl(out.toDataURL('image/jpeg', 0.963), title + s.a + 'mm-' + s.b + 'mm.jpg')
      } else downloadUrl(snap(focus).toDataURL('image/jpeg', 0.963), title + focus + 'mm.jpg')
      g.hud.flash()
    } catch {
      g.hud.hint('这次未能导出，请关闭其他大图后再试', 'camera')
    } finally {
      s.active = selected
      this.saving = false
      g.cameraPose(0, true)
      g.redraw = true
    }
  }
}

// Render both lenses at one simulation time. The comparison has no menus
// and carries no scene URL, external biography or account identifier.
function lensSheet(spec, room, snap, day, cast) {
  const portrait = spec.vertical
  const out = document.createElement('canvas')
  const w = portrait ? 720 : 1280,
    h = portrait ? 1280 : spec.cinema ? 640 : 720
  const gutter = 36,
    top = 126
  out.width = (portrait ? w * 2 + 20 : w) + 2 * gutter
  out.height = (portrait ? h : h * 2 + 94) + top + 128
  const c = out.getContext('2d', { alpha: false })
  c.fillStyle = '#0d151a'
  c.fillRect(0, 0, out.width, out.height)
  const write = (value, x, y, size, col, weight = 600, align = 'left') => {
    c.fillStyle = col
    c.textAlign = align
    c.font = weight + ' ' + size + 'px "Microsoft YaHei",sans-serif'
    c.fillText(value, x, y)
  }
  write('开机日   /   取景预演', gutter, 47, 22, '#90a6af')
  write(room, gutter, 96, 34, '#f1f6f4', 700)
  write(
    [day, cast ? '有人' : '空镜', ratioName(spec), '机高 ' + heightText(spec)].join('　·　'),
    out.width - gutter,
    95,
    24,
    '#becbd0',
    520,
    'right',
  )
  for (const [i, slot] of ['a', 'b'].entries()) {
    const x = gutter + (portrait ? i * (w + 20) : 0)
    const y = top + (portrait ? 0 : i * (h + 94))
    const view = snap(spec[slot])
    c.drawImage(view, x, y, w, h)
    view.width = 1
    view.height = 1
    write(
      slot.toUpperCase() + '    ' + spec[slot] + ' mm',
      x,
      y + h + 46,
      29,
      i ? '#a5f3cb' : '#ffda80',
      710,
    )
  }
  write(
    '影视飓风非官方同人场景　·　基于公开视频估测，仅作构图参考',
    gutter,
    out.height - 27,
    21,
    '#9aabb1',
    500,
  )
  return out
}
