import test from 'node:test'
import assert from 'node:assert/strict'
import { companySave, newCompany, playMoves, decide, menu, settlement } from '../game/company-ledger.js'
import { duties, duty, nextLead, endOfSeason } from '../game/company-plan.js'

const shot = { lens: 28, thumb: 'data:image/jpeg;base64,/9j/' + 'A'.repeat(157) }
function pick(s, id, act, i) {
  s.active = id
  const r = decide(s, id, act, i, act === 'shoot' ? shot : null)
  assert.ok(r, 'cannot ' + act + ' ' + i)
  return r
}
test('Both desks share one project and either partner may start', () => {
  const t = newCompany(),
    l = newCompany()
  let c = pick(t, 1, 'pitch', 2)
  assert.equal(nextLead(c, 1), 2)
  assert.equal(decide(t, 1, 'deal', 1), null)
  assert.equal(decide(t, 2, 'deal', 1), null)
  c = pick(t, 2, 'deal', 2)
  pick(l, 2, 'deal', 2)
  const d = pick(l, 1, 'pitch', 2)
  assert.deepEqual(c.frames, d.frames)
  assert.equal(c.frames.length, 3)
  assert.deepEqual(
    c.frames.map((f) => f.tall),
    [false, false, true],
  )
  assert.equal(c.funds, 34)
  assert.equal(c.due, 10)
  assert.equal(duty(c, 1), 'crew')
  assert.equal(decide(l, 1, 'pitch', 1), null)
  assert.equal(decide(l, 1, 'cut', 1), null)
})
test('A counteroffer adds a real frame, changes the due time and reaches the bill', () => {
  const s = newCompany()
  pick(s, 1, 'pitch', 0)
  pick(s, 2, 'deal', 1)
  pick(s, 1, 'crew', 0)
  pick(s, 1, 'shoot', 3)
  const a = pick(s, 2, 'change', 1)
  assert.equal(duty(a, 2), 'shoot')
  assert.equal(a.frames[1].spot, 17)
  assert.equal(a.extra, 6)
  assert.equal(a.due, 13)
  assert.equal(decide(s, 2, 'settle', 0), null)
  pick(s, 1, 'shoot', 2)
  const cut = pick(s, 1, 'cut', 2)
  const pay = settlement(cut).pay
  assert.equal(pay, 17)
  const end = pick(s, 2, 'settle', 1)
  assert.equal(end.pendingPay, 17)
  const resumed = companySave(JSON.parse(JSON.stringify(s)), true)
  const next = pick(resumed, 2, 'next', 0)
  assert.equal(next.funds, end.funds + 17)
  assert.equal(next.day, 1)
  assert.equal(next.pendingPay, 0)
  assert.deepEqual(duties(next), ['pitch', 'deal'])
  assert.equal(next.archive[0].carry, 17)
})
test('Equipment survives close, load, and the next issue', () => {
  const s = newCompany()
  const buy = pick(s, 2, 'invest', 0)
  assert.equal(buy.funds, 21)
  assert.deepEqual(menu(buy, 'invest'), [])
  for (let d = 0; d < 2; d++) {
    pick(s, 2, 'deal', 1)
    const a = pick(s, 1, 'pitch', 1)
    assert.equal(menu(a, 'crew')[1].money, -2)
    assert.equal(menu(a, 'crew')[1].hours, 0)
    pick(s, 1, 'crew', 1)
    pick(s, 1, 'shoot', 2)
    pick(s, 2, 'change', 0)
    pick(s, 1, 'cut', 0)
    pick(s, 2, 'settle', 0)
    pick(s, 1, 'next', 0)
  }
  assert.equal(playMoves(companySave(s, true).moves).assets[0], 0)
})
test('Malformed data cannot inject account balances, duplicate a payout or display text', () => {
  const s = newCompany()
  s.moves = [
    ['deal', 1],
    ['deal', 1],
  ]
  assert.throws(() => companySave(s, true))
  assert.equal(companySave(s), null)
  s.moves = [
    ['deal', 2],
    ['pitch', 1],
    ['crew', 0],
    ['shoot', 3, { thumb: 'example', lens: 35 }],
  ]
  assert.equal(companySave(s), null)
  s.moves = [['deal', 2]]
  s.funds = 999
  s.seats[0] = { x: Infinity }
  const normalized = companySave(s, true)
  assert.equal(playMoves(normalized.moves).funds, 39)
  assert.equal(normalized.seats[0], null)
})
test('Four complete issues do not force third person or a fifth project', () => {
  const s = newCompany()
  let c
  for (let d = 0; d < 4; d++) {
    pick(s, 2, 'deal', 2)
    pick(s, 1, 'pitch', 0)
    pick(s, 1, 'crew', 1)
    pick(s, 1, 'shoot', 3)
    pick(s, 1, 'shoot', 3)
    pick(s, 2, 'change', 0)
    pick(s, 1, 'cut', 1)
    c = pick(s, 2, 'settle', 0)
    if (d < 3) pick(s, 1, 'next', 0)
  }
  assert.equal(c.archive.length, 4)
  assert.equal(endOfSeason(c), true)
  assert.equal(decide(s, 2, 'next', 0), null)
  assert.deepEqual(c, playMoves(companySave(s, true).moves))
})
test('Quote terms change both the cash deposit and the actual deadline', () => {
  const cases = [
    [2, 27, 9, 10],
    [4, 31, 11, 8],
    [6, 24, 8, 12],
  ]
  for (const [rate, price, deposit, due] of cases) {
    const s = newCompany()
    const c = pick(s, 2, 'deal', rate)
    assert.deepEqual([c.promised, c.deposit, c.due, c.deal], [price, deposit, due, 2])
    assert.equal(decide(s, 2, 'deal', rate), null)
  }
})
test('Two distinct trial runs contribute once, only when Tim operates', () => {
  const s = newCompany()
  s.active = 2
  assert.equal(decide(s, 2, 'time', 0, 1721), null)
  s.active = 1
  let c = decide(s, 1, 'time', 0, 1609)
  assert.equal(c.trust, 52)
  assert.equal(decide(s, 1, 'time', 0, 1609), null)
  c = decide(s, 1, 'time', 1, 3286)
  assert.equal(c.trust, 55)
  assert.deepEqual(playMoves(companySave(s, true).moves).splits, [1609, 3286])
})
test('Both proposals can be approved independently until the crew is dispatched', () => {
  const s = newCompany()
  let a = pick(s, 1, 'editorial', 0)
  assert.equal(a.funds, 28)
  assert.equal(decide(s, 1, 'editorial', 1), null)
  assert.equal(decide(s, 1, 'operations', 1), null)
  a = pick(s, 2, 'operations', 0)
  assert.deepEqual(a.votes, [0, 0])
  assert.equal(a.funds, 31)
  pick(s, 1, 'pitch', 1)
  pick(s, 2, 'deal', 1)
  pick(s, 1, 'crew', 0)
  assert.equal(decide(s, 1, 'editorial', 0), null)
})
test('All quote and pitch combinations can complete, with real differences in outcomes', () => {
  const money = new Set(),
    hours = new Set(),
    scores = new Set()
  for (let plan = 0; plan < 3; plan++)
    for (let offer = 0; offer < 7; offer++)
      for (let team = 0; team < 3; team++)
        for (let extra = 0; extra < 3; extra++)
          for (let edit = 0; edit < 3; edit++)
            for (let close = 0; close < 2; close++) {
              const s = newCompany()
              pick(s, 2, 'deal', offer)
              pick(s, 1, 'pitch', plan)
              let c = pick(s, 1, 'crew', team)
              while (duty(c, 1) === 'shoot') c = pick(s, 1, 'shoot', 2)
              c = pick(s, 2, 'change', extra)
              while (duty(c, 1) === 'shoot') c = pick(s, 1, 'shoot', 2)
              c = pick(s, 1, 'cut', edit)
              c = pick(s, 2, 'settle', close)
              assert.equal(c.funds, 30 + c.receipts.reduce((n, r) => n + r.money, 0) - c.result.overhead)
              assert.equal(
                c.hours,
                c.receipts.reduce((n, r) => n + r.hours, 0),
              )
              assert.equal(c.archive.length, 1)
              assert.equal(
                c.result.shots,
                1 +
                  (plan === 2) +
                  (offer > 0 && offer % 2 === 0) +
                  (extra === 1 || (extra === 2 && offer > 0)),
              )
              assert.equal(decide(s, 2, 'settle', close), null)
              money.add(c.funds)
              hours.add(c.hours)
              scores.add(c.result.level)
            }
  assert(money.size > 20 && hours.size > 6 && scores.size > 15)
})
test('An outstanding invoice cannot cover a current loss', () => {
  const s = newCompany()
  pick(s, 2, 'invest', 0)
  pick(s, 1, 'pitch', 2)
  pick(s, 2, 'deal', 0)
  pick(s, 1, 'crew', 2)
  pick(s, 1, 'shoot', 1)
  pick(s, 1, 'shoot', 1)
  pick(s, 2, 'change', 2)
  pick(s, 1, 'cut', 2)
  let c = pick(s, 2, 'settle', 0)
  assert(!endOfSeason(c))
  pick(s, 2, 'next', 0)
  pick(s, 1, 'pitch', 2)
  pick(s, 2, 'deal', 1)
  pick(s, 1, 'crew', 2)
  pick(s, 1, 'shoot', 1)
  pick(s, 1, 'shoot', 1)
  pick(s, 2, 'change', 1)
  pick(s, 1, 'shoot', 2)
  pick(s, 1, 'cut', 2)
  c = pick(s, 2, 'settle', 1)
  assert(c.funds < 0)
  assert(c.pendingPay > 0)
  assert(endOfSeason(c))
  assert.equal(decide(s, 2, 'next', 0), null)
})
