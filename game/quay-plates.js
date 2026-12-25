// In-world lettering. The canvas is an atlas, not a screen overlay.
// Each shop uses a different sign painter's palette, art and period.
import { T } from './kit.js'
const ivory = '#fff0c7',
  navy = '#08272f',
  red = '#dc3623',
  gold = '#f0ad3b',
  teal = '#207474'
const strings = {
  tickets: ['售   票     T I C K E T S', null, navy, ivory],
  journey: ['检   票     E N T R Y', null, navy, ivory],
  parks: ['潮 生 里', 'RIVERSIDE    •    30   CARS', navy, gold],
  stripe: ['候 车 线 外     /     W A I T    B E H I N D    T H E    L I N E', null, navy, ivory],
  entrance: ['潮生里', 'T I D E W O R K S    /    江  畔  片  场', navy, ivory],
  parking: ['P   →  地面泊位', 'P A R K   &   W A L K', teal, ivory],
  river: ['步行街  /  江堤    ↑', 'RIVERWALK      •      OBSERVATION  WHEEL', navy, ivory],
  speed: ['慢 行', '1 0      K M / H', red, ivory],
  lab: ['银 盐 冲 印', 'S I L V E R    H A L I D E    •    1 3 5', navy, ivory],
  house: ['港口家常菜', '江  鲜    •    小  炒    •    本  帮  菜', '#4e1510', ivory],
  night: ['夜 航 咖 啡', 'N I G H T    F E R R Y    /    1 9 9 4', '#1e342c', gold],
  cinema: ['潮 生 影 院', 'T I D E W O R K S     C I N E M A', '#481726', '#ff915e'],
  book: ['江 边 书 局', 'T I D E    &    T Y P E', '#11413c', '#ffe2a4'],
  canteen: ['阿娟面馆', '片 儿 川      ·      葱 包 桧      ·      拌 川', '#911f1e', ivory],
  kite: ['风 筝 社', 'P A P E R    W I N D   —   手  作', teal, ivory],
}
export function makePlates(ids) {
  const across = Math.min(6, Math.max(1, ids.length)),
    down = Math.max(1, Math.ceil(ids.length / across))
  const w = 512,
    h = Math.min(192, Math.floor(4096 / down))
  const cv = document.createElement('canvas')
  cv.width = w * across
  cv.height = h * down
  const c = cv.getContext('2d')
  const type = '"Microsoft YaHei UI","PingFang SC","Noto Sans CJK SC",sans-serif'
  function write(line, x, y, size, color, bold = 700, max = 448) {
    c.font = bold + ' ' + size + 'px ' + type
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(line, x, y, max)
  }
  ids.forEach((id, i) => {
    c.save()
    c.translate((i % across) * w, (down - 1 - Math.floor(i / across)) * h)
    c.scale(1, h / 192)
    c.beginPath()
    c.rect(0, 0, 512, 192)
    c.clip()
    const [a, b, bg, fg] = strings[id] || [id, '', navy, gold]
    c.fillStyle = bg
    c.fillRect(0, 0, 512, 192)
    c.strokeStyle = fg
    c.lineWidth = 2.9
    c.strokeRect(12, 9, 488, 174)
    if (b) {
      write(a, 256, 76, 91, fg)
      write(b, 256, 150, 24, fg, 555, 464)
    } else {
      c.scale(1, 1.492)
      write(a, 256, 64, 74, fg, 685, 457)
    }
    c.restore()
  })
  const texture = new T.CanvasTexture(cv)
  texture.name = '潮生 · 店招'
  texture.anisotropy = 4
  return { nameplates: { value: texture }, nameGrid: { value: new T.Vector2(across, down) } }
}
