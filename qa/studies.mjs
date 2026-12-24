import assert from 'node:assert/strict'
import { Session, base, opts } from './session.mjs'
import { assignments } from '../game/assignments.js'
const first = process.env.MOBILE ? 1 : 0
const t = new Session({
  prefix: process.env.PREFIX || 'studies',
  url: base + '?manual#' + (first ? 'siwei' : 'tim'),
  device: opts(),
})
await t.execute(async () => {
  const layout = async (label) => {
    const a = await t.eval(() =>
      Array.from(document.querySelectorAll('.panel, .content, .scoutCard, .panel>footer, .person'))
        .filter((x) => x.scrollWidth > x.clientWidth + 3)
        .map((x) => [x.className, x.scrollWidth, x.clientWidth]),
    )
    await t.shot(label, 90)
    assert.deepEqual(a, [], label + ' width')
  }
  assert.equal(await t.eval(() => game.creditPage), first)
  await layout('opening')
  await t.page.locator('.creditList summary').click()
  const names = await t.page.locator('.creditList dd').allTextContents()
  assert.ok(names.join(' ').includes('王静文'))
  await t.tap('people')
  await layout('cast')
  assert.equal(await t.eval(() => document.querySelectorAll('.castGrid .person').length), 12)
  for (const page of [0, 1]) {
    if (page === 1) await t.fire('people')
    assert.equal(await t.tap('credits:' + page), 'credits')
    await layout('profile-' + page)
    const tour = assignments[page]
    for (let i = 0; i < 3; i++) {
      const [mark, day] = tour.shots[i]
      assert.equal(await t.tap('takeStudy:' + i), 'photo')
      if (i === 0) {
        await t.fire(page ? 'day' : 'zoom:1')
        await t.tap('shutter')
        assert.ok(await t.eval(() => document.querySelector('.finderFoot').innerText.includes('复位')))
        await t.tap('takeStudy:0')
      }
      await t.tap('shutter')
      const p = await t.eval(() => ({ mark: game.p.album[0].scout, day: game.p.album[0].day }))
      assert.equal(p.mark, mark - 1)
      if (day !== null) assert.equal(p.day, day)
      if (i === 1) await t.shot('practice-' + page)
      if (i === 0) {
        await t.tap('credits:' + page)
        assert.equal(await t.eval(() => document.querySelectorAll('.studyGrid .stamped').length), 1)
      }
    }
    assert.equal(await t.tap('studyCut'), 'edit')
    assert.equal(await t.tap('cut'), 'cut')
    const name = await t.eval(() => game.gallery.filmName(game.p.films[0]))
    assert.equal(name, tour.title)
    await layout('film-' + page)
    console.log(name, 'saved')
    await t.fire('close')
  }
  assert.equal(await t.hit('k'), 'people')
  await t.tap('credits:0')
  assert.equal(await t.eval(() => document.querySelectorAll('.studyGrid .stamped').length), 3)
  await t.shot('completed')
  assert.equal(await t.fire('close'), 'play')
  await t.eval(() => {
    game.changeDay(0)
    game.hud.sync()
    Object.assign(game.state, { x: -12.166, y: 0, z: 5.27, yaw: 0, pitch: 0.058, mode: 1 })
    game.cameraPose(0, true)
  })
  await t.shot('placard')
  assert.equal(await t.fire('interact'), 'credits')
  console.log('2 studies, 6 exposures, wrong framing & time, physical exhibit, K checked')
})
