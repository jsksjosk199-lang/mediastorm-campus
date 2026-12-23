import { V, clamp, PI } from './kit.js'
import { startTable, launch, advancePool, assisted, opening } from './billiards.js'
import { poolSpot } from './pool-model.js'
import { $, btn, tool, kicker } from './hud.js'

function frameTable(g) {
  const s = g.pool,
    screenX = innerWidth,
    screenY = innerHeight
  const aspect = g.camera.aspect
  const info = $('poolHeader'),
    foot = $('poolBottom')
  const top = info ? Math.max(42, info.getBoundingClientRect().bottom + 8) : 67
  const bottom = foot ? screenY - foot.getBoundingClientRect().top + 11 : 92
  const portrait = aspect < 0.922
  const room = Math.max(0.36, (screenY - top - bottom) / screenY)
  const height = Math.max((portrait ? 3.27 : 1.922) / room, (portrait ? 1.969 : 3.409) / aspect)
  const dy = 2.791,
    yaw = poolSpot.yaw + (portrait ? PI / 2 : 0)
  const bias = ((bottom - top) * 0.5 * height) / screenY
  const pos = V(poolSpot.x + Math.sin(yaw) * bias, poolSpot.y + dy, poolSpot.z + Math.cos(yaw) * bias)
  g.focus = { ...pos, yaw, pitch: PI / 2, fov: (2 * Math.atan((0.5 * height) / dy) * 180) / PI }
  s.frame = { screenX, screenY, height, bias, aspect, portrait }
}
function adjust(s, angle, sticky) {
  s.raw = angle
  const helper = assisted(s, angle, sticky && s.help ? 0.059 : 0.002)
  s.angle = helper.angle
  s.locked = helper.lit
  s.note = helper.lit ? '已对准球袋，留意力度' : s.help ? '点击或拖动桌面瞄准' : '辅助已关，轻按方向键微调'
}
function pointer(s, e) {
  const { screenX, screenY, height, bias, aspect, portrait } = s.frame
  const dx = (e.clientX / screenX - 0.5) * height * aspect,
    dz = (e.clientY / screenY - 0.5) * height + bias
  const x = portrait ? dz : dx,
    z = portrait ? -dx : dz
  const a = s.balls[0]
  if (Math.hypot(x - a.x, z - a.z) < 0.066) return
  adjust(s, Math.atan2(z - a.z, x - a.x), true)
}
function pause(s) {
  return s.rolling || s.prep > 0 || s.finished
}
const best = (g) => '最好 ' + g.p.poolBest + ' / 3'
export const Pool = {
  playPool(full = false) {
    if (this.mode !== 'pool') this.open('pool')
    const s = (this.pool = startTable(full)),
      angle = opening(full)
    Object.assign(s, {
      angle,
      raw: angle,
      force: full ? 0.838 : 0.49,
      help: true,
      prep: 0,
      striking: false,
      clickT: -1,
      streak: 0,
      lastSink: -1,
      note: full ? '自由练习，随时可以重新摆球' : '六杆内打完三颗球，第一杆已瞄好',
    })
    this.poolPage()
    frameTable(this)
    this.world.billiards.balls(s.balls)
    this.world.billiards.spot(s, 0)
    this.cameraPose(0, true)
    this.redraw = true
  },
  poolPage() {
    const s = this.pool,
      el = $('overlay')
    el.hidden = false
    el.className = 'poolRoom'
    el.innerHTML = `<div id="poolAim" role="application" tabindex="0" aria-label="拖动瞄准，方向键微调，空格击球"></div>
   <div class="watchTop" id="poolHeader">
    ${kicker('game', s.full ? '台球  /  自由练习' : '台球  /  六杆挑战')}
    <div id="poolRecord"><strong id="poolScore"></strong><small id="poolStep"></small></div>
    <div>${btn('poolSwitch', s.full ? '六杆挑战' : '完整摆球', 'tiny')}${tool('poolReset', 'refresh', '重新摆球')}${tool('close', 'x', '离开球台')}</div>
   </div>
   <div id="poolBottom">
    <div id="poolCall" role="status"></div>
    <div class="poolTools">
     <div class="poolTurn">${tool('poolNudge:-1', 'back', '向左微调')}${btn('poolHelp', '辅助开', 'tiny', 'target')}${tool('poolNudge:1', 'forward', '向右微调')}</div>
     <label for="poolPower"><span>力度</span><input type="range" min="1" max="100" value="${Math.round(s.force * 100)}" id="poolPower" data-touch><output id="poolForce"></output></label>
     ${btn('poolFire', '击球', 'primary', 'game', 'Space')}
    </div>
   </div>`
    const aim = $('poolAim'),
      range = $('poolPower')
    aim.onpointerdown = (e) => {
      if (pause(s) || s.pointer != null || e.button > 0) return
      aim.setPointerCapture(e.pointerId)
      s.pointer = e.pointerId
      pointer(s, e)
      this.poolStatus()
    }
    aim.onpointermove = (e) => {
      if (!pause(s) && s.pointer === e.pointerId) {
        pointer(s, e)
        this.poolStatus()
      }
    }
    aim.onlostpointercapture = () => {
      s.pointer = null
    }
    range.oninput = (e) => {
      s.force = Number(e.target.value) / 100
      this.poolStatus()
    }
    range.onchange = (e) => e.target.blur()
    this.poolStatus()
  },
  poolStatus() {
    const s = this.pool
    if (!s || this.mode !== 'pool') return
    $('poolScore').textContent = s.score + ' / ' + (s.full ? 15 : 3)
    $('poolStep').textContent = s.full ? '已击 ' + s.hits + ' 杆' : '剩 ' + (6 - s.hits) + ' 杆'
    $('poolForce').textContent = Math.round(s.force * 100) + '%'
    const label = $('poolCall')
    label.textContent = s.note
    label.classList.toggle('lit', !!s.locked || (s.finished && s.score === s.balls.length - 1))
    const fire = $('poolBottom').querySelector('[data-act=poolFire]')
    fire.disabled = s.rolling || s.prep > 0
    if (s.finished) fire.textContent = '再来一局'
    for (const item of $('poolBottom').querySelectorAll('input,button:not([data-act=poolFire])'))
      item.disabled = pause(s)
    this.redraw = true
  },
  poolShoot() {
    const s = this.pool
    if (s.finished) return this.playPool(s.full)
    if (pause(s)) return
    s.prep = this.p.settings.reduce ? 0.006 : 0.268
    s.drawSpan = s.prep
    s.locked = false
    s.note = '出杆中…'
    this.poolStatus()
  },
  poolFrame(dt) {
    const s = this.pool,
      g = this.world.billiards
    if (
      innerWidth !== s.frame.screenX ||
      innerHeight !== s.frame.screenY ||
      s.frame.aspect !== this.camera.aspect
    ) {
      frameTable(this)
      this.cameraPose(0, true)
    }
    if (!pause(s)) {
      const keys = this.input.keys,
        turn = +keys.has('ArrowRight') - keys.has('ArrowLeft') + keys.has('KeyD') - keys.has('KeyA')
      if (turn && this.t - (s.turnAt || 0) > 0.134) {
        const speed = keys.has('ShiftLeft') ? 0.118 : clamp(0.04 + (this.t - s.turnAt) * 0.81, 0.07, 1.73)
        adjust(s, s.raw + turn * dt * speed, false)
        this.poolStatus()
      }
    }
    let lift = 0
    if (s.prep > 0) {
      s.prep = Math.max(0, s.prep - dt)
      lift = (0.103 + s.force * 0.104) * Math.sin(PI * (1 - Math.pow(s.prep / s.drawSpan, 1.497)))
      if (s.prep <= 0) launch(s, s.angle, s.force)
    }
    if (s.rolling) {
      advancePool(s, dt)
      g.balls(s.balls)
      for (const e of s.events) {
        if (e.kind === 'cue') this.sound.play('chalk')
        if ((e.kind === 'hit' || e.kind === 'rail') && this.t - s.clickT > 0.063) {
          this.sound.play(e.kind === 'rail' ? 'ball' : 'clack')
          s.clickT = this.t
        }
        if (e.kind === 'pocket' || e.kind === 'scratch') {
          s.lastSink = s.hits
          this.sound.play('pocket')
          s.note = e.kind === 'pocket' ? e.id + ' 号球进袋！' : '白球落袋，停稳后回到开球区'
        }
        if (e.kind === 'done') {
          if (!s.full && this.p.poolBest < s.score) {
            this.p.poolBest = s.score
            this.keep()
          }
          if (s.finished) {
            const win = s.score === s.balls.length - 1
            s.note = win ? s.hits + ' 杆清台 · 漂亮！' : '本局进 ' + s.score + ' 球 · ' + best(this)
            this.sound.play(win ? 'finish' : 'miss')
          } else if (s.lastSink !== s.hits) s.note = '差一点，拖动瞄准下一杆'
          else if (!s.paid) s.note = '白球已归位，重新瞄准吧'
          else s.note = '进了！在球台上拖动瞄准下一颗'
        }
      }
      if (s.events.length) {
        this.poolStatus()
        s.events.length = 0
      }
    }
    g.spot(s, lift)
  },
  poolAction(key, n) {
    if (this.mode !== 'pool') return false
    const s = this.pool
    if (key === 'poolReset') this.playPool(s.full)
    else if (key === 'poolSwitch') this.playPool(!s.full)
    else if (key === 'poolFire') this.poolShoot()
    else if (key === 'poolNudge') {
      if (!pause(s)) {
        s.turnAt = this.t
        adjust(s, s.angle + 0.0034 * n, false)
        this.poolStatus()
      }
    } else if (key === 'poolPower') {
      if (!pause(s)) {
        s.force = clamp(Math.round(s.force * 100 + n * 3), 1, 100) / 100
        $('poolPower').value = Math.round(s.force * 100)
        this.poolStatus()
      }
    } else if (key === 'poolHelp') {
      if (!pause(s)) {
        s.help = !s.help
        $('poolBottom').querySelector('[data-act=poolHelp]').textContent = s.help ? '辅助开' : '辅助关'
        adjust(s, s.raw, true)
        this.poolStatus()
        frameTable(this)
      }
    } else return false
    return true
  },
}
