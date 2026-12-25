import { Session, dims } from './session.mjs'
import assert from 'node:assert/strict'
const sizes = [
  [1366, 768],
  [844, 390],
  [320, 568],
  [390, 844],
  [568, 320],
  [780, 990],
  [1280, 720],
]
const t = new Session({ device: dims(...sizes[0]) })
await t.execute(async (t) => {
  const { page } = t
  assert.equal(await t.hit('t'), 'stops')
  await t.shot('entrance')
  assert.equal(await t.hit('i'), 'tourIndex')
  assert.ok(
    await t.eval(() =>
      getComputedStyle(document.querySelector('.tourImg')).backgroundImage.startsWith(
        'url("data:image/webp;',
      ),
    ),
  )
  const stops = await t.eval(() => debugGame.stops)
  const covered = new Set()
  for (const [w, h] of sizes) {
    await page.setViewportSize({ width: w, height: h })
    await t.tick(0.1)
    await t.tap('tourFilter:0')
    await t.shot('grid' + w, 190)
    assert.equal(await page.locator('.tourCard').count(), stops.length)
    for (const g of [4, 3, 2, 1]) {
      assert.equal(await t.tap('tourFilter:' + g), 'tourIndex')
      const { buttons, cuts } = await t.eval(() => {
        const area = document.querySelector('.tourIndex .content')
        const cards = [...document.querySelectorAll('.tourCard')]
        const cuts = [
          ...document.querySelectorAll(
            '.tourIndex b,.tourIndex .tabs button,.tourIndex .tabs,.tourIndex .content',
          ),
        ]
          .filter((x) => x.scrollWidth > x.clientWidth + 1)
          .map((x) => [x.tagName, x.className, x.innerText.slice(0, 12), x.scrollWidth - x.clientWidth])
        if (area.clientHeight < 95) cuts.push('height')
        return { buttons: cards.map((b) => b.dataset.act), cuts }
      })
      assert.deepEqual(cuts, [], 'clipped: ' + w + ' ' + g + ' ' + JSON.stringify(cuts))
      for (const b of buttons) covered.add(b)
    }
    if (w === 1366) await t.shot('main')
    assert.equal(await t.tap('tourPick:29'), 'stops')
    const issues = await t.eval(() =>
      [...document.querySelectorAll('.stopHead button,.stopActions button')]
        .filter((b) => {
          const r = b.getBoundingClientRect()
          return r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1
        })
        .map((b) => b.dataset.act),
    )
    assert.deepEqual(issues, [])
    await t.shot('frame' + w)
    assert.equal(await t.tap('tourIndex'), 'tourIndex')
    assert.equal(await t.hit('Escape'), 'stops')
    assert.equal(await t.eval(() => game.stopNo), 29)
    assert.equal(await t.tap('tourIndex'), 'tourIndex')
  }
  assert.equal(covered.size, stops.length)
  for (let i = 0; i < stops.length; i++) {
    await t.tap('tourFilter:0')
    await t.tap('tourPick:' + i)
    assert.equal(await t.eval(() => game.stopNo), i)
    await t.tap('stopEnter')
    // "Walk in" can put the player at the rail, away from a moving
    // camera mark. The separate photo path is tested in break.mjs.
    const [flight, error, interaction, distance] = await t.eval((i) => {
      const c = debugGame.stops[i]
      const v = c.sky ? game.flight : game.state
      const entry = { ...c.view, ...c.enterFacing }
      return [
        !!game.flight,
        Math.hypot(entry.x - v.x, entry.z - v.z),
        c.rack ? game.nearPin()?.action : null,
        Math.hypot(c.view.x - v.x, c.view.z - v.z),
      ]
    }, i)
    assert.equal(flight, !!stops[i].sky)
    assert.ok(error < 0.06, 'stop ' + i + ' entry shifted by ' + error)
    if (stops[i].rack) {
      assert.equal(interaction, 'pool')
      assert.ok(distance > 1.25 && distance < 1.38, 'table edge ' + distance)
    } else assert.ok(distance < 0.06, 'walk-in offset ' + i)
    if (i === 37) assert.equal(await t.eval(() => game.nearPin()?.action), 'board')
    if ([38, 39].includes(i)) {
      assert.equal(await t.eval(() => game.nearPin()?.id), 's' + (i - 18))
      await t.hit('e')
      assert.ok(await t.eval(() => game.trip?.slide))
      await t.fire('skip')
      assert.ok(await t.eval(() => !game.trip))
    }
    if (flight) await t.fire('leaveDrone')
    await t.hit('t')
    await t.hit('i')
  }
  console.log(
    'All',
    stops.length,
    'tour stops verified with walk-in, 4 filters, keyboard and',
    sizes.length,
    'layouts',
  )
})
