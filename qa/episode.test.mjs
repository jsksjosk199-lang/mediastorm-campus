import test from 'node:test'
import assert from 'node:assert/strict'
import {
  phase,
  assignment,
  slate,
  reel,
  record,
  ship,
  retake,
  cardStatus,
  decodeEpisode,
  atFrame,
  totalFrames,
  points,
  channels,
  sourceFrames,
  freshEdit,
  decodeEdit,
} from '../game/episode-spec.js'
import { storage, normalize } from '../game/progress.js'
import { spots } from '../game/data.js'

function testMove() {
  return {
    rig: 0,
    day: 0,
    lens: 1,
    stop: 2,
    rate: 123,
    bias: -3,
    seed: 46378,
    keys: Array.from({ length: points * channels }, (_, i) => ((i * 5) % 2049) - 1024),
  }
}
function loadAll() {
  let ep = assignment(2)
  ep.card = 1
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) assert.ok(record(ep, j, testMove()))
  return ep
}
test('old save cards round trip the original brief and progress with or without the special', () => {
  const p = storage().p
  delete p.episode
  p.brief = 1
  p.met.push('lin', 'gao')
  const base = normalize(p, true)
  assert.equal(base.episode, null)
  p.episode = loadAll()
  const q = normalize(JSON.parse(JSON.stringify(p)), true)
  assert.deepEqual(q.episode, p.episode)
  assert.deepEqual({ ...q, episode: null }, base)
  assert.ok(JSON.stringify(q.episode).length < 22000)
})
test('stage and locker follow the selected shots, not a mutable step counter', () => {
  assert.equal(phase(null), 0)
  const ep = assignment()
  assert.equal(phase(ep), 1)
  assert.equal(cardStatus(ep), 0)
  assert.equal(slate(ep, spots).point, 's45')
  assert.equal(spots[45].action, 'media')
  assert.equal(record(ep, 0, testMove()), false)
  assert.equal(ship(ep), false)
  ep.card = 1
  assert.equal(phase(ep), 2)
  assert.equal(cardStatus(ep), 1)
  assert.equal(slate(ep, spots).target.action, 'car')
  for (const [i, step] of [
    [2, 2],
    [0, 3],
    [3, 3],
    [1, 6],
  ]) {
    assert.ok(record(ep, i, testMove()))
    assert.equal(phase(ep), step)
    assert.equal(reel(ep, i).id, ep.serial)
  }
  assert.equal(cardStatus(ep), 2)
  assert.ok(ship(ep))
  assert.equal(cardStatus(ep), 3)
  assert.equal(phase(ep), 7)
  assert.equal(slate(ep, spots).target.action, 'edit')
  ep.print = freshEdit(ep)
  assert.equal(phase(ep), 8)
  assert.equal(slate(ep, spots).target.action, 'screen')
  ep.shown = true
  assert.equal(phase(ep), 9)
  assert.deepEqual(decodeEpisode(ep, true), ep)
  assert.ok(retake(ep))
  assert.equal(phase(ep), 6)
  const old = ep.print.ids.slice()
  assert.ok(record(ep, 0, testMove()))
  assert.deepEqual(old, ep.print.ids, 'new take must never mutate the previous print')
})
test('cuts use half-open frame ranges with a contiguous timeline', () => {
  const ep = loadAll()
  assert.equal(record(ep, 0, testMove()), false)
  const edit = freshEdit(ep)
  assert.deepEqual(decodeEdit(ep, edit), edit)
  let total = 0
  for (let i = 0; i < 4; i++) {
    const [lo, hi] = edit.cuts[i]
    for (let f = lo; f < hi; f++)
      assert.deepEqual(atFrame(edit, total++), { i, frame: f, elapsed: f - lo, duration: hi - lo })
  }
  assert.equal(total, totalFrames(edit))
  assert.equal(atFrame(edit, -1).frame, edit.cuts[0][0])
  assert.equal(atFrame(edit, total).frame, edit.cuts[3][1] - 1)
})
test('unknown props are discarded and malformed motion, invalid cuts or foreign ids are rejected', () => {
  const e = loadAll()
  assert.ok(ship(e))
  e.print = freshEdit(e)
  const extra = structuredClone(e)
  extra.rushes[0][0].url = 'should never survive'
  extra.extra = 'unexpected'
  assert.deepEqual(decodeEpisode(extra, true), e)
  for (const edit of [
    (m) => (m.style = 9),
    (m) => (m.picks[0] = m.picks[2]),
    (m) => (m.rushes[0][1].id = m.rushes[0][0].id),
    (m) => (m.rushes[0][1].keys[0] = NaN),
    (m) => m.rushes[2][0].keys.pop(),
    (m) => (m.rushes[2][0].rate = null),
    (m) => (m.rushes[2][0].seed = 233434),
    (m) => (m.rushes[2][0].bias = 121),
    (m) => (m.print.ids[0] = 56),
    (m) => (m.print.adjust[0][1] = 232),
    (m) => (m.print.cuts[0][0] = -321),
    (m) => (m.print.cuts[1][1] = sourceFrames + 1),
    (m) => (m.print.cuts[0] = [0, 1]),
    (m) => (m.print.cuts = null),
    (m) => (m.version = 4),
  ]) {
    const q = structuredClone(e)
    edit(q)
    assert.equal(decodeEpisode(q), null)
    assert.throws(() => decodeEpisode(q, true))
  }
})
