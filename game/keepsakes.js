import { T, V, PI, TAU, canvas, texture, txt, cn, en } from './kit.js'
import { porcelain, white, steel, aluminium, black, graphite, oak } from './materials.js'
import { pocketWall } from './pocket-phones.js'
import { wallX, wallZ } from './archive-wall.js'
import { $, kicker, btn, tool } from './hud.js'

const H = PI / 2,
  gilt = 0xcaa569,
  navy = 0x182942
const origin = { x: wallX, z: wallZ }
function chroma(g, w, h, i) {
  // Three original prints stand in until the player chooses photographs.
  const colors = [
    ['#abd5d6', '#255661', '#ee6649'],
    ['#f5e7bf', '#195168', '#ef6333'],
    ['#d2dfeb', '#37455f', '#ef9647'],
  ][i]
  g.fillStyle = colors[0]
  g.fillRect(0, 0, w, h)
  g.fillStyle = colors[1]
  if (i === 0) {
    g.fillRect(0, 0.458 * h, w, 0.542 * h)
    g.fillStyle = colors[0]
    for (let k = 0; k < 7; k++) {
      g.fillRect((k * w) / 7 + w * 0.016, h * 0.507, w * 0.119, h * 0.249)
      g.fillRect((k * w) / 7 + w * 0.016, h * 0.808, w * 0.119, h * 0.062)
    }
    g.fillStyle = colors[2]
    g.fillRect(0, h * 0.311, w, h * 0.147)
    for (let k = 0; k < 9; k++) {
      g.beginPath()
      g.moveTo((k * w) / 9, h * 0.362)
      g.lineTo((w * (k + 0.84)) / 9, h * 0.362)
      g.lineTo((w * (k + 0.055)) / 9, h * 0.437)
      g.fillStyle = colors[0]
      g.fill()
    }
  } else if (i === 1) {
    for (let k = 0; k < 3; k++) {
      g.fillStyle = k === 1 ? colors[0] : colors[1]
      g.beginPath()
      g.arc(w * 0.5, h * 0.501, h * (0.404 - 0.116 * k), 0, TAU)
      g.fill()
    }
    g.fillStyle = colors[2]
    g.beginPath()
    g.arc(w * 0.56, h * 0.421, h * 0.061, 0, TAU)
    g.fill()
    g.fillRect(w * 0.103, h * 0.147, w * 0.049, h * 0.053)
  } else {
    g.fillStyle = colors[2]
    g.beginPath()
    g.arc(w * 0.734, h * 0.306, h * 0.206, 0, TAU)
    g.fill()
    for (let j = 0; j < 4; j++) {
      g.beginPath()
      g.moveTo(0, h)
      g.globalAlpha = 0.4 + j * 0.18
      for (let k = 0; k <= 44; k++)
        g.lineTo(
          (k * w) / 44,
          h * (0.457 + 0.148 * j + 0.083 * Math.cos(k * 0.243 + j * 4) + 0.035 * Math.cos(k * 0.541)),
        )
      g.lineTo(w, h)
      g.closePath()
      g.fillStyle = colors[1]
      g.fill()
    }
    g.globalAlpha = 1
  }
}
function print(b, x, k) {
  const sheet = canvas(512, 288),
    g = sheet.getContext('2d'),
    map = texture(sheet)
  const mat = new T.MeshBasicMaterial({ map, toneMapped: false })
  chroma(g, 512, 288, k)
  b.at(
    x,
    0.297,
    0.124,
    0,
    () => {
      b.box(0, 0, 0, 0.769, 0.542, 0.041, navy)
      b.box(0, 0.006, 0.022, 0.655, 0.399, 0.009, porcelain)
      for (let s of [-1, 1]) {
        b.box(s * 0.384, 0, 0.016, 0.031, 0.571, 0.051, gilt)
        b.box(0, s * 0.271, 0.016, 0.782, 0.03, 0.051, gilt)
        b.box(s * 0.362, 0, 0.026, 0.007, 0.523, 0.012, 0x958562)
      }
      b.text(
        0,
        -0.228,
        0.025,
        0.425,
        0.027,
        0,
        ['01   /   THE COURTYARD', '02   /   ON SET', '03   /   AFTER HOURS'][k],
        '#e3c698',
        null,
        { font: en, res: 217, weight: 600 },
      )
      b.plane(0, 0.006, 0.032, 0.619, 0.348, 0, 0, mat)
    },
    1,
    -0.23,
  )
  let last = 0
  return (still, G) => {
    const id = still?.id || 0
    if (id === last) return
    last = id
    chroma(g, 512, 288, k)
    map.needsUpdate = true
    if (!id) return
    const image = new Image()
    image.onload = () => {
      if (id !== last) return
      g.drawImage(image, 0, 0, 512, 288)
      map.needsUpdate = true
      G.redraw = true
    }
    image.src = still.thumb
  }
}
export function keepsakes(W, b) {
  // In the wide view the plaster continues past the second-row outlet.
  // Use one interval for both the visible wall and the collision hull.
  const extra = 0.523,
    length = 2.974 + extra
  const prints = []
  b.at(origin.x, 0, origin.z, -H, () => {
    b.box(-extra / 2, 1.896, -0.049, length, 3.789, 0.122, 0xc3c7c7)
    b.lit(0, 2.417, 0.087, 2.819, 0.031, 0.04, 0xfffcf2)
    b.box(0, 2.456, 0.071, 2.931, 0.067, 0.16, aluminium)
    W.shelfLight = pocketWall(b)
    for (let i = 0; i < 3; i++) prints.push(print(b, (i - 1) * 0.887, i))
    b.shade(0, 0.122, 2.812, 0.646, 0.019)
  })
  W.space.wall(origin.x - 0.054, origin.z - extra / 2, 0.304, length - 0.013, 3.782)
  b.at(-10.151, 0, -14.474, 0.109, () => {
    for (let j = 0; j < 5; j++) {
      b.box(0, 0.308, 0.033 * j, 0.482, 0.597, 0.031, gilt, 0, -0.081)
      b.box(0, 0.308, 0.033 * j + 0.019, 0.436, 0.556, 0.011, navy, 0, -0.081)
    }
    b.box(0, 0.319, 0.161, 0.385, 0.437, 0.007, white, 0, -0.081)
    b.rod(-0.152, 0.414, 0.172, -0.06, 0.212, 0.191, 0.014, graphite)
    b.rod(-0.06, 0.212, 0.191, 0.143, 0.448, 0.173, 0.019, 0x008378)
    b.cyl(0.017, 0.358, 0.18, 0.127, 0.042, 0.127, 0xf48656, 0, H)
    b.box(0.061, 0.599, 0.12, 0.271, 0.067, 0.111, 0xb83331, 0, 0, -0.137)
    b.box(0.182, 0.468, 0.166, 0.07, 0.265, 0.024, 0xaf3124, 0.056, 0, -0.18)
  })
  b.at(-10.497, 0, -14.179, -0.162, () => {
    // A pile of orange fabric props and a visitors' note.
    b.shade(0, 0, 1.122, 1.21)
    b.ball(0, 0.223, 0, 0.532, 0.452, 0.51, 0xe6792d)
    for (const i of [-1, 1]) {
      b.roll(0.032 * i, 0.481, 0.012, 0.093, 0.166, 0.038, 0x779537, 0.146, 0.15, -0.492 * i)
      b.ball(i * 0.181, 0.079, 0.288, 0.161, 0.139, 0.169, 0xda6322)
      b.rod(i * 0.18, 0.122, 0.282, i * 0.21, 0.188, 0.279, 0.018, 0x517533)
    }
    b.box(0.037, 0.714, -0.111, 0.238, 0.297, 0.014, white, 0, -0.217)
    b.box(0.037, 0.547, -0.093, 0.011, 0.427, 0.015, oak, 0, -0.217)
    b.sign(
      0.037,
      0.714,
      -0.101,
      0.223,
      0.281,
      0,
      (g, w, h) => {
        g.fillStyle = '#f4f8f9'
        g.fillRect(0, 0, w, h)
        txt(g, '写给下一班', w * 0.5, h * 0.21, h * 0.101, '#285a7f')
        for (const [n, line] of [
          '镜头盖收进包里。',
          '电池充好了。',
          '窗边的光很好，',
          '记得留一张照片。',
        ].entries())
          txt(g, line, w * 0.5, h * (0.416 + n * 0.115), h * 0.085, '#34383a', 'center', cn, 467)
      },
      { rx: -0.217, res: 208, basic: false },
    )
  })
  W.space.add(-10.438, -14.297, 0.885, 0.827, 0.842)
  W.updatePrints = (G) => {
    const { x, y, z } = G.camera.position
    if (x < -23 || z < -19 || z > 0 || y > 5) return
    const p = G.p
    for (let k = 0; k < 3; k++)
      prints[k](
        p.album.find((o) => o.id === p.wall[k]),
        G,
      )
  }
}

