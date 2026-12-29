import { $, btn, pad, tool } from './hud.js'
import { icon } from './icons.js'
import { printBadge } from './lobby-portraits.js'
import { stops } from './stops.js'
import {
  actions,
  bill,
  partners,
  slate,
  timeLabel,
  signed,
  duty,
  nextLead,
  describeJob,
  endOfSeason,
  pending,
  slotName,
  upgrades,
  contracts,
  packages,
  late,
} from './company-plan.js'
import { menu, settlement, tariffs, negotiation, forecast } from './company-ledger.js'
const paper = (g, name, body) => {
  const el = $('overlay')
  el.hidden = false
  el.className = 'coDesk ' + name + ' leader' + (g.operator || 1)
  el.innerHTML = body
  el.style.setProperty('--co-img', 'url("' + $('tourSheet').src + '")')
}
const dismiss = () => tool('close', 'x', '关闭', 'Esc', 'coDismiss')
const sign = (i) =>
  `<span class="coSign">${printBadge(i - 1)}<span><b>${partners[i].name}</b><small>${partners[i].role}</small></span></span>`
const period = (c) => `<small class="coNum">第 ${pad(c.day + 1)} 期　/　${pad(slate.length)}</small>`
const progress = (c) =>
  `<div class="coStats" aria-label="游戏内经营指标">${[
    ['可用资金', c.funds, '点'],
    ['观众信任', c.trust, ''],
    ['团队精力', c.energy, ''],
    ['交片', timeLabel(c.due), ''],
  ]
    .map(([name, val, unit]) => `<div><small>${name}</small><b>${val}<em>${unit}</em></b></div>`)
    .join('')}</div>`
const date = (c) =>
  `<span class="coClock ${late(c) ? 'late' : ''}">${icon('clock', 16)} ${timeLabel(c.hours)}${late(c) ? ' · 超时 ' + late(c) + 'h' : ''}</span>`
function frame(spot, extra = '', photo = null, tall = false) {
  const n = spot - 1
  const pos = (n % 5) * 25 + '% ' + (Math.floor(n / 5) * 100) / (Math.ceil(stops.length / 5) - 1) + '%'
  return `<figure class="coFrame ${tall ? 'isTall' : ''}"><div style="background-position:${pos}">${photo ? `<img src="${photo.thumb}" alt="${stops[n].name}">` : ''}${photo ? icon('check', 15) : ''}</div><figcaption>${extra || stops[n].name}</figcaption></figure>`
}
const boardShots = (c) =>
  `<div class="coFrames">${
    c.frames.length
      ? c.frames.map((s) => frame(s.spot, slotName(s), s.photo, s.tall)).join('')
      : bill(c)
          .shots.slice(0, 3)
          .map((s) => frame(s))
          .join('')
  }</div>`
const tabs = (g, tab) =>
  `<nav class="coTabs" aria-label="公司管理">${[
    ['work', '本期工作'],
    ['ledger', '收支明细'],
    ['invest', '公司投入'],
  ]
    .map(([id, t]) => btn('office:' + id, t, tab === id ? 'current' : ''))
    .join(
      '',
    )}${btn('coCouncil', '开会', 'atTable', 'talk')}${btn('coProof', '交换相机', '', 'camera', '9')}</nav>`

export function dispatch(g) {
  const c = g.firm
  const seats = g.p.company?.seats
  paper(
    g,
    'coStart',
    `<article class="coPanel" role="dialog" aria-label="选择经营身份">
   <header>${period(c)}${dismiss()}</header>
   <h1>今天谁拍板？</h1>
   <p>${bill(c).name}　${c.moves?.length ? '' : '两个人共用一个账本，随时切换。'}</p>
   <div class="coLeads">${[1, 2]
     .map(
       (i) => `<button class="coLead face${i}" data-act="officeRole:${i}">
    <div class="coBio"><small>${partners[i].role}</small><strong>${partners[i].name}</strong>
    <p>${partners[i].pitch}</p><b>${seats?.[i - 1] ? '回到现场' : '第一人称进入'} ${icon('forward', 16)}<kbd>${partners[i].key}</kbd></b></div>
   </button>`,
     )
     .join('')}</div>
   <div class="coFine">第一人称同人经营 · 静态人物插画　<br>分工参考早期公开访谈。项目、时间和资金均为游戏设定。</div>
 </article>`,
  )
}

