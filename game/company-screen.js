import { actions, duty, partners, bill, contracts, timeLabel, packages } from './company-plan.js'
import { opinion } from './company-advice.js'
import { stops } from './stops.js'

// Painted onto the existing two physical review screens. Only the currently
// mounted thumbnails are held. The original album screen remains available.
export function companyScreen() {
  const images = new Map()
  const mint = '#8de5ce',
    white = '#f5f7f4',
    gold = '#ffc573',
    grey = '#adc0c5'
  return (G, g, rect, text, refresh, sheet) => {
    const c = G.firm,
      i = G.operator,
      day = bill(c)
    const k = duty(c, i)
    const frames = c.frames.length ? c.frames : day.shots.slice(0, 3).map((spot) => ({ spot }))
    const used = new Set(frames.map((f) => f.photo?.thumb))
    for (const id of images.keys()) if (!used.has(id)) images.delete(id)
    rect(0, 0, 1152, 648, '#122129')
    rect(0, 0, 1152, 70, '#1c333b')
    rect(29, 24, 21, 21, gold)
    text('今日通告    /    第 0' + (c.day + 1) + ' 期', 69, 35, 26, white)
    text('经营模拟', 951, 35, 19, grey)
    text(timeLabel(c.hours), 1048, 35, 25, mint)
    text(day.name, 34, 137, 43, white)
    text(
      k === 'report' ? c.result.name : partners[actions[k][0]].name + '   ·   ' + actions[k][2],
      823,
      139,
      27,
      gold,
    )
    const w = Math.min(530, (1090 - 15 * (frames.length - 1)) / frames.length)
    frames.forEach((f, j) => {
      const x = 32 + j * (w + 15),
        s = f.spot - 1
      rect(x, 203, w, 221, '#233a43')
      if (f.photo) {
        if (!images.has(f.photo.thumb)) {
          const photo = new Image()
          photo.onload = refresh
          images.set(f.photo.thumb, photo)
          photo.src = f.photo.thumb
        }
        const photo = images.get(f.photo.thumb)
        if (photo.naturalWidth) {
          const scale = Math.min(w / photo.naturalWidth, 221 / photo.naturalHeight)
          const dw = scale * photo.naturalWidth,
            dh = scale * photo.naturalHeight
          g.drawImage(photo, x + (w - dw) / 2, 203 + (221 - dh) / 2, dw, dh)
        }
      } else if (sheet?.naturalWidth) {
        const dw = Math.min(w, (221 * 16) / 9),
          dh = (dw * 9) / 16
        g.drawImage(
          sheet,
          (s % 5) * 288,
          Math.floor(s / 5) * 162,
          288,
          162,
          x + (w - dw) / 2,
          203 + (221 - dh) / 2,
          dw,
          dh,
        )
      }
      text(f.tall ? '竖版' : stops[s].name, x, 455, 21, white)
      text(f.photo ? '已拍' : '待拍', x + w - 45, 455, 19, f.photo ? mint : gold)
    })
    if (frames.length === 1) {
      text('本期安排', 610, 235, 24, mint)
      text(day.ideas[c.pitch], 610, 293, 31, white)
      text('制作组     ' + (packages[c.team] || '待定'), 610, 351, 24, grey)
    }
    rect(32, 498, 1088, 2, '#41565c')
    for (let j = 1; j <= 2; j++) {
      const x = j === 1 ? 32 : 600
      const vote = c.votes[j - 1]
      text(partners[j].name, x, 545, 25, j === 1 ? gold : mint)
      text(
        vote == null
          ? j === 1
            ? day.ideas[c.pitch] || '选题讨论'
            : contracts[c.deal] || '合作洽谈'
          : opinion(c, j, vote)[1],
        x + 104,
        545,
        24,
        white,
      )
    }
    rect(0, 590, 1152, 58, '#213640')
    text(
      '资金  ' + c.funds + '    /    信任  ' + c.trust + '    /    精力  ' + c.energy,
      33,
      619,
      22,
      white,
    )
    text('计划交片   ' + timeLabel(c.due), 853, 619, 21, grey)
  }
}
