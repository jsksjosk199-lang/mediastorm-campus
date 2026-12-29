import { guests, lobbyX, pedestalZ } from './call.js'

export const exchangeKeys = ['duo', 'tim-pov', 'siwei-pov']
export const rigs = [
  { button: '双人照', label: 'Tim 和李四维', film: '同框', angles: ['双人', '大厅'], lenses: [38, 23] },
  {
    button: 'Tim 机位',
    label: '给李四维拍照',
    film: '李四维',
    angles: ['近景', '样卡', '半身'],
    lenses: [82, 114, 57],
  },
  {
    button: '李四维机位',
    label: '给 Tim 拍照',
    film: 'Tim',
    angles: ['近景', '摄影机', '半身'],
    lenses: [82, 114, 57],
  },
]
export const rigCode = [9, 7, 8]
export function exchangeMark(i, k = 0) {
  if (!rigs[i]?.lenses[k]) return ''
  return '#' + exchangeKeys[i] + (k ? '-' + (k + 1) : '')
}
export function readExchange(mark) {
  const m = /^#(duo|tim-pov|siwei-pov)(?:-([23]))?$/.exec(mark)
  if (!m) return null
  const i = exchangeKeys.indexOf(m[1]),
    k = +(m[2] || 1) - 1
  return rigs[i].lenses[k] ? [i, k] : null
}

// Even on touch devices the area inside the four white marks is the
// complete print. The live scene continues beyond the crop in the finder.
export function boothSize(w, h, availableHeight, portrait) {
  const ratio = portrait ? 4 / 5 : 3 / 2
  const short = availableHeight < 436 && w > 500
  const margin = Math.max(6, Math.min(19, Math.round(0.017 * w)))
  const top = short ? 9 : 70
  const foot = short ? 9 : availableHeight < 590 ? 122 : 147
  const maxH = Math.max(98, availableHeight - top - foot)
  const maxW = Math.max(90, w - 2 * (short ? (w < 690 ? 104 : 123) : margin))
  const height = Math.min(maxH, maxW / ratio)
  const width = height * ratio
  const y = top + (maxH - height) * 0.5
  const x = (w - width) * 0.5
  return { width, height, x, y, rise: (y * 2 + height) / h - 1, short }
}

export function rigCamera(i, k = 0) {
  const row = rigs[i]
  const lens = row.lenses[k]
  const sensor = i ? 30 : 24
  const rad = 2 * Math.atan(sensor / (lens * 2))
  let x = lobbyX,
    y = 1.22,
    z = 7.78
  let targetX = x,
    targetY = 1.014
  if (i) {
    const li = i === 1
    const person = guests[2 - i]
    const offset = li ? -1 : 1
    x = person.x + 0.543 * offset
    y = li ? 1.617 : 1.588
    z = 6.507
    targetX = person.x + (li ? 0.019 : -0.021)
    targetY = li ? 1.483 : 1.515
    if (k === 1) {
      targetX = person.x + (li ? -0.095 : -0.162)
      targetY = li ? 1.208 : 1.095
      y = targetY + 0.032
    } else if (k === 2) {
      targetY = li ? 1.34 : 1.362
      y = 1.411
    }
  } else if (k === 1) {
    y = 1.585
    targetY = 1.611
  }
  const dx = x - targetX,
    dz = z - pedestalZ - 0.012
  return {
    x,
    y,
    z,
    yaw: Math.atan2(dx, dz),
    pitch: Math.atan2(y - targetY, Math.hypot(dx, dz)),
    lens,
    rad,
    printFov: (rad * 180) / Math.PI,
    ratio: i ? 4 / 5 : 3 / 2,
    cleanSet: true,
  }
}

export function boothAim(cam, box, h) {
  cam.fov = (Math.atan((Math.tan(cam.rad / 2) * h) / box.height) * 360) / Math.PI
  cam.rise = box.rise
  return cam
}