function timed(c) {
  const [a, b] = c.splits
  if (!a || !b) return '分别坐一次快速滑梯和弯道滑梯，把两段游戏计时带回剪辑室。'
  return (
    (a === b
      ? '两条用时相同'
      : (a < b ? '快速滑梯' : '弯道滑梯') + '快 ' + (Math.abs(a - b) / 1000).toFixed(2) + ' 秒') +
    '。已加入本期测时，信任 +3，画质 +5。'
  )
}
function timing(g) {
  const c = g.firm
  return `<div class="coRace"><h2>哪条滑梯更快？</h2><p>${timed(c)}</p>
   <div>${c.splits.map((ms, i) => `<button data-act="trial:${i}">${frame(i ? 40 : 39)}<strong>${ms ? (ms / 1000).toFixed(2) + ' s' : '未计时'}</strong><span>${ms ? '再坐一次' : '出发'} ${icon('down', 16)}</span></button>`).join('')}</div>
   <small>按游戏中的滑道、坡度和阻力计时。只算滑行，入座和起身不计入。每条只记录一次。</small>
   ${btn('office', '回本期工作', 'coMain', 'back')}</div>`
}
function work(g) {
  const c = g.firm,
    lead = g.operator,
    k = duty(c, lead)
  const [owner, id, verb, ic, who, where] = actions[k],
    swap = owner !== lead
  const f = pending(c)
  const hint = swap
    ? '交给 ' + partners[owner].name + ' · ' + verb
    : k === 'shoot'
      ? '去拍' + (f.tall ? '竖版' : '横版')
      : '找' + who + ' · ' + verb
  const location = k === 'shoot' ? stops[f.spot - 1].name : where
  const last = c.receipts.at(-1)
  const slip =
    c.deal == null
      ? '未签合作'
      : contracts[c.deal] + (c.deal ? ' · ' + tariffs[c.terms] + ' ' + c.promised + ' 点' : '')
  return `<section class="coWork">
  <div class="coSummary"><span>${slip}</span><span>${c.pitch == null ? '选题待定' : bill(c).ideas[c.pitch]}</span></div>
  ${boardShots(c)}
  ${c.day === 0 && lead === 1 && c.cut == null ? `<button class="coRaceLink" data-act="office:timing">${icon('down', 16)} Tim 试滑计时　${c.splits.filter(Boolean).length} / 2　${icon('right', 14)}</button>` : ''}
  ${btn('coInspect', ['看滑梯现场', '看打样板', '看吧台现场', '巡看器材区'][c.day], 'coRaceLink', 'walk')}
  <div class="coNext"><div><small>${icon(ic, 17)} ${partners[owner].name}　/　${location}</small><h2>${describeJob(c, k)}</h2></div>
   <nav>${btn('coAct:warp', hint, 'coMain', swap ? 'swap' : 'forward', 'E')}${btn('coAct:walk', swap ? '换人步行' : '步行带路', 'outline', 'walk', 'Z')}</nav>
  </div>
  <div class="coPosting">${last ? `<span>${partners[last.role].name} · ${last.title}</span><small>${signed(last.money)} 点　/　${last.hours} 小时</small>` : '<span>今天从哪边开始都行。先谈合作，或先定选题。</span>'}</div>
 </section>`
}
function ledger(c) {
  const r = c.result
  return `<section class="coAccounts">
 <p>开工资金 ${c.dayStart} 点　·　每期固定支出 8 点，超时每小时再扣 1 点，最多扣 4 点。</p>
 <ol>${c.receipts.map((row) => `<li><time>${timeLabel(row.at)}</time><span>${partners[row.role].name}</span><b>${row.title}</b><em>${signed(row.money)} 点</em></li>`).join('') || '<li>尚未发生收支</li>'}
 ${r ? `<li><time>${r.clock}</time><span>结算</span><b>运营及超时支出</b><em>−${r.overhead} 点</em></li>` : ''}</ol>
 <p>可用 ${c.funds} 点　·　待收 ${c.pendingPay || (r ? 0 : c.promised + c.extra - c.deposit)} 点　·　已用 ${c.hours} 小时</p>
 ${c.archive.length ? `<h3>已交片</h3><ol>${c.archive.map((r) => `<li><time>第 ${r.day + 1} 期</time><b>${slate[r.day].name}</b><em>${r.level} 分</em>${btn('revisit:' + r.day, '看选片', 'coPastLink', 'album')}</li>`).join('')}</ol>` : ''}
 </section>`
}
function investments(g) {
  const c = g.firm
  if (c.result) return `<p>本期已结清，下一期开工后再安排投入。</p>`
  if (g.operator !== 2)
    return `<p>切到李四维管理设备和轮休预算。投入在这个制作季持续生效。</p>${btn('officeRole:2:desk', '切换到李四维', 'coMain', 'swap', '8')}`
  if (c.invested)
    return `<p>本期投入已经完成。已启用 ${c.assets.map((i) => upgrades[i][0]).join('、')}。</p>`
  g.decisionKey = 'invest'
  return `<p>每期最多投入一次，买下的设备和团队安排会保留到季末。</p>${options(g, 'invest')}`
}
export function book(g, tab) {
  const c = g.firm
  const i = g.operator,
    j = 3 - i
  if (!['work', 'invest', 'ledger', 'timing'].includes(tab)) tab = 'work'
  if (tab === 'timing' && (i !== 1 || c.day !== 0 || c.cut !== null)) tab = 'work'
  paper(
    g,
    'coBook',
    `<article class="coPanel" role="dialog" aria-label="合伙人工作台">
   <header>${sign(i)}<button class="handover" data-act="officeRole:${j}:desk">${icon('swap', 15)} 换${partners[j].name}<kbd>${partners[j].key}</kbd></button>${dismiss()}</header>
   <div class="coTitle"><div>${period(c)}<h1>${bill(c).name}</h1></div>${date(c)}</div>
   ${progress(c)}
   ${tabs(g, tab)}
   ${tab === 'timing' ? timing(g) : tab === 'ledger' ? ledger(c) : tab === 'invest' ? investments(g) : c.result ? btn('office', '看本期结算', 'coMain', 'notebook') : work(g)}
   <footer><small>同人经营 · 数据均为游戏设定</small>${btn('coQuit', '回普通岗位', 'plain')}${btn('close', '继续走动', 'outline', 'walk')}</footer>
 </article>`,
  )
}

