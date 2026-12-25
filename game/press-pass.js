import { canvas, texture, txt, en, cn, T } from './kit.js'
import { people, roles } from './data.js'

// Small printed passes share the same atlas and avatar rig as the roster.
// A fitting repaints the players. A sitting only changes the selected badge.
const width = 192,
  height = 250,
  cols = 6,
  rows = 3
// The ID and its UVs are also computed in a worker, without a canvas.
const sheet = typeof document !== 'undefined' ? canvas(cols * width, rows * height) : null
export const passes = sheet && texture(sheet)
if (passes) passes.flipY = false
const ctx = sheet?.getContext('2d')
const crew = [...roles, ...people]
const number = (a) => crew.findIndex((d) => (a.en ? d.en === a.en : d.id === a.id))
export function printPass(a, image, sitting = false) {
  if (!ctx || a.desk) return
  const n = number(a)
  if (n < 0) return
  const x = (n % cols) * width,
    y = Math.floor(n / cols) * height
  const stripe = new T.Color(a.coat).lerp(new T.Color(0x16262b), 0.42).getStyle()
  const name = a.byline || a.name
  const g = ctx
  g.save()
  g.translate(x, y)
  g.fillStyle = '#efeee5'
  g.fillRect(0, 0, width, height)
  g.fillStyle = stripe
  g.fillRect(0, 0, width, 50)
  txt(g, '开 机 日', 14, 28, 20, '#fbf9ef', 'left', cn)
  txt(g, 'CREW', 177, 29, 16, '#fff3ce', 'right', en)
  g.fillStyle = '#bdc8cc'
  g.fillRect(12, 60, 76, 104)
  if (image) {
    g.save()
    g.beginPath()
    g.rect(12, 60, 76, 104)
    g.clip()
    if (sitting) g.drawImage(image, 8, 60, 84, 105)
    else g.drawImage(image, -21, 59, 142, 142)
    g.restore()
  }
  txt(g, name, 101, 83, 23, '#151f22', 'left', cn, 700, 82)
  txt(g, a.job || '体验者', 102, 117, 16, stripe, 'left', cn, 600, 79)
  txt(g, 'STUDIO', 102, 148, 12, '#565f64', 'left', en, 400)
  g.fillStyle = '#3a403f'
  for (let j = 0; j < 37; j++) g.fillRect(15 + j * 4.42, 181, 1 + ((j * 65 + n * 9) % 7) * 0.38, 30)
  txt(g, 'FILM    /    ' + String(n + 1).padStart(3, '0'), 15, 229, 14, '#404649', 'left', en, 600)
  txt(g, '通行证', 178, 228, 13, stripe, 'right', cn, 500)
  g.restore()
  passes.needsUpdate = true
}
export function cardFront(m, a) {
  const n = number(a)
  if (n < 0) return
  // The portrait loader owns the atlas. Mounting the badge geometry after
  // image decoding must not print an empty grey rectangle over a photo.
  const first = m.n
  m.badge = { first, n }
  for (const y of [1, -1]) for (const x of [-1, 1]) m.vert(x * 32, y * 42, 2.17, 0xfafaf9)
  m.i.push(first, first + 2, first + 1, first + 1, first + 2, first + 3)
}
export function printUV(m, attr) {
  if (!m.badge) return
  const { first, n } = m.badge
  for (let i = 0; i < 4; i++) {
    const x = ((n % cols) + 0.018 + (i % 2) * 0.964) / cols
    const y = (Math.floor(n / cols) + 0.013 + Math.floor(i / 2) * 0.974) / rows
    attr.setXYZW(first + i, x, y, 1, 1)
  }
}
