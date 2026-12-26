import { radiansPerMetre } from './stride.js'
import { framePair } from './group-frame.js'
import { PortraitMotion } from './portrait-motion.js'
import { PI, dist, clamp, wrap } from './kit.js'
import { places } from './data.js'
import { zone, unique } from './story.js'
import { $, btn, tool, badge, pad } from './hud.js'
import { icon } from './icons.js'

// Personal invitations are optional. A stamp survives deletion of the photo.
const requests = {
  he: [
    0,
    '开机那天大家都在赶通告，最后一张合影里少了我。这次在主楼门口，帮我补上吧。',
    '这回人齐了！洗两张，一人一张。',
  ],
  lin: [
    2,
    '想在滑梯下面试个机位。两个弯都放进画面，再拍张合影，给今天的花絮当片尾。',
    '片尾有了。我去跟剪辑说，名单再往后挪两秒。',
  ],
  miao: [
    12,
    '在水院北端能拍到两栋楼的倒影。我们站岸边，等风小一点，一起拍张照片。',
    '池子一静下来，世界就有了上下两层。',
  ],
  yan: [
    4,
    '每次调灯我都躲在监视器后面。今天想在演播间站到镜头前，你陪我拍一张？',
    '原来灯这么晃眼。下次我把柔光布再往前挪一挪。',
  ],
  qiu: [
    9,
    '我喜欢在三号楼的客厅看大家第一次看片的反应。去大屏幕前拍个片尾彩蛋吧。',
    '这张归我了。片尾放完，黑两秒，再切到这儿。',
  ],
  bo: [
    13,
    '整天从天上看屋脊，换到地面反倒有点陌生。去五号楼南面的玻璃山墙留一张吧。',
    '站在地面，才知道那排窗户有多高。',
  ],
  li: [
    10,
    '收工最盼的就是坐下来吃饭。趁大家还没来，咱们到餐区拍一张，给今晚留个位。',
    '位子留好了。等下给你带杯青柠气泡水。',
  ],
  gao: [
    3,
    '一柜子镜头，记得住哪支借给了谁，却找不着自己一张照片。一起去器材区？',
    '好，这张我收好。照片可没有归还日期。',
  ],
  su: [
    5,
    '把录音机留在楼下，走上主楼二层，刚才的脚步声就变轻了。想在玻璃边拍一张。',
    '听到快门声了吗？刚才那一下，尾音特别短。',
  ],
  ran: [
    8,
    '最初画这片工位时，给那棵树留了个大圆。想和你在产品部拍张照，看看树长了多少。',
    '等树再长高一截，我们还在这里拍。',
  ],
  ke: [
    6,
    '我第一次出外景的行李装了满满一车。趁车还在五号楼前厅，一起去留个影？',
    '行李可以晚点收，照片先带走。',
  ],
  zhi: [
    14,
    '刚在电竞房练完跟焦，差一点破纪录。来那排电脑前拍张照，留住我最得意的表情！',
    '下一局换你上，我来帮你看分。',
  ],
}
const point = (o) => ({ x: o.x, y: o.y, z: o.z })
const turn = (o, angle, dt) => {
  const r = wrap(angle - o.angle)
  o.angle += r * (1 - Math.exp(-dt * 8.83))
  o.turn = clamp(r, -0.715, 0.715)
}
const freeOfCrowd = (g, p, o, r = 0.56) =>
  !g.staff.some((q) => q !== o && Math.abs(p.y - q.y) < 1.55 && dist(p, q) < r)
