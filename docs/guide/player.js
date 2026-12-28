const el = (s) => document.querySelector(s)
const en = document.documentElement.lang === 'en'
const buttons = [...document.querySelectorAll('[data-tab]')],
  cards = [...document.querySelectorAll('[data-group]')]
const query = el('#query'),
  statusEl = el('#status'),
  hint = statusEl.textContent
let area = '0'
const clean = (s) => s.toLowerCase().normalize('NFKC').replace(/\s/g, '')
function update() {
  const word = clean(query.value)
  const n = /^#?\d{1,2}$/.test(word) ? Number(word.replace('#', '')) : -1
  let count = 0
  buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === area ? 'true' : 'false'))
  cards.forEach((a, i) => {
    a.hidden =
      !(area === '0' || a.dataset.group === area) ||
      !(n >= 0 ? n === i + 1 : clean(a.dataset.find).includes(word))
    if (!a.hidden) count++
  })
  el('#empty').hidden = count > 0
  el('#count').textContent = String(count).padStart(2, '0')
  statusEl.textContent =
    word || area !== '0'
      ? en
        ? count + (count === 1 ? ' view' : ' views') + '. E to step in, F to frame a shot.'
        : '找到 ' + count + ' 个机位。按 E 走进去，按 F 取景。'
      : hint
}
function chooseArea(event) {
  area = event.currentTarget.dataset.tab
  update()
}
for (const b of buttons) b.addEventListener('click', chooseArea)
query.oninput = update
query.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && cards.filter((a) => !a.hidden).length === 1)
    cards
      .find((a) => !a.hidden)
      .querySelector('.station')
      .click()
})
el('#empty button').onclick = () => {
  area = '0'
  query.value = ''
  update()
  query.focus()
}
el('a[href="#how"]').addEventListener('click', () => {
  el('#how').open = true
})
const modal = el('dialog'),
  video = el('video')

const picker = el('#chapter')
const jump = el('#jump')
const chapters = Array.from(picker.options)
const error = el('#playerError')
const captions = JSON.parse(el('#captions').textContent)
const goTo = () => {
  jump.href = '../#spot-' + picker.selectedOptions[0].dataset.stop
}
let langTrack
function addCues() {
  if (
    !captions.length ||
    langTrack ||
    typeof VTTCue === 'undefined' ||
    typeof video.addTextTrack !== 'function'
  )
    return
  langTrack = video.addTextTrack('subtitles', 'English', 'en')
  for (const [a, b, line] of captions) {
    const cue = new VTTCue(a / 60, b / 60, line)
    cue.snapToLines = false
    cue.line = 9
    cue.size = 94
    langTrack.addCue(cue)
  }
  langTrack.mode = 'showing'
}
el('#show').onclick = async () => {
  error.hidden = true
  modal.showModal()
  if (!video.hasAttribute('src')) {
    video.src = video.dataset.url
    addCues()
  }
  try {
    await video.play()
  } catch (e) {
    if (e.name !== 'AbortError') error.hidden = false
  }
}
picker.onchange = () => {
  const target = Number(picker.value) / 60
  goTo()
  if (video.readyState > 0) video.currentTime = target + 0.002
  else
    video.addEventListener(
      'loadedmetadata',
      () => {
        video.currentTime = Number(picker.value) / 60 + 0.002
      },
      { once: true },
    )
}
video.addEventListener('timeupdate', () => {
  if (video.seeking || (CSS.supports('selector(:open)') && picker.matches(':open'))) return
  const frame = video.currentTime * 60
  const id = chapters.reduce((cur, row, i) => (Number(row.value) <= frame ? i : cur), 0)
  if (picker.selectedIndex !== id) {
    picker.selectedIndex = id
    goTo()
  }
})
picker.addEventListener('blur', () => video.dispatchEvent(new Event('timeupdate')))
el('#bye').onclick = () => modal.close()
modal.addEventListener('click', (e) => {
  if (e.target !== modal) return
  const r = modal.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close()
})
modal.addEventListener('close', () => {
  video.pause()
  el('#show').focus({ preventScroll: true })
})
video.addEventListener('error', () => {
  error.hidden = false
})
window.addEventListener('pagehide', () => {
  video.pause()
})
window.addEventListener('pageshow', () => {
  update()
  if (location.hash === '#how') el('#how').open = true
})

// Two photos saved in the in-game album. The markers select the original frames.
const focusTargets = [...document.querySelectorAll('[data-pick]')]
function setFocus(which) {
  for (const target of focusTargets)
    target.setAttribute('aria-pressed', String(target.dataset.pick === which))
  el('#faceSample').hidden = which !== 'face'
  el('#wallSample').hidden = which !== 'wall'
}
for (const target of focusTargets)
  target.addEventListener('click', (e) => setFocus(e.currentTarget.dataset.pick))
el('.compare').addEventListener('click', (e) => {
  if (e.target.closest('button')) return
  const r = e.currentTarget.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width
  setFocus(x >= 0.368 && x <= 0.64 ? 'face' : 'wall')
})
function route() {
  if (['#focus', '#scout', '#first', '#how', '#lounge', '#finder'].includes(location.hash)) {
    const page = el(location.hash)
    page.open = true
    page.scrollIntoView({ block: 'start' })
  }
}
window.addEventListener('hashchange', route)
window.addEventListener('pageshow', route)
route()
