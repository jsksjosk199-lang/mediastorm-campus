import { canvas, cn, en, mark, txt } from './kit.js'
import { archive, stops } from './stops.js'
import { times } from './story.js'

const number = (n) => String(n).padStart(2, '0')
const ink = '#212323',
  muted = '#646461',
  cream = '#f4f1e9',
  orange = '#df5322'
const colors = [orange, '#296b76', '#894e31', '#366345', '#81622a', '#364766', '#844334']
async function openStill(gallery, frame) {
  const image = new Image()
  image.src = await gallery.imageUrl(frame.id)
  try {
    await image.decode()
  } catch {
    image.src = frame.thumb
    await image.decode()
  }
  return image
}

// Use only the six photographs held by this save slot. No network request,
// account identifier, photo ID, or system clock is printed on the sheet.
export async function contactSheet(gallery, route, page, frames) {
  const tint = colors[page],
    cv = canvas(1620, 2160)
  const g = cv.getContext('2d')
  const block = (x, y, w, h, color = ink) => {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  const line = (s, x, y, px, color = ink, weight = 500, face = cn, right = false) =>
    txt(g, s, x, y, px, color, right ? 'right' : 'left', face, weight)
  g.imageSmoothingQuality = 'high'
  block(0, 0, 1620, 2160, cream)
  block(0, 0, 1620, 21, tint)
  mark(g, 109, 110, 62, tint)
  line('开机日   /   勘景本', 164, 110, 31, ink, 700)
  line('CONTACT SHEET     /     ' + number(page + 1) + '    OF    07', 1540, 110, 30, tint, 700, en, true)
  block(80, 169, 1460, 3)
  line(route.title, 76, 263, 90, ink, 850)
  line('06     STILLS', 1540, 258, 41, tint, 800, en, true)
  line('影视飓风园区漫游    ·    非官方同人游戏', 82, 353, 31, muted, 500)
  line('OPEN  FILM  CAMPUS', 1540, 354, 26, muted, 600, en, true)
  let lowRes = false
  for (let k = 0; k < frames.length; k++) {
    const photo = frames[k],
      index = route.marks[k]
    const scene = stops[index],
      x = 80 + 756 * (k % 2),
      y = 421 + Math.floor(k / 2) * 529
    const image = await openStill(gallery, photo)
    if (image.naturalWidth < 704) lowRes = true
    g.drawImage(image, x, y, 704, 396)
    block(x, y + 418, 67, 43, tint)
    line(number(index + 1), x + 14, y + 440, 30, cream, 700, en)
    line(scene.name, x + 85, y + 439, 32, ink, 700)
    line(
      times[photo.day][2] + '   ' + Math.round(photo.lens) + ' mm',
      x + 704,
      y + 440,
      25,
      muted,
      600,
      cn,
      true,
    )
    const src = archive[scene.source]
    const label = src
      ? src.name + '   ' + number(Math.floor(scene.time / 60)) + ':' + number(scene.time % 60)
      : '游戏内景'
    line(label, x, y + 490, 23, muted)
    line(
      'CAM  ' + number(k + 1) + '    /    ' + (photo.iris ? 'F' + photo.iris : '16:9'),
      x + 704,
      y + 490,
      23,
      muted,
      600,
      en,
      true,
    )
  }
  block(80, 2009, 1460, 3)
  for (let k = 0; k < 7; k++) block(80 + k * 40, 2071, 29, 26, k === page ? tint : '#d5d0c5')
  line('github.com/jsksjosk199-lang/mediastorm-campus', 1540, 2086, 28, ink, 600, en, true)
  const file = await new Promise((resolve) => cv.toBlob(resolve, 'image/jpeg', 0.95))
  if (!file) throw Error('JPEG export unavailable')
  return { file, lowRes }
}
