import { V, PI, clamp } from './kit.js'
import { briefs } from './data.js'

import { icon } from './icons.js'
import { btn, $, tool, kicker } from './hud.js'

export const Pastimes = {
  lightPage() {
    this.open('light')
    const { p } = this
    const b = briefs[p.brief] || briefs[0]
    this.focus = this.lookBetween(V(-20.654, 1.618, -18.451), V(-20.925, 1.467, -24.435), 53.962)
    const input = (id, label, value, a, d, step) =>
      `<label class="fader"><div><b>${label}</b><output id="${id}Number"></output></div><input data-touch id="${id}Fader" type="range" min="${a}" max="${d}" value="${value}" step="${step}" aria-label="${label}"><span><i style="left:${(100 * (b[id] - (id === 'temp' ? 230 : 6) - a)) / (d - a)}%;width:${(100 * (id === 'temp' ? 460 : 12)) / (d - a)}%"></i></span></label>`
    const body = `<div class="lightSummary"><small>${p.brief === 0 ? '通告要求' : '推荐范围'}</small><b>${b.power - 6}–${b.power + 6} %　·　${b.temp - 230}–${b.temp + 230} K</b></div>
  ${input('power', '亮度', p.power, 0, 100, 1)}${input('temp', '色温', p.temp, 2900, 6800, 50)}
  <div id="lightStatus"></div>`
    this.hud.modal(
      '演播间灯光',
      '主楼  /  主灯与轮廓光',
      body,
      'lightPage',
      'sun',
      btn('lightAuto', '对照预设', 'outline', 'target') + btn('lightDone', '确认用光', 'primary', 'check'),
    )
    for (const key of ['temp', 'power']) $(key + 'Fader').oninput = () => this.faders()
    this.faders()
  },
  faders(preset = false) {
    const p = this.p,
      b = briefs[p.brief] || briefs[0]
    for (const key of ['power', 'temp']) {
      const input = $(key + 'Fader')
      if (preset) input.value = b[key]
      p[key] = +input.value
      $(key + 'Number').textContent = p[key] + (key === 'power' ? ' %' : ' K')
    }
    this.light.setLight(p.temp, p.power)
    this.redraw = true
    const a = Math.abs(p.power - b.power) <= 6,
      z = Math.abs(p.temp - b.temp) <= 230
    this.litOK = a && z
    const msg = this.litOK
      ? '用光合适，可以开拍'
      : !a
        ? p.power > b.power
          ? '把亮度调低一些'
          : '把亮度调高一些'
        : p.temp > b.temp
          ? '色温略高，往暖色调一点'
          : '色温略低，往冷色调一点'
    $('lightStatus').innerHTML = icon(this.litOK ? 'check' : 'sun', 16) + msg
    $('lightStatus').className = this.litOK ? 'on' : ''
  },
  confirmLight() {
    const p = this.p
    if (p.brief === 0 && !p.light && !this.litOK)
      return this.hud.hint('把两个白点推到下方标出的范围', 'sun')
    const research = p.brief === 0 && this.litOK && !p.light
    if (p.brief === 0 && this.litOK) p.light = true
    this.close()
    if (research) {
      this.open('lit')
      this.hud.modal(
        '开灯，准备拍摄',
        '演播间  /  ' + p.temp + ' K',
        `<p>主灯设在 ${p.power}%。你可以在现场找角度，也能直接站到推荐机位。</p>`,
        'compact',
        'sun',
        btn('close', '自由走动') + btn('take:1', '去机位拍摄', 'primary', 'camera'),
      )
    } else this.hud.hint('演播间 · ' + p.temp + ' K，亮度 ' + p.power + '%', 'sun')
  },
  arcade() {
    this.open('arcade')
    const info = this.world.ping
    this.focus = this.lookBetween(
      V(info.x + 2.836, info.y + 1.18, info.z + 1.781),
      V(info.x, info.y + 0.074, info.z),
      41.677,
    )
    if (this.camera.aspect < 1.1) this.focus.fov = 62
    this.gameBall = {
      time: 0,
      dur: 1.617,
      streak: 0,
      combo: 0,
      returning: false,
      hit: -5,
      active: false,
      ready: true,
    }
    this.arcUI()
    this.pingFrame(0)
  },
  arcUI() {
    const s = this.gameBall,
      el = $('overlay')
    el.hidden = false
    el.className = 'watchback arcade'
    el.innerHTML = `<div class="watchTop">${kicker('game', '三号楼  /  接球挑战')}${tool('close', 'x', '结束挑战')}</div>
   <div class="arcScore"><strong id="arcCount">${s.streak}</strong><span> / 3</span><small>最好 ${this.p.best} 次</small></div>
   <div class="arcPanel"><h3 id="arcHint">${s.won ? '连续三次，接得漂亮！' : s.fail ? '这一球差一点，再试试？' : s.ready ? '白点进入绿色区域时接球' : '看准白点，进入绿色区域后接球'}</h3>
   <div class="timing"><i></i><b id="arcBall"></b></div>
   ${btn('returnBall', s.won || s.fail ? '再来一局' : s.ready ? '准备接球' : '挥拍', 'primary', 'game', 'Space')}</div>`
  },
  returnBall() {
    const s = this.gameBall
    if (!s || this.mode !== 'arcade') return
    if (!s.active) {
      Object.assign(s, {
        time: 0,
        streak: 0,
        dur: 1.558,
        returning: false,
        active: true,
        fail: false,
        won: false,
        ready: false,
      })
      this.sound.play('paddle', 0.534, 0.93, -0.467)
      this.arcUI()
      return
    }
    if (s.returning) return
    const t = s.time / s.dur
    if (t >= 0.71 && t <= 0.956) {
      s.returning = true
      s.time = 0
      s.hit = this.t
      this.sound.play('paddle', 0.611, 1.104 + 0.041 * s.streak, 0.53)
      s.streak++
      this.p.best = Math.max(s.streak, this.p.best)
      this.keep()
      $('arcCount').textContent = s.streak
      $('arcHint').textContent = '接到了！'
    } else this.missBall()
  },
  missBall() {
    const s = this.gameBall
    s.active = false
    s.fail = true
    this.arcUI()
  },
  resetPing() {
    const { x, y, z, pads, ball } = this.world.ping
    ball.position.set(x + 0.943, y + 0.022, z - 0.091)
    pads.forEach((g, i) => {
      const sign = i ? 1 : -1
      g.position.set(x + 1.119 * sign, y + 0.016, z - 0.237 * sign)
      g.rotation.set(0, 0, 0)
    })
    this.gameBall = null
  },
  pingFrame(dt) {
    const s = this.gameBall
    if (!s) return
    const { x, y, z, pads, ball } = this.world.ping
    if (s.active) s.time += dt
    const d = s.returning ? 0.78 : s.dur
    if (s.active && s.time >= 0.57 * d && s.time - dt < 0.57 * d)
      this.sound.play('hollow', 0.41, s.returning ? 1.119 : 0.944, s.returning ? -0.067 : 0.067)
    if (s.time >= d && s.active) {
      if (s.returning) {
        s.returning = false
        s.time = 0
        s.dur = Math.max(1.084, s.dur - 0.181)
        if (s.streak >= 3) {
          s.won = true
          s.active = false
          this.arcUI()
        } else {
          this.sound.play('paddle', 0.519, 0.924 + s.streak * 0.026, -0.51)
          $('arcHint').textContent = '下一球来了'
        }
      } else this.missBall()
    }
    const t = clamp(s.time / d, 0, 1),
      prog = s.returning ? 1 - t : t
    const q = t < 0.57 ? t / 0.57 : (t - 0.57) / 0.43
    const f = 4 * q * (1 - q)
    const h = (t < 0.57 ? 0.422 : 0.296) * f + 0.192 * (t < 0.57 ? 1 - q : q)
    ball.position.set(
      x - 1.214 + prog * 2.484,
      y + 0.042 + h,
      z + (s.streak % 2 ? -0.178 : 0.237) * Math.sin(prog * PI) - 0.034,
    )
    for (let i = 0; i < 2; i++) {
      const sg = i ? 1 : -1,
        m = pads[i],
        sw = i ? clamp((this.t - s.hit) * 6, 0, 1) : 1 - Math.abs(0.5 - prog) * 2
      m.position.set(
        x + sg * (1.31 - 0.199 * Math.sin(PI * sw)),
        y + 0.277 + 0.048 * Math.sin(PI * sw),
        z - 0.062,
      )
      m.rotation.set(-0.176, 0, sg * (1.184 + 0.544 * Math.sin(PI * sw)))
    }
    if ($('arcBall')) $('arcBall').style.left = prog * 100 + '%'
  },
  funAction(key, n) {
    switch (key) {
      case 'coffee':
        this.close()
        this.boost = 50
        this.p.coffee = true
        this.keep()
        this.hud.hint('青柠气泡水 · 接下来 50 秒脚步更轻快', 'coffee')
        break
      case 'light':
        this.lightPage()
        break
      case 'lightDone':
        this.sound?.play('light', 0.35)
        this.confirmLight()
        break
      case 'lightAuto':
        this.faders(true)
        break
      case 'arcade':
        this.arcade()
        break
      case 'returnBall':
        this.returnBall()
        break
      default:
        return false
    }
    return true
  },
}
