// Exercise the actual finder through its public controls and address parser.
// The debug build exposes the projection matrix so a passing UI can be checked
// against the real camera, both before and after a downloaded pair of frames.
import { strict as assert } from 'node:assert'
import { Session, base, dims } from './session.mjs'
import { readWalk } from '../game/walk-link.js'
import { fovFor, ratioName, tripodPose } from '../game/finder-spec.js'

const mobile = !!process.env.MOBILE
const entry = '#space-slide-f00_-20627_4500_-4841_62732_-4814--ca17_35h255'
const session = new Session({
  url: base + '?manual' + entry,
  device: mobile
    ? { ...dims(344, 882), hasTouch: true, isMobile: true, deviceScaleFactor: 1.33 }
    : dims(1440, 900),
  prefix: 'finder-' + (mobile ? 'touch' : 'desk'),
  init: () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text) => {
          if (window.denyCopy) throw Error('Clipboard not available')
          window.linkFromFinder = text
        },
      },
    })
  },
})
await session.execute(async (s) => {
  const p = s.page
  const visible = (act) => p.locator('[data-act="' + act + '"]:visible').first()
  const click = async (act) => {
    if (mobile) await visible(act).tap()
    else await visible(act).click()
    await s.tick(0.01)
  }
  const check = async (expect) => {
    const q = await p.evaluate(() => {
      const g = game,
        w = g.wander,
        f = w.finder
      const r = g.el.getBoundingClientRect()
      const m = f.picture.getBoundingClientRect()
      const missed = [...f.el.querySelectorAll('button')]
        .filter((el) => {
          const b = el.getBoundingClientRect()
          if (!b.width || !b.height) return false
          const x = b.left + b.width / 2,
            y = b.top + b.height / 2
          return (
            !el.contains(document.elementFromPoint(x, y)) ||
            b.left < -0.5 ||
            b.top < -0.5 ||
            b.right > innerWidth + 0.5 ||
            b.bottom > innerHeight + 0.5
          )
        })
        .map((b) => b.dataset.act)
      const rect = (b) => [b.x, b.y, b.width, b.height]
      return {
        hash: location.hash,
        mark: w.mark(),
        spec: f.spec,
        eye: g.camera.position.toArray(),
        xy: rect(r),
        matte: rect(m),
        size: [g.el.width, g.el.height],
        ratio: g.camera.aspect,
        angle: g.camera.fov,
        missed,
        actors: w.cast,
        day: g.state.day,
        heading: [g.state.yaw, g.state.pitch],
        display: f.by('finderFormat').textContent,
        quality: g.quality,
      }
    })
    assert.deepEqual(q.missed, [])
    assert.equal(q.hash, q.mark)
    if (expect) assert.equal(q.hash, expect)
    const shot = readWalk(q.hash),
      lens = shot.finder
    assert.ok(shot.pose && lens)
    assert.equal(q.display, ratioName(lens))
    const pose = tripodPose(shot.pose, lens.height)
    assert.ok(Math.hypot(q.eye[0] - pose.x, q.eye[1] - pose.y, q.eye[2] - pose.z) < 0.00001)
    assert.deepEqual(q.xy, q.matte)
    const ratio = lens.cinema ? 2 : lens.vertical ? 9 / 16 : 16 / 9
    assert.equal(q.ratio, ratio)
    assert.equal(q.size[0] / q.size[1], ratio)
    assert.ok(Math.abs(q.angle - fovFor(lens[lens.active], lens.vertical, lens.cinema)) < 0.00001)
    assert.equal(q.actors, shot.cast)
    assert.equal(q.day, shot.day)
    return q
  }
  const first = await check(entry)
  await p.keyboard.down('w')
  await s.tick(0.16)
  await p.keyboard.up('w')
  await check(entry)
  await click('finderSlot:b')
  const alternate = await check(entry.replace('--ca', '--cb'))
  assert.deepEqual(alternate.eye, first.eye)
  assert.ok(alternate.angle < first.angle)
  const [single] = await Promise.all([p.waitForEvent('download'), click('finderPhoto')])
  const still = await single.createReadStream()
  const pending = []
  for await (const bytes of still) pending.push(bytes)
  assert.ok(Buffer.concat(pending).length > 12000)
  assert.match(single.suggestedFilename(), /-35mm\.jpg$/)
  assert.equal((await check()).hash, alternate.hash)
  const [download] = await Promise.all([p.waitForEvent('download'), click('finderPair')])
  const stream = await download.createReadStream()
  const blocks = []
  for await (const b of stream) blocks.push(b)
  const jpg = Buffer.concat(blocks)
  assert.ok(jpg.length > 32000 && jpg[0] === 255 && jpg[1] === 216)
  assert.match(download.suggestedFilename(), /17mm-35mm\.jpg$/)
  assert.deepEqual((await check()).eye, first.eye)
  await click('finderHeight')
  assert.ok(Math.abs((await check()).eye[1] - 5.4) < 0.001)
  await click('finderHeight')
  assert.ok(Math.abs((await check()).eye[1] - 6.1) < 0.001)
  await click('finderFormat')
  assert.equal((await check()).display, '16:9')
  await click('finderFormat')
  assert.equal((await check()).display, '9:16')
  await click('finderLens:85')
  await click('finderCast')
  await click('finderDay')
  const selection = await check()
  assert.ok(selection.actors && selection.day === 1 && selection.spec.b === 85)
  await click('finderShare')
  assert.equal(new URL(await s.eval(() => window.linkFromFinder)).hash, selection.hash)
  await s.eval(() => (window.denyCopy = true))
  await click('finderShare')
  const manual = p.locator('.wsShare input')
  assert.equal(new URL(await manual.inputValue()).hash, selection.hash)
  await click('walkDismiss')
  // Apply an incoming hash while the previous drag still has an outstanding update.
  // This is the interval after the URL changes and before hashchange is delivered.
  const inFlight = await s.eval((target) => {
    const f = game.wander.finder
    game.look(16, -18)
    f.moved()
    location.hash = target
    f.route.flush()
    return location.hash
  }, entry)
  assert.equal(inFlight, entry)
  await p.waitForFunction((link) => game.wander?.mark() === link, entry)
  await s.tick(0.02)
  await check(entry)
  const prior = await s.eval(() => location.hash)
  const rect = await p.locator('#game').boundingBox()
  await p.mouse.move(rect.x + rect.width * 0.47, rect.y + rect.height * 0.51)
  await p.mouse.down()
  await p.mouse.move(rect.x + rect.width * 0.59, rect.y + rect.height * 0.39, { steps: 4 })
  await p.mouse.up()
  const released = await s.eval(() => [location.hash, game.wander.mark()])
  assert.equal(released[0], released[1])
  assert.notEqual(released[0], prior)
  await s.tick(0.02)
  const moved = await check()
  await p.setViewportSize(mobile ? { width: 882, height: 344 } : { width: 1152, height: 747 })
  await p.evaluate(
    () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok(true)))),
  )
  await s.tick(0.03)
  const rotated = await check(moved.hash)
  assert.deepEqual(rotated.eye, moved.eye)
  await click('finderBack')
  await s.eval(() => {
    if (
      game.wander.finder ||
      document.querySelector('.finder') ||
      document.body.classList.contains('scouting')
    )
      throw Error('finder remained')
  })
  assert.ok(!readWalk(new URL(p.url()).hash).finder)
  await click('walkBack')
  assert.equal(await s.eval(() => !!game.wander), false)
  console.log('Finder', mobile ? 'phone' : 'desktop', first.size, selection.display, jpg.length, 'pass')
})
