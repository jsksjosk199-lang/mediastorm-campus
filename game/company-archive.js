import { $, btn, tool, pad } from './hud.js'
import { canvas, txt, cn } from './kit.js'
import { jpeg } from './progress.js'
import { downloadUrl } from './gallery.js'
import { playMoves } from './company-ledger.js'
import { bill, slate, signed, slotName, contracts, packages } from './company-plan.js'
import { stops } from './stops.js'

const slot = (day, index) => 'office-plate-v1-' + day + '-' + index

// The save holds only the thumbnail and validated journal. Never show a
// larger file left in the same slot by another project or a replaced save.
export function archiveTake(g, i, frame, src) {
  const key = slot(g.firm.day, i)
  const data = { thumb: frame.photo.thumb, src }
  g.localNegatives ??= new Map()
  g.localNegatives.set(key, data)
  g.gallery.tx('put', key, data).then((ok) => {
    if (g.localNegatives.get(key) !== data) return
    if (ok) g.localNegatives.delete(key)
    else if (g.mode === 'officeShot') g.hud.hint('原图仅在本次游玩中保留，请下载留存', 'download', 3700)
  })
}

export function clearTakes(g) {
  g.localNegatives?.clear()
  for (let day = 0; day < slate.length; day++)
    for (let i = 0; i < 4; i++) g.gallery.tx('delete', slot(day, i))
}
async function resolveTake(g, day, i, frame) {
  const key = slot(day, i)
  const data = g.localNegatives?.get(key) || (await g.gallery.tx('get', key))
  const full = data?.thumb === frame.photo.thumb && jpeg(data?.src)
  return { src: full ? data.src : frame.photo.thumb, full }
}
export function afterIssue(g, day) {
  if (!Number.isInteger(day) || !g.firm?.archive[day]) return null
  const save = g.p.company
  let count = 0
  const end = save.moves.findIndex(([k]) => k === 'settle' && count++ === day)
  if (end < 0) return null
  return playMoves(save.moves.slice(0, end + 1), save.v)
}

export async function revisit(g, day, index = 0) {
  const c = afterIssue(g, day)
  if (!c?.frames[index]?.photo) return
  const frame = c.frames[index]
  g.open('office')
  const job = g.nonce
  const { src, full } = await resolveTake(g, day, index, frame)
  if (g.nonce !== job) return
  g.reopened = { c, index, src, full }
  const box = $('overlay')
  box.hidden = false
  box.className = 'coDesk coRush coPast leader' + g.operator
  box.innerHTML = `<article role="dialog" aria-label="往期底片">
    <img src="${src}" alt="${stops[frame.spot - 1].name}">
    <section><small>第 ${pad(day + 1)} 期　/　${c.result.level} 分</small>
    <h2>${bill(c).name}</h2><p>${slotName(frame)}　·　${frame.photo.lens} mm</p>
    <div class="oldStills">${c.frames.map((item, i) => `<button aria-pressed="${index === i}" data-act="revisit:${day}:${i}"><img src="${item.photo.thumb}" alt="${item.why}"></button>`).join('')}</div>
    ${btn('plateDownload', full ? '保存原图' : '保存缩略图', 'coMain', 'download')}
    ${btn('plateJournal', '保存本期场记单', 'outline', 'notebook')}
    ${btn('office:ledger', '回到账本', 'plain', 'back')}</section>${tool('office:ledger', 'x', '回到账本', '', 'coDismiss')}</article>`
}

