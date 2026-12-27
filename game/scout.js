import { $, btn, pad, tool } from './hud.js'
import { stops, archive } from './stops.js'
import { sceneTime, saveBlob } from './gallery.js'
import { icon } from './icons.js'
import { times } from './story.js'
import { contactSheet } from './contact-sheet.js'

// One-based on purpose: these numbers also appear on the public guide and on shared links.
export const routes = [
  ['三栋楼的一天', '从滑梯和镜头柜拍到三号楼。', [3, 4, 7, 8, 10, 20]],
  ['沿着玻璃连桥', '从连廊下抬头看，进门上二楼，再回到地面。', [1, 2, 17, 18, 19, 31]],
  ['主楼里的旧物', '围着中庭转一圈，把手机、相框和长凳放进同一页。', [12, 29, 30, 32, 33, 14]],
  ['五号楼的天光', '从皮卡旁的小圆镜，一直拍到天窗下的工作台。', [6, 13, 15, 34, 35, 38]],
  ['三号楼的饭点', '穿过门洞，看看哪几扇窗能把整张餐桌照亮。', [9, 22, 23, 24, 25, 28]],
  ['收工之后', '从电竞房拍到桌球区，最后回主楼选一条滑梯。', [20, 21, 26, 27, 39, 40]],
  ['从人像到航拍', '先看清眼镜和镜头刻度，最后飞起来看三栋楼。', [37, 36, 3, 5, 11, 16]],
].map(([title, tip, numbers]) => ({ title, tip, marks: numbers.map((n) => n - 1) }))

const pick = (page, album) => routes[page].marks.map((mark) => album.find((f) => f.scout === mark))

function cardHTML(mark, saved) {
  const card = stops[mark],
    ref = archive[card.source]
  const pos =
    (mark % 5) * 25 + '% ' + (Math.floor(mark / 5) * 100) / (Math.ceil(stops.length / 5) - 1) + '%'
  const image = saved ? `<img src="${saved.thumb}" alt="">` : ''
  const info = saved ? times[saved.day][2] + ' · ' + Math.round(saved.lens) + ' mm' : '同机位拍'
  const source = ref
    ? `<a href="https://www.bilibili.com/video/${ref.id}/?t=${card.time}" target="_blank" rel="noopener noreferrer" aria-label="对照${ref.name} ${sceneTime(card.time)}">${sceneTime(card.time)} ↗</a>`
    : '<small>游戏内景</small>'
  return `<article class="scoutCard ${saved ? 'stamped' : ''}">
    <button class="scoutTake" data-act="scoutTake:${mark}" aria-label="${saved ? '重拍' : '拍摄'}${card.name}">
      <span class="scoutImage" style="background-position:${pos}">${image}<b>${pad(mark + 1)}</b>${saved ? '<i>' + icon('check', 16) + '</i>' : ''}</span>
      <strong>${card.name}</strong>
    </button>
    <div class="scoutMeta"><button data-act="${saved ? 'still:' + saved.id : 'scoutTake:' + mark}">${info}</button>${source}</div>
  </article>`
}

