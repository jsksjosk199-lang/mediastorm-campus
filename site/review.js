import { first, readHash, hashFor, pointAt, move, clock, position, gamePin } from './rings.js'
// Build-time constants. No network or storage is needed by the portable edition.
const src = REVIEW_FILES,
  recipes = REVIEW_PINS
const $ = (selector) => document.querySelector(selector)
const canvas = $('#screen'),
  g = canvas.getContext('2d', { alpha: false })
const crop = $('#zoom'),
  zoom = crop.getContext('2d', { alpha: false })
const monitor = $('#monitor'),
  feedback = $('#feedback'),
  manual = $('#manual')
const normal = feedback.textContent,
  waiting = $('#waiting')
const choices = [...document.querySelectorAll('button[data-plate]')]
const compare = [...document.querySelectorAll('button[data-show]')]
const online = location.protocol === 'https:' || location.protocol === 'http:'
const base = online
  ? new URL('../', location.href).href
  : 'https://jsksjosk199-lang.github.io/mediastorm-campus/'
const portable = PORTABLE_BUILD
const game = online ? base : portable ? './影视飓风·开机日.html' : '../index.html'
$('#walk').href = game
let state = readHash(location.hash) || first()
let images,
  drag = null,
  show = 0,
  queued = 0,
  copyId = 0
const accent = '#ffd167',
  full = 2 * Math.PI
function circle(x, y, r) {
  g.beginPath()
  g.arc(x, y, r, 0, full)
}
function compose() {
  g.drawImage(images[state.plate], -420, 0)
  g.save()
  circle(540, 540, state.r)
  g.clip()
  g.drawImage(images[0], -420, 0)
  g.restore()
}
function loupe(x, y) {
  // Sample before drawing a single guide: no crosshair over the seam.
  const w = 243.6,
    h = 86.4
  zoom.imageSmoothingEnabled = true
  zoom.imageSmoothingQuality = 'high'
  zoom.drawImage(canvas, x - w / 2, y - h / 2, w, h, 0, 0, crop.width, crop.height)
  zoom.lineWidth = 3
  zoom.strokeStyle = '#000b'
  zoom.fillStyle = accent
  for (const side of [1, -1]) {
    zoom.beginPath()
    const t = side === 1 ? 0 : crop.height
    zoom.moveTo(393, t)
    zoom.lineTo(419, t)
    zoom.lineTo(406, t + 19 * side)
    zoom.closePath()
    zoom.stroke()
    zoom.fill()
  }
}
function sight(x, y) {
  g.save()
  // Dashes intentionally leave most of the splice visible.
  g.lineWidth = 2.4
  g.strokeStyle = '#ffdb7c99'
  g.setLineDash([4, 15])
  circle(540, 540, state.r)
  g.stroke()
  g.setLineDash([])
  const r = drag === null ? 54 : 60
  circle(x, y, r)
  g.strokeStyle = '#0a090ae0'
  g.lineWidth = 11
  g.stroke()
  g.strokeStyle = accent
  g.lineWidth = 6
  g.stroke()
  g.translate(x, y)
  g.lineCap = 'round'
  for (let k = 0; k < 4; k++) {
    g.rotate(full / 4)
    g.beginPath()
    g.moveTo(0, r - 7)
    g.lineTo(0, r + 16)
    g.lineWidth = 9
    g.strokeStyle = '#080a0aaa'
    g.stroke()
    g.lineWidth = 5
    g.strokeStyle = accent
    g.stroke()
  }
  g.restore()
}
function paint() {
  queued = 0
  const { dx, dy } = position(state),
    x = 540 + dx,
    y = 540 + dy
  compose()
  loupe(x, y)
  if (show) g.drawImage(images[show === 1 ? 0 : state.plate], -420, 0)
  else sight(x, y)
  $('#dial').textContent = clock(state.angle)
  choices.forEach((el, i) => el.setAttribute('aria-pressed', state.plate === i + 1))
  compare.forEach((el, i) => el.setAttribute('aria-pressed', show === i + 1))
  $('.screen-labels span').textContent = show === 1 ? '镜头光圈' : show === 2 ? '摩天轮' : '实机叠片'
  $('#enter').href = game + gamePin(recipes, state)
  monitor.dataset.view = hashFor(state)
}
function refresh() {
  if (!queued && images) queued = requestAnimationFrame(paint)
}
function update(next, write = true) {
  state = next
  copyId++
  manual.hidden = true
  feedback.textContent = normal
  delete feedback.dataset.copied
  // File links in locked-down WebViews may disallow replaceState.
  if (write)
    try {
      history.replaceState(null, '', hashFor(state))
    } catch {}
  refresh()
}
function aim(event) {
  const b = canvas.getBoundingClientRect()
  update(
    pointAt(
      state,
      (1080 * (event.clientX - b.left)) / b.width - 540,
      (1080 * (event.clientY - b.top)) / b.height - 540,
    ),
  )
}
canvas.addEventListener('pointerdown', (event) => {
  if (drag !== null || event.button !== 0 || !images) return
  event.preventDefault()
  canvas.focus({ preventScroll: true })
  drag = event.pointerId
  canvas.setPointerCapture(drag)
  aim(event)
})
canvas.addEventListener('pointermove', (event) => {
  if (event.pointerId === drag) aim(event)
})
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  canvas.addEventListener(type, (event) => {
    if (event.pointerId !== drag) return
    drag = null
    refresh()
  })
for (const el of choices)
  el.addEventListener('click', () => update({ ...state, plate: Number(el.dataset.plate) }))
const arrows = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.altKey || e.ctrlKey || e.target.tagName === 'INPUT') return
  if (e.key.toLowerCase() === 'h') {
    if (!e.repeat) update({ ...state, plate: 3 - state.plate })
  } else if (e.key in arrows) {
    e.preventDefault()
    update(move(state, ...arrows[e.key]))
  }
})
function reveal(n) {
  show = n
  refresh()
}
for (const el of compare) {
  const n = Number(el.dataset.show)
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    el.setPointerCapture(e.pointerId)
    reveal(n)
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'keyup']) {
    el.addEventListener(type, () => {
      if (show === n) reveal(0)
    })
  }
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      reveal(n)
    }
  })
  el.addEventListener('contextmenu', (e) => e.preventDefault())
}
window.addEventListener('blur', () => {
  drag = null
  reveal(0)
})
window.addEventListener('hashchange', () => update(readHash(location.hash) || first(), false))
$('#copy').addEventListener('click', async () => {
  const link = base + 'iris/' + hashFor(state)
  const id = ++copyId
  try {
    await navigator.clipboard.writeText(link)
    if (copyId !== id) return
    manual.hidden = true
    feedback.dataset.copied = ''
    feedback.textContent = '已复制 ' + clock(state.angle) + ' 方向的对照链接，贴到回复里就行。'
  } catch {
    if (copyId !== id) return
    feedback.textContent = '请复制下方链接，贴到回复里就行。'
    manual.value = link
    manual.hidden = false
    manual.focus()
    manual.select()
  }
})
Promise.all(
  src.map(
    (url) =>
      new Promise((ok, no) => {
        const img = new Image()
        img.onload = () => (img.width === 1920 && img.height === 1080 ? ok(img) : no())
        img.onerror = no
        img.src = url
      }),
  ),
)
  .then((list) => {
    images = list
    paint()
    waiting.hidden = true
    document.body.dataset.review = 'ready'
  })
  .catch(() => {
    waiting.textContent = '画面加载失败，请刷新或打开完整游戏。'
    document.body.dataset.review = 'error'
  })
