// Twelve fictional colleagues meet for a local rushes review. Their roaming
// coordinates stay unchanged and every actor is returned to the same room.
import { V, PI, clamp } from './kit.js'
import { pitchFraming } from './ep-board.js'
import { stools, railFace } from './rushes.js'
import { plantSoles } from './seating.js'
import { lapHands } from './hands.js'
import { unique } from './story.js'
import { $, btn, tool, kicker, pad } from './hud.js'

const lines = {
  he: [
    '开拍之前，每人说一个最想保住的镜头。万一来不及，我们就先拍它。',
    '把第一条留给进门那一下。门滑开，后面的车和楼梯一起露出来，观众就知道该往哪儿走了。',
  ],
  lin: [
    '刚才有人从滑梯上冲下来，镜头跟丢了。下一条试试把相机留在下面，等人自己进画。',
    '出发前先想好落点。你按下录制的那一刻，故事未必已经开始。',
  ],
  miao: [
    '给你们看个小把戏。隔着中庭拍一张，再走近拍第二张，把人拍得一样大，注意看他背后的东西。',
    '去器材区挑两支差得远的镜头，二十四和八十五就好。拍的时候，记得人也要跟着移动。',
  ],
  yan: [
    '棚里那盏灯别急着加亮。先让人转一点，看看脸上那一小片阴影会往哪边跑。',
    '先试四千八百开尔文，亮度七成二。木头和白墙都在画面里，调暖一点就能看出区别。',
  ],
  qiu: [
    '你们刚才传来的片子有两种剪法。先看人再看房间，和先看空房间再等人进来，感觉完全不一样。',
    '在剪辑台把头尾两段交换一下，先别动颜色。想清楚谁在看，顺序就好选了。',
  ],
  bo: [
    '从空中看三栋楼，最抢眼的是那条红连廊。咱们就顺着它拍，省得观众迷路。',
    '出门到水边，先把屋顶拍全。环绕到连廊和水面平行时再停住，试着拍张照片。',
  ],
  li: [
    '我投票把片尾放在吧台。人都走了，留一杯还没化完冰的饮料在桌上。',
    '把吧台的卷帘升起来，等后面那一排瓶子见了光，再把镜头往下移一点。',
  ],
  gao: [
    '分镜里写着拍一个镜头。我问是哪一支，他们说，随便拍一支就行。结果我真拍了个镜头。',
    '拍器材柜时人往侧面挪一挪，玻璃上的反光换了位置，镜片里那圈颜色就出来了。',
  ],
  su: [
    '刚才进门的声音很好听。谁愿意跟我去一次水院？我想收一条从屋里走到屋外的声音。',
    '我跑外景会先拍几张照片。回来看见水边的树，就知道那一段要留出风吹树叶的空隙。',
  ],
  ran: [
    '这回拍样衣，能不能别只拍衣服正面？我想留一个同事收起打样板的动作。',
    '到五号楼上楼找树。桌板收起来以后镜头还能多停一会儿，看看旁边的人在干什么。',
  ],
  ke: [
    '一会儿谁路过器材区，帮我看看墙角那三个相框。上次收工的时候那里还都是画。',
    '打开放照片的那一页，从相册选一张挂上去。别把竖着的东西摆太靠边，相框会吃掉一点。',
  ],
  zhi: [
    '我想剪一个球桌上的转场。白球滚到画面边上，下一镜从圆形的镜子里出来。',
    '先到三号楼打台球，再去五号楼前厅找圆镜。两张照片里的圆形放在差不多的位置。',
  ],
}
import { speak, mouthCue } from './expression.js'
function ease(x) {
  x = clamp(x, 0, 1)
  return x * x * (3 - 2 * x)
}
// Group the accents of nearby syllables into broad, overlapping hand
// beats. The hands lead the mouth slightly, and settle at a sentence end.
function gesture(person, t, active) {
  if (!active || !person.speech) return 0
  const { keys, end } = person.speech
  const window = ease((t - keys[0][0]) / 0.38) * ease((end - t) / 0.51)
  if (!window) return 0
  let beat = 0
  for (let i = 1; i < keys.length; i++) {
    const [at, , , , , stress] = keys[i]
    if (at < t - 0.4) continue
    if (at > t + 0.51) break
    const shape = 1 - ((t + 0.086 - at) / 0.394) ** 2
    if (shape > 0) beat = Math.max(beat, stress * shape * shape)
  }
  return window * (0.389 + 0.732 * beat)
}
function sit(member, t, index, active, pic, origin) {
  const { actor } = member,
    { b, look, group } = actor,
    scale = look.tall
  const phase = t * 1.32 + index * 1.715
  const { x, z } = stools[index],
    dx = origin.x - x,
    dz = origin.z - z
  const turn = clamp(Math.atan2(-dx, -dz), -0.67, 0.67)
  const motion = 0.017 * Math.cos(phase * 1.693)
  const wave = pic && index % 3 === 0
  group.visible = true
  group.position.set(x, 0.007, z + 0.042)
  group.rotation.set(0, PI + turn * 0.295, 0)
  actor.pose(t, 0, 0, 0, active, {
    cue: mouthCue(member, t, active),
    handsFree: true,
    wave: wave ? 0.91 : 0,
    portrait: pic ? { yaw: 0, tilt: 0 } : null,
  })
  b.root.position.set(0.014 * Math.sin(phase), 0.557 / scale, -0.014)
  b.root.rotation.set(0.015, 0, 0)
  const shift = Math.sin(index * 2.489)
  b.spine.rotation.set(
    0.079 + motion - (pic ? 0.058 : 0.009) + shift * 0.042,
    turn * 0.234,
    Math.sin(phase) * 0.021 + 0.038 * shift,
  )
  b.head.rotation.set(
    -0.228 + 0.084 * active * Math.sin(t * 7) + motion,
    turn * 0.484,
    0.043 * Math.sin(phase * 0.784),
  )
  plantSoles(b, scale, 0, actor.feet)
  lapHands(b, look, index, phase, gesture(member, t, active), wave)
  actor.shadow.position.y = 0.021
}
function position(g) {
  const m = g.meet,
    a = g.camera.aspect,
    narrow = a < 1.16
  const wide = innerHeight < 450 && a > 1.23
  const { x, z } = stools[m.cursor]
  let eye, aim, fov
  if (m.view === 1) {
    eye = V(-20.496, 2.014, -10.242)
    aim = V(-20.496, narrow ? 1.302 : wide ? 1.522 : 1.282, -14.59)
    fov = (2 * Math.atan(Math.max(wide ? 0.452 : 0.404, 0.485 / a)) * 180) / PI
  } else if (m.view === 2) {
    eye = V(x + (m.cursor % 4 < 2 ? 0.219 : -0.219), 1.218, z - 1.142)
    aim = V(x, narrow ? 1.128 : 1.091, z)
    fov = narrow ? 71 : 53
  } else {
    // A projected point can be on screen but hidden by the door track.
    // Keep the live lens 109 mm in front of it. The higher 26 mm
    // photograph clears the top of the rail and keeps its original mark.
    const liveZ = railFace + 0.109
    eye = V(-19.703, m.snap ? 3.891 : 3.648, m.snap ? -14.287 : liveZ)
    aim = V(-19.563, m.snap ? 0.847 : wide ? 0.449 : narrow ? 0.532 : 0.32, -8.791)
    const field = m.snap ? 10.125 / 26 : 0.43
    fov = (2 * Math.atan(field * Math.max(1, 16 / (9 * a))) * 180) / PI
  }
  g.focus = { ...g.lookBetween(eye, aim, fov), allowPlayer: m.view === 0 }
  m.size = innerWidth + '-' + innerHeight
}
export const Meeting = {
  startMeeting() {
    this.open('meeting')
    this.meet = {
      team: [...this.staff],
      cursor: Math.max(0, this.staff.indexOf(this.buddy)),
      view: 0,
      page: 0,
      topic: 0,
      start: this.t,
      oldLens: this.photoLens,
    }
    this.meetingPage()
    this.cameraPose(0, true)
  },
  meetingPage() {
    const m = this.meet,
      member = m.team[m.cursor]
    const header = m.snap ? '中庭  /  全员合影' : m.view === 1 ? '中庭  /  量化墙' : '主楼  /  看片会'
    const el = $('overlay')
    this.chatId = member.id
    el.className = 'watchback meetingPage'
    el.hidden = false
    const words = lines[member.id][m.topic]
    speak(member, words, this.t)
    const page = m.view === 1
    el.innerHTML = `<div class="watchTop">${kicker('film', header)}${tool('close', 'x', '离开看片会')}</div>
   <section class="lunchOptions" role="dialog" aria-label="中庭看片会">
    ${page ? '' : `<header><b>${member.name}</b><small>${member.job}</small><span>发言　${pad(m.cursor + 1)} / 12</span></header><p>${words}</p>`}
    <div>${page ? btn('meetTab', m.page ? '本地作品' : '到场名单', 'primary', 'swap', 'E') : btn('meetNext', '下一位', 'primary', 'forward', 'E') + btn('meetChat', m.topic ? '听听提案' : '追问一句', 'outline', 'talk', 'Q')}
    ${btn('meetView', page ? '回到会场' : '看大屏', 'outline', 'view', 'V')}${btn('meetPic', '全员合影', 'outline', 'camera', 'F')}</div>
   </section>`
    position(this)
    this.redraw = true
  },
  meetingFrame() {
    const m = this.meet
    if (m.pitch) return pitchFraming(this)
    if (m.snap && this.t > m.end) {
      m.snap = false
      m.view = m.previous
      m.page = m.previousPage
      this.meetingPage()
    } else if (m.size !== innerWidth + '-' + innerHeight) position(this)
  },
  meetingActors() {
    const m = this.meet
    const dt = this.t - m.start,
      active = clamp(((m.team[m.cursor].speech?.end ?? m.start + 4.31) - m.start - dt) / 0.34, 0, 1)
    for (let i = 0; i < m.team.length; i++) {
      const enabled = !m.snap && m.view !== 1 && i === m.cursor
      sit(m.team[i], this.t, i, enabled ? active : 0, m.snap, this.camera.position)
    }
  },
  meetingHost() {
    const m = this.meet
    const me = this.population.player[this.state.role]
    if (m.view === 0) {
      me.group.visible = true
      me.group.position.set(-17.218, 0.009, -9.158)
      me.group.rotation.set(0, PI + 0.535, 0)
      me.pose(this.t, 0, 0, 0, 0, {
        ground: this.world.footing,
        clearance: 0.009,
        ...(m.snap ? { portrait: { yaw: -0.074, tilt: 0.035 }, wave: 1 } : { lookDown: 0.09 }),
      })
    } else me.group.visible = false
  },
  meetingShot() {
    const m = this.meet
    if (m.snap) return
    m.previous = m.view
    m.previousPage = m.page
    m.page = 0
    m.view = 0
    m.snap = true
    m.end = this.t + 1.282
    this.photoLens = 26
    this.meetingPage()
    const el = $('overlay').querySelector('.lunchOptions')
    el.hidden = true
    this.cameraPose(0, true)
    this.draw(0)
    const saved = this.gallery.take({ crew: true })
    this.photoLens = m.oldLens
    if (!saved) return
    this.hud.flash()
    this.keep()
    this.hud.hint('13 人合影已存入相册', 'camera', 1870)
  },
  meetingAction(key) {
    if (this.mode !== 'meeting') return false
    const m = this.meet
    if (key === 'meetPic') {
      this.meetingShot()
      return true
    }
    if (!['meetNext', 'meetChat', 'meetView', 'meetTab'].includes(key)) return false
    if (m.snap) return true
    if (key === 'meetView') {
      m.view = m.view === 1 ? 0 : 1
      m.page = 0
    } else if (m.view === 1) m.page = 1 - m.page
    else if (key === 'meetChat') {
      m.topic = 1 - m.topic
      const member = m.team[m.cursor]
      if (m.topic) {
        unique(this.p.met, member.id)
        this.keep()
        m.view = 2
      } else m.view = 0
    } else {
      m.cursor = (m.cursor + 1) % m.team.length
      m.topic = 0
      m.view = 0
    }
    m.start = this.t
    this.meetingPage()
    this.cameraPose(0, true)
    return true
  },
  leaveMeeting() {
    this.photoLens = this.meet.oldLens
    this.meet = null
  },
}
