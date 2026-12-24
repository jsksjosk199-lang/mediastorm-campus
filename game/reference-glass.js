import { btn, tool } from './hud.js'

// A local reference stays in a DOM image. It never enters the WebGL buffers,
// the photo album, persistent storage, an export, or a shared link.
export function openGlass(g) {
  const overlay = document.getElementById('overlay'),
    station = overlay.querySelector('.station')
  if (!station || !g.focus?.compare || g.glass) return
  const controller = new AbortController(),
    on = { signal: controller.signal }
  const layer = document.createElement('section')
  layer.className = 'glassViewer'
  layer.setAttribute('role', 'dialog')
  layer.setAttribute('aria-label', '同机位叠图')
  layer.innerHTML = `<div class="glassFrame">
      <div class="glassImage"></div>
      <div class="glassGuide" hidden></div>
      <div class="glassEdge" hidden><span>‹　›</span></div>
      <div class="glassTag left" hidden>本机图片</div><div class="glassTag right" hidden>游戏实机</div>
      <div class="glassDrag" role="slider" aria-label="本机图片占比" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" tabindex="0" hidden></div>
    </div>
    <div class="glassTop">
      <div class="glassSource"></div>
      <div class="glassButtons">${btn('glassGrid', '构图线', 'outline')}${btn('glassChoose', '选本机图', 'primary', 'album')}${tool('glassClose', 'x', '退出叠图')}</div>
    </div>
    <div class="glassTip" role="status" aria-live="polite"></div>
    <input type="file" accept="image/png,image/jpeg,image/webp,image/avif" hidden />
  `
  const get = (s) => layer.querySelector(s)
  const frame = get('.glassFrame'),
    drag = get('.glassDrag'),
    edge = get('.glassEdge'),
    tip = get('.glassTip')
  const file = get('input'),
    source = station.querySelector('footer a')
  if (source) get('.glassSource').append(source.cloneNode(true))
  station.hidden = true
  overlay.append(layer)
  document.body.classList.add('usingGlass')
  const gButton = get('[data-act="glassGrid"]')
  gButton.setAttribute('aria-pressed', 'false')
  const status = (message, hide = 0) => {
    clearTimeout(timer)
    tip.hidden = false
    tip.textContent = message
    if (hide)
      timer = setTimeout(() => {
        tip.hidden = true
      }, hide)
  }
  let timer,
    version = 0,
    split = 50,
    activeId = null,
    hasImage = false
  const choose = get('[data-act="glassChoose"]')
  status('打开对照视频，选一张 16∶9 截图。只在本机查看，退出即清除。')
  const move = (value) => {
    split = Math.max(0, Math.min(100, Math.round(value * 10) / 10))
    drag.setAttribute('aria-valuenow', String(split))
    frame.style.setProperty('--split', split + '%')
    get('.left').hidden = split < 20
    get('.right').hidden = split > 80
  }
  const read = async (asset) => {
    if (!asset) return
    const turn = ++version
    if (!/^image\/(jpeg|png|webp|avif)$/.test(asset.type) || asset.size > 24 * 1024 * 1024) {
      status('请选择 24 MB 以内的 JPG、PNG、WebP 或 AVIF 图片。')
      return
    }
    const url = URL.createObjectURL(asset),
      im = new Image()
    im.alt = '仅在本机查看的参考画面'
    im.draggable = false
    try {
      im.src = url
      await im.decode()
      if (turn !== version || !layer.isConnected) return
      if (!im.naturalWidth || im.naturalWidth * im.naturalHeight > 45000000) throw Error('dimensions')
      const cropped = Math.abs(im.naturalWidth / im.naturalHeight - 16 / 9) > 0.025
      get('.glassImage').replaceChildren(im)
      edge.hidden = false
      drag.hidden = false
      hasImage = true
      move(50)
      choose.textContent = '换图片'
      status((cropped ? '已居中裁到 16∶9 · ' : '') + '拖动分界线，或用左右方向键对照', 3600)
      drag.focus({ preventScroll: true })
    } catch {
      if (turn === version) status('这张图片无法显示，试试普通截图。')
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  file.addEventListener(
    'change',
    () => {
      const asset = file.files?.[0]
      file.value = ''
      read(asset)
    },
    on,
  )
  layer.addEventListener('dragover', (e) => e.preventDefault(), on)
  layer.addEventListener(
    'drop',
    (e) => {
      e.preventDefault()
      read(e.dataTransfer?.files?.[0])
    },
    on,
  )
  window.addEventListener(
    'paste',
    (e) => {
      if (e.clipboardData?.files?.length) {
        e.preventDefault()
        read(e.clipboardData.files[0])
      }
    },
    on,
  )
  const slide = (e) => {
    const r = frame.getBoundingClientRect()
    move(((e.clientX - r.left) * 100) / r.width)
    tip.hidden = true
  }
  drag.addEventListener(
    'pointerdown',
    (e) => {
      if (activeId !== null || e.button !== 0) return
      activeId = e.pointerId
      drag.setPointerCapture(activeId)
      slide(e)
    },
    on,
  )
  drag.addEventListener(
    'pointermove',
    (e) => {
      if (activeId === e.pointerId) slide(e)
    },
    on,
  )
  drag.addEventListener(
    'lostpointercapture',
    (e) => {
      if (e.pointerId === activeId) activeId = null
    },
    on,
  )
  drag.addEventListener(
    'keydown',
    (e) => {
      if (e.code === 'Home' || e.code === 'End') {
        e.preventDefault()
        move(e.code === 'Home' ? 0 : 100)
      }
    },
    on,
  )
  // A touch release immediately after a slider drag can arrive without a click.
  // Give native activation priority. Retry only an unambiguous tap on this
  // exact close button, and never carry a pending tap into another viewer.
  const closeButton = get('[data-act="glassClose"]')
  let press = null,
    pendingClose
  closeButton.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType !== 'touch' || !e.isPrimary) return
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp }
    },
    on,
  )
  closeButton.addEventListener(
    'pointercancel',
    () => {
      press = null
    },
    on,
  )
  closeButton.addEventListener(
    'pointerup',
    (e) => {
      const start = press
      press = null
      if (!start || e.pointerId !== start.id || e.timeStamp - start.at > 650) return
      const { clientX: x, clientY: y } = e
      if (Math.hypot(x - start.x, y - start.y) > 12) return
      const r = closeButton.getBoundingClientRect()
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) return
      clearTimeout(pendingClose)
      pendingClose = setTimeout(() => {
        if (closeButton.isConnected && !controller.signal.aborted) closeButton.click()
      }, 100)
    },
    on,
  )
  const dispose = () => {
    clearTimeout(pendingClose)
    clearTimeout(timer)
    version++
    controller.abort()
    layer.remove()
    station.hidden = false
    g.glass = null
    document.body.classList.remove('usingGlass')
    g.redraw = true
  }
  g.glass = {
    dispose,
    command(key) {
      if (key === 'close' || key === 'glassClose' || key === 'stations') {
        dispose()
        g.cameraPose(0, true)
        station.querySelector('[data-act="glassOpen"]')?.focus({ preventScroll: true })
      } else if (key === 'glassChoose') {
        file.click()
      } else if (key === 'glassGrid') {
        const grid = get('.glassGuide')
        grid.hidden = !grid.hidden
        gButton.setAttribute('aria-pressed', String(!grid.hidden))
      } else if (hasImage && (key === 'stopPrev' || key === 'stopNext')) {
        move(split + (key === 'stopPrev' ? -2 : 2))
        tip.hidden = true
      }
    },
  }
  choose.focus({ preventScroll: true })
  g.cameraPose(0, true)
  g.redraw = true
}