function deltas(v) {
  return (
    [
      [v.money, '点'],
      [v.hours, 'h'],
      [v.trust, ' 信任'],
      [v.energy, ' 精力'],
      [v.quality, ' 画质'],
    ]
      .filter(([n]) => n)
      .map(([n, t]) => `<em class="${t === 'h' ? 'duration' : n < 0 ? 'less' : ''}">${signed(n)}${t}</em>`)
      .join('') || '<em>不变</em>'
  )
}
function warning(c, k, i) {
  const next = forecast(c, k, i)
  if (!next) return ''
  const note =
    k === 'settle'
      ? next.ends && next.funds < 0
        ? '现金缺口 ' + -next.funds + ' 点，本季到此停工'
        : next.ends && next.energy === 0
          ? '精力用尽，本季提前收工'
          : '结算余额 ' + next.funds + ' 点' + (next.carry ? '，另有应收 ' + next.carry + ' 点' : '')
      : next.late
        ? '按当前安排将超时 ' + next.late + ' 小时'
        : (k === 'cut' ? '交片余量 ' : '预留给剪辑 ') + next.rest + ' 小时'
  return `<em class="forecast ${next.funds < 0 || next.energy === 0 || next.late ? 'dangerText' : ''}">${note}</em>`
}
function options(g, k) {
  const c = g.firm
  const list = menu(c, k)
  const ids = k === 'deal' ? [0, 1 + 2 * g.priceBand, 2 + 2 * g.priceBand] : list.map((_, i) => i)
  return `<div class="coChoices">${ids
    .map((id, i) => {
      const v = list[id]
      return `<button data-act="coPick:${id}:${g.p.company.moves.length}" ${v.reason ? 'disabled' : ''}>
    <div><b>${v.title}</b><kbd>${i + 1}</kbd></div><span>${v.copy}</span>
    <small>${v.reason || deltas(v)}${warning(c, k, id)}</small></button>`
    })
    .join('')}</div>`
}

