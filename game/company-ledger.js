import { opinion, mayVote } from './company-advice.js'
import {
  actions,
  bill,
  contracts,
  duties,
  endOfSeason,
  eventNames,
  late,
  packages,
  pending,
  slate,
  timeLabel,
  upgrades,
} from './company-plan.js'

const limit = (n) => Math.min(100, Math.max(0, n))
const choice = (title, copy, money = 0, hours = 0, trust = 0, energy = 0, quality = 0) => ({
  title,
  copy,
  money,
  hours,
  trust,
  energy,
  quality,
})
const issue = () => ({
  pitch: null,
  deal: null,
  team: null,
  change: null,
  cut: null,
  hours: 0,
  due: 12,
  frames: [],
  quality: 35,
  promised: 0,
  deposit: 0,
  extra: 0,
  terms: 0,
  result: null,
  invested: false,
  votes: [null, null],
  receipts: [],
  dayStart: 0,
})
export const opening = (edition = 2) => ({
  edition,
  ...issue(),
  day: 0,
  funds: 30,
  energy: 78,
  trust: 52,
  assets: [],
  splits: [0, 0],
  pendingPay: 0,
  archive: [],
  dayStart: 30,
})
export const newCompany = () => ({ v: 2, active: 0, seats: [null, null], moves: [] })
export const strip = (c) => c.frames.map((s) => s.spot + (s.tall ? 'V' : 'H')).join(' · ')
const payRate = (c) =>
  c.deal === 0
    ? c.quality >= 80
      ? 14
      : c.quality >= 65
        ? 10
        : 6
    : Math.max(0, c.promised + c.extra - c.deposit - Math.min(6, 2 * late(c)) - (c.quality < 55 ? 3 : 0))

