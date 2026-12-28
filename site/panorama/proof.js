// Render a pair of 16:9 viewpoints. Scan either code to open just that direction.
// All rays sample the same local texture. Nothing is sent, and no network is used.
import qrcode from 'qrcode-generator'

const directions = {
  1: ['向右 90°', '右边'],
  2: ['转身 180°', '身后'],
  '-1': ['向左 90°', '左边'],
}

const ink = '#142829',
  dim = '#425c5a',
  sun = '#ffaf54',
  cream = '#f8f5ec'
const type = '"Microsoft YaHei", "PingFang SC", system-ui, sans-serif'

function stamp(ctx, url, midX, midY, size) {
  // The direct game path is longer than the hosted panorama path. Keep modules
  // large enough for a saved image sent through a small mobile chat preview.
  const qr = qrcode(0, url.includes('/turn/') ? 'M' : 'L')
  qr.addData(url, 'Byte')
  qr.make()
  const modules = qr.getModuleCount()
  const side = Math.floor(size / (modules + 8))
  if (side < 5) throw Error('code too dense')
  const x = Math.round(midX - (side * modules) / 2),
    y = Math.round(midY - (side * modules) / 2)
  ctx.fillStyle = '#fff'
  ctx.fillRect(midX - size / 2, midY - size / 2, size, size)
  ctx.fillStyle = '#0b1e21'
  for (let j = 0; j < modules; j++) {
    for (let i = 0; i < modules; i++) {
      if (qr.isDark(j, i)) ctx.fillRect(x + i * side, y + j * side, side, side)
    }
  }
}

function compose(ctx, a, b, ref, second, option) {
  const label = (str, x, y, size, weight = 560, color = ink, max = 1370) => {
    ctx.font = weight + ' ' + size + 'px ' + type
    ctx.fillStyle = color
    ctx.fillText(str, x, y, max)
  }
  ctx.fillStyle = cream
  ctx.fillRect(0, 0, 1600, 1760)
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, 1600, 170)
  ctx.fillStyle = sun
  ctx.fillRect(54, 59, 12, 56)
  label('3 号楼   /   下沉客厅', 100, 114, 64, 730, cream)
  label('开机日', 1296, 82, 38, 720, sun)
  label('选景单    16:9', 1296, 125, 28, 620, cream)
  const place = (photo, q, y, index, word) => {
    ctx.drawImage(photo, 40, y)
    ctx.fillStyle = index === 'A' ? ink : sun
    ctx.fillRect(1158, y, 64, 64)
    label(index, 1177, y + 46, 38, 760, index === 'A' ? cream : ink)
    label(word, 1246, y + 47, 36, 590, dim, 311)
    label(q.name, 1158, y + 130, 55, 760, ink, 398)
    stamp(ctx, q.url, 1359, y + 367, 402)
    label('扫码看这一面', 1232, y + 610, 33, 630, ink, 262)
  }
  place(a, ref, 231, 'A', '当前方向')
  place(b, second, 953, 'B', directions[option][0])
  ctx.fillStyle = '#b5c3bb'
  ctx.fillRect(40, 897, 1520, 2)
  ctx.fillStyle = '#b5c3bb'
  ctx.fillRect(54, 1643, 1492, 2)
  label('影视飓风同人游戏画面', 54, 1714, 33, 700, ink, 454)
  label('同一位置转动镜头。场景据公开视频估测，实际尺寸请到场确认。', 547, 1714, 30, 530, dim, 1004)
}

export function bindBoard({ open, select, capture, hold, resume, message, codeFor }) {
  const dialog = select('board'),
    photo = select('exportImg'),
    save = select('storePair')
  const controls = [...dialog.querySelectorAll('[data-dir]')]
  const question = select('pairing')
  let base = null,
    sequence = 0,
    make,
    front
  function ready(value) {
    save.setAttribute('aria-disabled', String(!value))
    if (!value) {
      save.removeAttribute('href')
      save.removeAttribute('download')
    }
  }
  function refresh(side) {
    if (!directions[side] || !dialog.open || !base) return
    const id = ++sequence,
      second = codeFor(base.y - (side * Math.PI) / 2, base.p)
    ready(false)
    controls.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.dir === side)))
    question.textContent = '正在生成两幅取景图…'
    photo.style.opacity = '.55'
    requestAnimationFrame(() => {
      if (id !== sequence || !dialog.open) return
      try {
        if (!make) make = capture()
        if (!front) front = make(base.y, base.p)
        const back = make(second.y, second.p)
        const print = document.createElement('canvas')
        print.width = 1600
        print.height = 1760
        const ctx = print.getContext('2d', { alpha: false })
        compose(ctx, front, back, base, second, side)
        const data = print.toDataURL('image/jpeg', 0.955)
        if (!data.startsWith('data:image/jpeg;base64,')) throw Error('export failed')
        photo.alt =
          'A ' +
          base.name +
          '，B ' +
          directions[side][0] +
          '，' +
          second.name +
          '。每张图都有一个对应的扫码入口。'
        photo.src = data
        photo.style.opacity = '1'
        save.href = data
        save.download =
          '开机日-3号楼-' + base.name + '和' + second.name + '-' + directions[side][1] + '.jpg'
        ready(true)
        question.textContent = 'A 拍' + base.name + '，B 拍' + second.name + '。换个方向对比一下？'
      } catch {
        dismiss()
        message('这个浏览器暂时无法出图。可以直接复制机位。', 4700)
      }
    })
  }
  controls.forEach((b) => {
    b.onclick = () => refresh(+b.dataset.dir)
  })
  function reset() {
    if (dialog.open || !base) return
    sequence++
    base = null
    front = null
    make = null
    photo.removeAttribute('src')
    ready(false)
    resume()
    open.focus({ preventScroll: true })
  }
  function dismiss() {
    if (dialog.open) dialog.close()
    reset()
  }
  // close events are queued. A fast hash change must retire the old export
  // immediately, without letting the old close callback cancel a new one.
  select('dismiss').onclick = dismiss
  dialog.addEventListener('close', reset)
  open.onclick = () => {
    if (open.disabled || dialog.open) return
    base = hold()
    dialog.showModal()
    refresh(1)
  }
  return dismiss
}
