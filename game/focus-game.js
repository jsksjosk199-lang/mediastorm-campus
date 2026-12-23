// A six-take timing exercise on a physical in-game monitor.
import { PI, TAU, txt, en, mark, clamp, lerp } from './kit.js'
import { spots } from './data.js'
import { btn, $, tool, kicker, pad } from './hud.js'
import { smooth } from './travel.js'

const passes = [
  [0, 1.339, -1],
  [0.576, 1.142, 1],
  [-0.416, 1.084, -1],
  [0.524, 0.952, 1],
  [0, 0.842, 1],
  [-0.287, 0.728, -1],
]
const ring = (g, x, y, r, col, width = 2, fill = false) => {
  g.beginPath()
  g.arc(x, y, r, 0, TAU)
  if (fill) {
    g.fillStyle = col
    g.fill()
  } else {
    g.lineWidth = width
    g.strokeStyle = col
    g.stroke()
  }
}
const segment = (g, x, y, X, Y, col, size = 2) => {
  g.beginPath()
  g.moveTo(x, y)
  g.lineTo(X, Y)
  g.strokeStyle = col
  g.lineWidth = size
  g.stroke()
}
function reticle(g, x, y, size, col) {
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const X = x + a * size,
        Y = y + b * size
      segment(g, X, Y, X - a * size * 0.29, Y, col, 3)
      segment(g, X, Y, X, Y - b * size * 0.29, col, 3)
    }
}
function offset(s) {
  const [, scale, sign] = passes[s.rounds.length] || passes[5]
  return sign * Math.cos((PI * s.elapsed) / (scale * (s.relaxed ? 1.72 : 1.0))) * 313
}
function gameDisplay(game, s) {
  const { display, tex } = game.world.match
  const g = display.getContext('2d'),
    score = s.score
  const accent = s.id < 6 ? '#b9f4de' : '#ffbd8b',
    ink = '#f1f6f5',
    dim = '#96a5ab'
  const shade = g.createRadialGradient(480, 270, 25, 480, 270, 558)
  shade.addColorStop(0, '#253640')
  shade.addColorStop(1, '#0c161f')
  g.fillStyle = shade
  g.fillRect(0, 0, 960, 540)
  const done = s.rounds.length >= 6
  const q = s.rounds.length
  g.save()
  for (let i = 1; i < 12; i++) segment(g, 80 * i, 82, 80 * i, 458, '#ffffff0c', 1)
  for (let i = 0; i < 5; i++) segment(g, 35, 110 + i * 80, 925, 110 + i * 80, '#ffffff0c', 1)
  segment(g, 32, 83, 928, 83, '#96b7c054', 1.8)
  segment(g, 32, 457, 928, 457, '#96b7c054', 1.8)
  mark(g, 61, 45, 38, accent)
  txt(g, '焦点练习', 102, 47, 27, ink, 'left')
  txt(g, done ? '成绩' : s.started ? '第 ' + (q + 1) + ' 镜  /  06' : '准备', 481, 48, 25, accent)
  txt(g, String(score).padStart(3, '0'), 809, 45, 43, ink, 'right', en)
  txt(g, ' / 600', 821, 49, 25, dim, 'left', en)
  if (done) {
    const rank = score >= 530 ? '跟焦大师' : score >= 350 ? '合焦成功' : '再试一卷'
    txt(g, rank, 480, 178, 45, ink)
    txt(g, score + '', 454, 272, 98, accent, 'center', en)
    txt(g, '分', 574, 288, 33, accent)
    txt(
      g,
      s.record ? '刷新了这台设备上的纪录' : '最佳成绩  ' + game.p.focusBest + '  分',
      480,
      375,
      29,
      ink,
    )
  } else {
    const [angle] = passes[s.pause > 0 ? q - 1 : q]
    const d = s.started ? (s.pause > 0 ? s.offset : offset(s)) : -179,
      r = Math.abs(d),
      hit = r < 69
    const color = hit ? '#91f7ca' : accent
    g.save()
    g.translate(480, 268)
    g.rotate(angle)
    const span = Math.min(369, 165 / (Math.abs(Math.sin(angle)) || 0.01))
    segment(g, -span, 0, span, 0, '#718995', 2)
    for (let i = -6; i <= 6; i++) segment(g, (i * span) / 6, -6, (i * span) / 6, 6, '#91a3ac', 1.5)
    g.rotate(-angle)
    reticle(g, 0, 0, 69, hit ? '#abfdd9' : '#eff4eb')
    ring(g, 0, 0, 52, hit ? '#93f5ca' : '#669c85', hit ? 5 : 3)
    ring(g, 0, 0, 5, ink, 1, true)
    if (!s.started) txt(g, '等光圈进入中框，再按快门', 0, -131, 35, ink)
    const a = Math.cos(angle),
      b = Math.sin(angle)
    for (let i = 4; i >= 0; i--) {
      if ((!s.started || s.pause > 0) && i > 0) continue
      const q = i ? offset({ ...s, elapsed: s.elapsed - 0.011 * i }) : d
      ring(g, a * q, b * q, 25, i ? '#ccffe62c' : color, i ? 3 : 6)
    }
    ring(g, a * d, b * d, 13, color, 1, true)
    if (!s.started) txt(g, '越接近中心，得分越高', 0, 131, 26, dim)
    else if (s.pause > 0) {
      const n = s.rounds[q - 1]
      txt(g, n > 0 ? '＋' + n : '脱焦', 0, 137, 37, n > 0 ? accent : '#f69a78')
    }
    g.restore()
  }
  for (let i = 0; i < 6; i++) {
    const n = s.rounds[i],
      x = 59 + i * 148
    g.fillStyle = n == null ? (i === q ? '#d9ecea4d' : '#71849726') : n >= 60 ? '#6faf8f50' : '#b385654d'
    g.fillRect(x, 475, 121, 46)
    txt(
      g,
      n == null ? '–' : n + '',
      x + 60,
      499,
      27,
      n == null ? dim : n >= 60 ? '#abf7d6' : '#ffa87f',
      'center',
      en,
    )
  }
  g.restore()
  tex.needsUpdate = true
}
export const Match = {
  sitDown(id = 0) {
    this.open('focusGame')
    const terminal = this.world.match
    const sat = terminal.locate(id)
    const anchor = spots[27 + id]
    const fly = !this.p.settings.reduce
    // Approach from the empty aisle, above the chair back.
    this.matchState = {
      sat,
      id,
      score: 0,
      rounds: [],
      elapsed: 0,
      started: false,
      pause: 0,
      hold: fly ? 0.54 : 0,
      relaxed: !!this.p.settings.reduce,
      from: { x: anchor.x, z: anchor.z, y: anchor.y + this.eyeHeight(), yaw: sat.yaw, pitch: 0.159 },
    }
    const node = $('overlay')
    node.hidden = false
    node.className = 'watchback matchRoom'
    const team = id < 6 ? '白' : '黑'
    node.innerHTML = `<button class="terminalScreen" data-act="focusShot" tabindex="-1" aria-label="点击画面按快门"></button>
   <div class="watchTop">${kicker('game', '电竞房  /  ' + team + '队 ' + pad(1 + (id % 6)) + ' 号')}${tool('close', 'x', '离座', 'Esc')}</div>
   <div class="matchActions">${btn('focusShot', '开始挑战', 'primary', 'target', 'Space')}${btn('close', '离座', 'outline')}</div>`
    this.matchFrame(0)
    this.sound.play('open')
  },
  focusShot() {
    const s = this.matchState
    if (!s || this.mode !== 'focusGame') return
    const b = document.querySelector('.matchActions .primary')
    if (!s.started || s.rounds.length === 6) {
      Object.assign(s, {
        started: true,
        pause: 0,
        rounds: [],
        score: 0,
        elapsed: 0,
        record: false,
        hold: 0,
      })
      b.innerHTML = '按快门<kbd>Space</kbd>'
      this.sound.play('switch')
    } else if (s.pause <= 0) {
      const score = clamp(Math.round(100 - Math.abs(offset(s)) * 1.234), 0, 100)
      s.offset = offset(s)
      s.rounds.push(score)
      s.score += score
      s.elapsed = 0
      s.pause = 0.456
      if (s.rounds.length === 6) {
        s.record = s.score > this.p.focusBest
        this.p.focusBest = Math.max(this.p.focusBest, s.score)
        this.keep()
        b.innerHTML = '再来一局<kbd>Space</kbd>'
        this.sound.play(s.score >= 350 ? 'finish' : 'ding')
      } else this.sound.play(score > 0 ? 'snap' : 'miss')
    }
    this.matchFrame(0)
  },
  matchFrame(dt) {
    const s = this.matchState
    if (!s) return
    s.hold = Math.max(0, s.hold - dt)
    if (s.started) {
      if (s.pause > 0) s.pause = Math.max(0, s.pause - dt)
      else if (s.rounds.length < 6) s.elapsed += dt
    }
    const cam = this.camera
    const k = smooth(s.hold, 0, 0.54)
    const fill = Math.max(0.424 / (innerHeight < 440 ? 0.573 : 0.693), 0.754 / (cam.aspect * 0.918))
    const close = (2 * Math.atan(fill / (2 * (1.195 - 0.388))) * 180) / PI
    const eye = { ...s.sat, fov: lerp(close, 57, k) }
    for (const key of ['x', 'y', 'z', 'pitch']) eye[key] = lerp(s.sat[key], s.from[key], k)
    eye.y += Math.sin(k * PI) * 0.287
    this.focus = eye
    this.cameraPose(0, true)
    if (!dt || (s.started && s.rounds.length < 6)) gameDisplay(this, s)
  },
}
