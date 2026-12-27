// Six-shot location sheets, including one real JPEG download per route.
// All state belongs to an isolated Playwright context.
import { Session, base } from './session.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const prefix = process.env.PREFIX || 'scout'
const mobile = !!process.env.MOBILE
const expected = [
  [3, 4, 7, 8, 10, 20],
  [1, 2, 17, 18, 19, 31],
  [12, 29, 30, 32, 33, 14],
  [6, 13, 15, 34, 35, 38],
  [9, 22, 23, 24, 25, 28],
  [20, 21, 26, 27, 39, 40],
  [37, 36, 3, 5, 11, 16],
]
await new Session({ url: base + '?manual#scout', prefix }).execute(async (t) => {
  const p = t.page
  const mode = () => t.eval(() => game.mode)
  const use = async (selector) => {
    const visible = p.locator(selector + ':visible').first()
    if (mobile) await visible.tap({ timeout: 12000 })
    else await visible.click({ timeout: 12000 })
    await t.tick()
  }
  const button = (name) => use(`[data-act="${name}"]`)
  const assertPage = async (k) => {
    assert.equal(await mode(), 'scout')
    assert.equal(await t.eval(() => game.scoutPage), k)
    assert.deepEqual(
      await t.eval(() =>
        Array.from(document.querySelectorAll('.scoutTake'), (x) => Number(x.dataset.act.split(':')[1]) + 1),
      ),
      expected[k],
    )
    const out = await t.eval(() => {
      const e = document.querySelector('.scoutPage .content')
      const items = Array.from(
        e.querySelectorAll('.scoutCard,.scoutTake strong,.scoutMeta, .scoutNav, .scoutNav button'),
      )
      const bad = items
        .filter((x) => x.clientWidth + 2 < x.scrollWidth)
        .map((x) => [x.className, x.innerText.slice(0, 12), x.clientWidth, x.scrollWidth])
      for (const sel of ['.panel', '.panel>header', '.panel>footer']) {
        const r = document.querySelector(sel).getBoundingClientRect()
        if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)
          bad.push([sel, r.toJSON()])
      }
      return bad
    })
    assert.deepEqual(out, [])
  }
  await assertPage(0)
  const sizes = mobile
    ? [
        [390, 844],
        [320, 600],
        [360, 740],
        [375, 667],
        [414, 898],
        [568, 320],
        [844, 390],
      ]
    : [
        [1366, 768],
        [1280, 720],
        [1136, 639],
        [722, 564],
        [800, 560],
        [1024, 768],
        [1440, 900],
        [1920, 1080],
      ]
  for (const [w, h] of sizes) {
    await p.setViewportSize({ width: w, height: h })
    await assertPage(0)
    if ([320, 390, 568, 722, 1280, 1440].includes(w)) await t.shot('book' + w, 120)
  }
  await p.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 })
  await t.eval(() => game.setQuality(2))
  await button('scoutPage:-1')
  await assertPage(6)
  await button('scoutPage:7')
  await assertPage(0)
  await use('.scoutPage footer .primary')
  assert.equal(await mode(), 'photo')
  const first = await t.eval(() => game.matchedAngle())
  assert.equal(first, 2)
  await use('#shootInfo button')
  assert.equal(await t.eval(() => game.state.day), 1)
  assert.equal(await p.locator('.filmTop>span').textContent(), '17:38')
  await t.hit('KeyN')
  assert.equal(await t.eval(() => game.state.day), 2)
  await use('#shootInfo button')
  assert.equal(await t.eval(() => game.state.day), 0)
  assert.equal(await t.eval(() => game.matchedAngle()), first)
  await t.eval(() => {
    game.state.yaw += 0.38
    game.cameraPose(0, true)
  })
  await button('shutter')
  assert.equal(await t.eval(() => game.p.album[0].scout), undefined)
  await use('.finderFoot button.accent')
  assert.equal(await t.eval(() => game.matchedAngle()), first)
  await button('zoom:1')
  assert.match(await p.locator('#shootInfo').textContent(), /回到/)
  await use('#shootInfo button')
  assert.equal(await t.eval(() => game.matchedAngle()), first)
  await button('zoom:1')
  await button('shutter')
  assert.equal(await t.eval(() => game.p.album[0].scout), undefined)
  await button('scout')
  const seen = new Set()
  const evidence = []
  const count = mobile ? 1 : 7
  for (let k = 0; k < count; k++) {
    if (k !== 0) await t.fire('scoutPage:' + k)
    await assertPage(k)
    let begin = true
    for (const num of expected[k]) {
      if (seen.has(num)) continue
      if (begin) await use('.scoutPage footer .primary')
      else await use('.finderFoot button.accent')
      begin = false
      assert.equal(await mode(), 'photo')
      await t.tick(0.19)
      const angle = await t.eval(() => [
        game.scoutAngle?.mark,
        game.matchedAngle(),
        game.photoLens,
        game.scoutPage,
      ])
      assert.equal(new URL(p.url()).hash, '#scout', 'fieldbook URL replaced at ' + num)
      assert.equal(angle[0], num - 1, 'wrong camera ' + num)
      assert.equal(angle[1], num - 1, 'not aligned ' + num + ' ' + JSON.stringify(angle))
      assert.equal(angle[3], k)
      if (num === 7 || num === 10 || num === 20) await use('#shootInfo button')
      await button('shutter')
      const photo = await t.eval(() => {
        const f = game.p.album[0]
        return [f.scout, f.area, f.lens]
      })
      assert.equal(photo[0], num - 1, 'photo mark ' + num)
      if (k === 0 && seen.size === 0) await t.shot('first', 80)
      seen.add(num)
      evidence.push(photo)
    }
    const safe = await t.eval(() => {
      const a = document.querySelector('.finderFoot button.accent').getBoundingClientRect(),
        b = document.getElementById('shutter').getBoundingClientRect()
      return (
        a.left >= b.right - 1 || a.top >= b.bottom - 1 || a.bottom <= b.top + 1 || a.right <= b.left + 1
      )
    })
    assert.ok(safe, 'Control must not cover shutter')
    await use('.finderFoot button.accent')
    await assertPage(k)
    assert.equal(await p.locator('.scoutCard.stamped').count(), 6)
    if (k === 0 || k === 6) await t.shot('full' + k, 150)
    const [download] = await Promise.all([
      p.waitForEvent('download', { timeout: 26000 }),
      button('scoutExport'),
    ])
    const path = 'visuals/' + prefix + '-sheet' + (k + 1) + '.jpg'
    await download.saveAs(path)
    assert.ok(fs.statSync(path).size > 130000)
    const size = await t.eval(
      async (s) => {
        const im = new Image()
        im.src = s
        await im.decode()
        return [im.naturalWidth, im.naturalHeight]
      },
      'data:image/jpeg;base64,' + fs.readFileSync(path).toString('base64'),
    )
    assert.deepEqual(size, [1620, 2160])
    console.log('sheet', k + 1, seen.size, 'stops', size.join(' × '))
  }
  assert.equal(seen.size, mobile ? 6 : 40)
  await p.waitForFunction(() => game.gallery.pending.size === 0)
  assert.equal(new URL(p.url()).hash, '#scout')
  await p.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  await assertPage(0)
  assert.equal(await p.locator('.scoutCard.stamped').count(), 6)
  assert.equal(await t.eval(() => game.p.album.filter((x) => x.scout != null).length), seen.size)
  await button('close')
  const result = await t.eval(async () => {
    const a = game.p.album.find((x) => x.scout === 2)
    return game.gallery.erase(a.id)
  })
  assert.equal(result, true)
  if (mobile) await button('scout')
  else await t.hit('KeyU')
  assert.equal(await p.locator('.scoutCard.stamped').count(), 5)
  await assertPage(0)
  assert.equal(await p.locator('[data-act="scoutExport"]').count(), 0)
  // The fieldbook must use its own camera even if the exhibit URL already
  // selects another viewpoint. The original link remains the reload target.
  await p.goto(base + '?manual&from-exhibit#pickup-rear', { waitUntil: 'domcontentloaded' })
  await t.ready()
  assert.equal(await t.eval(() => game.focus?.pickup), 2)
  assert.equal(await t.fire('scout'), 'scout')
  await use('.scoutTake[data-act="scoutTake:6"]')
  assert.equal(await mode(), 'photo')
  assert.equal(await t.eval(() => game.matchedAngle()), 6)
  assert.equal(new URL(p.url()).hash, '#pickup-rear')
  await p.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  assert.equal(await t.eval(() => game.focus?.pickup), 2)
  assert.equal(new URL(p.url()).hash, '#pickup-rear')
  console.log('Fieldbook and pickup keep independent camera marks and reload targets')
  fs.writeFileSync(
    'visuals/' + prefix + '-receipts.json',
    JSON.stringify({ sizes, evidence, errors: t.errors }),
  )
  assert.deepEqual(t.errors, [])
})