export const Prints = {
  printRoom(id) {
    this.open('prints')
    const p = this.p
    const mounted = p.wall.indexOf(id)
    this.printSlot = mounted >= 0 ? mounted : Math.max(0, p.wall.indexOf(null))
    this.printID = p.album.find((a) => a.id === id)?.id ?? p.album[0]?.id ?? null
    this.printPage()
  },
  printPage() {
    const el = $('overlay'),
      p = this.p,
      index = this.printSlot
    el.className = 'watchback prints'
    el.hidden = false
    const saved = p.wall[index],
      photo = this.gallery.find(this.printID)
    const tabs = p.wall
      .map((id, i) => btn('frameChoice:' + i, '相框 ' + (i + 1), index === i ? 'active' : ''))
      .join('')
    const reel = p.album
      .map(
        (f) =>
          `<button class="wallPick ${f.id === this.printID ? 'picked' : ''}" data-act="printSelect:${f.id}" aria-label="选择${this.gallery.title(f)}"><img src="${f.thumb}" alt="">${p.wall.includes(f.id) ? '<b>' + (1 + p.wall.indexOf(f.id)) + '</b>' : ''}</button>`,
      )
      .join('')
    el.innerHTML = `<div class="watchTop">${kicker('album', '主楼  /  你的作品墙')}${tool('close', 'x', '返回')}</div>
   <div class="printShelf">
    <nav class="tabs">${tabs}</nav>
    ${photo ? `<div id="wallStrip">${reel}</div>` : '<p>这里有三个金边相框，拍下照片后就能换上你的作品。</p>'}
    <div class="printActions">
     ${photo ? btn('stills', '相册', 'outline', 'album') : btn('close', '回到园区', 'outline', 'walk')}
     ${saved ? btn('frameClear', '取下', 'outline') : ''}
     ${photo ? btn('frameSet', saved === this.printID ? '已挂好' : '放进相框', 'primary', 'check', 'E') : btn('photo', '去拍照', 'primary', 'camera', 'F')}
    </div>
   </div>`
    const cursor = el.querySelector('.picked')
    if (cursor)
      $('wallStrip').scrollLeft =
        cursor.offsetLeft - ($('wallStrip').clientWidth - cursor.clientWidth) * 0.5
    this.printCamera()
    this.cameraPose(0, true)
    this.redraw = true
  },
  printCamera() {
    const r = this.camera.aspect,
      w = innerWidth,
      h = innerHeight
    const mobile = r < 1.08
    const showAll = r >= 1.12
    const pos = V(-11.614, 0.975, origin.z + 0.014)
    const target = V(
      -9.684,
      mobile ? 0.103 : 0.031,
      origin.z + (showAll ? 0 : (this.printSlot - 1) * 0.886),
    )
    if (!showAll) pos.z = target.z
    this.focus = this.lookBetween(
      pos,
      target,
      showAll ? Math.max(39, 79 / r) : Math.max(43, Math.min(81, 33 / r)),
    )
    this.printSize = w + '-' + h
  },
  printAction(key, n) {
    if (key === 'framePrint' && this.mode === 'still') {
      this.printRoom(n)
      return true
    }
    if (this.mode !== 'prints') return false
    const p = this.p
    if (key === 'frameChoice' && [0, 1, 2].includes(n)) this.printSlot = n
    else if (key === 'frameTurn') this.printSlot = (this.printSlot + 3 + n) % 3
    else if (key === 'printSelect' && this.gallery.find(n)) this.printID = n
    else if (key === 'frameClear') {
      p.wall[this.printSlot] = null
      this.keep()
    } else if (key === 'frameSet' && this.printID) {
      const at = p.wall.indexOf(this.printID)
      if (at !== -1) p.wall[at] = p.wall[this.printSlot]
      p.wall[this.printSlot] = this.printID
      this.keep()
      this.hud.hint('已挂到主楼器材区 · 相框 ' + (this.printSlot + 1), 'album', 2280)
    } else return false
    this.printPage()
    return true
  },
}
