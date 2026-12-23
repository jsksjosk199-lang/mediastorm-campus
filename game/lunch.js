import { V, PI, clamp } from './kit.js'
import { spots } from './data.js'
import { lunchTable as seat } from './dining.js'
import { plantSoles } from './seating.js'
import { unique } from './story.js'
import { $, btn, tool, kicker, pad } from './hud.js'

// Invented vignettes for the fictional crew. No dialogue from the tours.
const stories = {
  he: [
    '你找空位，我去拿筷子。刚才门口那场戏，等光等得我肚子都叫了。',
    '人都到齐了，太阳刚好被挡住。大家等得犯困，我就把无聊的表情挨个拍了一遍，剪成了开头。',
    '有回我把收工时间填成了早上六点，摄影师问我，咱是拍日出，还是拍完日出就下班。',
  ],
  lin: [
    '刚才在想，把一支片子拍倒过来，会是什么样？',
    '从盖上饭盒拍起，跟着端盘子的人走回棚里。最后一个镜头，灯第一次亮。这样连加班的故事也能有个好结尾。',
    '我拍了六条大家自然地吃饭。到第七条，桌上只剩下半碗汤，谁也笑不动了。',
  ],
  miao: [
    '我想要靠窗的位置，顺便看看这张桌子几点钟的光最好。',
    '想拍灯罩上的光从暖变冷。我把相机搁在糖罐旁，窗外的树影会慢慢扫过四个饭盒。',
    '上次举着相机找镜头盖，找了三层楼。后来翻素材，看见它一直扣在我腰包外面。',
  ],
  yan: [
    '瞧你那边脸上的光，窗子就是一块大柔光布。',
    '今天只开一盏灯试试。旁边竖一块白板，把反射光送到人脸背光那面，眼神就出来了。',
    '拿错了箱子，伸手想掏测光表，摸出来一袋橘子。正好碰上天冷，大家围在灯底下把它们分了。',
  ],
  qiu: [
    '你有没有这种感觉，片子刚剪完，闭上眼还是一条时间线。',
    '我想从屋里最小的声音开始剪。先听到碗筷响，再看到餐厅，最后镜头一转，原来还有人在赶片。',
    '把同一段推镜接了两遍，放映的时候我正要去按暂停，后排有人说，第二遍更有感觉。',
  ],
  bo: [
    '坐在这儿看出去，屋脊的反光像一条白线。',
    '想从水面那条线拍起。先看倒影，升高一点，让画面里两排屋顶碰到一起，再把真的那排留下。',
    '我让大家在楼下拼个箭头指给飞机看。转了一圈才发现箭头指着餐厅，原来都饿了。',
  ],
  li: [
    '坐吧，今天多留了一杯青柠气泡水。想听片场的事，还是吧台的事？',
    '我想拍一小段冰块在水里裂开的样子。你来打个逆光，我负责一直往杯里添冰。',
    '第一次拉花想画棵树，同事端走前夸了我一句，这朵西兰花真像。',
  ],
  gao: [
    '手上的油记得擦一下。你看我吃饭都把镜头袋搁另一边。',
    '等会儿把新旧两支镜头放同一台机器上拍这盏灯。盯住背景里的光斑，会比看参数有意思。',
    '有个空箱子一直没人领，我把它登记成了空箱一号。后来场务跑来，说它是导演的椅子。',
  ],
  su: [
    '听一下，窗外车过去的时候，这边玻璃会跟着低低响一声。',
    '我准备等大家都走了，单独录一遍空房的声音。等你剪掉一句话，拿这一小段补回去，听不出缝。',
    '一只话筒落在衣兜里没关，回去多了十分钟音轨。从食堂走到剪辑室，连我偷吃饼干都听得见。',
  ],
  ran: [
    '看桌边那段蓝色绑带。木头、棕色和一点蓝，配在一起挺舒服的。',
    '我打算在工作服袖口藏一小段反光线。平时看不见，晚上灯一扫，场务就知道人在哪儿了。',
    '给工装试了七种口袋，样衣传了一圈，每个口袋里都被同事塞了东西，最后只好一个也没删。',
  ],
  ke: [
    '咱俩先坐这桌，我刚好想歇一会儿。今天推箱子推了好几趟。',
    '下场戏三分钟就得换完景。我在地上用彩色胶带标好了轮子的位置，你一喊停，我们就能换。',
    '一次拍空镜，监视器里总有东西在动。我把整个棚找了一圈，原来是我自己挂绳的影子。',
  ],
  zhi: [
    '刚从楼上打完球下来。我发现球擦过网的时候，停那么一小下特别好看。',
    '想把接球的瞬间做成片头。球一落地，字就弹起来，再落一次，剩下的字跟着出来。',
    '做了个转场，大家都说流畅。我回去打开工程一看，原来导出时把那一层关了。',
  ],
}
const questions = [
  '想听听你的思路',
  '下一场怎么拍？',
  '想拍什么镜头？',
  '最近有灵感吗？',
  '来聊点拍摄的？',
  '最近在忙什么？',
]
const HALF = PI / 2
function seated(actor, side, t, chat, photo) {
  const { b, look, group } = actor,
    scale = look.tall,
    other = side > 0
  const phase = t * 1.11 + side,
    breath = 0.007 * Math.sin(t * 2.424 + side)
  const a = chat ? Math.max(0, 1 - chat / 3.4) : 0
  const talk = other ? a : 0
  group.visible = true
  group.position.set(seat.x + side * 0.682, 0.003, seat.z - 0.461)
  group.rotation.set(0, -side * HALF, 0)
  actor.pose(t, 0, 0, 0, talk, { portrait: photo ? { yaw: 0, tilt: 0 } : null })
  b.root.position.set(0, 0.55 / scale, -0.018)
  b.root.rotation.set(0.037, 0, 0)
  const glance = photo ? -1.31 * side : Math.sin(phase * 0.88) * 0.063
  const lift = photo ? 0 : clamp((Math.sin(phase * 1.309) + 0.142) * 0.77, 0, 1)
  const turn = photo ? glance * 0.348 : 0.042 * Math.sin(phase * 1.02)
  b.spine.rotation.set(0.084 + breath - lift * 0.044, turn, Math.sin(phase) * 0.016)
  b.head.rotation.set(
    -0.118 + 0.12 * lift + (photo ? -0.072 : 0.014) + talk * 0.047 * Math.sin(phase * 8.742),
    glance - turn,
    side * 0.052 + breath,
  )
  b.jaw.rotation.x = talk * (0.051 + 0.036 * Math.sin(t * 21.37))
  b.smile.position.y = photo ? -0.001 : -0.006
  plantSoles(b, scale, -0.006, actor.feet)
  for (let k of [-1, 1]) {
    const gest = photo ? 0 : k === -1 ? (talk ? 0.44 + 0.228 * Math.sin(phase * 6.226) : 0.044 * lift) : 0
    b['arm' + k].rotation.set(-0.624 + gest * 0.183 + breath, 0.061 * k - turn * 0.57, 0.188 * k)
    b['elbow' + k].rotation.set(-1.339 - 0.932 * gest - (1 - scale) * 0.284, -0.494 * k, -k * 0.134)
    b['hand' + k].rotation.set(-0.048 + 0.317 * gest, -1.088 * k, -k * 0.169)
  }
  actor.shadow.position.y = 0.019
}
function composition(g) {
  const a = g.camera.aspect,
    l = g.lunch,
    pic = l.photo,
    angle = pic ? 0 : l.view
  const center = seat.x,
    z = seat.z - 0.461
  const height = a < 0.92 ? 0.937 : 1.117
  const [x, y, d, lens] = [
    [0.049, 1.339, -1.967, 29],
    [-1.02, 1.392, -1.31, 39],
    [0.418, 1.632, -1.142, 23],
  ][angle]
  const fov = (2 * Math.atan((20.25 / (2 * lens)) * Math.max(1, 16 / (9 * a))) * 180) / PI
  const at =
    angle === 2
      ? V(center, 0.843, z)
      : V(center + (angle === 1 ? 0.504 : 0), angle === 1 ? height + 0.054 : height - 0.107, z)
  g.photoLens = lens
  g.focus = g.lookBetween(V(center + x, y, z + d), at, Math.min(119, fov))
  g.focus.allowPlayer = true
}

