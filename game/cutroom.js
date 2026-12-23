import { T, PI, canvas, texture, random, txt, cn } from './kit.js'
import { white, black, graphite, steel, glowWhite } from './materials.js'
import { filters } from './gallery.js'
import { zones } from './story.js'

const WHITE = '#f3f6fa',
  dim = '#c0c6cc'

// A pair of real, player-driven displays. Nothing is fetched over the network.
function screens(W, b) {
  const count = 3
  const surfaces = []
  for (let k = 0; k < 2; k++) {
    const cv = canvas(800, 450)
    const map = texture(cv)
    const mat = new T.MeshBasicMaterial({ map, toneMapped: false })
    surfaces.push({ cv, map, mat, g: cv.getContext('2d') })
  }
  function paint(item, images, idx, grade) {
    const { g, map } = item
    const r = random(1249)
    const block = (x, y, w, h, bg) => {
      g.fillStyle = bg
      g.fillRect(x, y, w, h)
    }
    const line = (msg, x, y, size = 12, c = dim) => txt(g, msg, x, y, size, c, 'left', cn, 600)
    const preview = (i, x, y, w, h) => {
      const o = images[i]
      if (o?.image?.naturalWidth) {
        g.save()
        if (grade) g.filter = filters[grade] || 'none'
        g.drawImage(o.image, x, y, w, h)
        g.restore()
      } else {
        const top = g.createLinearGradient(x, y, x, y + h)
        top.addColorStop(0, '#5d9fb9')
        top.addColorStop(0.62, '#eecc91')
        top.addColorStop(1, '#314863')
        block(x, y, w, h, top)
        g.fillStyle = '#fff5b7'
        g.beginPath()
        g.arc(x + w * 0.723, y + h * 0.41, h * 0.105, 0, PI * 2)
        g.fill()
        for (let j = 0; j < 3; j++) {
          g.fillStyle = ['#53778a', '#405969', '#243e50'][j]
          g.beginPath()
          g.moveTo(x, y + h)
          for (let q = 0; q <= 11; q++)
            g.lineTo(
              x + (w * q) / 11,
              y + h * (0.57 + 0.105 * j - 0.13 * Math.sin(q * 1.123 + j * 3.72) - r() * 0.133),
            )
          g.lineTo(x + w, y + h)
          g.fill()
        }
      }
    }
    const right = surfaces[1] === item
    block(0, 0, 800, 450, '#181b20')
    if (right) {
      preview(idx, 0, 0, 800, 450)
      block(21, 19, 119, 29, '#1719219e')
      line(images.length ? '00:00:0' + idx * 3 + ':00' : 'PREVIEW', 31, 34, 16, WHITE)
      map.needsUpdate = true
      return
    }
    block(0, 0, 800, 25, '#2e3038')
    line('开机日     /     素材     组接     调色     声音     输出', 13, 13, 12, WHITE)
    line('POST     03', 702, 13)
    block(4, 30, 183, 207, '#252930')
    block(194, 30, 367, 207, '#121419')
    block(569, 30, 226, 207, '#282a30')
    line('素材箱', 15, 45, 13, WHITE)
    for (let j = 0; j < 3; j++) {
      const y = 63 + j * 54
      const img = images[j]
      if (j === idx) block(6, y - 5, 178, 50, '#475468')
      preview(j, 13, y, 70, 40)
      line(img ? zones[img.area] || '园区航拍' : 'TAKE   0' + (j + 1), 93, y + 9, 12, WHITE)
      line(img ? img.lens + ' mm' : '00:00:03', 93, y + 29, 11, dim)
    }
    preview(idx, 223, 39, 307, 173)
    line('00:00:0' + idx * 3 + ':00        ◀      Ⅱ      ▶', 277, 224, 12, '#add3ec')
    line('RGB       /       波形图', 580, 47, 12, WHITE)
    for (let j = 0; j < 7; j++) block(580, 64 + j * 25, 206, 1, '#4b5358')
    for (let i = 0; i < 3; i++) {
      const tint = ['#fb6f677c', '#65e39c84', '#60c3f682'][i]
      for (let j = 0; j < 189; j++) {
        const h = (52 + 16 * i) * (0.722 + 0.4 * Math.sin(j * 0.117 + i * 0.2)) * (0.71 + r() * 0.577)
        block(586 + j, 206 - h, 0.93, h, tint)
      }
    }
    block(5, 243, 790, 196, '#262932')
    for (let i = 0; i < 19; i++) {
      const x = 97 + i * 37
      line('0' + Math.floor(i / 2), x, 258, 10)
      block(x, 268, 1, 167, '#43464e')
    }
    for (let j = 0; j < 5; j++) {
      const y = 280 + j * 30
      block(7, y, 80, 26, '#373d48')
      line(j < 3 ? 'V' + (3 - j) : 'A' + (j - 2), 19, y + 14, 13)
      for (let i = 0; i < count; i++) {
        const x = 98 + i * 221
        if (j === 0 && i === 1) continue
        block(x, y, j === 0 ? 133 : 218, 26, ['#9378c4', '#4a6e99', '#4f82af', '#206c60', '#2a8566'][j])
        if (j < 3) {
          if (j === 2) preview(i, x, y, 47, 26)
          line(
            (j === 0 ? 'TITLE   ' : j === 1 ? 'COLOR  ' : 'TAKE   ') + '0' + (i + 1),
            x + 61,
            y + 13,
            11,
            WHITE,
          )
        } else
          for (let p = 0; p < 214; p += 2) {
            const h = 2 + r() * 10
            block(x + p, y + 13 - h, 1.1, h * 2, '#99e7a1b3')
          }
      }
    }
    block(104 + idx * 221, 257, 2, 180, '#ff725b')
    map.needsUpdate = true
  }
  let last = '',
    cursor = -1,
    images = [],
    tone = 0,
    stamp = 0
  const draw = () => surfaces.forEach((item) => paint(item, images, Math.max(0, cursor), tone))
  draw()
  W.updateCuts = (G) => {
    const p = G.p,
      pt = G.camera.position
    if (pt.x < 11 || pt.z > 5 || pt.z < -20 || pt.y > 6.7) return
    const movie = p.films.find((f) => f.id === p.cut)
    const current = G.mode === 'edit' ? G.order : movie?.ids || p.shots.filter(Boolean)
    const ids = current.length ? current : p.album.slice(0, count).map((a) => a.id)
    tone = G.mode === 'edit' ? G.grade : movie?.grade || 0
    const next = ids.join('.') + '-' + tone
    const index = (G.mode === 'edit' ? G.editCursor : Math.floor(G.t / 3)) % Math.max(ids.length, 1)
    if (next !== last) {
      last = next
      stamp++
      const tick = stamp
      images = ids.slice(0, 3).map((id) => {
        const photo = p.album.find((a) => a.id === id)
        if (!photo) return null
        const image = new Image()
        image.onload = () => {
          if (tick === stamp) {
            draw()
            G.redraw = true
          }
        }
        image.src = photo.thumb
        return { image, lens: photo.lens, area: photo.area }
      })
      cursor = index
      draw()
    } else if (index !== cursor) {
      cursor = index
      draw()
    }
  }
  return surfaces
}
export function cutStation(W, b, sz) {
  const panel = screens(W, b)
  b.at(-0.448, 0.76, -sz + 0.859, 0, () => {
    for (let j = 0; j < 2; j++) {
      const k = j * 2 - 1
      b.at(0.403 * k, 0, -0.032, -0.219 * k, () => {
        b.round(0, 0.012, 0, 0.249, 0.022, 0.198, 0xe6e6de)
        b.round(0, 0.026, -0.003, 0.243, 0.009, 0.187, 0xdddeda)
        b.round(0, 0.112, -0.063, 0.105, 0.179, 0.028, 0xd7d8d4, 0, -0.147)
        b.round(0, 0.209, -0.075, 0.095, 0.057, 0.076, 0xc6c9c5)
        b.metal(() => {
          b.box(0, 0.186, -0.049, 0.078, 0.278, 0.024, 0xebeee9, 0, -0.047)
          b.box(0, 0.134, -0.066, 0.041, 0.026, 0.038, 0x899394)
        })
        b.round(0, 0.369, 0, 0.806, 0.468, 0.039, 0xdde0df)
        b.box(0, 0.371, 0.018, 0.802, 0.461, 0.009, black)
        b.plane(0, 0.371, 0.0232, 0.787, 0.443, 0, 0, panel[j].mat)
        b.lit(0.376, 0.142, 0.023, 0.004, 0.002, 0.002, 0x8fbf73)
      })
    }
    // Transport controls, editing keyboard and a jog wheel.
    b.round(0.066, 0.009, 0.316, 0.448, 0.018, 0.158, 0xd3d0c8, 0, 0.035)
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 16; i++) {
        if (j === 4 && i > 3 && i < 10) continue
        const w = j === 4 && i === 3 ? 7 : 1
        b.round(
          -0.134 + i * 0.026 + (w - 1) * 0.013,
          0.021,
          0.259 + 0.029 * j,
          0.0246 + (w - 1) * 0.026,
          0.011,
          0.025,
          0xf2f2ef,
        )
      }
    b.roll(0.423, 0.028, 0.32, 0.089, 0.054, 0.131, white, 0.161)
    b.box(-0.207, 0.012, 0.294, 0.067, 0.025, 0.124, graphite)
    b.cyl(-0.205, 0.034, 0.265, 0.054, 0.023, 0.054, steel)
    for (let j = 0; j < 3; j++)
      b.lit(-0.226 + 0.02 * j, 0.025, 0.331, 0.011, 0.004, 0.016, [0xef984a, 0xe8f0e7, 0x75aac5][j])
    b.roll(-0.031, 0.04, 0.056, 0.221, 0.079, 0.219, 0xe0e1dc)
    b.lit(0.045, 0.04, 0.167, 0.006, 0.004, 0.003, glowWhite)
    for (let i = 0; i < 3; i++) b.box(-0.102 + i * 0.029, 0.037, 0.167, 0.019, 0.006, 0.002, graphite)
    b.box(-0.742, 0.035, 0.264, 0.103, 0.061, 0.077, 0xdfdcd3, 0, -0.163)
    b.text(-0.742, 0.039, 0.3, 0.091, 0.039, 0, '10:26', '#e6fcf2', '#263240', { res: 110, size: 0.583 })
    b.round(-0.579, -0.049, 0.515, 0.271, 0.059, 0.144, 0x24282a)
    b.text(-0.634, -0.049, 0.588, 0.076, 0.033, 0, '75.1', '#e7f1ff', '#202332', { res: 92 })
    for (let j = 0; j < 5; j++)
      b.cyl(-0.571 + 0.026 * j, -0.05, 0.588, 0.016, 0.009, 0.016, 0x585d5c, 0, PI / 2)
    for (let i = 0; i < 3; i++) {
      const p = new T.CatmullRomCurve3(
        [
          [-0.274 + i * 0.05, 0.008, -0.22],
          [-0.339, -0.067, -0.439],
          [-0.167, -0.222 - i * 0.038, -0.304],
          [-0.441, -0.09, 0.223],
          [-0.445, -0.071, 0.412],
        ].map((v) => new T.Vector3(...v)),
      )
      b.mesh(new T.TubeGeometry(p, 22, 0.0042, 5), new T.MeshStandardMaterial({ color: 0x22252a }), false)
    }
  })
}