export const tariffs = ['标准', '加急', '宽限']
const rateDelta = [0, 4, -3]
export function quote(c, i) {
  if (!i) return { method: 0, deal: 0, due: 12, total: 0, deposit: 0, repeat: false, premium: 0 }
  const deal = i % 2 ? 1 : 2,
    method = Math.floor((i - 1) / 2)
  const first = c.edition < 2
  const prior = c.archive.at(-1)?.deal
  const repeat = !first && prior === deal
  const premium = first ? 0 : c.trust >= 75 ? 3 : c.trust < 40 ? -2 : 0
  const day = first ? 0 : c.day
  const base = deal === 2 ? 27 : 16
  const total = base + [0, 2, -2, 3][day] + rateDelta[method] + premium - (repeat ? 2 : 0)
  const due = (deal === 2 ? 10 : 11) + [0, 0, -2, 1][day] + [0, -2, 2][method]
  const deposit = (deal === 2 ? 9 : 5) + [0, 2, -1][method]
  return { deal, method, total, due, deposit, repeat, premium }
}
export function negotiation(c) {
  const q = quote(c, 1)
  const days = [
    '滑梯拍摄当天就能交付。',
    '样衣要过两道确认。合作预算加 2 点。',
    '厨房午后收餐。预算少 2 点，交期提前 2 小时。',
    '收官授权多给 3 点，交期多留 1 小时。',
  ]
  return (
    days[c.edition < 2 ? 0 : c.day] +
    (q.premium ? ' 口碑调价 ' + (q.premium > 0 ? '+' : '') + q.premium + ' 点。' : '') +
    (c.edition >= 2 && c.archive.at(-1)?.deal ? ' 和上期接同类合作少 2 点。' : '')
  )
}
function deals(c) {
  const self = choice(contracts[0], '整期自筹，20:00 收工。收入跟成片表现走，不占合作档期。', 0, 0, 5)
  return [
    self,
    ...Array.from({ length: 6 }, (_, j) => {
      const q = quote(c, j + 1)
      const tail = q.total - q.deposit
      const extra = q.deal === 1 ? '只交横版' : '多一张竖图'
      const name = (q.method ? tariffs[q.method] + ' · ' : '') + contracts[q.deal]
      const desc =
        '定金 ' + q.deposit + '，尾款 ' + tail + '。' + extra + '，' + timeLabel(q.due) + ' 交片。'
      return choice(
        name,
        desc,
        q.deposit,
        1,
        (q.deal === 1 ? 1 : -2) - (q.repeat ? 3 : 0),
        q.method === 1 ? -3 : q.method === 2 ? 2 : 0,
      )
    }),
  ]
}
function choices(c, k) {
  const b = bill(c),
    kit = c.assets.includes(0),
    suite = c.assets.includes(1)
  switch (k) {
    case 'editorial':
    case 'operations':
      return [0, 1].map((i) => {
        const [, title, line, money, hours, trust, energy, quality] = opinion(c, personFor(k), i)
        return choice(title, line, money, hours, trust, energy, quality)
      })
    case 'pitch':
      return [
        choice(b.ideas[0], '一台机器，一个清楚的开头。省下时间留给后期。', -1, 1, 0, 0, 3),
        choice(b.ideas[1], '先把环境和主体拍进同一个画面。', -3, 2, 3, -1, 9),
        choice(b.ideas[2], '需要两个横版机位。多花一段时间，把前后关系交代清楚。', -5, 2, 5, -3, 15),
      ]
    case 'deal':
      return deals(c)
    case 'crew':
      return [
        choice(packages[0] + ' · 小满', '小满一人掌机，取景慢一点，保留制作费。', -1, 2, 0, -4, 3),
        choice(
          packages[1] + ' · 小满和老高',
          kit ? '自有设备直接出库，分头布机。' : '老高借出第二台机身，两个人同时布机。',
          kit ? -2 : -6,
          kit ? 0 : 1,
          0,
          -1,
          c.frames.length > 1 ? 16 : 9,
        ),
        choice(
          packages[2] + ' · 大岩和小苏',
          '控住现场杂音，单机也能把光铺好。',
          -4,
          2,
          1,
          -3,
          c.pitch === 0 ? 17 : 13,
        ),
      ]
    case 'change':
      if (!c.deal)
        return [
          choice('保留原片', '把时间留给剪辑。', 0, 0, 0, 2),
          choice('再拍一张封面', b.hook, -1, 0, 3, -1, 6),
          choice('今天轮休', '把值班的同事先换下来，留下骨干交片。', -2, 1, 0, 11),
        ]
      return [
        choice('只交约好的版本', '不接新增，保留原交期和尾款。', 0, 0, 0, 2),
        choice(
          '加拍，另收 6 点',
          '签补单，交期延后 2 小时。多拍一个机位，增项验收后结清。',
          0,
          1,
          1,
          -1,
          5,
        ),
        choice('加拍，维持原价', '按原交期加一张，争取下一期合作。', 0, 0, 5, -2, 4),
      ]
    case 'cut':
      return [
        choice('先把故事讲清', '用现有镜头直接定剪，留出验收时间。', 0, suite ? 0 : 1, 0, -1, 3),
        choice('补齐环境声', '给小苏留一段混音和校对的时间。', -2, suite ? 1 : 2, 2, -3, 10),
        choice(
          '精剪和调色',
          suite ? '用新工作站做精剪。' : '秋秋和芝麻一起核对每一次切镜。',
          suite ? -3 : -5,
          suite ? 2 : 3,
          4,
          -5,
          17,
        ),
      ]
    case 'settle': {
      const pay = payRate(c)
      const last = c.day === slate.length - 1
      if (!c.deal)
        return [
          choice('把正片留在频道', '本期模拟收入 ' + pay + ' 点，保留完整母版。', pay, 0, 3),
          choice('另做一次授权放映', '片子交给合作放映厅，再结 4 点场次费。', pay + 4, 0, 0, -3),
        ]
      return [
        choice(
          '本期直接结清',
          '扣 2 点快结费，剩余 ' + Math.max(0, pay - 2) + ' 点立刻到账。',
          Math.max(0, pay - 2),
        ),
        choice(
          last ? '收官对账' : '下期开工到账',
          last
            ? '全额到账，团队多做一次季末核对。'
            : '应收 ' + pay + ' 点。先扣本期固定支出，下次开工再回款。',
          last ? pay : 0,
          0,
          1,
          last ? -5 : 0,
        ),
      ]
    }
    case 'invest':
      return upgrades.map(([name, cost, desc]) => choice(name, desc, -cost))
    default:
      return []
  }
}
export function menu(c, k) {
  const vote = k === 'editorial' || k === 'operations'
  if (vote && !mayVote(c, personFor(k))) return []
  if (!vote && k !== 'invest' && !duties(c).includes(k)) return []
  if (k === 'invest' && (c.result || c.invested)) return []
  return choices(c, k).map((v, i) => {
    let reason = ''
    if (vote && c.hours + v.hours < 0) reason = '尚未占用工时'
    else if (k === 'invest' && c.assets.includes(i)) reason = '已投入'
    else if (v.money < 0 && c.funds + v.money < (k === 'invest' ? 7 : 0))
      reason = k === 'invest' ? '需预留 7 点' : '资金不足'
    // A basic rental is booked on account so even a cash-poor team can finish.
    if (i === 0 && (k === 'pitch' || k === 'crew')) reason = ''
    return { ...v, reason }
  })
}
export const personFor = (k) =>
  ['time', 'editorial'].includes(k) ? 1 : ['invest', 'operations'].includes(k) ? 2 : actions[k]?.[0] || 0
