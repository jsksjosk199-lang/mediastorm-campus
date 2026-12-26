import { V, clamp, PI } from './kit.js'
import { cardStatus, decodeEpisode, reel, ship, shots } from './episode-spec.js'
import { $, btn, tool } from './hud.js'
import { icon } from './icons.js'

const approach = (t, a, b) => {
  let k = clamp((t - a) / (b - a), 0, 1)
  return k * k * (3 - 2 * k)
}
const start = [-11.718, 1.257, 1.592, -12.639, 1.421, 3.18, 42]
const scan = [-12.962, 1.628, 2.604, -13.153, 1.657, 3.046, 49]
const hinge = [-12.77, 1.225, 2.442, -12.546, 1.162, 3.087, 35]
const pull = [-12.628, 1.168, 2.697, -12.538, 1.126, 2.915, 26.42]
const verify = [-10.994, 1.278, 2.317, -11.453, 1.262, 3.107, 38]
function compose(g, a, b, u) {
  const aspect = g.camera.aspect,
    tall = aspect < 0.9
  const at = (i) => a[i] + (b[i] - a[i]) * u
  const eye = V(at(0), at(1), at(2)),
    target = V(at(3), at(4), at(5))
  const fov =
    (360 / PI) * Math.atan(Math.tan((at(6) * PI) / 360) * Math.max(1, Math.min(2.173, 1.205 / aspect)))
  const focus = g.lookBetween(eye, target, fov)
  if (!tall) focus.yaw -= Math.atan(Math.tan((fov * PI) / 360) * Math.min(0.56, aspect * 0.244))
  else focus.pitch += Math.atan(Math.tan((fov * PI) / 360) * 0.238)
  g.focus = focus
}
export function syncLibrary(g) {
  g.world.cardLibrary.pose(cardStatus(g.p.episode))
}
export class Issuer {
  constructor(g) {
    this.g = g
    this.mode = cardStatus(g.p.episode)
    this.n = 0
    this.t = 0
    this.draw()
    this.update(0)
  }
  draw() {
    const g = this.g,
      e = g.p.episode,
      m = this.mode,
      n = this.n
    const checked = shots.filter((_, i) => reel(e, i)).length
    const open = n === 2,
      done = n === 4,
      inMotion = n === 1 || n === 3
    const back = m === 2
    const badge = !e
      ? '空闲'
      : done
        ? back
          ? '已入库'
          : '已领取'
        : ['待领取', '借出中', '等待归还', '已入库'][m]
    const head = !e
      ? '需要一张卡？'
      : done
        ? back
          ? '素材已交秋秋'
          : '带卡开拍'
        : m === 1
          ? '还差 ' + (4 - checked) + ' 个镜头'
          : m === 3
            ? '已经送剪'
            : n === 3
              ? '核对镜头'
              : open
                ? back
                  ? '放回卡盒'
                  : '取出卡盒'
                : n === 1
                  ? '柜门解锁中'
                  : back
                    ? '送剪前核对'
                    : '领取存储卡'
    const text = !e
      ? '先跟林渡敲定选题。开机后，老高会留一张黄签卡给你。'
      : done
        ? back
          ? '秋秋在 5 号楼剪辑室等你。'
          : '先拍主楼，再回器材区拍光圈。'
        : m === 1
          ? shots
              .map((s, i) => (reel(e, i) ? '' : s.title))
              .filter(Boolean)
              .join(' · ')
          : m === 3
            ? '四条入选素材已关联到 5 号楼的剪辑台。'
            : n === 3
              ? '核对卡上四条入选运镜的数据。'
              : back
                ? '核对卡号和四个镜头，再把卡盒放回 37 号柜。'
                : '确认黄色标签上写着 037。带盒取走，用完记得送回来。'
    const next = !e
      ? '开选题会'
      : done || m === 1 || m === 3
        ? '下一站'
        : open
          ? back
            ? '归还并送剪'
            : '带走 037'
          : '打开 37 号柜'
    const el = $('overlay')
    el.hidden = false
    el.className = 'epMedia'
    el.innerHTML = `<header class="epStamp">${icon('logo', 25)}<b>主楼  /  器材区</b><i></i><span>存储卡借还</span>${inMotion ? '' : btn('cardRun', '跟一张卡', 'epFollow')}${tool('close', 'x', '离开')}</header>
    <section class="epTicket" role="dialog" aria-label="存储卡借还">
     <div class="epTop"><span>CAM &nbsp; A</span><i>${badge}</i></div>
     <div class="epIdent">037<small><b>512</b> GB</small></div>
     <div class="epPerfs"></div>
     <div class="epInfo"><strong>${head}</strong><p>${text}</p>
     ${e && m > 0 ? `<ul>${shots.map((s, i) => `<li class="${reel(e, i) ? 'loaded' : ''}"><span>${s.tag}</span><i></i></li>`).join('')}</ul>` : ''}
     <div class="epIssueBase">${inMotion ? '<div class="epMeter"><i></i></div>' : `${btn('epIssue', next, 'epOk', open ? 'album' : done ? 'forward' : 'check', 'E')}${!e || !n || done ? btn('ep:book', '分镜', 'epLink') : btn('close', '取消', 'epLink')}`}</div>
     </div>
    </section>`
    this.fill = el.querySelector('.epMeter i')
  }
  step(n) {
    this.n = n
    this.t = 0
    this.draw()
  }
  press() {
    const g = this.g,
      e = g.p.episode
    if (!e) return g.episodeMeet('warp')
    if (this.n === 4 || this.mode === 1 || this.mode === 3) return g.episodeGo('warp')
    if (this.n === 0) {
      g.sound.play('change', 0.26, 1.77, -0.17)
      this.step(1)
    } else if (this.n === 2) {
      g.sound.play('change', 0.29, 1.355, -0.11)
      this.step(3)
    }
  }
  update(dt) {
    const g = this.g,
      status = this.mode,
      n = this.n
    const back = status === 2
    const reduced = g.p.settings.reduce
    this.t += dt
    const d = n === 1 ? 1.952 : back ? 2.5 : 1.039
    const t = reduced ? d : this.t
    let angle = 0,
      lift = 0,
      m = status
    if (n === 0) {
      compose(g, start, start, 0)
    } else if (n === 1) {
      angle = approach(t, 0.674, 1.26)
      lift = back ? 0 : approach(t, 1.107, 1.878)
      if (t < 0.678) compose(g, scan, scan, 0)
      else compose(g, hinge, back ? hinge : pull, approach(t, 0.702, d))
      if (t >= d) this.step(2)
    } else if (n === 2) {
      angle = 1
      lift = back ? 0 : 1
      compose(g, hinge, pull, back ? 0 : 1)
    } else if (n === 3) {
      if (back) {
        lift = 1 - approach(t, 0.135, 0.81)
        angle = 1 - approach(t, 0.725, 1.176)
        m = lift === 0 ? 3 : 2
        if (t < 1.258) compose(g, pull, hinge, approach(t, 0, 1))
        else compose(g, verify, verify, 0)
      } else {
        m = 1
        angle = 1 - approach(t, 0.104, 0.751)
        compose(g, hinge, hinge, 0)
      }
      if (t >= d) {
        const e = g.p.episode
        if (back && (!decodeEpisode(e) || !ship(e))) {
          g.close()
          g.hud.hint('有镜头缺失，请回分镜核对', 'album')
          return
        }
        if (!back) e.card = 1
        e.active = true
        g.keep()
        g.hud.sync()
        g.sound.play('change', 0.189, 1.901, 0.35)
        this.step(4)
      }
    } else {
      m = cardStatus(g.p.episode)
      compose(g, back ? verify : scan, back ? verify : scan, 0)
    }
    if (this.fill) this.fill.style.transform = 'scaleX(' + clamp(t / d, 0, 1) + ')'
    g.world.cardLibrary.pose(m, angle, lift)
  }
}
