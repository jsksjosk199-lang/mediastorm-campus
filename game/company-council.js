import { $, btn, tool } from './hud.js'
import { icon } from './icons.js'
import { V } from './kit.js'
import { speak } from './expression.js'
import { opinion, mayVote, venueStyle } from './company-advice.js'
import { bill, partners, signed } from './company-plan.js'
import { menu } from './company-ledger.js'
import { stools } from './rushes.js'
import { printBadge } from './lobby-portraits.js'

// Reuse the auditorium and the actual, seated fictional staff. Never put a
// generic onstage host in place of the person behind the camera.
export const Council = {
  convene() {
    const c = this.firm,
      lead = this.operator
    if (!lead || !c) return
    this.open('council')
    const members = [0, 1].map((n) => this.staff.find((m) => m.id === opinion(c, lead, n)[0]))
    const team = this.staff.filter((m) => !members.includes(m))
    team.splice(1, 0, ...members)
    this.meet = {
      board: true,
      team,
      cursor: 1,
      view: 0,
      topic: 0,
      page: 0,
      start: this.t,
      oldLens: this.photoLens,
    }
    this.drawCouncil()
    this.cameraPose(0, true)
    this.redraw = true
  },
  aimCouncil() {
    const m = this.meet,
      narrow = innerWidth < innerHeight * 0.94
    const aspect = this.camera.aspect
    const { x, z } = stools[m.cursor]
    let pos, target, fov
    if (m.view === 0) {
      pos = V(-20.103, 2.305, -13.798)
      target = V(-20.103, 1.035, -8.003)
      fov = (2 * Math.atan(Math.max(0.27, 0.65 / aspect)) * 180) / Math.PI
    } else if (m.view === 1) {
      pos = V(-20.476, 1.78, -10.256)
      target = V(-20.476, 1.77, -14.599)
      fov = (2 * Math.atan(Math.max(0.397, 0.553 / aspect)) * 180) / Math.PI
    } else {
      pos = V(x + (m.cursor === 1 ? 0.341 : -0.341), 1.269, z - 1.266)
      target = V(x, 1.235, z)
      fov = narrow ? 60 : 41
    }
    const lens = this.lookBetween(pos, target, Math.min(129, fov))
    if (narrow) lens.rise = m.view === 2 ? -0.424 : -0.228
    else if (innerHeight <= 488) {
      lens.offset = 0.226
      lens.fov = Math.min(116, fov * 1.62)
    } else lens.rise = m.view === 2 ? -0.21 : -0.245
    this.focus = lens
  },
  drawCouncil() {
    const c = this.firm,
      id = this.operator,
      m = this.meet,
      i = m.cursor - 1
    const member = m.team[m.cursor],
      other = m.team[3 - m.cursor]
    const [person, title, line] = opinion(c, id, i)
    const room = $('overlay')
    m.start = this.t
    this.chatId = person
    if (m.view !== 1) speak(member, line, this.t)
    const k = id === 1 ? 'editorial' : 'operations'
    const entry = menu(c, k)[i]
    const can = mayVote(c, id) && entry && !entry.reason
    const pick = entry
      ? [
          ['资金', entry.money],
          ['工时', entry.hours],
          ['精力', entry.energy],
          ['信任', entry.trust],
          ['画质', entry.quality],
        ]
          .filter(([, v]) => v)
          .map(([name, v]) => name + signed(v))
          .join('　')
      : ''
    const settled = c.votes[id - 1]
    const badge =
      settled != null
        ? '已通过 · ' + opinion(c, id, settled)[1]
        : c.team != null
          ? '开机后不再改动会前安排'
          : entry?.reason || pick
    room.hidden = false
    room.className = 'coCouncil'
    room.innerHTML = `<div class="coHost">${printBadge(id - 1)}<div><b>${partners[id].name} 主持 · 12 人到场</b><small>${bill(c).name}</small></div></div>
       ${tool('close', 'x', '散会', '', 'coDismiss')}
       <article role="dialog" aria-label="剧组碰头会">
       <div><b>${member.name}</b><small>${member.job}</small><em>${i + 1} / 2</em></div>
       <p>${line}</p><span>${badge}</span>
       <nav>${can ? btn('vote:' + i, '通过 · ' + title, 'primary', 'check', 'E') : ''}
       ${btn('councilNext', '听' + other.name, 'outline', 'talk', 'Q')}
       ${btn('councilCam', ['看发言人', '看全组', '看大屏'][m.view], 'outline', 'view', 'V')}
       ${btn('office', '工作台', 'plain', 'notebook', 'B')}</nav>
       </article>`
    this.aimCouncil()
    this.redraw = true
  },
  councilAction(key, n) {
    if (this.mode !== 'council') return false
    const m = this.meet
    if (key === 'close' || key === 'office' || key === 'project') {
      this.companyBook()
      return true
    }
    if (key === 'councilCam' || key === 'view') {
      m.view = [2, 0, 1][m.view]
      this.drawCouncil()
    } else if (key === 'councilNext' || key === 'ability') {
      m.cursor = 3 - m.cursor
      if (m.view === 1) m.view = 2
      this.drawCouncil()
    } else if (key === 'vote' || key === 'interact' || key === 'enter') {
      if (key === 'vote' && n !== m.cursor - 1) return true
      const k = this.operator === 1 ? 'editorial' : 'operations'
      if (!this.recordDecision(k, m.cursor - 1)) return true
      const style = venueStyle(this.firm)
      if (this.operator === 1 && [2, 3].includes(style)) this.p.tableFolded = style === 3
      if (this.operator === 1 && [4, 5].includes(style)) {
        this.p.barOpen = style === 4
        this.world.shutters.reset(this.p.barOpen)
      }
      this.keep()
      this.companyBook()
      this.hud.hint('本组安排已确认 · ' + opinion(this.firm, this.operator, m.cursor - 1)[1], 'check', 2500)
    } else if (key === 'officeRole' && [1, 2].includes(n)) {
      this.takeOffice(n, 'desk')
      this.convene()
    }
    return true
  },
}