export const Scout = {
  // Remember where the actual lens landed. The logical player coordinates can
  // differ from the camera on a stair, a platform, or an aerial preset.
  rememberAngle(mark) {
    const camera = this.camera
    this.scoutAngle = {
      mark,
      eye: camera.position.clone(),
      turn: camera.quaternion.clone(),
      lens: this.photoLens,
    }
    if (!routes[this.scoutPage]?.marks.includes(mark)) {
      this.scoutPage = Math.max(
        0,
        routes.findIndex((route) => route.marks.includes(mark)),
      )
    }
  },
  matchedAngle() {
    const at = this.scoutAngle,
      c = this.camera
    if (!at || this.mode !== 'photo' || Math.abs(at.lens - this.photoLens) > 0.1) return null
    if (at.eye.distanceToSquared(c.position) > 0.0225 || at.turn.angleTo(c.quaternion) > 0.035) return null
    return at.mark
  },
  scoutMeter(info) {
    const at = this.scoutAngle
    if (!at) return false
    const match = this.matchedAngle() != null
    const day = times[this.state.day]
    const label = match ? pad(at.mark + 1) + ' · ' + day[2] : '回到 ' + pad(at.mark + 1) + ' 号'
    const status = 'mark-' + label
    if (this.photoStatus !== status) {
      const act = match ? 'day' : 'scoutTake:' + at.mark
      const title = match ? '点此切换天色 [N]' : '机位已偏移，点此重新对齐'
      info.innerHTML = `<button data-act="${act}" title="${title}" aria-label="${label}，${title}">${icon(match ? day[0] : 'focus', 16)}${label}${icon(match ? 'swap' : 'back', 14)}</button>`
      info.classList.toggle('ready', match)
      info.classList.add('scoutMeter')
      this.photoStatus = status
    }
    return true
  },
  afterScout(photo) {
    const at = this.scoutAngle
    if (!at) return
    const foot = document.querySelector('.finderFoot')
    if (!foot) return
    const back = btn('scout', '勘景本', 'tiny', 'notebook')
    if (photo.scout == null) {
      foot.innerHTML = back + btn('scoutTake:' + at.mark, '回机位', 'tiny accent', 'focus')
      this.hud.hint('照片已保存。回到原机位再拍，就能收进勘景本。', 'camera', 2750)
      return
    }
    const shots = pick(this.scoutPage, this.p.album)
    const count = shots.filter(Boolean).length
    const next = routes[this.scoutPage].marks.find((_, i) => !shots[i])
    const label = $('previewSnap')?.querySelector('strong')
    if (label) label.textContent = '已收录 · ' + count + ' / 6'
    foot.innerHTML =
      next == null
        ? btn('scout', '看拼图', 'tiny accent', 'notebook')
        : back + btn('scoutTake:' + next, '下一处', 'tiny accent', 'forward')
  },
  fieldbook(chapter = this.scoutPage ?? 0) {
    const page = (chapter + routes.length) % routes.length
    this.open('scout')
    this.scoutPage = page
    const { title, tip, marks } = routes[page]
    const saved = pick(page, this.p.album)
    const n = saved.filter(Boolean).length
    const next = marks.find((_, i) => !saved[i])
    const pips = routes
      .map(
        ({ title }, i) =>
          `<button data-act="scoutPage:${i}" aria-label="${title}" title="${title}" aria-pressed="${page === i}" class="${pick(i, this.p.album).every(Boolean) ? 'complete' : ''}">${pad(i + 1)}</button>`,
      )
      .join('')
    const body = `<div class="scoutHeading"><div><h2>${title}</h2><p>${tip}</p></div><b>${n}<small> / 6</small></b></div>
      <nav class="scoutNav" aria-label="勘景路线">${tool('scoutPage:' + (page - 1), 'back', '上一页')}${pips}${tool('scoutPage:' + (page + 1), 'forward', '下一页')}</nav>
      <div class="scoutGrid">${marks.map((mark, i) => cardHTML(mark, saved[i])).join('')}</div>
      <p class="scoutCaption">点照片取景，点上方天色或按 N 换光，原地按快门。时间码可看参观视频。每格采用相册中最新的同机位照片。</p>`
    const act =
      next == null
        ? btn('scoutExport', '导出六格照片', 'primary', 'download')
        : btn('scoutTake:' + next, (n ? '接着拍' : '开始拍') + ' · ' + pad(next + 1), 'primary', 'camera')
    this.hud.modal(
      '勘景本',
      '开机日　 /　' + pad(page + 1) + '　·　07',
      body,
      'scoutPage',
      'notebook',
      btn('album', '相册', 'outline', 'album', 'P') + act,
    )
    $('overlay').style.setProperty('--scout-thumbs', 'url("' + $('tourSheet').src + '")')
  },
  async exportScout() {
    const page = this.scoutPage,
      route = routes[page]
    const frames = pick(page, this.p.album)
    if (frames.some((f) => !f)) return
    const version = this.nonce
    this.busy = true
    try {
      const { file, lowRes } = await contactSheet(this.gallery, route, page, frames)
      if (version !== this.nonce) return
      saveBlob(file, '开机日-勘景本-' + pad(page + 1) + '-' + route.title + '.jpg')
      this.hud.hint(lowRes ? '拼图中含本机保留的缩略图' : '已生成六格照片 · 1620 × 2160', 'download')
    } catch (e) {
      if (__DEV__) console.warn('Cannot export contact sheet', e.message)
      this.hud.hint('有照片读取失败，请检查相册，或回到机位重拍。', 'camera')
    } finally {
      this.busy = false
    }
  },
  scoutAction(key, n) {
    if (key === 'scoutPage' && this.mode === 'scout' && Number.isInteger(n)) this.fieldbook(n)
    else if (key === 'scoutTake' && ['scout', 'photo'].includes(this.mode) && stops[n]) {
      this.stop(n, false, { forScout: true })
      this.fromMark()
    } else if (key === 'scoutExport' && this.mode === 'scout') void this.exportScout()
    else return false
    return true
  },
}