function flank(g, o, stay = false) {
  const a = g.state,
    S = g.space
  // Let the camera look over the player's shoulder while leaving the centre open.
  for (const distance of stay ? [1.52, 1.188] : [1.58, 1.093, 0.789, 0.653]) {
    let best = null,
      score = Infinity
    for (const delta of [-0.938, 1.025, -1.456, 1.49, -0.48, 0.48, 0, -2.39, 2.42, PI]) {
      const x = a.x + distance * Math.sin(a.yaw + delta),
        z = a.z + distance * Math.cos(a.yaw + delta)
      if (!S.canStand(x, z, a.y, 0.281, 0.264)) continue
      const q = { x, z, y: S.height(x, z, a.y) }
      if (!freeOfCrowd(g, q, o) || !S.line(a, q, a.y, 0.256)) continue
      if (!stay) return q
      if (!S.line(o, q, o.y, 0.26)) continue
      const d = dist(o, q) + Math.abs(Math.abs(delta) - 1.07) * 1.35
      if (d < score) {
        best = q
        score = d
      }
    }
    if (best) return best
  }
}
function walk(g, o, target, v, dt) {
  const d = dist(o, target),
    step = d > 0.0001 ? Math.min(g.world.footing.pace(o, v) * dt, d) / d : 0
  const x = o.x,
    z = o.z
  g.space.move(o, (target.x - x) * step, (target.z - z) * step, 0.256)
  const travel = Math.hypot(o.x - x, o.z - z),
    speed = travel / Math.max(0.0001, dt)
  if (travel > 0.0001) {
    o.gait += travel * radiansPerMetre(speed)
    turn(o, Math.atan2(o.x - x, o.z - z), dt)
  }
  o.speed += (speed - o.speed) * (1 - Math.exp(-dt * 12.3))
  o.blocked = travel < 0.0001 && v > 0.1 ? o.blocked + dt : 0
}
function route(g, o, q) {
  if (g.space.line(o, q, o.y, 0.254)) return [point(q)]
  return g.space.route(o, q)
}
function arrive(o) {
  Object.assign(o, o.home, {
    returning: null,
    wait: 1.1,
    blocked: 0,
    turn: 0,
    speed: 0,
    chat: 0,
    distant: true,
  })
  o.home = null
}
function follow(g, o, dt) {
  const a = g.state,
    S = g.space,
    d = dist(a, o)
  const f = o.follow
  if (d > 11 || o.blocked > 1.12) {
    g.regroup()
    return
  }
  const moved = dist(a, f.anchor) > 0.089
  if (moved) {
    f.anchor = point(a)
    f.list.push(f.anchor)
    f.idle = 0
    f.side = null
    f.set = false
  } else f.idle += dt
  if ((f.retry -= dt) < 0) {
    f.retry = 0.095
    if (o.blocked > 0.24 || f.list.length > 110) {
      f.list = route(g, o, a)
      o.blocked = 0
    } else if (f.list.length > 1) {
      // Preserve the staircase and corners between the character and the current breadcrumb.
      for (let i = f.list.length - 1; i > 0; i--) {
        if (S.line(o, f.list[i], o.y, 0.257)) {
          f.list.splice(0, i)
          break
        }
      }
    }
    if (f.idle > 0.61 && d < 2.02 && !f.set) {
      f.set = true
      if (d < 0.864 || Math.cos(a.yaw - Math.atan2(o.x - a.x, o.z - a.z)) > 0.785) {
        const q = flank(g, o, true)
        if (q && dist(o, q) > 0.28) f.side = q
      }
    }
  }
  while (f.list.length && dist(o, f.list[0]) < 0.095) f.list.shift()
  let goal = f.side || f.list[0]
  if (f.side && dist(o, f.side) < 0.036) goal = f.side = null
  const corner = f.list.length > 1 || Math.abs(a.y - o.y) > 0.38
  const v = f.side
    ? 1.65
    : corner
      ? clamp(1.26 + (d - 1.17) * 3.6, 1.21, 7.69)
      : clamp((d - 1.345) * 4.45, 0, 7.69)
  if (goal && v > 0.132) walk(g, o, goal, v, dt)
  else {
    o.speed *= Math.exp(-dt * 10)
    o.blocked = 0
    turn(o, Math.atan2(a.x - o.x, a.z - o.z), dt)
  }
}
function goBack(g, o, dt) {
  const list = o.returning
  while (list.length && dist(o, list[0]) < 0.061) list.shift()
  if (!list.length || o.blocked > 0.92) return arrive(o)
  walk(g, o, list[0], 1.782, dt)
}
// Fit both people on a 16:9 sensor. A view must clear the wall, the shoulders
// of both subjects, the lens near plane and any colleagues going about their day.
function views(g, o, a) {
  const S = g.space,
    h = g.eyeHeight(),
    k = o.actor.eyes,
    shots = []
  const others = [...g.staff, ...g.population.seated].filter(
    (p) => p !== o && dist(a, p) < 4.8 && Math.abs(p.y - a.y) < 1.812,
  )
  for (let i = 0; i < 24; i++) {
    const yaw = a.yaw + (PI * i) / 12,
      s = Math.sin(yaw),
      c = Math.cos(yaw)
    let pick
    for (let side of [1, -1]) {
      const b = { x: a.x + c * side * 0.743, z: a.z - s * side * 0.743 }
      b.y = S.height(b.x, b.z, a.y)
      if (Math.abs(b.y - a.y) > 0.19 || !S.line(a, b, a.y, 0.258) || !freeOfCrowd(g, b, o)) continue
      const x = (a.x + b.x) * 0.5,
        z = (a.z + b.z) * 0.5,
        y = (a.y + h + b.y + k) * 0.5
      for (const lens of [28, 35, 24, 18, 14]) {
        const distance = lens * 0.0691
        const cam = {
          x: x + s * distance,
          z: z + c * distance,
          y: y + 0.067,
          yaw,
          pitch: Math.atan2(0.435, distance),
          allowPlayer: true,
        }
        if (
          others.some((p) => {
            const f = (p.x - x) * s + (p.z - z) * c
            return (
              f > -0.386 &&
              f < distance + 0.23 &&
              Math.abs((p.x - x) * c - (p.z - z) * s) < 0.34 + 0.711 * (1 - f / distance)
            )
          })
        )
          continue
        if (
          [a, b].some((q, index) => {
            const eye = { x: q.x, y: q.y + (index ? k : h), z: q.z }
            return (
              S.trace(eye, cam, false, 0.152) < 1 ||
              S.trace({ ...eye, y: eye.y - 0.72 }, cam, false, 0.119) < 1
            )
          })
        )
          continue
        const traffic = others.reduce((weight, p) => {
          const f = (p.x - x) * s + (p.z - z) * c,
            w = Math.abs((p.x - x) * c - (p.z - z) * s)
          if (f >= distance + 0.36 || f < -1.39 || w > 1.59 - 0.61 * f) return weight
          return weight + 0.71 * (f > -0.822 ? 1 : 0.48)
        }, 0)
        const score = Math.abs(lens - 28) * 0.018 + (lens < 18 ? 0.655 : 0) + dist(b, o) * 0.066 + traffic
        if (!pick || pick.score > score) pick = { b, cam, lens, score, i }
        if (lens <= 28) break
      }
    }
    if (pick) shots.push(pick)
  }
  // Default to the current view direction, then let the player orbit in steps.
  let start = 0,
    best = Infinity
  for (const [j, v] of shots.entries()) {
    const cost = Math.min(v.i, 24 - v.i) * 0.126 + v.score
    if (cost < best) {
      best = cost
      start = j
    }
  }
  return [...shots.slice(start), ...shots.slice(0, start)]
}
// The previous guest can be walking back through the next meeting point.
// Try one small step within the same room before giving up on a portrait.
// Neither walls nor bystanders are hidden to make a shot work.
function blocking(g, o) {
  const a = g.state,
    S = g.space
  const spot = (q) => {
    if (
      !freeOfCrowd(g, q, o) ||
      g.population.seated.some((p) => Math.abs(p.y - q.y) < 1.55 && dist(q, p) < 0.53)
    )
      return
    const shots = views(g, o, q)
    if (shots.length) return { shots, mark: point(q) }
  }
  const fixed = spot(a)
  if (fixed) return fixed
  const room = zone(a)
  for (const r of [0.62, 1.02, 1.46]) {
    for (const offset of [1.571, -1.571, 0.785, -0.785, 2.356, -2.356, 0, PI]) {
      const ang = a.yaw + offset
      const x = a.x + r * Math.sin(ang),
        z = a.z + r * Math.cos(ang)
      const q = { x, z, y: S.height(x, z, a.y), yaw: a.yaw }
      if (Math.abs(q.y - a.y) > 0.125 || zone(q) !== room || !S.line(a, q, a.y, 0.296)) continue
      const step = spot(q)
      if (step) return step
    }
  }
}
export const Companions = {
  wish(o = this.buddy) {
    return requests[o.id]
  },
  restoreBuddy() {
    const o = this.staff.find((p) => p.id === this.p.buddy)
    if (o) {
      this.setBuddy(o)
      this.regroup()
    }
  },
  setBuddy(o) {
    const prev = this.buddy
    if (prev) {
      prev.follow = null
      prev.chat = 0
      prev.blocked = 0
      prev.poseWave = undefined
      prev.returning = route(this, prev, prev.home)
      if (!prev.returning.length) arrive(prev)
    }
    this.buddy = o || null
    this.p.buddy = o?.id || null
    if (!o) return
    o.home ??= { ...point(o), angle: o.angle }
    o.returning = null
    o.chat = 0
    o.speed = 0
    o.blocked = 0
    o.follow = { list: route(this, o, this.state), anchor: point(this.state), idle: 0, retry: 0 }
  },
  regroup() {
    const o = this.buddy
    if (!o) return
    const a = this.state,
      q = flank(this, o)
    if (q) {
      Object.assign(o, q, { angle: Math.atan2(a.x - q.x, a.z - q.z), speed: 0, blocked: 0, turn: 0 })
    } else if (dist(o, a) > 3 || Math.abs(a.y - o.y) > 1) {
      // A very narrow doorway may have no clear spot next to the player.
      const alt = this.landing({ ...a, actor: o.actor, angle: a.yaw + PI }, 0.929)
      if (alt && dist(alt, a) > 0.572) Object.assign(o, point(alt), { speed: 0, blocked: 0 })
    }
    o.follow = { list: q ? [] : route(this, o, a), anchor: point(a), idle: 0, retry: 0 }
  },
  companionStep(dt) {
    if (this.mode === 'groupPhoto' && this.pairScene) return this.pairGesture()
    if (this.trip) return
    const o = this.buddy
    if (o && o !== this.stroll?.guest) {
      const talk = this.chatId === o.id
      o.chat += (+talk - o.chat) * (1 - Math.exp(-dt * 6))
      if (this.mode === 'play' && !this.flight) follow(this, o, dt)
      else {
        o.speed *= Math.exp(-dt * 12)
        if (talk) turn(o, Math.atan2(this.state.x - o.x, this.state.z - o.z), dt)
      }
    }
    if (this.mode === 'play') for (const q of this.staff) if (q.returning) goBack(this, q, dt)
  },
  invite(o) {
    this.close()
    this.setBuddy(o)
    this.hud.sync()
    this.keep()
    this.buddyPage()
  },
  buddyPage() {
    const o = this.buddy
    if (!o) return this.people()
    this.open('company')
    const [i, line, thanks] = this.wish(),
      place = places[i],
      done = this.p.partners.includes(o.id)
    const here = zone(this.state) === i
    const html = `<div class="inviteCard">
   <div>${badge(this.faces[o.index], 74)}<div><small>${o.job} · 同行中</small><h2>${o.name}</h2></div></div>
   <p>${done ? thanks : line}</p>
   <div class="wish">${icon(done ? 'check' : 'pin', 21)}<div><b>${place.name}</b><small>${done ? '已完成合影' : here ? '已经到了，来合影吧' : place.floor + ' · ' + place.tip}</small></div></div>
   <div class="wishButtons">${btn('buddyGo:walk', '步行带路', 'outline', 'walk')}${btn('buddyGo:warp', '直接前往', 'outline', 'pin')}</div>
   <div class="wishButtons">${btn('mealGo', this.p.meals.includes(o.id) ? '再去吃顿饭' : '去餐区聊聊', 'outline', 'coffee')}</div>
   <p class="note">按 Y 在别处也能合影。到约定地点合影，还能点亮通讯录上的相机。</p>
  </div>`
    this.hud.modal(
      '一起走走',
      '剧组合影  /  ' + pad(this.p.partners.length) + ' · 12',
      html,
      'compact companyPanel',
      'talk',
      btn('dismiss', '结束同行', 'plain') +
        btn('close', '继续逛', 'outline') +
        btn('together', '合影', 'primary', 'camera', 'Y'),
    )
  },
  endCompany() {
    const o = this.buddy
    if (!o) return
    this.setBuddy(null)
    this.close()
    this.hud.hint(o.name + ' 回去工作了，按 K 可以再见面', 'talk')
  },
  pair() {
    const o = this.buddy,
      a = this.state
    if (this.mode === 'groupPhoto') return this.close()
    if (!o) return this.people()
    if (this.flight) this.toggleDrone()
    this.jump = 0
    this.liftSpeed = 0
    this.speed = 0
    this.viewY = a.y
    const placement = blocking(this, o)
    if (!placement) {
      this.hud.hint('这里站不下两个人，到开阔一点的地方再合影吧', 'camera', 3650)
      return
    }
    this.open('groupPhoto')
    this.pairScene = {
      before: { ...point(o), angle: o.angle, turn: o.turn, chat: o.chat, speed: o.speed },
      angle: this.angle,
      origin: point(a),
      shots: placement.shots,
      index: 0,
      pose: 0,
      placement: 0,
      motion: new PortraitMotion(),
    }
    Object.assign(a, placement.mark)
    this.viewY = a.y
    const el = $('cameraUI')
    el.hidden = false
    const isWish = zone(a) === this.wish()[0]
    el.innerHTML = `<div class="viewfinder pairFrame"><div class="sensor"><div class="frameMarks"></div></div></div>
   <div class="finderTop">${tool('close', 'x', '退出合影', 'Esc')}<div id="shootInfo" class="${isWish ? 'ready' : ''}">${icon(isWish ? 'star' : 'camera', 17)}与${o.name}合影${isWish ? ' · 约定地点' : ''}</div>${tool('album', 'album', '相册', 'P')}</div>
   <div class="focusBar"><button class="outline" data-act="pairAngle:-1" title="上一个角度" aria-label="上一个角度">${icon('back', 17)}</button><button id="pairFrame" data-act="pairFrame" title="G · 切换合影构图" aria-label="切换合影构图"><b id="pairAngle"></b><span id="pairCrop" aria-live="polite"></span></button><button class="outline" data-act="pairAngle:1" title="下一个角度" aria-label="下一个角度">${icon('forward', 17)}</button></div>
   <div class="shutterBox"><button id="shutter" data-act="pairShot" aria-label="合影"><i></i></button><small>按空格拍摄</small></div>
   <div class="finderFoot pairFoot">${btn('pairPose', '挥挥手', 'tiny', 'role')}${btn('company', '同行', 'tiny', 'walk')}</div>
   <div id="previewSnap" hidden></div>`
    this.pairView()
  },
  pairView(dir = 0) {
    const s = this.pairScene,
      o = this.buddy
    s.index = (s.index + dir + s.shots.length) % s.shots.length
    const { b, cam, lens } = s.shots[s.index]
    const a = this.state,
      q = Math.sign((b.x - a.x) * Math.cos(cam.yaw) - (b.z - a.z) * Math.sin(cam.yaw))
    const yaw = q * Math.atan2(0.3715, lens * 0.0691)
    s.faceSign = q
    s.baseTurn = Math.abs(yaw)
    s.eyeSlope = clamp(Math.atan2(a.y + this.eyeHeight() - b.y - o.actor.eyes, 0.743), -0.236, 0.236)
    this.angle = cam.yaw + yaw * 0.32
    Object.assign(o, b, {
      angle: cam.yaw - yaw * 0.32,
      turn: 0,
      speed: 0,
      chat: 0,
    })
    this.pairGesture()
    const shot = framePair(s.shots[s.index], s.placement)
    this.focus = shot.cam
    this.photoLens = shot.lens
    const label = ['居中', '人在右', '人在左'][s.placement]
    $('pairCrop').textContent = label + ' · ' + shot.lens + ' mm'
    $('pairFrame').setAttribute('aria-label', '合影构图，当前' + label + '，点按切换')
    $('pairFrame').dataset.side = String(s.placement)
    $('pairAngle').textContent = pad(s.index + 1) + ' / ' + pad(s.shots.length)
    this.cameraPose(0, true)
    this.redraw = true
  },
  pairGesture() {
    const s = this.pairScene,
      o = this.buddy
    this.portraitAim = s.motion.resolve(this.t, false, s.faceSign, s.baseTurn, s.eyeSlope)
    o.portraitAim = s.motion.resolve(this.t, true, s.faceSign, s.baseTurn, -s.eyeSlope)
    this.poseWave = this.portraitAim.wave
    o.poseWave = o.portraitAim.wave
  },
  leavePair() {
    const s = this.pairScene
    if (!s) return
    Object.assign(this.buddy, s.before, { poseWave: undefined })
    this.angle = s.angle
    Object.assign(this.state, s.origin)
    this.viewY = this.state.y
    this.poseWave = 0
    this.portraitAim = null
    this.buddy.portraitAim = null
    this.pairScene = null
    this.photoLens = this.p.lens
    this.focus = null
  },
  pairCapture() {
    this.draw(0)
    const o = this.buddy,
      p = this.p,
      r = this.gallery.take(o)
    if (!r) return
    const fresh = zone(this.state) === this.wish()[0] && unique(p.partners, o.id)
    this.keep()
    this.hud.flash()
    this.hud.sync()
    const preview = $('previewSnap')
    preview.hidden = false
    preview.innerHTML = `<img src="${r.photo.thumb}" alt="合影"><strong>${fresh ? '约定完成 · ' + p.partners.length + ' / 12' : '已存入相册'}</strong>`
    clearTimeout(this.previewTimeout)
    this.previewTimeout = setTimeout(() => (preview.hidden = true), 2670)
    if (fresh) this.hud.hint(this.wish()[2], 'star', 3410)
  },
  companionAction(key, n, arg) {
    const o = this.buddy
    if (key === 'together') {
      this.pair()
      return true
    }
    if (key === 'invite' && this.mode === 'chat') {
      this.invite(this.speaker)
      return true
    }
    if (!o) return false
    if (key === 'company') this.buddyPage()
    else if (key === 'dismiss') this.endCompany()
    else if (key === 'buddyGo') {
      this.go(places[this.wish()[0]], arg, () => {
        this.hud.hint('到约定地点了，和' + o.name + '合影吧', 'camera', 3200)
      })
    } else if (this.mode === 'groupPhoto') {
      if (key === 'pairAngle') {
        this.pairView(n)
      } else if (key === 'pairFrame') {
        const s = this.pairScene
        s.placement = (s.placement + 1) % 3
        this.pairView()
      } else if (key === 'pairPose') {
        const s = this.pairScene
        s.pose = (s.pose + 1) % 3
        s.motion.choose(s.pose, this.t, this.p.settings.reduce)
        this.pairView()
        document.querySelector('[data-act="pairPose"]').innerHTML =
          icon('role', 19) + ['挥挥手', '看对方', '看镜头'][s.pose]
      } else if (key === 'pairShot') this.pairCapture()
      else return false
    } else return false
    return true
  },
}
