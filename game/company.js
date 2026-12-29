import { $ } from './hud.js'
import { pastCommand, clearTakes } from './company-archive.js'
import { icon } from './icons.js'
import { V, dist } from './kit.js'
import { unique } from './story.js'
import { stops } from './stops.js'
import { spots } from './data.js'
import { printBadge } from './lobby-portraits.js'
import {
  duty,
  actions,
  partners,
  bill,
  dayJobs,
  pending,
  nextLead,
  endOfSeason,
  describeJob,
  slotName,
  slate,
} from './company-plan.js'
import { newCompany, playMoves, decide } from './company-ledger.js'
import { book, dispatch, post, results, shotReview, closing } from './company-board.js'

const facingHome = (g, i) => {
  const o = g.staff.find((v) => v.id === partners[i].home)
  return g.landing(o, 1.96)
}
const nearJob = (g, o) => dist(o, g.state) < 4.16 && Math.abs(g.state.y - (o.y || 0)) < 1.04
const deskModes = ['office', 'officeTicket', 'officeShot']
const localMarks = ['#company', '#tim-office', '#siwei-office']
export const officeMark = (hash) => localMarks.indexOf(hash)
function updateMark(i) {
  if (!localMarks.includes(location.hash)) return
  try {
    const url = new URL(location.href)
    url.hash = localMarks[i] || ''
    history.replaceState(history.state, '', url)
  } catch {}
}
function keepPlace(g) {
  if (!g.operator || !g.p.company || g.flight || g.trip || g.drive || g.wander) return
  const { x, y, z, pitch, yaw } = g.state
  if (!g.space.canStand(x, z, y, 0.24, 0.27)) return
  g.p.company.seats[g.operator - 1] = { x, y, z, pitch, yaw }
}
export const Company = {
  restoreOffice() {
    this.operator = 0
    const save = this.p.company
    if (!save) return
    this.firm = playMoves(save.moves, save.v)
    if (save.active && (!location.hash || officeMark(location.hash) >= 0)) {
      this.operator = save.active
      this.state.mode = 1
      this.setShiftLight()
    }
  },
  takeOffice(i, mode = 'free', pin = null) {
    if (!partners[i] || this.flight || this.trip || this.wander || this.unit || this.drive) return
    if (!this.p.company) this.p.company = newCompany()
    if (this.operator) keepPlace(this)
    const save = this.p.company
    this.close()
    this.operator = save.active = i
    this.firm = playMoves(save.moves, save.v)
    this.p.settings.show = true
    this.state.mode = 1
    this.setShiftLight()
    const home = facingHome(this, i)
    const spot = pin || save.seats[i - 1] || home
    if (!this.warp(spot)) this.warp(home)
    if (!pin && !save.seats[i - 1])
      this.pointAt(
        this.staff.find((v) => v.id === partners[i].home),
        1.471,
      )
    if (!pin) updateMark(i)
    this.cameraPose(0, true)
    this.hud.sync()
    this.keep()
    this.redraw = true
    const j = duty(this.firm, i)
    if (mode === 'run' || mode === 'walk') return this.doJob(mode === 'run' ? 'warp' : 'walk')
    if (mode === 'desk') return this.companyBook()
    if (mode === 'free') {
      const next = nextLead(this.firm, i)
      const tip = next !== i ? '等' + partners[next].name + '接手' : actions[j][2]
      this.hud.hint(
        partners[i].name +
          ' · ' +
          tip +
          '　' +
          (matchMedia('(pointer: coarse)').matches ? '点头像换人' : 'Q 工作台，7 / 8 切人'),
        'role',
        2980,
      )
    }
  },
  saveOffice() {
    keepPlace(this)
  },
  setShiftLight() {
    const h = this.firm.hours
    if (this.beforeShift == null) this.beforeShift = this.state.day
    const light = h >= 11 ? 2 : h >= 8 ? 1 : 0
    if (light !== this.state.day) this.changeDay(light)
  },
  leaveOffice() {
    if (!this.operator) return
    keepPlace(this)
    if (this.p.company) this.p.company.active = 0
    this.operator = 0
    if (this.beforeShift != null && this.beforeShift !== this.state.day) this.changeDay(this.beforeShift)
    this.beforeShift = null
    updateMark(-1)
  },
  companyCard() {
    const i = this.operator,
      partner = partners[i]
    $('idcard').innerHTML =
      `${printBadge(i - 1)}<span><b>${partner.name}</b><small><kbd>R</kbd> ${i === 1 ? '内容决策' : '商务合作'} ${icon('swap', 13)}</small></span>`
    const b = $('ability')
    b.innerHTML = icon('notebook', 25) + '<kbd>Q</kbd>'
    b.title = '经营工作台  [Q]'
    b.setAttribute('aria-label', '经营工作台')
  },
  companyGoal() {
    const c = this.firm,
      i = this.operator,
      k = duty(c, i)
    const [owner, id, verb, ic, staff, room] = actions[k]
    const other = owner && owner !== i
    let target = this.staff.find((o) => o.id === id)
    if (k === 'shoot') {
      const f = pending(c),
        mark = stops[f.spot - 1]
      target = {
        ...mark.view,
        id: 'company-shoot',
        action: 'companyShoot',
        name: mark.name,
        icon: 'camera',
        y: mark.view.y || 0,
      }
    }
    if (!target) target = this.staff[0]
    const title =
      k === 'report'
        ? '本期结算'
        : other
          ? '交给' + partners[owner].name
          : k === 'shoot'
            ? slotName(pending(c))
            : staff + ' · ' + verb
    const sub = other
      ? verb + ' · ' + (room || target.name)
      : k === 'report'
        ? c.result.name
        : room || target.name
    return {
      title,
      sub,
      point: target.id,
      target,
      icon: k === 'report' ? 'spark' : ic,
      role: this.state.role,
      step: dayJobs.indexOf(k),
      office: true,
      owner,
      k,
      verb: other ? title : verb,
      place: target.place ?? stops[pending(c)?.spot - 1]?.pl ?? 1,
    }
  },
  companyBook(tab = 'work') {
    if (this.flight || this.trip || this.drive || this.unit || this.wander) return
    if (!this.firm) this.firm = playMoves(this.p.company?.moves || [], this.p.company?.v)
    this.open('office')
    if (!this.operator) return dispatch(this)
    if (tab === 'restart') return closing(this)
    if (this.firm.result && tab === 'work') return results(this)
    return book(this, tab)
  },
  doJob(method = 'warp') {
    if (!this.operator) return this.companyBook()
    const job = this.companyGoal()
    if (job.k === 'report') return this.companyBook()
    if (job.owner !== this.operator) return this.takeOffice(job.owner, method === 'walk' ? 'walk' : 'run')
    const target = job.target
    const onArrival = () => {
      if (!this.operator || duty(this.firm, this.operator) !== job.k) return
      if (job.k === 'shoot') return this.companyShoot()
      return this.companyTicket(job.k, target)
    }
    if (nearJob(this, target) && job.k !== 'shoot') return onArrival()
    // The campus route planner already stitches floors using the stairs.
    // Give it both endpoints before suggesting a direct jump.
    this.go(target, method, onArrival)
  },
  inspectSite() {
    const c = this.firm
    if (!this.operator || !c || c.result) return
    const index = [3, 8, 10, 4][c.day] - 1
    const pose = { ...stops[index].view }
    if (c.day === 0) pose.pitch = -0.085
    if (c.day === 1) pose.pitch = 0.115
    if (c.day === 2) pose.yaw = 0.956
    this.close()
    if (!this.warp(pose)) return this.companyBook()
    this.hud.sync()
    this.keep()
    this.hud.hint(
      [
        '主楼中庭 · 开拍时按提案安排人员',
        this.p.tableFolded ? '产品部 · 打样板已收起' : '产品部 · 打样板已展开',
        this.p.barOpen ? '三号楼 · 吧台已开' : '三号楼 · 吧台卷帘已放下',
        '器材区 · 靠近机柜查看设备',
      ][c.day],
      'pin',
      2200,
    )
  },
  officeSpot(o) {
    if (!this.operator || !this.firm) return false
    const goal = this.companyGoal()
    if (o.id !== goal.point || goal.k === 'report') return false
    if (goal.owner !== this.operator) this.companyBook()
    else if (goal.k === 'shoot') this.companyShoot()
    else this.companyTicket(goal.k, o)
    return true
  },
  companyTicket(k, employee) {
    if (
      !this.operator ||
      duty(this.firm, this.operator) !== k ||
      nextLead(this.firm, this.operator) !== this.operator
    )
      return
    if (!employee?.actor || !nearJob(this, employee)) return this.companyBook()
    this.open('officeTicket')
    this.priceBand = 0
    this.decisionKey = k
    this.chatId = employee.id
    unique(this.p.met, employee.id)
    this.officeFocus = employee
    this.positionTicket()
    this.cameraPose(0, true)
    post(this, k, employee)
    this.keep()
  },
  positionTicket() {
    if (!this.officeFocus) return
    const cam = this.talkingTo(this.officeFocus)
    if (innerWidth < 670 && innerHeight > innerWidth) {
      cam.rise = -0.59
      cam.fov = Math.max(cam.fov, 60)
    } else {
      cam.offset = 0.212
      cam.fov = Math.max(cam.fov, 34)
    }
    this.focus = cam
  },
  recordDecision(k, index, exposure = null) {
    const c = decide(this.p.company, this.operator, k, index, exposure)
    if (!c) return false
    this.firm = c
    this.setShiftLight()
    this.hud.sync()
    this.keep()
    return true
  },
  companyPick(i, seq) {
    if (!this.operator || this.p.company.moves.length !== seq) return
    const k = this.decisionKey
    if (!k || (k === 'invest' ? this.mode !== 'office' : this.mode !== 'officeTicket')) return
    if (!this.recordDecision(k, i)) return
    this.companyBook()
  },
  previewRush(frame, url) {
    this.open('officeShot')
    this.lastRush = { frame, url }
    shotReview(this)
  },
  trialSlide(i) {
    if (this.operator !== 1 || this.firm.day !== 0 || this.firm.cut !== null || ![0, 1].includes(i)) return
    const o = spots[20 + i]
    this.go(o, 'warp', () => {
      this.timing = true
      this.use(o)
    })
  },
  onTestLanding(tr) {
    if (!tr.slide || this.operator !== 1 || this.firm?.day !== 0 || this.firm.cut !== null) return false
    const i = tr.slideIndex,
      ms = Math.round(tr.timedRun * 1000)
    if (!this.firm.splits[i]) this.recordDecision('time', i, ms)
    if (this.timing) {
      this.timing = false
      this.companyBook('timing')
    } else this.hud.hint(tr.name + ' · 模拟滑行 ' + (ms / 1000).toFixed(2) + ' 秒', 'clock', 3260)
    this.keep()
    return true
  },
  officeAction(key, arg, extra) {
    const m = this.mode
    if (this.unit || this.wander || this.drive || this.relay || this.booth || this.flight || this.trip)
      return false
    if (
      key === 'officeRole' &&
      (this.bossCam || deskModes.includes(m) || ['play', 'roles', 'people', 'credits', 'help'].includes(m))
    ) {
      this.takeOffice(+arg, extra === 'run' ? 'run' : extra === 'desk' ? 'desk' : 'free')
      return true
    }
    if (
      key === 'office' &&
      (deskModes.includes(m) || ['play', 'roles', 'people', 'credits', 'help', 'chat'].includes(m))
    ) {
      this.companyBook(arg)
      return true
    }
    if (!this.operator && !deskModes.includes(m)) return false
    if (this.bossCam) {
      if (key === 'close' || key === 'office' || key === 'project' || key === 'ability') {
        this.companyBook()
        return true
      }
      if (key === 'coReset') {
        this.companyShoot(this.bossCam.retake)
        return true
      }
      if (['photo', 'shutter', 'interact', 'enter'].includes(key)) {
        this.exposeOffice()
        return true
      }
      if (['zoom', 'magnify', 'fullscreen'].includes(key)) return false
      return true
    }
    if (m === 'play') {
      if (key === 'project' || key === 'ability') {
        this.companyBook()
        return true
      }
      if (key === 'goal') {
        this.doJob('walk')
        return true
      }
      if (key === 'near' && arg === 'company-shoot') {
        this.doJob()
        return true
      }
      if (['interact', 'enter'].includes(key) && this.firm.result && !this.nearPin()) {
        this.companyBook()
        return true
      }
      return false
    }
    if (!deskModes.includes(m) || key === 'fullscreen') return false
    if (m === 'office' && this.operator && pastCommand(this, key, +arg, extra)) return true
    const c = this.firm
    if (key === 'close' || key === 'project' || key === 'ability') this.close()
    else if (key === 'coAct' || key === 'goal')
      this.doJob(key === 'goal' || arg === 'walk' ? 'walk' : 'warp')
    else if (key === 'coInspect') this.inspectSite()
    else if (key === 'trial') this.trialSlide(+arg)
    else if (
      key === 'quote' &&
      m === 'officeTicket' &&
      this.decisionKey === 'deal' &&
      [0, 1, 2].includes(+arg)
    ) {
      this.priceBand = +arg
      post(this, 'deal', this.officeFocus)
    } else if (key === 'coPick') this.companyPick(+arg, +extra)
    else if (key === 'coCouncil' && this.operator) this.convene()
    else if (key === 'coProof' && this.operator) this.enterExchange(0)
    else if (key === 'coRetake' && m === 'officeShot') this.companyShoot(true)
    else if (key === 'coFile' && m === 'officeShot') this.saveCompanyShot()
    else if (
      key === 'coNext' &&
      m === 'office' &&
      c.result &&
      !endOfSeason(c) &&
      this.recordDecision('next', 0)
    )
      this.companyBook()
    else if (key === 'coAgain' && m === 'office' && this.confirmSeason && c.result) {
      clearTakes(this)
      this.p.company = newCompany()
      this.p.company.active = this.operator || 1
      this.firm = playMoves([])
      this.setShiftLight()
      this.keep()
      this.companyBook()
    } else if (
      ['enter', 'interact'].includes(key) &&
      this.operator &&
      m !== 'officeTicket' &&
      !c.result &&
      !this.decisionKey
    )
      this.doJob()
    else if (key === 'coQuit') {
      this.leaveOffice()
      this.close()
    }
    return true
  },
}
