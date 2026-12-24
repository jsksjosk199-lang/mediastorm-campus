// Run the public interactions end to end in a fresh browser context.
// Deterministic substeps isolate animation timing from graphics throughput.
import { Session, opts } from './session.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const s = new Session({ prefix: process.env.PREFIX ?? 'walk', device: opts() })
const report = { screens: [], entries: [], routes: [], downloads: [] }
const collect = !!process.env.SHOTS
const exportTest = !!process.env.EXPORT
const out = process.env.TESTOUT || 'visuals'
const gate = async (mode) => {
  const actual = await s.eval(() => game.mode)
  if (mode) assert.equal(actual, mode)
  return actual
}
const snap = async (name) => {
  if (!name || !collect) return
  await s.shot(name)
  report.screens.push(name)
}
async function act(operation, expected, name) {
  const st = performance.now()
  if (operation[0] === '@') await s.hit(operation.slice(1))
  else if (operation[0] === '*') await s.tap(operation.slice(1))
  else if (operation[0] === '+') await s.tick(+operation.slice(1))
  else await s.fire(operation)
  if (expected === 'film') await s.page.waitForFunction(() => game.screening != null)
  // A click returns before the asynchronous database transaction has finished.
  if (operation.startsWith('*erase:') && expected === 'album')
    await s.page.waitForFunction(() => game.mode === 'album', null, { timeout: 15000 })
  const mode = await gate(expected)
  report.entries.push({ operation, mode, ms: Math.round(performance.now() - st) })
  await snap(name)
}
async function download(operation, filename) {
  const pending = s.page.waitForEvent('download', { timeout: 90000 })
  await act(operation)
  const d = await pending
  const ext = d.suggestedFilename().split('.').pop()
  const path = out + '/' + s.prefix + '-' + filename + '.' + ext
  assert.ok(['jpg', 'png', 'mp4', 'webm'].includes(ext), ext)
  await d.saveAs(path)
  const size = fs.statSync(path).size
  report.downloads.push({ filename, ext, size })
  assert.ok(size > 6000, 'blank download ' + filename)
}
async function walkTo(operation, expected, name) {
  await act(operation)
  const r = await s.eval(async () => {
    const steps = game.path?.list.length ?? 0
    let n = 0,
      length = 0
    const axes = { fw: 0, rt: 0, up: 0, run: false, looking: false }
    let blocked = false
    const prev = game.onStuck
    game.onStuck = (p) => {
      blocked = true
      prev(p)
    }
    while (game.path && n++ < 5200) {
      const { x, z } = game.state
      game.update(0.02, axes)
      length += Math.hypot(game.state.x - x, game.state.z - z)
    }
    game.onStuck = prev
    const { x, y, z } = game.state
    game.redraw = true
    game.frame(0.04)
    return { steps, n, length: +length.toFixed(2), mode: game.mode, stuck: blocked || !!game.path, x, y, z }
  })
  assert.ok(!r.stuck, 'stuck ' + operation + ' ' + JSON.stringify(r))
  report.routes.push(r)
  if (expected === 'film') await s.page.waitForFunction(() => game.screening != null)
  // A click returns before the asynchronous database transaction has finished.
  if (operation.startsWith('*erase:') && expected === 'album')
    await s.page.waitForFunction(() => game.mode === 'album', null, { timeout: 15000 })
  await gate(expected)
  await snap(name)
}
async function story(n) {
  const first = !n
  console.log('story', n)
  if (first) {
    await act('@e', 'chat', 'first')
    await act('*ask', 'chat', 'ask')
    await act('@e', 'brief')
  } else {
    await act('@2', 'play')
    await act('@q', 'brief')
  }
  await act('*briefPick:' + n, 'project')
  await act('close', 'play')
  await act('@3', 'play')
  await walkTo('@z', 'photo', 'shot' + n + '0')
  await act('@Space', 'photo')
  assert.ok(await s.eval(() => !!game.p.shots[0]), 'missed first shot')
  if (first) {
    await act('*close', 'play')
    await act('@4', 'play')
    await walkTo('@z', 'light', 'beforeLighting')
    await act('*lightDone', 'light')
    await act('*lightAuto', 'light', 'calibrated')
    await act('*lightDone', 'lit')
    await act('*take:1', 'photo', 'shot01')
  } else await walkTo('advance:walk', 'photo', 'shot11')
  await act('*shutter', 'photo')
  assert.ok(await s.eval(() => !!game.p.shots[1]), 'missed second shot')
  await walkTo('advance:walk', 'photo', 'shot' + n + '2')
  await act('@Space', 'photo')
  assert.ok(await s.eval(() => game.p.shots.every(Boolean)), 'missed third shot')
  await act('close', 'play')
  await act('@6', 'play')
  await walkTo('@z', 'edit', 'edit' + n)
  await act('*right:0', 'edit')
  await act('*grade:' + (n + 1), 'edit', 'grade' + n)
  await act('*cut', 'cut')
  const content = await s.eval(() => ({ film: game.p.films[0], shots: game.p.shots, id: game.p.cut }))
  const { film, shots, id } = content
  assert.equal(film.id, id)
  assert.equal(film.grade, n + 1)
  assert.equal(film.brief, n)
  assert.deepEqual(film.ids, [shots[1], shots[0], shots[2]])
  if (exportTest && first) await download('poster:' + id, 'poster')
  await walkTo('advance:walk', 'film', 'arrival' + n)
  await act('+1.21', 'film', 'screen' + n + '0')
  if (first) {
    await act('pauseFilm', 'film')
    const at = await s.eval(() => game.screening.time)
    await act('+2.15', 'film')
    assert.equal(await s.eval(() => game.screening.time), at)
    await act('pauseFilm', 'film')
  }
  await act('+3', 'film', 'screen' + n + '1')
  await act('+3', 'film', 'screen' + n + '2')
  if (exportTest && !first) await download('exportFilm', 'short')
  else await act('+2.43', 'film', 'final' + n)
  assert.ok(await s.eval((k) => game.p.released && game.p.done.includes(k), n), 'missing end credits')
  await act('close', 'play', 'leave' + n)
  console.log('story', n, 'complete', report.routes.reduce((a, r) => a + r.length, 0).toFixed(1), 'm')
}
async function restoreAndManage() {
  const summary = () =>
    s.eval(() => ({
      album: game.p.album.map((a) => a.id),
      films: game.p.films.map((f) => f.id),
      met: game.p.met,
      done: game.p.done,
      role: game.state.role,
      brief: game.p.brief,
      cut: game.p.cut,
      released: game.p.released,
      plays: game.p.plays,
      typed: game.p.outfits || {},
    }))
  const before = await summary()
  await s.page.waitForFunction(() => game.gallery.pending.size === 0)
  await s.page.reload()
  await s.ready()
  await s.tick()
  assert.deepEqual(await summary(), before, 'saved progress changed on reload')
  assert.deepEqual(before.done, [0, 1])
  console.log('restored', before.album.length, 'photos', before.films.length, 'films')
  const { album, films } = before
  const integrity = await s.eval(async (ids) => {
    const result = []
    for (const id of ids) {
      const bytes = await game.gallery.imageUrl(id)
      const p = new Image()
      p.src = bytes
      await p.decode()
      result.push({ w: p.naturalWidth, h: p.naturalHeight, id })
    }
    return result
  }, album)
  assert.ok(
    integrity.every((i) => i.w >= 1280 && i.w / i.h === 16 / 9),
    JSON.stringify(integrity),
  )
  await act('@p', 'album')
  await act('*still:' + album[0], 'still', 'full')
  if (exportTest) await download('saveStill:' + album[0], 'album')
  assert.equal(await s.eval(() => document.querySelectorAll('[data-act^="eraseAsk:"]').length), 0)
  await act('movies', 'album', 'movies')
  await act('*preview:' + films[0], 'film', 'restored')
  await act('*filmEraseAsk:' + films[0], 'filmErase')
  await act('*filmErase:' + films[0], 'album', 'after')
  assert.equal((await summary()).films.length, 1)
  await act('*stills', 'album')
  await act('*still:' + album[0], 'still')
  await act('*eraseAsk:' + album[0], 'erase')
  await act('*erase:' + album[0], 'album')
  assert.equal((await summary()).album.length, 5)
  assert.ok(await s.eval(async (id) => !(await game.gallery.tx('get', id)), album[0]))

  // Hold a second transaction open. Leaving the prompt before it settles
  // must not take the player out of the scene when storage catches up.
  const other = album[1]
  await act('*still:' + other, 'still')
  await act('*eraseAsk:' + other, 'erase')
  await s.eval((id) => {
    const g = game.gallery
    const tx = g.tx.bind(g)
    const hold = new Promise((resolve) => {
      window.finishErase = resolve
    })
    g.tx = async (...args) => {
      if (args[0] === 'delete') {
        g.tx = tx
        await hold
      }
      return tx(...args)
    }
    window.heldErase = game.action('erase:' + id)
  }, other)
  await s.page.locator('[data-act="erase:' + other + '"]:disabled').waitFor({ timeout: 5000 })
  await act('close', 'play')
  await s.eval(async () => {
    window.finishErase()
    await window.heldErase
    delete window.finishErase
    delete window.heldErase
  })
  await gate('play')
  assert.equal((await summary()).album.length, 4)
  assert.ok(await s.eval(async (id) => !(await game.gallery.tx('get', id)), other))
  console.log('Album cleanup and navigation during slow storage passed')
  const finished = await s.eval(() => debugGame.projectGoal(game.p).step === 7)
  assert.ok(finished, 'deleting a finished movie should not retrigger its production')
}
async function testCampus() {
  for (let i = 0; i < 6; i++) {
    await act('@' + (i + 1), 'play')
    assert.equal(await s.eval(() => game.state.role), i)
  }
  await act('@5', 'play')
  await act('@q', 'play', 'takeOff')
  const height = () => s.eval(() => game.flight?.y ?? 0)
  const h = await height()
  await s.page.keyboard.down('Space')
  await s.tick(0.63)
  await s.page.keyboard.up('Space')
  assert.ok(h > 20 && (await height()) > h, 'drone did not climb')
  await act('@f', 'photo', 'inAir')
  await act('*shutter', 'photo')
  await act('@Escape', 'play')
  await act('@x', 'play')
  assert.equal(await height(), 0)
  for (let i = 0; i < 12; i++) {
    await act('find:' + i, 'chat', 'npc' + i)
    const id = await s.eval(() => game.speaker.id)
    assert.equal(id, await s.eval((j) => debugGame.people[j].id, i))
    await act('*ask', 'chat')
    await act('*close', 'play')
  }
  assert.equal(await s.eval(() => game.p.talk.length), 12)
  console.log('crew met')
  for (let i = 0; i < 15; i++) {
    await act('location:' + i, 'map')
    await walkTo('mapWalk', 'play', i % 4 === 0 ? 'map' + i : null)
    const end = await s.eval(
      (i) => [debugGame.dist(game.state, debugGame.places[i]), debugGame.zone(game.state)],
      i,
    )
    assert.ok(end[0] < 0.14 && end[1] === i, 'map ' + i + ' failed ' + JSON.stringify(end))
  }
  assert.equal(await s.eval(() => game.p.visits.length), 15)
  for (let i = 0; i < 6; i++) {
    await walkTo('reelWalk:' + i, 'play', 'roll' + i)
    assert.equal(await s.eval(() => game.nearPin()?.id), 'r' + i, 'reel unusable after walk ' + i)
    await act('@e', 'play')
    assert.ok(await s.eval((i) => game.p.reels.includes(i), i))
  }
  console.log('six rolls, all locations')
  const rideStats = []
  for (const k of [1, 2, 16, 17, 18, 19, 20, 21]) {
    await s.eval((i) => game.go(debugGame.spots[i], 'warp'), k)
    await s.tick(0.12)
    assert.equal(await s.eval(() => game.nearPin()?.id), 's' + k, 'wrong lift or slide at ' + k)
    await act('@e', 'play')
    const tr = await s.eval(
      () =>
        game.trip && {
          duration: game.trip.duration,
          x: game.trip.dest.x,
          y: game.trip.dest.y || 0,
          z: game.trip.dest.z,
        },
    )
    assert.ok(tr, 'no ride ' + k)
    await s.tick(tr.duration * 0.49)
    await snap('ride' + k)
    if (k === 20 || k === 21 || k === 16) await s.tick(tr.duration * 0.58)
    else await act('@Space', 'play')
    const ok = await s.eval(
      (t) => !game.trip && debugGame.dist(t, game.state) < 0.08 && Math.abs(game.state.y - t.y) < 0.1,
      tr,
    )
    assert.ok(ok, 'incorrect arrival ' + k + ' ' + JSON.stringify(tr))
    rideStats.push(tr)
  }
  report.rides = rideStats
  console.log('elevators & slides', rideStats.length)
  await act('arcade', 'arcade', 'arcade')
  await act('returnBall', 'arcade')
  await act('returnBall', 'arcade', 'miss')
  assert.equal(await s.eval(() => game.gameBall.fail), true)
  await act('returnBall', 'arcade')
  for (let i = 0; i < 3; i++) {
    const seconds = await s.eval(() => game.gameBall.dur * 0.82 - game.gameBall.time)
    await s.tick(seconds)
    await act('@Space', 'arcade', 'hit' + i)
    await s.tick(0.81)
  }
  assert.equal(await s.eval(() => game.gameBall.won), true)
  await snap('won')
  await act('close', 'play')
  for (let k of [14, 23, 24, 5]) {
    await s.eval((i) => game.go(debugGame.spots[i], 'warp'), k)
    await s.tick(0.06)
    await act('near:s' + k, 'play')
    await s.tick(1.22)
    await snap('extra' + k)
  }
  assert.equal(await s.eval(() => game.p.cat && game.p.lightOn && game.p.barOpen && game.p.coffee), true)
  await act('@1', 'play')
  await act('board', 'board')
  await act('*outfit:' + 0x35527a, 'board')
  await act('*wear', 'play')
  await s.tick(0.13)
  await snap('outfit')
  const count = () =>
    s.eval(() => {
      let n = 0
      const mesh = game.population.player[0].mesh
      for (let [i, v] of (mesh?.userData?.original || []).entries()) {
        if (Math.abs(mesh.geometry.attributes.color.array[i] - v) > 0.007) n++
      }
      return n
    })
  const painted = await count()
  assert.ok(painted > 64, 'outfit did not change')
  await s.page.reload()
  await s.ready()
  await s.tick(0.1)
  assert.equal(await count(), painted, 'outfit not persisted')
  await act('@t', 'stops')
  const len = await s.eval(() => debugGame.stops.length)
  for (let j = 0; j < len; j++) {
    assert.equal(await s.eval(() => game.stopNo), j)
    await snap('reference' + j)
    await act('@ArrowRight', 'stops')
  }
  await act('stopEnter', 'play')
  await act('@b', 'project')
  await act('stars', 'stars', 'accomplished')
  console.log('campus complete', len, 'tour points')
}
try {
  await s.execute(async () => {
    if (!process.env.ONLY_CAMPUS) {
      await story(0)
      await story(1)
      await restoreAndManage()
    }
    if (!process.env.ONLY_FILM) await testCampus()
    console.log(
      'OK',
      report.entries.length,
      'actions,',
      report.routes.length,
      'routes,',
      report.downloads.length,
      'downloads',
    )
  })
} finally {
  fs.writeFileSync(out + '/' + s.prefix + '-journey.json', JSON.stringify(report, null, 2))
}
