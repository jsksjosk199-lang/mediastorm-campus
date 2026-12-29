import { canvas, cn, en, txt } from './kit.js'
import { rigs } from './call-camera.js'

const key = (i) => 'duet-print-1-' + i
export async function readPrints(game) {
  const frames = await Promise.all(rigs.map((r, i) => game.gallery.tx('get', key(i))))
  return frames.map((f, i) => {
    if (!Number.isInteger(f?.k) || !rigs[i].lenses[f.k]) return null
    if (
      ![f.src, f.thumb].every(
        (s) => typeof s === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(s),
      )
    )
      return null
    return f
  })
}

export function exposePrint(game, i, k) {
  const frame = game.gallery.frame(0, 0, false, false, game.focus)
  const src = frame.toDataURL('image/jpeg', 0.954)
  if (src.length < 2400) throw Error('Failed to expose print')
  const thumb = canvas(i ? 128 : 222, i ? 160 : 148, (g, w, h) => g.drawImage(frame, 0, 0, w, h)).toDataURL(
    'image/jpeg',
    0.83,
  )
  const photo = { src, thumb, k }
  game.gallery.tx('put', key(i), photo).then((ok) => {
    if (!ok && game.mode === 'duo') game.hud.hint('只在本次游玩中保留，请下载留存', 'download', 3800)
  })
  return photo
}

export async function proofPrint(frames) {
  const images = await Promise.all(
    frames.map(async ({ src }) => {
      const photo = new Image()
      photo.src = src
      await photo.decode()
      return photo
    }),
  )
  const dark = '#162425',
    paper = '#f5f1e8',
    grey = '#505b5e',
    amber = '#cd5b2c'
  const dpi = 1.25
  const page = canvas(1600 * dpi, 2224 * dpi, (g, w, h) => {
    g.scale(dpi, dpi)
    g.fillStyle = paper
    g.fillRect(0, 0, 1600, 2224)
    g.fillStyle = amber
    g.fillRect(80, 76, 12, 59)
    txt(g, '交换相机', 118, 104, 62, dark, 'left', cn, 850)
    txt(g, '开机日   /   Tim  ×  李四维', 458, 112, 32, grey, 'left', cn, 610)
    txt(g, 'STORM BASE    /    06', 1520, 93, 31, dark, 'right', en, 740)
    txt(g, 'CONTACT SHEET     01 — 03', 1520, 131, 21, grey, 'right', en, 530)
    g.drawImage(images[0], 80, 177, 1440, 960)
    g.drawImage(images[1], 80, 1157, 710, 887.5)
    g.drawImage(images[2], 810, 1157, 710, 887.5)
    for (const i of [1, 2]) {
      const x = 80 + (i - 1) * 730
      txt(g, i === 1 ? '从 Tim 这边看李四维' : '从李四维这边看 Tim', x, 2087, 29, dark, 'left', cn, 680)
      const r = rigs[i]
      txt(
        g,
        r.angles[frames[i].k] + '  /  ' + r.lenses[frames[i].k] + ' mm',
        x + 710,
        2089,
        25,
        grey,
        'right',
        cn,
        510,
      )
    }
    g.fillStyle = '#b9b6aa'
    g.fillRect(80, 2130, 1440, 2)
    txt(g, '影视飓风非官方同人游戏   ·   AI 静态立绘   ·   游戏内取景', 80, 2168, 22, grey, 'left', cn, 500)
    txt(g, '01   /   ' + rigs[0].lenses[frames[0].k] + ' mm', 1520, 2168, 21, grey, 'right', en, 540)
  })
  return page.toDataURL('image/jpeg', 0.958)
}
