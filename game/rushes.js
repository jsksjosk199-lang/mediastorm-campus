// The two review screens show only local shots and real game statistics.
// A single 16:9 canvas feeds a solid display and two moving acoustic door leaves.
import { T, Batch, PI, texture, canvas, txt, cn, en } from './kit.js'
import { black, graphite, oak, white } from './materials.js'
import { places, people, roles } from './data.js'
import { stops } from './stops.js'
import { zones } from './story.js'
import { companyScreen } from './company-screen.js'
const width = 1152,
  height = 648
const order = [0, 1, 2, 16, 3, 11, 5, 6, 12, 7, 14, 4, 8, 9, 22, 25, 26, 19]
// Origin and full extents, metres. This is the rail directly above
// the two halves of the retracting screening wall.
export const doorHeader = Object.freeze([-20.505, 3.565, -14.412, 8.392, 0.118, 0.432])
export const railFace = doorHeader[2] + doorHeader[5] / 2
export const stools = Array.from({ length: 12 }, (_, i) => ({
  x: -21.932 + (i % 4) * 1.224,
  z: -9.511 + Math.floor(i / 4) * 1.286,
}))
const zero = (n) => String(n).padStart(2, '0')
const whiteText = '#f5f7fb',
  grey = '#adb2c7',
  cyan = '#87e2ff',
  pink = '#f96c8d'