export function post(g, k, employee) {
  const c = g.firm,
    desc = describeJob(c, k)
  const amounts = settlement(c)
  const proof = k === 'cut' || k === 'settle'
  const notes =
    k === 'settle'
      ? `画面 ${amounts.level} 分，${late(c) ? '超时 ' + late(c) + ' 小时，' : ''}固定和超时支出共 ${amounts.overhead} 点。${c.deal ? '可收尾款 ' + amounts.pay + ' 点。' : ''}`
      : k === 'pitch'
        ? bill(c).brief
        : k === 'deal'
          ? negotiation(c)
          : k === 'crew'
            ? '定好人选，摄影组就能带你到拍摄机位。'
            : k === 'cut'
              ? '剪得久，交付就晚。超时会压缩尾款和团队精力。'
              : '加拍要等商务确认，拍摄组才会收到新机位。'
  paper(
    g,
    'coVisit',
    `<span class="coColleague">${employee.name}　/　${employee.job}</span>
   <article class="coTicket" role="dialog" aria-label="${actions[k][2]}"><header>${sign(g.operator)}${date(c)}${dismiss()}</header>
   <div class="coMeta">${bill(c).name}　·　可用 ${c.funds} 点　·　${timeLabel(c.due)} 交片</div>
   <h2>${desc}</h2>
   <p>${notes}</p>
   ${['pitch', 'deal', 'crew'].includes(k) ? btn('coCouncil', '召集剧组', 'coRaceLink', 'talk') : ''}
   ${k === 'pitch' && c.day === 0 ? btn('office:timing', '试滑两条滑梯', 'coRaceLink', 'down') : ''}
   ${k === 'cut' && c.day === 0 && c.splits.every(Boolean) ? '<p>' + timed(c) + '</p>' : ''}
   ${k === 'deal' ? `<nav class="quoteSelect" aria-label="选择谈判条件">${['标准', '加急 +4 点', '宽限 −3 点'].map((t, i) => `<button data-act="quote:${i}" aria-pressed="${g.priceBand === i}">${t}</button>`).join('')}</nav>` : ''}
   ${proof ? boardShots(c) : ''}
   ${options(g, k)}
   <footer>${btn('office', '看工作台', 'plain', 'notebook')}${btn('officeRole:' + (3 - g.operator) + ':desk', '交给' + partners[3 - g.operator].name, 'plain', 'swap')}</footer>
 </article>`,
  )
}

export function shotReview(g) {
  const c = g.firm,
    r = g.lastRush,
    f = r.frame
  const next = duty(c, g.operator),
    to = nextLead(c, g.operator)
  paper(
    g,
    'coRush',
    `<article role="dialog" aria-label="现场回看"><img src="${r.url}" alt="刚刚拍下的${f.why}">
 <section>${period(c)}<h1>${slotName(f)}</h1><p>${stops[f.spot - 1].name}　/　${f.photo.lens} mm</p>
 <p>已拍 ${c.frames.filter((t) => t.photo).length} / ${c.frames.length}　·　${timeLabel(c.hours)}</p>
 ${btn('coAct:warp', next === 'shoot' ? '去拍' + slotName(pending(c)) : '换' + partners[to].name + ' · ' + actions[next][2], 'coMain', 'forward', 'E')}
 <div class="rushActs">${btn('coRetake', '重拍', 'outline', 'camera')}${btn('coFile', '保存原图', 'outline', 'download')}</div>
 ${btn('office', '回到工作台', 'plain', 'notebook')}</section>${dismiss()}</article>`,
  )
}

export function results(g) {
  const c = g.firm,
    r = c.result,
    stop = endOfSeason(c)
  paper(
    g,
    'coBook coEnd',
    `<article role="dialog" class="coPanel" aria-label="本期结算">
 <header>${period(c)} <b>${stop ? '制作季结算' : '成片已验收'}</b>${dismiss()}</header>
 <div class="coTitle"><div><small>${bill(c).name} · ${r.shots} 张入选</small><h1>${r.name}</h1></div><b class="coScore">${r.level}<small> / 100</small></b></div>
 ${boardShots(c)}
 ${progress(c)}
 ${c.day === 0 && c.splits.every(Boolean) ? '<p>' + timed(c) + '</p>' : ''}
 <p>${r.clock} 交付，扣除运营支出 ${r.overhead} 点。本期现金变化 ${signed(r.net)} 点。${r.carry ? '另有 ' + r.carry + ' 点' + (stop ? '未到账。' : '下期开工到账。') : ''}</p>
 <p>${r.overtime ? '超时 ' + r.overtime + ' 小时，' : '按时交片，'}验收后信任 ${signed(r.gain)}，精力 −${r.wear}。${stop ? '本季完成 ' + c.archive.length + ' / ' + slate.length + ' 期。' : '下期 · ' + slate[c.day + 1].name}</p>
 <footer>${btn('office:ledger', '查账', 'plain', 'notebook')}${btn('revisit:' + c.day, '选片和场记单', 'outline', 'album')}
 ${stop ? btn('office:restart', '新制作季', 'coMain', 'forward') : btn('coNext', '下期开工', 'coMain', 'forward')}</footer></article>`,
  )
}
export function closing(g) {
  if (!g.firm.result || !endOfSeason(g.firm)) return g.companyBook()
  g.confirmSeason = true
  paper(
    g,
    'coBook',
    `<article class="coPanel coConfirm"><h2>开始新的制作季？</h2><p>将清空这一季的模拟账本和经营底片。需要留存时，先从账本下载原图和场记单。原有角色、普通相册和故事进度不变。</p><footer>${btn('office', '保留这季', 'outline')}${btn('coAgain', '重新开工', 'coMain')}</footer></article>`,
  )
}
