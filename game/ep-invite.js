import { sampleCut, decodeCut, readMark } from './ep-link.js'

const entry = (hash) => {
  if (hash === '#iris') return { ep: sampleCut(2), action: '#frame' }
  if (hash === '#seat' || hash === '#match' || hash === '#frame') return { ep: sampleCut(), action: hash }
  if (hash.startsWith('#pin-')) return { action: '#pin', ...readMark(hash) }
  if (hash.startsWith('#reel-')) return { action: '#reel', ep: decodeCut(hash) }
  return null
}
function screen(g, incoming) {
  if (!incoming) return
  const { ep, point, action } = incoming
  if (!ep) {
    g.hud.hint('短片链接不完整，请对方再复制一次', 'film', 5200)
    return
  }
  g.sampleEdit(ep, action !== '#match')
  if (action === '#seat') g.unit.invite()
  if (action === '#frame' || action === '#pin') g.unit.locate(point)
}
// Pasting a review link into an existing tab changes only the fragment.
// Open it directly on foot. Never replace a take, an export or a guest edit.
export function acceptFilms(g) {
  screen(g, entry(location.hash))
  let note
  window.addEventListener('hashchange', () => {
    note?.remove()
    const incoming = entry(location.hash)
    if (!incoming) return
    if (g.mode === 'play' && !g.path && !g.trip && !g.flight && !g.busy && !g.lost) {
      screen(g, incoming)
      return
    }
    if (!incoming.ep) return g.hud.hint('短片链接不完整，已保留当前画面', 'film', 4600)
    note = document.createElement('aside')
    note.className = 'screenInvite'
    note.setAttribute('role', 'status')
    note.innerHTML =
      '<span>保留当前进度</span><a target="_blank" rel="noopener noreferrer">另开一页看片 ↗</a><button aria-label="关闭看片提示">×</button>'
    const a = note.querySelector('a')
    a.href = location.href
    a.onclick = () => setTimeout(() => a.parentNode?.remove(), 0)
    note.querySelector('button').onclick = () => note.remove()
    document.body.appendChild(note)
  })
}
