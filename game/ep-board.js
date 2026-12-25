import { $, btn, tool, pad, badge } from './hud.js'
import { icon } from './icons.js'
import { roles, people } from './data.js'
import { V } from './kit.js'
import { stools } from './rushes.js'
import { speak } from './expression.js'
import { epTitle, shots, phase, reel, phases, treatments } from './episode-spec.js'

const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const x4 = (x, y, w, h, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`
const ring = (r) => `<circle r="${r}"/>`
const thumb = [
  `<path d="M-123 41H123M-97 41V-36L-70 -57H87L99 -36V41M-97 -36H99M-48 41V2H23V41M-41 41V7H15V41M32 20H99M-97 5H-55M-97 -31H99M-32 7V41 M-20 7V41M-7 7V41M4 7V41M-124 57L-69 41H62L111 57"/>
  ${repeat(6, (i) => x4(-92 + 15 * i, -27, 12, 20))}${repeat(9, (i) => x4(33 + 7 * i, -27, 5, 43))}
  <g stroke="#edb665" transform="translate(18 7)"><path d="M-2 25L7 19L34 15Q53 -2 84 15L96 18L99 27L94 31H-3Z"/><circle cx="18" cy="30" r="6"/><circle cx="79" cy="30" r="6"/><path d="M11 19L93 19"/></g>`,
  `${[58, 54, 50, 44, 37].map(ring).join('')}
  <g stroke="#edb665">${repeat(11, (i) => `<path transform="rotate(${(i * 360) / 11})" d="M-33 -16Q-9 -17 5 -15L13 -13"/>`)}</g>
  ${repeat(14, (i) => `<path transform="rotate(${i * 7 - 116})" d="M0 -46V-49"/>`)}
  <path d="M-76 -12L-68 -4L-76 4M-68 -4H-104M76 -12L68 -4L76 4M68 -4H104"/>`,
  `<g transform="translate(-12 -5)">${[52, 49, 17, 7].map(ring).join('')}
  ${repeat(30, (i) => `<g transform="rotate(${i * 12})"><path d="M0 -49L-8 -6" opacity=".66"/><path d="M0 -52V-56H-3V-59H3V-56H0"/></g>`)}
  <path stroke="#edb665" d="M-31 61L-5 -2L4 1L36 61M-25 61L0 8L29 61M-110 62H132"/></g>
  <path d="M54 33V-5H66V12H73V-28H81V-13H87V-43L94 -51V-11H103V-23H117V-9H129M-132 46H137"/>`,
  `<path d="M-125 -54H102Q115 -54 115 -42V46H-116V-54M-110 46V-42H102V46M55 -42Q68 -22 62 46M62 -42Q75 -22 69 46M-113 34H103V40H-111M-112 6H102"/>
  ${repeat(19, (i) => {
    let h = 5 + ((i * 7) % 13)
    return x4(-108 + i * 11, 6 - h, 8, h)
  })}
  <path stroke="#edb665" d="M-71 15H-9L-15 21H-66ZM-49 15V10H-34V15M-41 10V4M-96 27H-17M-82 23H-48M21 17H58M13 19H46M-67 -21Q-52 -35 -40 -22M-77 -20H-29"/>`,
]
export function sketch(i) {
  return `<svg aria-hidden="true" viewBox="-125 -68 250 136" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round" class="epSketch">${thumb[i]}</svg>`
}
const pitches = [
  [1, '我想把一座摩天轮装进镜头里。先让观众看见光圈，再切到一个大得多的圆。'],
  [7, '我给你留了 37 号柜。装好镜头，慢慢转光圈环。最后几帧留给秋秋对位置。'],
  [4, '光圈往外开，下一镜的轮轴就跟着动。把两个圆叠到一起，看看切在哪一帧最顺。'],
]
const tips = [
  '',
  '我把卡放在主楼器材区的 37 号柜了。沿镜头柜走到底，认准那张黄签。',
  '先拍红廊下的门头。穿过玻璃门，主楼木阶在左，红色展车在右。',
  '盯住光圈叶片。最后几帧别晃，切到外景才接得上。',
  '外景车在红色连廊。先从正面拍轮轴，再把楼群和江面拉进来。',
  '上舱后先找窗框，再让开江景。多留一秒，给江上的声音收尾。',
  '四个镜头齐了。回卡柜前检查版本，确认入选后我把素材交给秋秋。',
  '把光圈和轮轴叠起来看，先找两个圆的中心，再对直径。',
  '大伙在 3 号楼下沉客厅等你，看看这一刀藏住没有。',
  '可以导出自己的剪辑，也能回去重剪。',
]
const signature = (title) =>
  `<header class="epStamp">${icon('logo', 24)}<b>影视飓风</b><i></i><span>${title}</span>${tool('close', 'x', '离开')}</header>`
