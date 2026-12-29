import { Session, base, opts } from './session.mjs'
import { strict as assert } from 'node:assert'

const setup = process.env.MOBILE
const s = new Session({
  url: base + '?manual#company',
  device: opts(),
  prefix: process.env.PREFIX || 'partners',
})
await s.execute(async (t) => {
  const mode = (m) => t.eval(() => game.mode).then((k) => assert.equal(k, m))
  const act = async (key) => {
    if (setup) {
      await t.page
        .locator('[data-act="' + key + '"]:visible')
        .first()
        .tap({ timeout: 12000 })
      await t.tick()
    } else {
      await t.page
        .locator('[data-act="' + key + '"]:visible')
        .first()
        .click({ timeout: 12000 })
      await t.tick()
    }
  }
  const verifySeat = async (role) => {
    const a = await t.eval(() => [
      game.operator,
      game.state.mode,
      game.population.player.some((p) => p.group.visible),
    ])
    assert.deepEqual(a, [role, 1, false])
  }
  await mode('office')
  await t.shot('pick')
  await act('officeRole:1')
  await verifySeat(1)
  await t.shot('tim')
  assert.equal(await t.eval(() => game.nearPin()?.id), 'lin')
  await act('near:lin')
  await act('coCouncil')
  await mode('council')
  assert.equal(await t.eval(() => game.meet.team.filter((m) => m.actor.group.visible).length), 12)
  await t.shot('team')
  for (let view of [2, 1]) {
    await act('councilCam')
    assert.equal(await t.eval(() => game.meet.view), view)
    await t.shot(view === 1 ? 'board' : 'speaker')
  }
  await act('vote:0')
  await act('office:timing')
  for (const n of [0, 1, 0]) {
    await act('trial:' + n)
    const run = await t.eval(() => [game.trip.slideIndex, game.trip.duration, game.trip.outside])
    assert.equal(run[0], n)
    assert.equal(run[2], false)
    await t.tick(1.02)
    await t.shot('slide-' + n)
    await t.hit('v')
    assert.equal(await t.eval(() => game.trip.outside), false)
    await t.tick(run[1] - 0.84)
    await mode('office')
  }
  const a = await t.eval(() => [game.firm.splits, game.p.company.moves.length, game.state.x, game.state.z])
  assert(a[0][0] > 0 && a[0][1] > a[0][0] && a[1] === 3)
  await t.shot('timing')
  await act('office:work')
  await act('coAct:warp')
  await t.shot('pitch')
  await act('coPick:1:3')
  await act('officeRole:2:desk')
  await act('close')
  await verifySeat(2)
  await t.shot('li')
  assert.equal(await t.eval(() => game.nearPin()?.id), 'he')
  const l = await t.eval(() => [game.state.x, game.state.z])
  await t.hit('7')
  await verifySeat(1)
  await t.hit('8')
  await verifySeat(2)
  assert.deepEqual(await t.eval(() => [game.state.x, game.state.z]), l)
  await act('near:he')
  await act('quote:2')
  await t.shot('terms')
  await act('coPick:6:4')
  assert.deepEqual(
    await t.eval(() => [game.firm.promised, game.firm.due, game.firm.frames.length]),
    [24, 12, 2],
  )
  await act('office:invest')
  await act('coPick:0:5')
  assert.equal(await t.eval(() => game.firm.assets.length), 1)
  await act('coAct:warp')
  await act('coPick:1:6')
  await act('coAct:warp')
  await mode('photo')
  assert(await t.eval(() => game.bossCam.emptySet && !game.population.root.visible))
  await t.shot('shoot')
  await t.eval(() => {
    game.state.yaw += 1.4
  })
  await t.tick()
  await act('shutter')
  await mode('photo')
  await act('coReset')
  await act('shutter')
  await mode('officeShot')
  const photoSize = () =>
    t.eval(async () => {
      const pic = document.querySelector('.coRush>article>img')
      await pic.decode()
      return [pic.naturalWidth, pic.naturalHeight]
    })
  const [w, h] = await photoSize()
  assert([1280, 1600, 1920].includes(w))
  assert.equal(w * 9, h * 16)
  const first = await t.eval(() => [
    game.p.company.moves.length,
    game.firm.hours,
    game.firm.frames[0].photo.thumb,
  ])
  await act('coRetake')
  await act('zoom:1')
  await act('shutter')
  const second = await t.eval(() => [
    game.p.company.moves.length,
    game.firm.hours,
    game.firm.frames[0].photo.thumb,
  ])
  assert.equal(first[0], second[0])
  assert.equal(first[1], second[1])
  assert.notEqual(first[2], second[2])
  await act('coAct:warp')
  await t.shot('portrait')
  await act('shutter')
  assert.deepEqual(await photoSize(), [h, w])
  await act('coRetake')
  await act('office')
  await mode('office')
  assert.equal(await t.eval(() => game.firm.frames.filter((f) => f.photo).length), 2)
  await act('coAct:warp')
  await act('coPick:1:9')
  await act('coAct:warp')
  await act('shutter')
  await act('coAct:warp')
  await mode('officeTicket')
  await act('coPick:1:11')
  await act('coAct:warp')
  await t.shot('settle')
  await act('coPick:1:12')
  const old = await t.eval(() => [game.firm.funds, game.firm.pendingPay, game.firm.hours])
  assert(old[1] > 0)
  await t.shot('report')
  await act('coNext')
  await mode('office')
  const next = await t.eval(() => [game.firm.funds, game.firm.pendingPay, game.firm.day])
  assert.deepEqual(next, [old[0] + old[1], 0, 1])
  await act('office:ledger')
  await t.shot('ledger')
  await act('close')
  const original = await t.eval(() => [game.p.company.seats, game.p.company.moves.length, game.firm.funds])
  await t.page.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.tick()
  await verifySeat(2)
  assert.deepEqual(
    await t.eval(() => [game.p.company.seats, game.p.company.moves.length, game.firm.funds]),
    original,
  )
  await t.hit('q')
  await act('office:ledger')
  await act('revisit:0')
  await t.page.waitForSelector('.coPast', { timeout: 12000 })
  await t.shot('past')
  assert.equal(await t.eval(() => game.reopened.full), true)
  const download = async (actName, suffix) => {
    const pending = t.page.waitForEvent('download', { timeout: 18000 })
    await act(actName)
    const d = await pending
    assert.match(d.suggestedFilename(), /\.jpg$/)
    await d.saveAs('visuals/' + s.prefix + '-' + suffix + '.jpg')
    assert.equal(await d.failure(), null)
  }
  await download('plateJournal', 'sheet')
  await act('revisit:0:1')
  await t.page.waitForFunction(() => game.reopened?.index === 1)
  await download('plateDownload', 'vertical')
  await t.hit('Escape')
  await t.hit('Escape')
  if (!setup) {
    // No ordinary photos in this card. The company and the contact sheet
    // have independent storage. A clean card must not inherit either.
    await t.hit('Escape')
    await act('saves')
    assert((await t.page.locator('.saveCard.here').textContent()).includes('李四维'))
    await t.shot('saved-role')
    const outgoing = t.page.waitForEvent('download')
    await act('saveExport')
    const archive = await outgoing
    const file = await archive.path()
    await t.page.waitForFunction(() => !game.busy)
    await t.page.locator('#archiveFile').setInputFiles(file)
    await t.page.waitForSelector('[data-act="commitSave"]')
    await act('commitSave')
    await t.page.waitForFunction(() => !game.busy)
    await act('close')
    await t.hit('7')
    await t.hit('Escape')
    await act('saves')
    const changeCard = async (index) => {
      await Promise.all([
        t.page.waitForEvent('domcontentloaded', { timeout: 120000 }),
        t.page.locator('[data-act="slot:' + index + '"]').click(),
      ])
      await t.ready()
      await t.tick()
      assert.equal(await t.eval(() => game.store.slot), index)
      if (await t.eval(() => game.mode === 'office')) await t.hit('Escape')
    }
    await changeCard(1)
    await verifySeat(2)
    assert.equal(await t.eval(() => game.firm.funds), next[0])
    await t.hit('q')
    await act('office:ledger')
    await act('revisit:0')
    await t.page.waitForSelector('.coPast')
    assert.equal(await t.eval(() => game.reopened.full), false)
    await t.hit('Escape')
    await t.hit('Escape')
    await t.hit('9')
    await act('callSnap')
    await t.hit('Escape')
    assert.equal(await t.eval(async () => !!(await game.gallery.tx('get', 'duet-print-1-0'))), true)
    await t.hit('Escape')
    await act('saves')
    await changeCard(0)
    await verifySeat(1)
    await t.hit('Escape')
    await act('saves')
    await act('drop:1')
    await act('dropOK:1')
    await t.page.waitForFunction(() => !game.busy)
    const empty = await t.eval(async () => {
      const db = await new Promise((resolve) => {
        const r = indexedDB.open('OpenFilmCampus-local-v2-1')
        r.onsuccess = () => resolve(r.result)
      })
      const count = await new Promise((resolve) => {
        const r = db.transaction('stills').objectStore('stills').count()
        r.onsuccess = () => resolve(r.result)
      })
      db.close()
      return [count, game.store.slot, game.operator, game.p.album.length]
    })
    assert.deepEqual(empty, [0, 0, 1, 0])
    await act('close')
    console.log(
      'Portable company save restored; inactive proof-only slot cleared; active operator retained',
    )
  }
  await t.hit('7')
  await verifySeat(1)
  await t.hit('r')
  await act('role:0')
  assert.equal(await t.eval(() => game.operator), 0)
  console.log('Tim, Li Siwei, meeting, split times, rates, real stills, retake, carry, resume, role exit')
})