const getImage = async (src) => {
  const a = new Image()
  a.src = src
  await a.decode()
  return a
}
async function journal(g, r) {
  const c = r.c,
    report = c.result
  const n = c.frames.length
  const rows = Math.ceil(n / 2),
    width = 1560,
    height = rows * 495 + 684
  const photos = []
  for (let i = 0; i < n; i++) photos.push(await getImage((await resolveTake(g, c.day, i, c.frames[i])).src))
  const page = canvas(width, height, (p, w, h) => {
    p.fillStyle = '#f3f0e7'
    p.fillRect(0, 0, w, h)
    const dark = '#192d30',
      deep = '#384c50',
      red = '#b74b24'
    const label = (str, x, y, size, col = dark, a = 'left', weight = 600, max = 1360) =>
      txt(p, str, x, y, size, col, a, cn, weight, max)
    label('开机日   /   场记单', 70, 74, 35, deep)
    label('第 0' + (c.day + 1) + ' 期', w - 70, 74, 33, red, 'right')
    p.fillStyle = dark
    p.fillRect(70, 124, w - 140, 3)
    label(bill(c).name, 70, 207, 61, dark, 'left', 810, 1160)
    label(report.level + ' 分', w - 70, 209, 48, red, 'right')
    photos.forEach((img, i) => {
      const x = 70 + (i % 2) * 720,
        y = 280 + Math.floor(i / 2) * 495
      const destw = 700,
        desth = 394
      p.fillStyle = '#122329'
      p.fillRect(x, y, destw, desth)
      const k = Math.min(destw / img.width, desth / img.height)
      const iw = img.width * k,
        ih = img.height * k
      p.drawImage(img, x + (destw - iw) / 2, y + (desth - ih) / 2, iw, ih)
      const f = c.frames[i]
      label(pad(i + 1) + '   ' + stops[f.spot - 1].name, x, y + 433, 26, dark, 'left', 650, 420)
      label(f.why + ' / ' + f.photo.lens + ' mm', x + 700, y + 433, 23, deep, 'right', 500, 240)
    })
    if (n % 2) {
      const x = 790,
        y = 280 + (rows - 1) * 495
      p.fillStyle = '#e5e1d6'
      p.fillRect(x, y, 700, 394)
      label('创作方案', x + 37, y + 66, 27, red)
      label(bill(c).ideas[c.pitch], x + 37, y + 149, 39, dark, 'left', 650, 618)
      label(packages[c.team], x + 37, y + 227, 30, deep)
      label(contracts[c.deal] + '    /    ' + report.clock + ' 交片', x + 37, y + 313, 30, deep)
    }
    const y = h - 332
    p.fillStyle = dark
    p.fillRect(70, y - 14, w - 140, 2)
    label('Tim    /    ' + bill(c).ideas[c.pitch] + '    ·    ' + packages[c.team], 70, y + 56, 30)
    label(
      '李四维    /    ' +
        contracts[c.deal] +
        '    ·    本期现金变化 ' +
        signed(report.net) +
        ' 点    ·    应收 ' +
        report.carry +
        ' 点',
      70,
      y + 116,
      30,
    )
    label(
      report.clock +
        ' 交付    ·    ' +
        report.name +
        '    ·    结余 ' +
        report.funds +
        ' 点    ·    信任 ' +
        report.trust +
        '    ·    精力 ' +
        report.energy,
      70,
      y + 186,
      30,
      red,
    )
    label(
      '影视飓风非官方同人游戏    /    游戏内取景    /    经营数据和项目均为虚构',
      70,
      h - 59,
      24,
      deep,
      'left',
      500,
    )
  })
  if (g.reopened === r)
    downloadUrl(page.toDataURL('image/jpeg', 0.948), '开机日-场记单-' + pad(c.day + 1) + '.jpg')
}
export function pastCommand(g, key, n, extra) {
  if (key === 'revisit') {
    revisit(g, n, extra === undefined ? 0 : +extra).catch(() =>
      g.hud.hint('无法读取底片，请重开账本', 'album'),
    )
    return true
  }
  const r = g.reopened
  if (!r) return false
  if (key === 'plateDownload')
    downloadUrl(
      r.src,
      '开机日-第' + (r.c.day + 1) + '期-' + pad(r.index + 1) + (r.full ? '' : '-预览') + '.jpg',
    )
  else if (key === 'plateJournal') journal(g, r).catch(() => g.hud.hint('场记单未能保存', 'download'))
  else if (key === 'close') g.companyBook('ledger')
  else return false
  return true
}