function artwork(W) {
  const cv = canvas(width, height)
  const map = texture(cv),
    g = cv.getContext('2d')
  const rect = (x, y, w, h, col) => {
    g.fillStyle = col
    g.fillRect(x, y, w, h)
  }
  const text = (s, x, y, size = 14, col = whiteText, face = cn, weight = 600) =>
    txt(g, s, x, y, size, col, 'left', face, weight)
  const cut = (im, x, y, w, h) => {
    const k = Math.min(im.naturalHeight / h, im.naturalWidth / w)
    const sw = k * w,
      sh = k * h
    g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, y, w, h)
  }
  const photos = new Map()
  const office = companyScreen()
  let lastKey = '',
    page = -1,
    clear = false
  function refresh() {
    lastKey = ''
  }
  function paint(G) {
    const { p } = G,
      total = p.album.length,
      k = G.meet?.page || 0
    const sheet = document.getElementById('tourSheet')
    if (!sheet?.naturalWidth && !clear) {
      clear = true
      sheet?.addEventListener('load', refresh, { once: true })
    }
    if (G.operator && G.firm) {
      office(G, g, rect, text, refresh, sheet)
      map.needsUpdate = true
      return
    }
    const incoming = p.album.slice(0, 18),
      exists = new Set(incoming.map((p) => p.id))
    for (const id of photos.keys()) if (!exists.has(id)) photos.delete(id)
    for (const { id, thumb } of incoming) {
      if (photos.has(id)) continue
      const im = new Image()
      im.onload = refresh
      photos.set(id, im)
      im.src = thumb
    }
    rect(0, 0, width, height, '#11141e')
    rect(0, 0, width, 49, '#1d202c')
    rect(23, 20, 9, 9, pink)
    text('样片回看', 46, 26, 19)
    text(k ? '同事到场' : '素材总览', 169, 26, 16, cyan)
    if (k) {
      text('到场 ' + zero(G.meet.team.length) + ' / 12', 969, 26, 16, grey)
      const team = G.meet.team
      for (let i = 0; i < 12; i++) {
        const member = team[i]
        const x = 18 + (i % 4) * 281,
          y = 68 + Math.floor(i / 4) * 178
        rect(x, y, 270, 166, '#1b1e2b')
        text(zero(i + 1), x + 13, y + 22, 15, '#98a7bd', en)
        if (!member) {
          text('空位', x + 109, y + 74, 18, '#777d91')
          continue
        }
        const tag = member.job
        text(member.name, x + 19, y + 82, 30)
        text(tag, x + 20, y + 121, 17, cyan)
        const ix = people.findIndex((v) => v.id === member.id)
        const pic = G.faces[ix]
        if (pic) {
          if (!member.portrait) {
            member.portrait = new Image()
            member.portrait.onload = refresh
            member.portrait.src = pic
          }
          if (member.portrait.naturalWidth) g.drawImage(member.portrait, x + 136, y + 23, 117, 117)
        }
      }
    } else {
      text(
        '照片 ' +
          zero(total) +
          '      短片 ' +
          zero(p.films.length) +
          '      到访 ' +
          zero(p.visits.length) +
          ' / ' +
          places.length,
        802,
        26,
        16,
        grey,
      )
      for (let i = 0; i < 18; i++) {
        const id = order[i],
          card = stops[id],
          x = 19 + Math.floor(i / 6) * 377,
          y = 59 + (i % 6) * 91
        const img = incoming[i],
          shot = img && photos.get(img.id)
        const seen = p.visits.includes(places[card.pl].id)
        rect(x - 2, y, 362, 86, i % 2 ? '#141621' : '#191c27')
        if (shot?.naturalWidth) cut(shot, x + 4, y + 9, 119, 68)
        else if (sheet?.naturalWidth)
          g.drawImage(sheet, (id % 5) * 288, Math.floor(id / 5) * 162, 288, 162, x + 4, y + 9, 119, 68)
        else rect(x + 4, y + 9, 119, 68, i % 2 ? '#324a66' : '#55667b')
        rect(x + 96, y + 71, 27, 6, img ? cyan : pink)
        text(img ? zones[img.area] || '园区航拍' : card.name, x + 139, y + 27, 16)
        text(img ? roles[img.role].name : places[card.pl].floor, x + 139, y + 58, 14, grey)
        text(
          img ? img.lens + ' mm' : seen ? '已去过' : '待拍',
          x + 287,
          y + 58,
          13,
          img || seen ? cyan : grey,
        )
        text(zero(i + 1), x + 317, y + 24, 13, '#b8bdd5', en)
      }
    }
    rect(0, 609, width, 39, '#232432')
    text('OPEN FILM CAMPUS', 21, 629, 14, whiteText, en)
    text('开机日    /    ' + (k ? '片场合照' : '本地相册与推荐机位'), 223, 629, 14, grey)
    text('同事 ' + p.met.length + ' / 12      胶卷 ' + p.reels.length + ' / 6', 921, 629, 15, cyan)
    map.needsUpdate = true
  }
  W.updateRushes = (G) => {
    const e = G.camera.position
    if (!G.meet && (e.x > -7 || e.z > 21 || e.x < -33 || e.y > 8.9 || e.z < -16)) return
    const p = G.p
    const next = [
      G.operator || 0,
      G.operator ? p.company.moves.length : 0,
      p.album.length,
      p.stamp,
      p.films.length,
      p.met.length,
      p.reels.length,
      p.visits.length,
    ].join('.')
    const tab = G.meet?.page || 0
    if (next !== lastKey || tab !== page) {
      lastKey = next
      page = tab
      paint(G)
    }
  }
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}
export function installScreens(W) {
  const b = new Batch(W.scene, '看片会 · 看片屏和木凳')
  b.shadow = false
  const screen = artwork(W)
  b.at(-16.362, 1.759, 1.219, -PI / 2, () => {
    b.round(0, 0, 0, 3.482, 1.968, 0.066, black)
    b.plane(0, 0, 0.036, 3.432, 1.931, 0, 0, screen)
    b.lit(1.66, -0.973, 0.035, 0.016, 0.005, 0.003, 0x9acdd6)
  })
  // Birch stools, with slotted storage and a white pull-out front.
  for (const { x, z } of stools) {
    b.at(x, 0.008, z, 0, () => {
      b.box(0, 0.044, 0, 0.496, 0.073, 0.478, 0x353430)
      b.box(0, 0.436, 0, 0.536, 0.043, 0.543, oak)
      for (const i of [-1, 1]) {
        b.box(i * 0.251, 0.229, 0, 0.036, 0.41, 0.529, 0xca9e73)
        b.box(0, 0.228, i * 0.234, 0.463, 0.375, 0.029, white)
        b.box(0, 0.378, i * 0.249, 0.143, 0.024, 0.009, graphite)
      }
      b.box(0, 0.032, 0, 0.481, 0.029, 0.528, 0xba8958)
      b.shade(0, 0, 0.978, 0.873, 0.021)
    })
    W.space.add(x, z, 0.53, 0.53, 0.465)
  }
  // The soft landing mat sits beyond the curved slide.
  b.round(-23.364, 0.015, -0.041, 1.284, 0.022, 1.057, 0x9baba8)
  b.box(-23.364, 0.029, -0.041, 1.221, 0.003, 0.995, 0xc2d0cb)
  W.screeningFurniture = [b.finish()]
  // Movable seats keep their own contact shadow when present. Baking
  // them into the planks would leave a grid of marks in the empty atrium.
  W.screeningFurniture[0].userData.noBake = true
  return screen
}
export function hangHalf(b, sign, screen) {
  const x = -sign * 0.631
  b.box(x, 1.696, 0.073, 1.742, 1.981, 0.043, black)
  b.plane(x, 1.696, 0.098, 1.726, 1.944, 0, 0, screen, {
    x: sign === -1 ? 0 : 1024,
    y: 0,
    W: 1024,
    H: 2048,
  })
}
