// Inspect the exact #visit link. A quiet sequence uses real buttons, map pins,
// walking, returning and independent projection checks against Three's camera.
import { Session, base, dims } from './session.mjs'
import { houses, firstOrbit, firstPitch, address } from '../game/visit-frame.js'
import { strict as assert } from 'node:assert'
const mobile = !!process.env.MOBILE
const study = process.argv.includes('--views')
const signs = [
  '主楼入口',
  '主楼 · 中庭',
  '主楼 · 器材区',
  '主楼 · 滑梯',
  '3 号楼 · 入口',
  '3 号楼 · 下沉客厅',
  '3 号楼 · 餐区',
  '3 号楼 · 长廊',
  '5 号楼 · 入口',
  '5 号楼 · 前厅',
  '5 号楼 · 剪辑室',
  '5 号楼 · 产品部',
]
const t = new Session({
  url: base + '?manual#visit',
  device: mobile
    ? { ...dims(390, 844), hasTouch: true, isMobile: true, deviceScaleFactor: 1.36 }
    : dims(1440, 900),
  prefix: process.env.PREFIX || 'visit-' + (mobile ? 'touch' : 'desktop'),
})
await t.execute(async (t) => {
  const p = t.page
  const key = (k) => t.hit(k)
  const hit = async (act) => {
    const l = p.locator('[data-act="' + act + '"]:visible').first()
    if (mobile) await l.tap()
    else await l.click()
    await t.tick(0.041)
  }
  const scene = async () =>
    t.eval((houses) => {
      const g = game
      const cells = [...document.querySelectorAll('.vtPin')]
      const signs = [...document.querySelectorAll('.vtLeads circle')]
      const panels = [
        ...document.querySelectorAll(g.mode === 'visit' ? '.visitOverlay button' : '#visitBack'),
      ].filter((e) => e.offsetWidth && e.offsetHeight)
      const clips = panels
        .filter((e) => {
          const a = e.getBoundingClientRect(),
            x = a.x + a.width * 0.5,
            y = a.y + a.height * 0.5
          return (
            a.left < 0 ||
            a.top < 0 ||
            a.right > innerWidth + 0.5 ||
            a.bottom > innerHeight + 0.5 ||
            !e.contains(document.elementFromPoint(x, y)) ||
            e.scrollWidth > e.clientWidth + 2
          )
        })
        .map((e) => [e.dataset.act, e.clientWidth, e.scrollWidth])
      const errors = signs.map((o, k) => {
        let pt = g.project(...houses[k].anchor)
        return Math.abs(pt.x - o.cx.baseVal.value) + Math.abs(pt.y - o.cy.baseVal.value)
      })
      const b = g.rooftops
      return {
        mode: g.mode,
        active: cells.map((e) => e.getAttribute('aria-pressed')),
        live: b && [b.house, b.index],
        hash: location.hash,
        loc: [g.state.x, g.state.z, g.state.y],
        yaw: b?.az,
        site: document.querySelector('.vtZone')?.innerText,
        paused: b?.pause,
        errors,
        clips,
      }
    }, houses)
  const check = async () => {
    const s = await scene()
    assert.equal(s.mode, 'visit')
    assert.equal(s.errors.length, 3)
    assert.ok(Math.max(...s.errors) < 0.5, JSON.stringify(s))
    assert.deepEqual(s.clips, [])
    return s
  }
  const first = await scene()
  console.log('entry', JSON.stringify(first))
  await t.shot('open', 105)
  assert.equal(first.mode, 'visit')
  assert.deepEqual(first.live, [0, 0])
  if (!first.paused) await hit('visitSpin')
  if (!study) await check()
  const probes = mobile
    ? [
        [320, 602],
        [844, 390],
        [560, 320],
        [390, 844],
      ]
    : [
        [1024, 768],
        [1366, 768],
        [750, 405],
        [1440, 900],
      ]
  for (const [width, height] of probes) {
    await p.setViewportSize({ width, height })
    await t.eval(() => game.resize())
    await t.tick(0.08)
    const r = await scene()
    console.log('layout', width, height, 'errors', Math.max(...r.errors), 'clips', JSON.stringify(r.clips))
    if (study || width === 320 || width === 844) await t.shot('open-' + width, 88)
    if (!study) await check()
  }
  const v = p.viewportSize()
  const before = await scene()
  const x = v.width * 0.12,
    y = v.height * 0.56
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + v.width * 0.23, y - 27, { steps: 8 })
  await p.mouse.up()
  await t.tick(0.1)
  const turn = await scene()
  assert.ok(turn.paused && Math.abs(before.yaw - turn.yaw) > 0.34, JSON.stringify(turn))
  await t.shot('turn', 80)
  await hit('visitReset')
  assert.ok(Math.abs((await scene()).yaw - firstOrbit) < 1e-5)
  for (const [k, b] of houses.entries()) {
    await hit('selectHouse:' + k)
    for (let i = 0; i < b.marks.length; i++) {
      await hit('visitRoom:' + i)
      const r = study ? await scene() : await check()
      assert.deepEqual(r.loc, first.loc)
      assert.equal(r.hash, address(k, i))
      assert.deepEqual(r.live, [k, i])
    }
  }
  const places = study
    ? [
        [0, 2],
        [2, 1],
        [1, 1],
      ]
    : houses.flatMap((b, k) => b.marks.map((m, i) => [k, i]))
  for (const [k, i] of places) {
    await hit('selectHouse:' + k)
    await hit('visitRoom:' + i)
    const old = await scene()
    if (mobile || study) await hit('visitEnter')
    else await key('Enter')
    const a = await scene()
    assert.equal(a.mode, 'play')
    assert.equal(a.errors.length, 0)
    assert.deepEqual(a.clips, [])
    await p.locator('#visitBack:visible').waitFor({ timeout: 6000 })
    const mark = houses[k].marks[i][0]
    assert.equal(await p.locator('#zone').innerText(), signs[k * 4 + i], 'arrival sign ' + mark)
    const d = await t.eval((mark) => {
      const g = game,
        v = debugGame.stops[mark - 1].view
      return Math.hypot(g.state.x - v.x, g.state.z - v.z)
    }, mark)
    console.log('walk in', mark, old.site, d)
    await t.shot('walk-' + mark, 80)
    if (!study) assert.ok(d < 0.48)
    const prev = await scene()
    await p.keyboard.down('w')
    await t.tick(0.113)
    await p.keyboard.up('w')
    const walking = await scene()
    assert.equal(walking.mode, 'play')
    if (Math.hypot(prev.loc[0] - walking.loc[0], prev.loc[1] - walking.loc[1]) < 0.006)
      console.log('Check movement', mark)
    if (!mobile && (mark === 6 || mark === 10)) await key('F4')
    else await hit('backToVisit')
    const next = study ? await scene() : await check()
    assert.deepEqual(next.live, old.live)
    assert.equal(next.paused, true)
    assert.ok(Math.abs(next.yaw - old.yaw) < 1e-5)
    assert.deepEqual(next.loc, walking.loc)
  }
  await hit('close')
  assert.equal((await scene()).mode, 'play')
  assert.ok(
    await t.eval(() => !game.rooftops && !document.querySelector('.vtPage') && !game.camera.view?.enabled),
  )
  console.log('Three buildings, selected views, twelve links and walk-in checks', places.length)
})