export function settlement(c) {
  const overtime = late(c),
    overhead = 8 + Math.min(4, overtime)
  const level = limit(c.quality + (c.energy < 30 ? -8 : c.energy >= 60 ? 3 : 0))
  const gain = (level >= 85 ? 9 : level >= 70 ? 5 : level >= 55 ? 1 : -4) - Math.min(9, overtime * 2)
  const wear = 6 + Math.min(16, overtime * 4)
  const delay = c.deal ? Math.min(6, overtime * 2) : 0
  return { overhead, level, gain, wear, delay, pay: payRate(c), overtime }
}
function planFrames(c) {
  const b = bill(c)
  const add = (spot, tall, why) => ({ spot, tall, why, photo: null })
  const frames = [add(b.shots[c.pitch], false, '正片')]
  if (c.pitch === 2) frames.push(add(b.shots[3], false, '反打'))
  if (c.deal === 2) frames.push(add(b.shots[c.pitch], true, '另交一版'))
  return frames
}
export function newFrame(c) {
  return { spot: bill(c).shots[4], tall: false, why: '加拍封面', photo: null }
}
function settle(c, i) {
  const { level, gain, wear, overhead, delay, pay, overtime } = settlement(c)
  const later = !!(i && c.deal && c.day < slate.length - 1)
  c.pendingPay = later ? pay : 0
  c.trust = limit(c.trust + gain)
  c.energy = limit(c.energy - wear)
  c.funds -= overhead
  const net = c.funds - c.dayStart
  const reason =
    c.funds < 0
      ? '现金不足，先暂停接片'
      : c.energy <= 0
        ? '团队需要休整'
        : overtime
          ? '延时交片'
          : level >= 85
            ? '本期代表作'
            : level >= 70
              ? '准时交片'
              : '完成交付'
  c.result = {
    name: reason,
    level,
    net,
    gain,
    wear,
    overhead,
    delay,
    overtime,
    pay,
    carry: c.pendingPay,
    deal: c.deal,
    team: c.team,
    day: c.day,
    cut: c.cut,
    clock: timeLabel(c.hours),
    shots: c.frames.length,
    funds: c.funds,
    trust: c.trust,
    energy: c.energy,
  }
  c.archive.push(c.result)
}

function receive(c, role, title, v) {
  c.funds += v.money
  c.hours += v.hours
  c.trust = limit(c.trust + v.trust)
  c.energy = limit(c.energy + v.energy)
  c.quality = limit(c.quality + v.quality)
  c.receipts.push({ role, title, money: v.money, hours: v.hours, at: c.hours })
}

export function recordable(c, k, i) {
  if (!eventNames.includes(k) || !Number.isInteger(i) || i < 0) return false
  if (k === 'time') return c.day === 0 && (i === 0 || i === 1) && !c.splits[i] && c.cut == null
  if (k === 'next') return !!c.result && !endOfSeason(c) && i === 0
  if (k === 'shoot') return duties(c)[0] === 'shoot' && i >= 1 && i <= 3
  const row = menu(c, k)[i]
  return !!row && !row.reason
}