function panel(g, skin) {
  const el = $('overlay')
  el.hidden = false
  el.className = skin
  return el
}
export function pitchFraming(g) {
  const m = g.meet,
    a = g.camera.aspect
  const { x, z } = stools[m.cursor]
  const tall = a < 0.95,
    tilt = g.p.settings.reduce ? 0 : Math.sin((g.t - m.start) * 0.369) * 0.042
  const close = m.cursor === 1
  const side = close ? 0.692 : m.cursor === 7 ? -0.516 : 0.477
  const back = close ? 1.541 : 1.036
  const eye = V(x + side + tilt, 1.25 + tilt * 0.187, z - back)
  const aim = V(x, tall ? 0.972 : 1.087, z + 0.013)
  const fov = tall ? (close ? 54 : 71) : close ? 30.488 : 43.05
  const focus = g.lookBetween(eye, aim, fov)
  if (!tall) focus.offset = -0.212
  else focus.rise = -0.124
  g.focus = focus
}
export function pitch(g, member = 0, style = 0, play = true) {
  const m = g.meet,
    [cursor, words] = pitches[member],
    person = m.team[cursor]
  m.pitch = { member, style }
  m.cursor = cursor
  m.view = 2
  g.chatId = person.id
  if (play) {
    speak(person, words, g.t)
    m.start = g.t
  }
  pitchFraming(g)
  const el = panel(g, 'epPitch')
  el.innerHTML =
    signature('06 号楼   /   选题会') +
    `<section role="dialog" class="epPitchText" aria-label="开选题会"><p class="epEyebrow"><i></i> 今日提案 &nbsp; 01   /   匹配剪辑</p>
    <h1>把<span>摩天轮</span><br>装进镜头里</h1>
    <p class="epQuote">${words}</p>
    <nav class="epStaff">${pitches.map(([j], i) => `<button data-act="ep:speak:${i}" aria-pressed="${i === member}">${badge(g.faces[j], 35)}<span>${people[j].name}<small>${people[j].job}</small></span></button>`).join('')}</nav>
    <div class="epPalette"><div><b>影调</b>${treatments.map((s, i) => `<button data-act="ep:style:${i}" aria-pressed="${style === i}"><i></i>${s.name}</button>`).join('')}</div><p>${treatments[style].line}</p></div>
    <footer>${btn('ep:start', '定下分镜', 'epOk', 'clap', 'E')}${btn('ep:classic', '三镜练习', 'epLink')}</footer>
  </section>`
  g.redraw = true
}
export function book(g) {
  const ep = g.p.episode,
    step = phase(ep)
  const [title, sub, c, r] = phases[step]
  const p = people[c]
  const rows = shots
    .map(({ tag, title, rig }, i) => {
      const t = reel(ep, i)
      const button = `<button class="epShot" data-act="ep:slot:${i}" ${ep.card ? '' : 'disabled'} aria-current="${i + 2 === step}"><div class="epFrame">${sketch(i)}<i>${tag}</i>${t ? '<small>' + icon('check', 13) + ' ' + pad(t.id) + '</small>' : ''}</div><b>${title}</b><span>${t ? '查看素材' : rig}</span></button>`
      return button
    })
    .join('')
  const progress = ['领卡', '拍摄', '回库', '剪辑', '放映']
  const current = step <= 1 ? 0 : step <= 5 ? 1 : step - 4
  const strip = progress
    .map(
      (s, i) =>
        `<li class="${current > i ? 'done' : current === i ? 'now' : ''}">${current > i ? icon('check', 13) : pad(i + 1)} ${s}</li>`,
    )
    .join('')
  const el = panel(g, 'epBook')
  el.innerHTML =
    signature('拍一期   /   分镜本') +
    `<section class="epSheets" role="dialog" aria-label="本期分镜">
    <header><div><span class="epEyebrow"><i></i>匹配剪辑 &nbsp; / &nbsp; ${treatments[ep.style].name}</span><h1>${epTitle}</h1></div>
      <div class="epFilmTag"><b>${ep.card ? 'A 037' : '未领卡'}</b><span>24 FPS</span></div></header>
    <ul class="epRoute">${strip}</ul>
    <div class="epStoryboard">${rows}</div>
    <div class="epMemo">${badge(g.faces[c], 53)}<div><b>${p.name}<small>${p.job}</small></b><p>${tips[step]}</p></div></div>
    <div class="epNext">
     <div><small>${step === 9 ? '已放映' : roles[r].name + '　／　' + sub}</small><b>${title}</b></div>
     ${btn('ep:walk', '走过去', 'epOutline', 'walk', 'Z')}${btn('ep:advance', step === 9 ? '再看片' : '直接前往', 'epOk', 'forward', 'E')}
    </div>
    <footer>
    ${btn('ep:classic', ep.active ? '切回三镜练习' : '三镜练习', 'epLink', 'swap')}
    ${btn('ep:auto', ep.auto ? '跟随分工换身份' : '保持当前身份', 'epLink', 'role')}
    <span class="spacer"></span>
    ${ep.card === 2 ? btn('ep:revise', '重剪', 'epLink', 'film') : ''}
    ${ep.print ? btn('ep:screen', '看片', 'epLink', 'play') : ''}
    </footer>
  </section>`
}
