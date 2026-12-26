import { V } from './kit.js'
import { newRally, swing, advanceRally, trajectory, replayRally } from './rally.js'
import { playAtTable } from './table-match.js'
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
    if (this.mode === 'arcade') return
    this.open('arcade')
    this.gameBall = newRally()
    this.tableMatch = playAtTable(this)
    this.focus = this.tableMatch.camera()
    this.arcUI()
    this.pingFrame(0)
  },
  arcUI() {
    const s = this.gameBall,
      el = $('overlay')
    if (!s) return
    el.hidden = false
    el.className = 'watchback arcade'
    const missed = s.error < 0 ? '按早了' : '按晚了'
    const delta = Math.abs(s.error)
    const fail =
      s.time >= s.dur - 1e-6
        ? '球飞过去了，试试早一点'
        : missed + ' ' + (delta < 0.01 ? '不到 0.01' : delta.toFixed(2)) + ' 秒'
    const title = s.review
      ? '最后一球  ·  ¼ 速回看'
      : s.won
        ? '三板都接住了！'
        : s.fail
          ? fail
          : s.ready
            ? '看准白点，进绿色区就挥拍'
            : '白点进绿色区就挥拍'
    const retry = s.won || s.fail
    el.innerHTML = `<div class="watchTop">${kicker('game', '三号楼  /  接球挑战')}<div class="matchTools">${tool('rallyReverse', 'camera', '交换机位', 'V')}${tool('close', 'x', '结束挑战')}</div></div>
    <div class="arcScore"><strong id="arcCount">${s.streak}</strong><span> / 3</span><small>最好 ${this.p.best} 次</small></div>
    <div class="arcPanel"><h3 id="arcHint">${title}</h3>
    <div class="timing"><i></i><b id="arcBall"></b><em id="pressMark" hidden></em></div>
    ${btn('returnBall', retry ? '再来一局' : s.ready ? '准备接球' : '挥拍', 'primary', 'game', 'Space')}</div>
    ${retry ? `<div class="lastSpin" id="lastSpin" hidden>${btn('pingReview', s.review ? '退出慢放' : '回看最后一球', 'outline', s.review ? 'back' : 'play', 'R')}</div>` : ''}`
    if (s.review) {
      const mark = $('pressMark')
      const l = s.legs[s.review.leg]
      const key = s.won ? s.presses.at(-1) : s.last
      if (key < l.end) {
        mark.style.left = 100 * ((key - l.start) / (l.end - l.start)) + '%'
        mark.hidden = false
      }
      $('overlay').querySelector('[data-act="rallyReverse"]').hidden = true
    }
    this.redraw = true
  },
  returnBall() {
    const s = this.gameBall
    if (!s || this.mode !== 'arcade') return
    const result = swing(s)
    if (result === 'serve') {
      this.sound.play('paddle', 0.534, 0.93, -0.467)
      this.arcUI()
    } else if (result === 'miss') this.arcUI()
    else if (result === 'armed') $('arcHint').textContent = '挥拍！'
  },
  resetPing() {
    this.tableMatch?.leave()
    this.gameBall = null
  },
  pingFrame(dt) {
    const s = this.gameBall
    if (!s) return
    const replay = !!s.review
    advanceRally(s, dt, (name, id) => {
      if (name === 'bounce')
        this.sound.play('hollow', 0.41, id % 2 ? 1.119 : 0.944, id % 2 ? -0.067 : 0.067)
      if (name === 'return') {
        this.sound.play('paddle', 0.611, 1.104 + 0.041 * (s.streak - 1), 0.53)
        this.p.best = Math.max(s.streak, this.p.best)
        this.keep()
        $('arcCount').textContent = s.streak
        $('arcHint').textContent = '接到了！'
      }
      if (name === 'feed') {
        this.sound.play('paddle', 0.519, 0.924 + s.streak * 0.026, -0.51)
        $('arcHint').textContent = '下一球来了'
      }
      if (name === 'finish' || name === 'miss') this.arcUI()
    })
    if (replay && !s.review) this.arcUI()
    const review = $('lastSpin')
    if (review) review.hidden = !s.review && s.clock < s.legs[s.legs.length - (s.won ? 2 : 1)].end + 0.32
    if ($('arcBall')) $('arcBall').style.left = trajectory(s).marker * 100 + '%'
    this.focus = this.tableMatch.camera()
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
      case 'rallyReverse':
        if (this.tableMatch && !this.gameBall.review) {
          this.rallyReverse = !this.rallyReverse
          this.focus = this.tableMatch.camera()
          this.cameraPose(0, true)
          this.redraw = true
        }
        break
      case 'pingReview':
        if (this.tableMatch) {
          if (this.gameBall.review) this.gameBall.review = null
          else if (!replayRally(this.gameBall)) break
          this.arcUI()
          this.pingFrame(0)
          this.cameraPose(0, true)
        }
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
