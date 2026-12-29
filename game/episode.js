import { Premiere } from './ep-show.js'
import { Cut } from './ep-cut.js'
import { Unit } from './ep-unit.js'
import { spots } from './data.js'
import { unique, projectGoal } from './story.js'
import { PI } from './kit.js'
import { Issuer, syncLibrary } from './issuer.js'
import { pitch, book } from './ep-board.js'
import { phase, assignment, slate, reel, phases } from './episode-spec.js'
const here = [0.91, PI, 0.715, -PI / 2, 1.29, 1.29, PI, 1.47, PI / 2, PI / 2]
const acceptKeys = ['enter', 'interact', 'meetNext', 'jump']
export const Episode = {
  goal() {
    if(this.operator && this.firm)return this.companyGoal()
    if (this.p.episode?.active) return slate(this.p.episode, spots)
    return projectGoal(this.p)
  },
  episodeMeet(method) {
    const enter = () => {
      this.startMeeting()
      pitch(this)
      this.cameraPose(0, true)
    }
    if (method) this.go(spots[43], method, enter)
    else enter()
  },
  episodeBook() {
    if (!this.p.episode) return this.episodeMeet()
    this.open('episode')
    book(this)
  },
  episodeMedia() {
    this.open('epMedia')
    this.issuing = new Issuer(this)
    this.cameraPose(0, true)
  },
  episodeShoot(i) {
    const ep = this.p.episode
    if (!ep?.card) return this.episodeBook()
    if (ep.card === 2 || ep.rushes[i].length >= 3) return this.episodeRolls(i)
    this.open('epShoot')
    this.unit = new Unit(this, i)
  },
  episodeRolls(i) {
    if (!reel(this.p.episode, i)) return this.episodeBook()
    this.open('epShoot')
    this.unit = new Unit(this, i, true)
  },
  sampleEdit(ep, screen = false) {
    if (!ep) return
    this.open(screen ? 'epShow' : 'epEdit')
    this.unit = screen ? new Premiere(this, ep) : new Cut(this, ep)
  },
  episodeEdit() {
    if (this.p.episode?.card !== 2) return this.episodeBook()
    this.open('epEdit')
    this.unit = new Cut(this)
  },
  episodeShow() {
    if (!this.p.episode?.print) return this.episodeBook()
    this.open('epShow')
    this.unit = new Premiere(this)
  },
  episodeOnSite(i) {
    const ep = this.p.episode
    if (!ep || !phases[i]) return
    if (ep.auto) this.switchRole(phases[i][3])
    ep.active = true
    this.hud.sync()
    this.keep()
    if (i === 1 || i === 6) return this.episodeMedia()
    if (i >= 2 && i <= 5) return this.episodeShoot(i - 2)
    if (i === 7) return this.episodeEdit()
    if (i === 8 || i === 9) return this.episodeShow()
    this.episodeBook()
  },
  episodeGo(method = 'warp', i = phase(this.p.episode)) {
    const ep = this.p.episode
    if (!ep) return this.episodeMeet(method)
    if (!phases[i]) return
    ep.active = true
    this.go({ ...spots[phases[i][4]], yaw: here[i], pitch: 0.067 }, method, () => this.episodeOnSite(i))
  },
  episodeSpot(o) {
    const ep = this.p.episode
    if (!ep?.active) return false
    const i = phase(ep)
    if (o.id !== 's' + phases[i][4]) return false
    this.episodeOnSite(i)
    return true
  },
  leaveEpisode() {
    if (this.unit) {
      this.unit.dispose()
      this.unit = null
      syncLibrary(this)
    }
    if (this.issuing) {
      this.issuing = null
      syncLibrary(this)
    }
  },
  episodeCommand(key, arg, extra) {
    const ep = this.p.episode,
      p = this.meet?.pitch,
      m = this.mode
    if (this.unit && key !== 'fullscreen') {
      if (key === 'close') this.unit.command('escape')
      else if (key === 'ep' && arg === 'book') this.unit.command('book')
      else if (key === 'cam') this.unit.command(arg, Number(extra))
      return true
    }
    if (key === 'close' || key === 'fullscreen') return false
    const accept = acceptKeys.includes(key)
    if (key === 'ep') {
      const n = Number(extra)
      switch (arg) {
        case 'book':
          this.episodeBook()
          break
        case 'style':
          if (p && [0, 1, 2].includes(n)) pitch(this, p.member, n, false)
          break
        case 'speak':
          if (p && [0, 1, 2].includes(n)) pitch(this, n, p.style)
          break
        case 'start':
          if (!p || ep) return true
          this.p.episode = assignment(p.style)
          this.switchRole(1)
          unique(this.p.met, this.meet.team[this.meet.cursor].id)
          this.episodeBook()
          this.warp({ ...spots[43], yaw: 0.048 })
          this.hud.sync()
          this.keep()
          break
        case 'classic':
          if (ep) {
            ep.active = false
            this.hud.sync()
            this.keep()
          }
          this.projectPage()
          break
        case 'walk':
        case 'advance':
          this.episodeGo(arg === 'walk' ? 'walk' : 'warp')
          break
        case 'auto':
          if (ep) {
            ep.auto = !ep.auto
            book(this)
            this.keep()
          }
          break
        case 'slot':
          if (ep?.card && [0, 1, 2, 3].includes(n)) {
            if (reel(ep, n)) this.episodeRolls(n)
            else this.episodeGo('warp', n + 2)
          }
          break
        case 'revise':
          if (ep?.card === 2) this.episodeGo('warp', 7)
          break
        case 'screen':
          if (ep?.print) this.episodeGo('warp', 8)
          break
      }
      return true
    }
    if (m === 'play' && !this.flight && ep?.active && (key === 'project' || key === 'goal')) {
      if (key === 'project') this.episodeBook()
      else this.episodeGo('walk')
      return true
    }
    if (p) {
      if (accept) this.episodeCommand('ep', 'start')
      else if (key === 'meetView') pitch(this, p.member, (p.style + 1) % 3, false)
      else if (key === 'meetChat') pitch(this, (p.member + 1) % 3, p.style)
      return true
    }
    if (m === 'episode') {
      if (accept) this.episodeGo()
      if (key === 'goal') this.episodeGo('walk')
      if (key === 'project') this.close()
      return true
    }
    if (m === 'epMedia') {
      if (accept || key === 'epIssue') this.issuing?.press()
      return true
    }
    return false
  },
}
