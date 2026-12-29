import { assignmentTitle } from './assignments.js'
import { V, PI, clamp } from './kit.js'
import { briefs, spots } from './data.js'
import { projectGoal, captures, unique, ratioNames, times } from './story.js'
import { icon } from './icons.js'
import { $, btn, tool, kicker } from './hud.js'
import { LENSES, filters, gradeName, downloadUrl, sceneTime, Screening, renderClip } from './gallery.js'

import { Bench } from './camera-kit.js'
import { readGroup } from './four.js'
const lensInfo = [
  ['超广角', '退无可退时，让两栋楼和水院一同入画。'],
  ['超广角', '站在主楼门口，留出连廊和水面的倒影。'],
  ['广角', '从展厅里拍完整的木楼梯，保留两侧空间。'],
  ['广角', '适合边走边拍，交代同事所在的工作环境。'],
  ['人文', '保留工位和人物之间的关系，少拍几块天花板。'],
  ['标准', '靠近一些，拍清镜头柜里的铭牌和刻度。'],
  ['中长焦', '退到走廊对面，记录灯光师的动作。'],
  ['中长焦', '从连桥上拍对面的同事，避开近处的杂物。'],
  ['长焦', '从水院另一头，把远处的门框收进画面。'],
  ['长焦', '截取玻璃山墙或木阶灯带的一小段。'],
]
const inspectionStops = [1.4, 2.8, 5.6, 11, 0]
const filmGrade = (i) => `filter:${filters[i] || 'none'}`
export const Studio = {
  screenshot() {
    this.cameraPose(0, true)
    this.draw(0)
    const shot = this.el.toDataURL('image/jpeg', 0.95)
    downloadUrl(shot, '开机日-实机画面-' + Date.now() + '.jpg')
    this.hud.flash()
  },
  lensPage() {
    const focal = this.mode === 'photo' ? Math.round(this.photoLens) : this.p.lens
    const inherited = this.mode === 'photo' ? this.iris?.f || 0 : 0
    this.open('lens')
    const el = $('overlay')
    el.hidden = false
    el.className = 'optics'
    el.innerHTML = `<section class="rigWrap" role="dialog" aria-label="镜头工作台" aria-modal="true">
   <header class="rigTitle"><div>${icon('camera', 22)}<h1>镜头工作台</h1><em>器材区　/　摄影组</em></div>${tool('close', 'x', '关闭工作台')}</header>
   <div class="rigStage">
    <div class="rigStops" id="rigStops" role="group" aria-label="光圈" hidden>
     ${inspectionStops.map((n) => `<button data-act="rigF:${n}" data-aperture="${n}" aria-pressed="false">${n ? 'ƒ/' + n : '景深关'}</button>`).join('')}
    </div>
    <div class="rigField" id="rigField" data-touch role="img" aria-label="可以旋转和缩放的三维电影摄影机"></div>
    <div class="rigViews">
     <div class="rigSet">${['正面', '光圈', '侧面', '监看', '复位'].map((name, i) => `<button data-act="rigView:${['front', 'macro', 'side', 'rear', 'home'][i]}">${name}</button>`).join('')}</div>
     <button id="detacher" aria-pressed="false" data-act="rigView:detach">拆下镜头</button>
    </div>
    <div class="rigHelp"><span>拖动旋转</span><b>·</b><span>滚轮或双指缩放</span></div>
   </div>
   <aside class="opticsPanel">
    <div class="opticScale"><div><strong id="mm">28</strong><span>mm</span><h2 id="opticKind">广角</h2></div><div class="fovNumber"><span>水平视角</span><b id="opticAngle"></b></div></div>
    <figure class="opticsPreview"><canvas id="glassPreview" width="704" height="396" aria-label="当前位置取景效果"></canvas><span id="probePreview">同机位预览</span></figure>
    <div class="primes"><div class="primeGrid">${LENSES.map((n) => `<button aria-label="试装 ${n} 毫米镜头" data-act="tryLens:${n}" data-mm="${n}">${n}</button>`).join('')}</div>
     <p id="opticUse"></p>
    </div>
    <button id="useLens" class="primary" data-act="lensEquip">${icon('camera', 18)}<span>装上镜头</span><kbd>F</kbd></button>
   </aside>
  </section>`
    if (!this.bench) this.bench = new Bench(this)
    this.bench.reset()
    this.bench.aperture = inherited
    this.bench.mount($('rigField'))
    const closest = LENSES.reduce((a, b) => (Math.abs(a - focal) <= Math.abs(b - focal) ? a : b))
    this.tryLens(closest, true)
  },
  tryLens(n, first = false) {
    if (this.mode !== 'lens' || !LENSES.includes(n)) return
    this.probeMM = n
    const [style, tip] = lensInfo[LENSES.indexOf(n)]
    $('mm').textContent = n
    $('opticAngle').textContent = ((360 * Math.atan(18 / n)) / PI).toFixed(1) + '°'
    $('opticUse').textContent = tip
    $('opticKind').textContent = style
    document.querySelectorAll('.primeGrid button').forEach((b) => {
      b.setAttribute('aria-pressed', String(+b.dataset.mm === n))
    })
    $('useLens').querySelector('span').textContent = '装上 ' + n + ' mm，开始取景'
    this.bench.choose(n, !first)
    this.benchStop(this.bench.aperture)
    $('detacher').setAttribute('aria-pressed', 'false')
    $('detacher').textContent = '拆下镜头'
  },
  benchStop(n) {
    if (this.mode !== 'lens' || !inspectionStops.includes(n)) return
    const b = this.bench
    b.aperture = n
    document
      .querySelectorAll('#rigStops button')
      .forEach((el) => el.setAttribute('aria-pressed', String(+el.dataset.aperture === n)))
    $('probePreview').textContent = n ? 'ƒ/' + n + '  ·  同机位' : '同机位预览'
    b.preview(this.probeMM, $('glassPreview'))
    if (!n && this.depthPass) this.closeOptics()
  },
  benchView(arg) {
    if (this.mode !== 'lens') return
    this.bench.view(arg)
    const on = arg === 'macro'
    $('rigStops').hidden = !on
    document.querySelector('[data-act="rigView:macro"]').setAttribute('aria-pressed', String(on))
    if (on && !this.bench.aperture) this.benchStop(2.8)
    if (arg === 'detach') {
      const off = this.bench.removed
      $('detacher').setAttribute('aria-pressed', String(off))
      $('detacher').textContent = off ? '装回镜头' : '拆下镜头'
    }
  },
  showIris() {
    const a = this.iris,
      bar = $('irisPanel')
    if (!a || !bar) return
    const open = a.f > 0
    const btn = bar.querySelector('[data-act=aperture]'),
      lock = bar.querySelector('[data-act=af]')
    btn.setAttribute('aria-pressed', String(open))
    btn.querySelector('b').textContent = open ? 'ƒ/' + a.f : '光圈'
    lock.hidden = !open
    if (open) {
      lock.setAttribute('aria-pressed', String(!!a.focus))
      lock.querySelector('b').textContent = a.focus
        ? '锁定 ' + (a.focus > 290 ? '∞' : a.focus.toFixed(a.focus > 10 ? 1 : 2) + ' m')
        : '自动对焦'
    }
    const reticle = $('focusMark')
    reticle.hidden = !(open && a.marker && a.focus)
    if (!reticle.hidden) {
      reticle.style.left = a.marker.x * 100 + '%'
      reticle.style.top = a.marker.y * 100 + '%'
    }
  },
  cycleIris() {
    if (this.mode !== 'photo') return
    const stops = [0, 1.4, 2.8, 5.6, 11]
    const a = this.iris
    a.f = stops[(stops.indexOf(a.f) + 1) % stops.length]
    if (!a.f) {
      a.focus = 0
      a.pending = null
      this.closeOptics()
    }
    if (a.f === 1.4) this.hud.hint('点画面锁焦 · 按快门拍照，试试 50 或 85 mm', 'focus', 3107)
    this.showIris()
    this.redraw = true
  },
  focusHere(x = innerWidth * 0.5, y = innerHeight * 0.5, unlock = false) {
    if (this.mode !== 'photo' || !this.iris.f) return
    const a = this.iris,
      r = document.querySelector('.sensor').getBoundingClientRect()
    const u = (x - r.x) / r.width,
      v = (y - r.y) / r.height
    if (u < 0 || u > 1 || v < 0 || v > 1) return
    if (unlock && a.focus) {
      a.focus = 0
      a.pending = null
      a.marker = null
    } else {
      a.pending = { x: x / innerWidth, y: y / innerHeight }
      a.marker = { x: u, y: v }
    }
    this.showIris()
    this.redraw = true
  },
  closeOptics() {
    this.depthPass?.dispose()
    this.depthPass = null
  },
  photo(lens, aperture = 0) {
    this.open('photo')
    const p = this.p
    this.photoLens = lens || p.lens || 28
    this.photoStatus = ''
    this.iris = { f: aperture, focus: 0 }
    const el = $('cameraUI')
    el.hidden = false
    el.innerHTML = `<div class="viewfinder"><div class="sensor"><div class="gridlines"></div><div class="frameMarks"></div><div class="focusSpot" id="aim"></div><div id="focusMark" hidden></div>
     <div class="filmTop"><div><i class="led"></i><b>${this.flight ? 'AIR' : 'CAM'} 01</b><em>16 : 9</em></div><span>${times[this.state.day][1]}</span></div>
     <span class="meter" id="exposure">−2　 −1　 ●　 +1　 +2</span>
    </div></div>
    <div class="finderTop">${tool('close', 'x', '退出取景', 'Esc')}<div id="shootInfo"></div>${tool('album', 'album', '打开相册', 'P')}</div>
    <div id="irisPanel"><button class="tiny" data-act="aperture" aria-label="切换光圈" aria-pressed="false" title="光圈循环"><b>光圈</b><kbd>V</kbd></button><button class="tiny" data-act="af" title="切换自动对焦和锁定焦点" hidden><b>自动对焦</b><kbd>Q</kbd></button></div>
    <div class="focusBar">${btn('zoom:-1', '−', 'outline')}<b id="lensText"></b>${btn('zoom:1', '+', 'outline')}</div>
    <div class="shutterBox"><button id="shutter" data-act="shutter" aria-label="拍照"><i></i></button><small>按空格拍摄</small></div>
    <div class="finderFoot">${btn('grid', '构图线', 'tiny', 'focus')}${btn('lens', '换镜头', 'tiny', 'camera')}</div>
    <div id="previewSnap" hidden></div>`
    this.cameraPose(0, true)
    this.showIris()
    this.photoFrame()
  },
  photoFrame() {
    if (this.bossCam) return this.meterOffice()
    const G = this,
      p = this.p,
      cam = this.camera
    const cap = captures(p, G.subject, cam, G)[0],
      g = projectGoal(p)
    const ok = cap?.ok
    const focus = $('aim')
    if (!focus) return
    focus.className = 'focusSpot' + (ok ? ' on' : '')
    const info = $('shootInfo')
    const why = cap
      ? cap.label + ' · ' + cap.why
      : this.flight
        ? '航拍取景'
        : g.shot != null
          ? '通告 · ' + briefs[p.brief].labels[g.shot]
          : '自由拍摄'
    if (
      !this.studyMeter(info) &&
      !(this.scoutAngle && !ok && this.scoutMeter(info)) &&
      why !== this.photoStatus
    ) {
      info.classList.remove('scoutMeter')
      this.photoStatus = why
      info.innerHTML = icon(ok ? 'check' : 'focus', 16) + why
      info.classList.toggle('ready', !!ok)
    }
    const v = Math.round(this.photoLens) + ' mm'
    if ($('lensText').textContent !== v) $('lensText').textContent = v
  },
  shutter() {
    if (this.mode !== 'photo') return
    const result = this.gallery.take()
    if (!result) return
    const { photo, cap } = result,
      p = this.p
    this.hud.flash()
    this.hud.sync()
    const preview = $('previewSnap')
    preview.hidden = false
    preview.innerHTML = `<img src="${photo.thumb}" alt="刚拍下的照片"><strong>${cap ? cap.label + ' · 已入选' : '已存入相册'}</strong>`
    clearTimeout(this.previewTimeout)
    this.previewTimeout = setTimeout(() => (preview.hidden = true), 2447)
    if (this.study) return this.studyButtons(photo)
    if (cap) {
      const g = projectGoal(p)
      this.hud.hint(g.step === 5 ? '三镜已齐，去五号楼剪辑' : '下一步 · ' + g.title, g.icon)
      const bar = document.querySelector('.finderFoot')
      if (bar)
        bar.innerHTML =
          btn('close', '继续走动', 'tiny', 'walk') +
          btn('advance:warp', '去下一站', 'tiny accent', 'forward')
    } else this.afterScout(photo)
    // The route occupies the footer once a still has been stamped. Keep
    // the lens change reachable on touch screens for a second exposure.
    if (this.tableMatch?.entrance && !document.querySelector('#cameraUI [data-act="lens"]')) {
      const mm = $('lensText')
      const swap = document.createElement('button')
      swap.className = 'swapFocal'
      swap.dataset.act = 'lens'
      swap.title = '换镜头'
      swap.setAttribute('aria-label', '换镜头')
      mm.replaceWith(swap)
      swap.append(mm)
    }
  },
  zoom(increase) {
    if (this.mode !== 'photo') return
    const lens = this.photoLens
    this.photoLens = increase
      ? (LENSES.find((v) => v > lens + 0.5) ?? 135)
      : ([...LENSES].reverse().find((v) => v < lens - 0.5) ?? 14)
    this.p.lens = this.photoLens
    this.cameraPose(0)
  },
  album(tab = 'stills') {
    this.open('album')
    const p = this.p,
      gal = this.gallery
    const tabs = `<nav class="tabs">${btn('stills', '底片 ' + p.album.length, tab === 'stills' ? 'active' : '', 'album')}${btn('movies', '短片 ' + p.films.length, tab === 'movies' ? 'active' : '', 'film')}${btn('scout', '勘景本', '', 'notebook')}</nav>`
    const empty = tab === 'stills' ? !p.album.length : !p.films.length
    let grid = empty
      ? `<div class="empty">${icon(tab === 'stills' ? 'camera' : 'film', 48)}<h2>${tab === 'stills' ? '在园区留下第一张照片' : '剪出你的第一支短片'}</h2><p>${tab === 'stills' ? '按 F 打开取景器，用空格或快门按钮拍照。' : '选三张相册里的照片，排好顺序，决定色调。'}</p>${tab === 'stills' ? btn('photo', '开始取景', 'primary', 'camera') : btn('edit', '打开剪辑台', 'primary', 'film')}</div>`
      : ''
    if (!empty)
      grid = `<div class="galleryGrid">${tab === 'stills' ? p.album.map((f) => `<button data-act="still:${f.id}" class="thumbnail"><div><img loading="lazy" src="${f.thumb}" alt=""></div><p>${gal.title(f)}<span>${Math.round(f.lens)} mm</span></p></button>`).join('') : p.films.map((f) => `<button data-act="preview:${f.id}" class="thumbnail"><div><img style="${filmGrade(f.grade)}" src="${gal.find(f.ids[0])?.thumb}" alt="">${icon('play', 28)}</div><p>${gal.filmName(f)}<span>00:09</span></p></button>`).join('')}</div>`
    this.hud.modal(
      '场记相册',
      '仅保存在本机  /  ' + p.album.length + ' · 48',
      tabs + grid,
      'widePanel',
      'album',
      btn('saves', '存档', 'plain', 'download') +
        btn('photo', '继续拍', 'outline', 'camera') +
        btn('edit', '剪一支片', 'primary', 'film'),
    )
  },
  async still(id) {
    const shot = this.gallery.find(id)
    if (!shot) return this.album()
    this.open('still')
    const nonce = this.nonce
    const p = this.p,
      used = (!p.released && p.shots.includes(id)) || p.films.some((f) => f.ids.includes(id))
    this.hud.modal(
      this.gallery.title(shot),
      '相册  /  ' +
        times[shot.day][2] +
        ' · ' +
        Math.round(shot.lens) +
        ' mm' +
        (shot.iris ? ' · ƒ/' + shot.iris : ''),
      `<img id="stillPreview" alt="选择的照片" src="${shot.thumb}">`,
      shot.entrance ? 'widePanel stillView takePlate' : 'widePanel stillView',
      'camera',
      btn('stills', '相册', 'plain', 'back') +
        (used ? '<small>正在用于拍摄项目</small>' : btn('eraseAsk:' + id, '删除', 'danger')) +
        '<span class="spacer"></span>' +
        (shot.entrance ? btn('reopenFour:' + id, '回到这帧', 'outline', 'camera') : '') +
        btn('framePrint:' + id, '挂相框', 'outline', 'album') +
        btn('addEdit:' + id, '加入剪辑', 'outline', 'film') +
        btn('saveStill:' + id, '下载原图', 'primary', 'download'),
    )
    const src = await this.gallery.imageUrl(id)
    if (this.nonce === nonce && src) $('stillPreview').src = src
  },
  editPage(ids = null, grade = 0) {
    if (!ids) {
      const saved = this.p.films.find((f) => f.id === this.p.cut)
      ids = saved
        ? [...saved.ids]
        : this.p.shots.every(Boolean)
          ? [...this.p.shots]
          : this.p.album.slice(0, 3).map((r) => r.id)
      grade = saved?.grade ?? 0
    }
    this.open('edit')
    this.order = ids.slice(0, 3)
    this.grade = grade
    this.editCursor = Math.min(this.order.length, 2)
    this.renderEdit()
  },
  renderEdit() {
    const p = this.p,
      gal = this.gallery,
      ids = this.order
    const projected = !p.released && p.brief >= 0 && p.shots.every((id) => id && ids.includes(id))
    const filmTitle = projected ? briefs[p.brief].name : assignmentTitle(ids, p.album) || '自由剪辑'
    const html = `<div class="editTop"><span>${filmTitle}　·　9 秒</span>${btn('fromShots', '装入通告镜头', 'plain', 'clap')}</div>
   <div class="clips">${[0, 1, 2]
     .map((i) => {
       const item = gal.find(ids[i])
       return `<article class="clip ${i === this.editCursor ? 'selected' : ''}">
    <button data-act="slot:${i}">${item ? '<img style="' + filmGrade(this.grade) + '" src="' + item.thumb + '" alt="">' : icon('plus', 32)}<i>0${i + 1}</i></button>
    <div>${i ? btn('left:' + i, '', 'miniAction', 'back') : '<span></span>'}<b>${item ? gal.title(item) : '选择底片'}</b>${i !== 2 ? btn('right:' + i, '', 'miniAction', 'forward') : '<span></span>'}</div></article>`
     })
     .join('')}</div>
   <div class="gradeList">${ratioNames.map((name, i) => btn('grade:' + i, name, this.grade === i ? 'selected' : '', i === 4 && p.reels.length < 6 ? 'star' : '')).join('')}</div>
   <div class="binTitle">点一张底片，放到第 ${this.editCursor + 1} 镜 <small>两侧箭头可调顺序</small></div>
   <div class="filmBin">${p.album.length ? p.album.map((item) => `<button data-act="insert:${item.id}" class="${ids.includes(item.id) ? 'used' : ''}"><img src="${item.thumb}" alt="${gal.title(item)}">${ids.includes(item.id) ? '<i>0' + (ids.indexOf(item.id) + 1) + '</i>' : ''}</button>`).join('') : btn('photo', '先去拍照', 'outline', 'camera')}</div>`
    this.hud.modal(
      '剪辑台',
      '五号楼  /  后期制作',
      html,
      'widePanel editor',
      'film',
      btn('stills', '相册', 'plain', 'album') +
        '<span class="spacer"></span>' +
        btn('photo', '补拍', 'outline', 'camera') +
        btn('cut', '保存短片', 'primary', 'check'),
    )
  },
  commit() {
    const ids = this.order
    if (![0, 1, 2].every((i) => this.gallery.find(ids[i])))
      return this.hud.hint('每个位置都放一张照片，凑齐三镜再剪', 'film')
    const film = this.gallery.commit(ids, this.grade)
    this.hud.sync()
    const project = film.brief >= 0
    this.open('cut')
    this.hud.modal(
      '短片已保存',
      '剪辑台  /  ' + gradeName(film.grade),
      `<div class="filmStrip">${film.ids.map((id) => `<img style="${filmGrade(film.grade)}" src="${this.gallery.find(id).thumb}" alt="">`).join('')}</div><h2>《${this.gallery.filmName(film)}》</h2>
   <p class="note">${project ? '现在，把三个镜头送到三号楼的放映墙。' : '短片收在本机相册里，可以到三号楼观看或导出。'}</p>`,
      'mediumPanel',
      'film',
      btn('poster:' + film.id, '下载海报', 'outline', 'download') +
        btn('preview:' + film.id, '去三号楼放映', 'primary', 'play'),
    )
  },
  async playFilm(id, here = false) {
    const p = this.p
    const film = p.films.find((f) => f.id === (id || p.cut)) || p.films[0]
    if (!film) {
      this.open('noFilm')
      this.hud.modal(
        '放映墙还空着',
        '三号楼  /  下沉客厅',
        `<p>带三张照片去剪辑台排成短片，就能在这块大屏幕上播放。</p>`,
        'compact',
        'film',
        btn('project', '看通告') + btn('edit', '打开剪辑台', 'primary', 'film'),
      )
      return
    }
    this.open('film')
    const nonce = this.nonce
    this.flight = null
    this.warp({ ...spots[8], yaw: PI / 2, pitch: -0.095 })
    this.focus = this.lookBetween(V(-23.097, 1.792, 39.239), V(-28.23, 1.754, 39.242), 33.26)
    if (this.camera.aspect < 1.5)
      this.focus.fov = clamp((2 * Math.atan(0.452 / this.camera.aspect) * 180) / PI, 45, 136)
    const el = $('overlay')
    el.className = 'watchback'
    el.hidden = false
    el.innerHTML = `<div class="watchTop">${kicker('play', '三号楼  /  正在准备放映')}${tool('close', 'x', '结束放映')}</div>`
    try {
      const frames = await this.gallery.frames(film)
      if (nonce !== this.nonce) return
      this.screening = new Screening(film, frames, this)
      this.filmUI()
    } catch {
      if (this.nonce === nonce) {
        this.close()
        this.hud.hint('未能读取这支片子的照片', 'album')
      }
    }
  },
  filmUI() {
    const s = this.screening,
      film = s.film,
      el = $('overlay')
    const completed = s.time >= s.duration
    const title = this.gallery.filmName(film)
    el.innerHTML = `<div class="watchTop">${kicker('play', '三号楼  /  《' + title + '》')}<span class="spacer"></span>${btn('filmEraseAsk:' + film.id, '移除短片', 'tiny')}${tool('close', 'x', '结束放映')}</div>
   <div class="watchBar"><div><i id="filmProgress"></i></div>
   <section>${btn('pauseFilm', completed ? '重播' : s.active ? '暂停' : '继续', 'plain', s.active ? 'clock' : 'play')}<span id="timecode"></span><span class="spacer"></span>${btn('poster:' + film.id, '海报', 'plain', 'download')}${btn('exportFilm', '导出短片', 'outline', 'film')}${btn('close', '回到客厅', 'primary')}</section></div>`
  },
  filmFrame(dt) {
    const s = this.screening
    if (!s) return
    if (s.update(dt)) {
      this.p.plays++
      if (this.p.cut === s.film.id && !this.p.released) {
        this.p.released = true
        unique(this.p.done, s.film.brief)
        this.hud.hint('放映完成 · 《' + this.gallery.filmName(s.film) + '》收工！', 'clap', 4000)
        this.hud.sync()
      }
      this.keep()
      this.filmUI()
    }
    $('filmProgress').style.transform = 'scaleX(' + s.time / s.duration + ')'
    $('timecode').textContent = sceneTime(s.time) + ' / 00:09'
  },
  async studioAction(key, n, arg) {
    switch (key) {
      case 'lens':
        this.lensPage()
        break
      case 'tryLens':
        this.tryLens(n)
        break
      case 'rigF':
        this.benchStop(+arg)
        break
      case 'ringTurn':
        if (this.mode === 'lens') {
          if (!this.bench.ideal.macro) this.benchView('macro')
          else
            this.benchStop(
              inspectionStops[
                (inspectionStops.indexOf(this.bench.aperture) + n + inspectionStops.length) %
                  inspectionStops.length
              ],
            )
        }
        break
      case 'rigView':
        this.benchView(arg)
        break
      case 'cycleLens':
        this.tryLens(LENSES[(LENSES.indexOf(this.probeMM) + n + LENSES.length) % LENSES.length])
        break
      case 'lensEquip':
        if (this.mode === 'lens' && this.probeMM) return this.action('lensPick:' + this.probeMM)
        break
      case 'lensPick':
        this.sound?.play('lock', 0.427)
        this.p.lens = n
        this.photo(n, this.mode === 'lens' ? this.bench.aperture : 0)
        this.hud.hint('已装上 ' + n + ' mm 镜头', 'camera')
        break
      case 'photo':
        this.photo()
        break
      case 'aperture':
        this.cycleIris()
        break
      case 'af':
        this.focusHere(undefined, undefined, true)
        break
      case 'grid':
        $('cameraUI').classList.toggle('noGrid')
        break
      case 'zoom':
        this.zoom(n > 0)
        break
      case 'magnify':
        this.photoLens = clamp(this.photoLens * Number(arg), 14, 135)
        this.p.lens = Math.round(this.photoLens)
        this.cameraPose(0)
        break
      case 'shutter':
        this.shutter()
        break
      case 'album':
      case 'stills':
        this.album()
        break
      case 'movies':
        this.album('movies')
        break
      case 'still':
        await this.still(n)
        break
      case 'reopenFour': {
        const shot = this.gallery.find(n)
        if (this.mode === 'still' && shot?.entrance) readGroup(this, shot.entrance)
        break
      }
      case 'eraseAsk':
        this.open('erase')
        this.hud.modal(
          '删除这张照片？',
          '本机相册',
          '<p>删除后无法恢复。</p>',
          'compact',
          'album',
          btn('still:' + n, '返回') + btn('erase:' + n, '确认删除', 'danger fill'),
        )
        break
      case 'erase': {
        if (this.mode !== 'erase') break
        const control = document.querySelector('[data-act="erase:' + n + '"]')
        if (!control || control.disabled) break
        if (this.gallery.pending.has(n)) {
          this.hud.hint('照片正在保存，请稍后再删', 'album')
          break
        }
        const at = this.nonce
        control.disabled = true
        control.textContent = '正在删除…'
        const erased = await this.gallery.erase(n)
        // A slow IndexedDB completion must not reopen a dismissed dialog.
        if (this.nonce !== at) break
        if (erased) this.album()
        else {
          control.disabled = false
          control.textContent = '确认删除'
          this.hud.hint('该照片正用于短片', 'film')
        }
        break
      }
      case 'saveStill':
        await this.gallery.download(this.gallery.find(n))
        break
      case 'addEdit':
        this.editPage([
          n,
          ...this.p.album
            .filter((r) => r.id !== n)
            .slice(0, 2)
            .map((r) => r.id),
        ])
        break
      case 'edit':
        this.editPage()
        break
      case 'fromShots':
        if (!this.p.shots.every(Boolean)) this.hud.hint('通告单上还有未拍的镜头', 'clap')
        else this.editPage([...this.p.shots], this.grade)
        break
      case 'slot':
        this.editCursor = n
        this.renderEdit()
        break
      case 'left':
      case 'right': {
        const j = key === 'left' ? n - 1 : n + 1
        const id = this.order[n]
        this.order[n] = this.order[j]
        this.order[j] = id
        this.editCursor = j
        this.renderEdit()
        break
      }
      case 'grade':
        if (n === 4 && this.p.reels.length < 6) {
          this.hud.hint('收集六卷胶片后解锁，已找到 ' + this.p.reels.length + ' 卷', 'film')
          break
        }
        this.grade = n
        this.renderEdit()
        break
      case 'insert': {
        const j = this.order.indexOf(n)
        if (j >= 0) this.order[j] = this.order[this.editCursor]
        this.order[this.editCursor] = n
        this.editCursor = (this.editCursor + 1) % 3
        this.renderEdit()
        break
      }
      case 'cut':
        this.commit()
        break
      case 'preview':
        await this.playFilm(n)
        break
      case 'poster':
        await this.gallery.poster(this.p.films.find((f) => f.id === n))
        break
      case 'filmEraseAsk': {
        const current = this.p.cut === n && !this.p.released
        this.open('filmErase')
        this.hud.modal(
          '移除这支短片？',
          '本机相册',
          '<p>调色和镜头顺序将被删除，三张底片会保留。' +
            (current ? '本次通告将回到剪辑步骤。' : '') +
            '</p>',
          'compact',
          'film',
          btn('preview:' + n, '返回放映') + btn('filmErase:' + n, '确认移除', 'danger fill'),
        )
        break
      }
      case 'filmErase':
        if (this.gallery.removeFilm(n)) this.album('movies')
        break
      case 'pauseFilm': {
        const s = this.screening
        if (!s) break
        if (s.time >= s.duration) {
          s.time = 0
          s.next = -1
          s.active = true
        } else s.active = !s.active
        this.filmUI()
        break
      }
      case 'exportFilm': {
        const s = this.screening
        if (!s) break
        this.busy = true
        const at = s.time,
          playing = s.active
        const progress = (v) => {
          const text =
            v < 0 ? '实时录制中，请保持页面可见' : '正在导出 9 秒无声短片 · ' + Math.floor(100 * v) + '%'
          const note = $('toast').querySelector('span')
          if (note && !$('toast').hidden) note.textContent = text
          else this.hud.hint(text, 'film', 30000)
        }
        this.hud.hint('正在准备导出 9 秒无声短片', 'film', 30000)
        try {
          await renderClip(s, progress)
          if (at < s.duration) {
            s.active = true
            this.filmFrame(0)
          }
          this.hud.hint('短片已生成，请查看浏览器下载', 'download')
        } catch {
          s.active = playing
          s.time = at
          s.next = at
          s.drawAt(at)
          this.hud.hint('当前浏览器暂不能录制，可改为下载海报', 'album')
        } finally {
          this.busy = false
          this.filmUI()
        }
        break
      }
      default:
        return false
    }
    return true
  },
}
