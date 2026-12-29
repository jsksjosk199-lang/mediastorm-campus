import { Session, base, opts } from './session.mjs'
import { strict as assert } from 'node:assert'
const s = new Session({
  url: base + '?manual#company',
  device: opts(),
  prefix: process.env.PREFIX || 'whole-slate',
})
await s.execute(async (t) => {
  await t.hit('7')
  // Tim and the business partner may each approve a different proposal.
  // Exercise an entire season through their visible keyboard controls.
  const plans = [
    [3, 3, 2, 2, 1, 1],
    [3, 2, 2, 2, 2, 1],
    [1, 3, 3, 1, 1, 1],
    [3, 3, 2, 2, 2, 2],
  ]
  const snapshot = () =>
    t.eval(() => {
      const g = game,
        c = g.firm
      return {
        mode: g.mode,
        day: c.day,
        who: g.operator,
        task: g.decisionKey,
        energy: c.energy,
        money: c.funds,
        take: g.bossCam?.f.spot,
        tall: g.bossCam?.f.tall,
        done: !!c.result,
        posted: c.archive.length,
      }
    })
  const vote = async (role, i) => {
    if ((await snapshot()).mode !== 'play') await t.hit('Escape')
    await t.hit(String(role + 6))
    await t.hit('q')
    await t.tap('coCouncil')
    if (i) await t.hit('q')
    await t.hit('e')
    assert.equal(await t.eval((role) => game.firm.votes[role - 1], role), i)
  }
  for (const [day, plan] of plans.entries()) {
    await vote(1, [1, 1, 0, 0][day])
    if (day === 1) assert.equal(await t.eval(() => game.p.tableFolded), true)
    if (day === 2) assert.equal(await t.eval(() => game.p.barOpen), true)
    await t.tap('coInspect')
    assert.equal(await t.eval(() => game.mode), 'play')
    await t.shot('site-' + day)
    await vote(2, day === 2 ? 0 : 1)
    const choose = Object.fromEntries(
      ['pitch', 'deal', 'crew', 'change', 'cut', 'settle'].map((k, i) => [k, plan[i]]),
    )
    assert.equal((await snapshot()).day, day)
    for (let n = 0; n < 27; n++) {
      const a = await snapshot()
      if (a.done) break
      if (a.mode === 'officeTicket') {
        if (a.task === 'deal' && day === 1) await t.tap('quote:1')
        if (a.task === 'deal' && day === 2) await t.tap('quote:2')
        assert(choose[a.task])
        await t.hit(String(choose[a.task]))
      } else if (a.mode === 'photo') {
        const visible = await t.eval(
          () => game.operator === 1 && !game.population.player.some((o) => o.group.visible),
        )
        assert(visible)
        const label = 'day-' + day + '-' + a.take + (a.tall ? 'V' : 'H')
        if (!a.tall) await t.shot(label, 65)
        await t.hit('f')
        assert.equal((await snapshot()).mode, 'officeShot')
      } else if (
        day === 0 &&
        a.mode === 'office' &&
        (await t.eval(() => game.companyGoal().k === 'shoot' && !game.firm.frames[0].photo))
      ) {
        await t.hit('z')
        const reached = await t.eval(() => {
          const g = game
          let samples = 0,
            between = 0
          while (g.path && samples < 4900) {
            const dt = 1 / 60
            g.update(dt, g.input.read(dt))
            samples++
            if (g.state.y > 0.15 && g.state.y < 4.35) between++
          }
          return [g.mode, g.state.y, samples, between]
        })
        assert.equal(reached[0], 'photo')
        assert(reached[1] > 4 && reached[3] > 12, JSON.stringify(reached))
        console.log('Walk to the upstairs slide through the campus:', reached)
      } else if (a.mode === 'office' || a.mode === 'officeShot') await t.hit('e')
      else throw Error(JSON.stringify(a))
    }
    const end = await snapshot()
    assert.equal(end.posted, day + 1)
    assert(end.done && end.money >= 0 && end.energy > 0)
    await t.shot('settled-' + day)
    if (day < 3) await t.tap('coNext')
  }
  const scores = await t.eval(() =>
    game.firm.archive.map((a) => [a.shots, a.clock, a.funds, a.energy, a.trust, a.level]),
  )
  assert.equal(new Set(scores.map((a) => a[1])).size >= 2, true)
  assert.equal(await t.eval(() => game.firm.pendingPay), 0)
  await t.tap('office:ledger')
  for (let i = 0; i < 4; i++) {
    await t.tap('revisit:' + i)
    await t.page.waitForSelector('.coPast', { timeout: 15000 })
    assert.equal(await t.eval(() => game.reopened.c.day), i)
    assert.equal(await t.eval(() => game.reopened.full), true)
    const receipt = t.page.waitForEvent('download', { timeout: 20000 })
    await t.tap('plateJournal')
    await (await receipt).saveAs('visuals/' + s.prefix + '-issue-' + (i + 1) + '.jpg')
    await t.tap('office:ledger')
  }
  await t.tap('office:work')
  await t.tap('office:restart')
  await t.tap('office')
  assert.equal((await snapshot()).posted, 4)
  await t.tap('office:restart')
  await t.tap('coAgain')
  assert.equal((await snapshot()).posted, 0)
  console.log('Four issues completed', JSON.stringify(scores))
})