export const Lunch = {
  sitForLunch() {
    const o = this.buddy || this.staff.find((o) => o.id === 'li')
    this.open('lunch')
    if (!this.buddy) this.hud.hint('栗子从吧台过来，陪你一起吃饭', 'coffee', 2640)
    this.lunch = {
      o,
      reply: 0,
      view: 0,
      photo: false,
      start: this.t,
      time: 0,
      aspect: 0,
      oldLens: this.photoLens,
    }
    this.chatId = o.id
    unique(this.p.met, o.id)
    this.lunchPage()
    this.cameraPose(0, true)
    this.keep()
    this.sound.play('coffee')
  },
  lunchPage() {
    const l = this.lunch,
      { o, reply } = l,
      r = this.state.role
    const el = $('overlay')
    l.aspect = this.camera.aspect
    composition(this)
    el.className = 'watchback lunchPage'
    el.hidden = false
    const words = stories[o.id][reply]
    const k = this.p.meals.length
    el.innerHTML = `<div class="watchTop">${kicker('coffee', '三号楼  /  一起吃饭')}${tool('close', 'x', '离开餐桌')}</div>
   <section class="lunchOptions" role="dialog" aria-label="和${o.name}一起吃饭">
    <header><b>${o.name}</b><small>${o.job}</small><span>同桌 · ${pad(k)} / 12</span></header>
    <p>${words}</p>
    <div>${reply ? btn('mealTopic:0', '接着聊', 'outline', 'talk', 'E') : btn('mealTopic:1', questions[r], 'primary', 'talk', 'E') + btn('mealTopic:2', '说件趣事吧', 'outline', 'coffee')}
    ${btn('mealView', '换机位', 'outline', 'view', 'V')}${btn('mealPic', '合影', 'outline', 'camera', 'F')}</div>
   </section>`
    this.redraw = true
  },
  lunchFrame() {
    const l = this.lunch
    if (l.aspect !== this.camera.aspect) {
      l.aspect = this.camera.aspect
      composition(this)
    }
    if (l.photo && this.t > l.poseEnd) {
      l.photo = false
      composition(this)
    }
  },
  lunchPose(first) {
    const l = this.lunch
    if (first) seated(this.population.player[this.state.role], -1, this.t, 0, l.photo)
    else seated(l.o.actor, 1, this.t, this.t - l.start + 0.001, l.photo)
  },
  lunchShot() {
    const l = this.lunch,
      o = l.o
    l.photo = true
    l.poseEnd = this.t + 1.43
    composition(this)
    this.cameraPose(0, true)
    this.draw(0)
    const record = this.gallery.take(o)
    if (!record) return
    const done = o.id === 'li' && unique(this.p.partners, o.id)
    this.hud.flash()
    this.sound.play('snap')
    this.keep()
    this.hud.hint(done ? '完成了和栗子的合影之约' : '午餐合影已存入相册', 'camera', 2110)
  },
  lunchAction(key, n) {
    if (key === 'mealGo' && this.buddy && this.mode === 'company') {
      this.go(spots[40], 'warp', () => this.sitForLunch())
      return true
    }
    if (this.mode !== 'lunch') return false
    const l = this.lunch
    if (key === 'mealPic') {
      this.lunchShot()
      return true
    }
    if (key === 'mealNext') n = l.reply ? 0 : 1
    else if (key === 'mealView') {
      l.photo = false
      l.view = (l.view + 1) % 3
      this.sound.play('click')
      composition(this)
      this.cameraPose(0, true)
      return true
    } else if (key !== 'mealTopic') return false
    l.reply = clamp(n | 0, 0, 2)
    l.start = this.t
    l.photo = false
    if (l.reply) {
      unique(this.p.talk, l.o.id)
      if (unique(this.p.meals, l.o.id)) this.sound.play('ding')
      else this.sound.play('click')
    } else this.sound.play('click')
    this.lunchPage()
    this.keep()
    return true
  },
  leaveLunch() {
    this.photoLens = this.lunch?.oldLens
    this.lunch = null
  },
}