// Only an event journal is persisted. Money, overtime, score, assignments and
// invoices are derived from it on every load. UI labels never come from a save.
function apply(c, k, i, photo) {
  if (!recordable(c, k, i)) throw Error('Out-of-order company decision')
  if (k === 'time') {
    if (!Number.isInteger(photo) || photo < 100 || photo > 8500) throw Error('Bad slide split')
    c.splits[i] = photo
    const both = c.splits.every(Boolean)
    receive(
      c,
      1,
      (i ? '弯道' : '快速') + '滑梯 ' + (photo / 1000).toFixed(2) + ' 秒',
      choice('', '', 0, 0, both ? 3 : 0, 0, both ? 5 : 0),
    )
    return c
  }
  if (k === 'next') {
    c.funds += c.pendingPay
    const last = c.pendingPay
    Object.assign(c, issue())
    c.day++
    c.dayStart = c.funds - last
    c.energy = limit(c.energy + 17 + (c.assets.includes(2) ? 12 : 0))
    if (last) c.receipts.push({ role: 2, title: '上期尾款到账', money: last, hours: 0, at: 0 })
    c.pendingPay = 0
    return c
  }
  if (k === 'shoot') {
    const f = pending(c)
    const first = c.frames[0] === f
    if (!photo || !Number.isInteger(photo.lens) || photo.lens < 12 || photo.lens > 160)
      throw Error('Invalid exposure')
    f.photo = photo
    receive(
      c,
      1,
      (f.tall ? '竖版' : '横版') + ' · ' + f.why,
      choice('', '', 0, 1, 0, -2, first ? 2 + i * 2 : i),
    )
    return c
  }
  const v = choices(c, k)[i]
  const signed = k === 'deal' ? quote(c, i) : null
  receive(c, personFor(k), v.title, v)
  if (k === 'editorial' || k === 'operations') c.votes[personFor(k) - 1] = i
  if (k === 'pitch') c.pitch = i
  if (k === 'deal') {
    const q = signed
    c.deal = q.deal
    c.terms = q.method
    c.due = q.due
    c.promised = q.total
    c.deposit = v.money
  }
  if (k === 'invest') {
    c.assets.push(i)
    c.invested = true
  }
  if ((k === 'pitch' || k === 'deal') && c.pitch !== null && c.deal !== null) c.frames = planFrames(c)
  if (k === 'crew') c.team = i
  if (k === 'change') {
    c.change = i
    if (i === 1 || (c.deal && i === 2)) c.frames.push(newFrame(c))
    if (i === 1 && c.deal) {
      c.due += 2
      c.extra = 6
    }
  }
  if (k === 'cut') c.cut = i
  if (k === 'settle') settle(c, i)
  return c
}

// Preview exactly the same accounting path that will settle the take.
// A negative on-hand balance is meaningful even while a later invoice exists.
export function forecast(c, k, i) {
  if (!['settle', 'cut', 'change'].includes(k) || !recordable(c, k, i)) return null
  const trial = { ...c, frames: [...c.frames], archive: [...c.archive], receipts: [...c.receipts] }
  apply(trial, k, i)
  const extra = trial.frames.filter((f) => !f.photo).length
  const more = trial.hours + extra - trial.due
  return {
    funds: trial.funds,
    energy: trial.energy,
    rest: Math.max(0, -more),
    late: Math.max(0, more),
    carry: trial.pendingPay,
    ends: endOfSeason(trial),
  }
}
export function playMoves(moves, edition = 2) {
  const c = opening(edition)
  for (const [k, i, p] of moves) apply(c, k, i, p)
  return c
}

export function decide(company, lead, k, i, photo = null) {
  const c = playMoves(company.moves, company.v)
  if (lead !== company.active || ![1, 2].includes(lead) || (personFor(k) && lead !== personFor(k)))
    return null
  if (!recordable(c, k, i)) return null
  if (k === 'shoot' && !usableExposure(photo)) return null
  const row = k === 'shoot' ? [k, i, cleanPhoto(photo)] : k === 'time' ? [k, i, photo] : [k, i]
  apply(c, ...row)
  company.moves.push(row)
  return c
}

const usableExposure = (p) =>
  p &&
  typeof p.thumb === 'string' &&
  p.thumb.length < 51000 &&
  p.thumb.length > 100 &&
  /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/i.test(p.thumb) &&
  Number.isInteger(p.lens) &&
  p.lens >= 12 &&
  p.lens <= 160
const cleanPhoto = (p) => ({ thumb: p.thumb, lens: p.lens })
function position(p) {
  if (
    !p ||
    ![p.x, p.y, p.z, p.yaw, p.pitch].every(Number.isFinite) ||
    Math.max(Math.abs(p.x), Math.abs(p.z)) > 600 ||
    Math.abs(p.y) > 15 ||
    Math.abs(p.pitch) > 1.56
  )
    return null
  const { x, y, z, yaw, pitch } = p
  return { x, y, z, yaw, pitch }
}
export function companySave(src, strict = false) {
  if (src == null) return null
  try {
    if (
      ![1, 2].includes(src.v) ||
      ![0, 1, 2].includes(src.active) ||
      !Array.isArray(src.moves) ||
      src.moves.length > 56
    )
      throw Error('Company data')
    const save = newCompany(),
      c = opening(src.v)
    save.v = src.v
    save.active = src.active
    save.seats = save.seats.map((_, i) => position(src.seats?.[i]))
    for (const event of src.moves) {
      if (!Array.isArray(event) || !eventNames.includes(event[0])) throw Error('Bad decision')
      const [k, i, p] = event
      if (k === 'shoot' && !usableExposure(p)) throw Error('Bad rush')
      const row = k === 'shoot' ? [k, i, cleanPhoto(p)] : k === 'time' ? [k, i, p] : [k, i]
      apply(c, ...row)
      save.moves.push(row)
    }
    return save
  } catch (err) {
    if (strict) throw err
    return null
  }
}
