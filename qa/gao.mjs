// Exercise all eleven shipped speech clips through the actual player
// controls, without requiring a system voice or an audio device.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Session, base } from './session.mjs'
const bank = JSON.parse(readFileSync('game/art/guide-lines.json', 'utf8'))
const touch = !!process.env.MOBILE
const device = new Session({ url: base + '?manual#spot-29', extra: ['--mute-audio'] })
await device.execute(async (t) => {
  const p = t.page
  const seen = []
  const hit = async (act) => {
    const b = p.locator('[data-act="' + act + '"]:visible').first()
    if (touch) await b.tap()
    else await b.click()
    await t.tick(0.021)
  }
  const cue = async (id) => {
    await p.waitForFunction(
      (id) => {
        const u = game.exhibitGuide
        return u?.stream?.id === id && u.player?.readyState >= 2 && u.player.currentTime > 0
      },
      id,
      { timeout: 30500 },
    )
    const info = await t.eval(() => {
      const u = game.exhibitGuide,
        v = u.player
      const n = Array.from({ length: Math.floor((60 * u.stream.ms) / 1000) }, (_, i) => u.stream.at(i / 60))
      const range = n.reduce((n, v) => Math.max(n, v?.open || 0), 0)
      return {
        time: v.currentTime,
        duration: v.duration,
        clip: u.stream.ms,
        words: u.cue.line,
        expected: u.caption.textContent,
        id: u.stream.id,
        playing: !v.paused && v.currentSrc.startsWith('data:audio/mpeg;base64,'),
        face: range,
        quiet: n.filter((x) => !x).length,
        tail: n.at(-1),
        prior: !window.lastGuide || window.lastGuide.paused,
      }
    })
    await t.eval(() => {
      window.lastGuide = game.exhibitGuide.player
    })
    assert.equal(id, info.id)
    assert.equal(bank[id].ms, info.clip)
    assert.ok(Math.abs(info.duration - info.clip / 1000) < 0.116, JSON.stringify(info))
    assert.equal(info.words, info.expected)
    assert.ok(
      info.playing && info.prior && info.face > 0.25 && info.quiet > 4 && !info.tail,
      JSON.stringify(info),
    )
    seen.push(info.id)
  }
  await t.eval(() => {
    game.p.settings.sound = true
    game.p.settings.reduce = false
  })
  await hit('sayLine')
  await cue('case0')
  await hit('shelf:8')
  await cue('case1')
  await t.tick(0.87)
  await t.shot('case-speaking', 40)
  const pose = await t.eval(() => {
    const u = game.exhibitGuide
    const keys = game.staff.find((p) => p.id === 'gao').actor.b
    const values = []
    for (let t = 0; t < 4; t += 0.01) {
      const cue = u.stream.at(t)
      if (!cue || cue.open < 0.62) continue
      values.push([t, cue.open])
    }
    return values.sort((a, b) => b[1] - a[1]).slice(0, 1)[0]
  })
  assert.ok(pose && pose[0] > 0)
  const movement = await t.eval(async (time) => {
    const u = game.exhibitGuide,
      v = u.player,
      actor = game.staff.find((p) => p.id === 'gao').actor
    const read = () => {
      const x = u.mouth()
      game.draw(0)
      return { x: x?.open || 0, jaw: actor.b.jaw.rotation.x, frame: v.currentTime }
    }
    const result = []
    for (let n = 0; n < 3; n++) {
      const seeked = new Promise((r) => v.addEventListener('seeked', r, { once: true }))
      v.currentTime = time
      await seeked
      result.push(read())
      if (result.at(-1).x > 0.21) break
    }
    game.p.settings.reduce = true
    result.push(read())
    game.p.settings.reduce = false
    return result
  }, pose[0])
  assert.ok(
    movement.some((x) => x.x > 0.21 && x.jaw > 0.006),
    JSON.stringify(movement),
  )
  assert.ok(Math.abs(movement.at(-1).jaw + 0.0067) < 1e-6)
  for (let n = 2; n <= 7; n++) {
    await hit('shelf:' + n)
    await cue('case' + n)
  }
  await t.tick(0.943)
  await t.shot('case-last', 70)
  const layout = async () => {
    const r = await t.eval(() => {
      const actor = game.staff.find((p) => p.id === 'gao').actor
      const eye = actor.b.head.getWorldPosition(game.camera.position.clone())
      const jaw = actor.b.jaw.getWorldPosition(eye.clone())
      const pos = (v) => {
        v.project(game.camera)
        return [(v.x + 1) * innerWidth * 0.5, (1 - v.y) * innerHeight * 0.5]
      }
      const rect = document.querySelector('.station footer').getBoundingClientRect()
      const actions = [...document.querySelectorAll('.station button:not(.seeFrame),.station a')].filter(
        (e) => e.offsetWidth > 0,
      )
      const clipped = actions.filter((b) => {
        const r = b.getBoundingClientRect()
        return (
          r.left < 0 ||
          r.top < 0 ||
          r.right > innerWidth + 1 ||
          r.bottom > innerHeight + 1 ||
          !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        )
      })
      return {
        eyes: pos(eye),
        jaw: pos(jaw),
        foot: [rect.left, rect.top, rect.right, rect.bottom],
        viewport: [innerWidth, innerHeight],
        clipped: clipped.map((x) => x.dataset.act || x.innerText),
      }
    })
    const [left, top, right, bottom] = r.foot,
      [w, h] = r.viewport
    assert.deepEqual(r.clipped, [], JSON.stringify(r))
    for (const [x, y] of [r.eyes, r.jaw])
      assert.ok(
        x >= 0 && x < w && y > 0 && y < h && (x > right || y < top || x < left || y > bottom),
        JSON.stringify(r),
      )
    if (touch && w <= 430 && h <= 750 && h >= w) {
      for (const [x, y] of [r.eyes, r.jaw]) {
        assert.ok(Math.max(left - x, x - right, top - y, y - bottom) >= 8, JSON.stringify(r))
      }
      assert.ok(h - bottom >= 56, 'Keep the floating toolbar clear')
    }
    console.log(
      'Clear of guide',
      r.viewport,
      r.eyes.map(Math.round),
      r.jaw.map(Math.round),
      Math.round(right),
    )
  }
  await layout()
  const size = p.viewportSize()
  const sizes = touch
    ? [
        [320, 602],
        [320, 568],
        [350, 610],
        [844, 390],
        [640, 360],
        [736, 412],
      ]
    : [
        [1024, 640],
        [1180, 674],
        [1536, 864],
      ]
  for (let [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    await t.eval(() => game.resize())
    await t.tick(0.068)
    if (width === 640 || width === 1024) await t.shot('guided-' + width, 100)
    await layout()
  }
  await p.setViewportSize(size)
  await t.eval(() => game.resize())
  await t.tick(0.068)

  await t.eval(() => game.stop(6))
  await t.tick(0.08)
  assert.ok(await t.eval(() => lastGuide.paused))
  await hit('sayLine')
  await cue('truck0')
  await hit('truckView:1')
  await cue('truck1')
  await hit('truckView:2')
  await cue('truck2')
  await t.shot('truck-line', 80)
  await p.waitForFunction(() => !game.exhibitGuide.player, null, { timeout: 26000 })
  assert.ok(
    await t.eval(
      () => !game.exhibitGuide.stream && game.exhibitGuide.caption.textContent === game.exhibitGuide.hint,
    ),
  )
  assert.equal(seen.length, 11)
  assert.deepEqual(seen.sort(), Object.keys(bank).sort())
  console.log('Gao: 11 local clips, correct labels, jaw motion, quiet tail, switching and cleanup passed')
})
