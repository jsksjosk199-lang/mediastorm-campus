import { $, btn, pad } from './hud.js'
import { icon } from './icons.js'
import { assignments, assignedShots, fitsAssignment } from './assignments.js'
import { times } from './story.js'
import { stops } from './stops.js'
import { printBadge } from './lobby-portraits.js'

const work = 'https://www.youtube.com/watch?v=sXDwR0r_4-I'
const festival = 'https://www.bjiff.com/ztlt/dsb_19490/202604/t20260409_192359_ext.html'
const interview = 'https://www.bilibili.com/video/BV1HUckzCEwg/'
const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`
const profiles = [
  {
    short: 'Tim',
    title: '潘天鸿  /  Tim',
    bio: '影视飓风频道创办人。在《一个百大UP主的创业故事》中担任编导，与王静文共同剪辑。',
    sources: link(work, '原片署名') + link(festival, '北京国际电影节'),
  },
  {
    short: '李四维',
    title: '李四维',
    bio: '早期团队专访提到，合伙人四维组建了商务部门，负责对接商业合作。游戏里的报价、合同和项目均为虚构。',
    sources:
      link(work, '原片名单') +
      link(interview, '探班访谈') +
      link('https://www.digitaling.com/articles/766352.html', '分工专访'),
  },
]
function card(shot, saved, index) {
  const [number, day, kind, caption] = shot
  const mark = number - 1,
    pos = (mark % 5) * 25 + '% ' + (Math.floor(mark / 5) * 100) / (Math.ceil(stops.length / 5) - 1) + '%'
  const clip = saved ? `<img src="${saved.thumb}" alt=""><i>${icon('check', 16)}</i>` : ''
  const info = saved ? Math.round(saved.lens) + ' mm' : ''
  return `<article class="scoutCard ${saved ? 'stamped' : ''}"><button class="scoutTake" data-act="takeStudy:${index}" aria-label="${saved ? '重拍' : '拍摄'}${stops[mark].name}">
  <span class="scoutImage" style="background-position:${pos}">${clip}<b>${pad(index + 1)} · ${kind}</b></span><strong>${stops[mark].name}</strong>
  <span class="studyTip">${caption}</span>
  </button><div class="scoutMeta"><small>${saved ? times[saved.day][1] + '　' + info : day === null ? '机位 ' + pad(number) : times[day][1]}</small>
  ${saved ? btn('takeStudy:' + index, '重拍', '') : btn('takeStudy:' + index, '去拍摄', '')}</div></article>`
}

export const Credits = {
  creditBook(index = 0) {
    if (!profiles[index]) return
    this.open('credits')
    this.creditPage = index
    const row = assignments[index],
      profile = profiles[index]
    const taken = assignedShots(row, this.p.album)
    const next = taken.findIndex((p) => !p)
    const body = `<div class="creditTabs">${profiles.map((profile, i) => btn('credits:' + i, profile.short, index === i ? 'active' : '')).join('')}</div>
      <section class="creditBio">${printBadge(index)}<div><h2>${profile.title}</h2><p>${profile.bio}</p></div><nav>${btn('officeRole:' + (index + 1), '接手公司', 'primary', 'role')}${btn('duo:' + (2 - index), '给' + (index ? '李四维' : ' Tim ') + '拍照', 'outline', 'camera')}${profile.sources}</nav></section>
      <details class="creditList"><summary>同一部短片还有谁参与了制作？</summary><p>《一个百大UP主的创业故事》部分署名</p><dl>
      <dt>拍摄</dt><dd>陈铎、缪哲渊、吴英仕、李旭哲</dd><dt>剪辑</dt><dd>王静文、Tim</dd><dt>动效</dt><dd>王俊霄</dd><dt>音效</dt><dd>毛怡帆</dd></dl></details>
      <div class="scoutHeading"><div><h2>${row.title}</h2><p>游戏原创练习　${row.lead}</p></div><b>${taken.filter(Boolean).length}<small> / 3</small></b></div>
      <section class="studyGrid">${row.shots.map((s, i) => card(s, taken[i], i)).join('')}</section>
      <p class="studyNote">姓名和作品来自公开资料。人物为 AI 静态立绘，机位和练习是同人游戏设定。</p>`
    this.hud.modal(
      '创作者手记',
      '公开作品　/　摄影练习',
      body,
      'scoutPage studyPage',
      'notebook',
      btn('people', '剧组通讯录', 'outline', 'talk') +
        (next < 0
          ? btn('studyCut', '剪成短片', 'primary', 'film')
          : btn('takeStudy:' + next, '拍第 ' + (next + 1) + ' 镜', 'primary', 'camera')),
    )
    $('overlay').style.setProperty('--scout-thumbs', 'url("' + $('tourSheet').src + '")')
  },
  studyTake(index) {
    const page = this.creditPage,
      row = assignments[page],
      shot = row?.shots[index]
    if (!shot) return
    const [mark, day, kind, tip] = shot
    this.stop(mark - 1)
    if (day !== null && day !== this.state.day) this.changeDay(day)
    this.fromMark()
    this.study = { page, index }
    this.studyButtons()
    this.photoFrame()
    this.hud.hint(kind + ' · ' + tip, 'focus', 3200)
  },
  studyButtons(photo) {
    const foot = document.querySelector('.finderFoot')
    if (!foot || !this.study) return
    const { page, index } = this.study,
      row = assignments[page]
    const received = assignedShots(row, this.p.album)
    const next = received.findIndex((p) => !p)
    const success = photo && fitsAssignment(photo, row.shots[index])
    const back = btn('credits:' + page, '分镜表', 'tiny', 'notebook')
    if (!success) {
      foot.innerHTML = back + btn('takeStudy:' + index, '复位', 'tiny accent', 'focus')
      if (photo) this.hud.hint('照片已存入相册。点复位回到练习机位和天色。', 'camera', 3100)
      return
    }
    const label = $('previewSnap')?.querySelector('strong')
    if (label) label.textContent = '分镜已收录 · ' + received.filter(Boolean).length + ' / 3'
    foot.innerHTML =
      back +
      (next < 0
        ? btn('studyCut', '剪成短片', 'tiny accent', 'film')
        : btn('takeStudy:' + next, '下一镜', 'tiny accent', 'forward'))
    this.hud.hint(
      next < 0 ? '三镜拍齐了，去剪辑台看看。' : '下一镜 · ' + row.shots[next][2],
      next < 0 ? 'film' : 'forward',
    )
  },
  studyMeter(info) {
    if (!this.study) return false
    const { page, index } = this.study
    const [number, day, kind] = assignments[page].shots[index]
    const here = this.matchedAngle() === number - 1
    const ready = here && (day === null || day === this.state.day)
    const status = 'study-' + page + '-' + index + '-' + ready + '-' + this.state.day
    if (this.photoStatus === status) return true
    this.photoStatus = status
    const time = times[this.state.day]
    const title = ready ? (day === null ? '切换天色' : '看分镜表') : '点此复位'
    const act = ready ? (day === null ? 'day' : 'credits:' + page) : 'takeStudy:' + index
    const label = ready ? pad(index + 1) + ' / 03 · ' + kind : '复位到' + kind
    info.innerHTML = `<button data-act="${act}" title="${title}" aria-label="${label}，${title}">${icon(ready ? time[0] : 'back', 16)}${label}</button>`
    info.classList.toggle('ready', ready)
    info.classList.add('scoutMeter')
    return true
  },
  studyAction(key, n) {
    if (key === 'credits') {
      this.creditBook(Number.isInteger(n) ? n : 0)
    } else if (key === 'takeStudy' && (this.mode === 'credits' || this.study)) {
      this.studyTake(n)
    } else if (key === 'studyCut' && (this.mode === 'credits' || this.study)) {
      const ids = assignedShots(assignments[this.creditPage], this.p.album)
      if (ids.every(Boolean)) this.editPage(ids.map((p) => p.id))
      else this.creditBook(this.creditPage)
    } else return false
    return true
  },
}
