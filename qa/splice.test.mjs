import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  assignment,
  record,
  ship,
  decodeEpisode,
  decodeEdit,
  totalFrames,
  sourceFrames,
  points,
  atFrame,
} from '../game/episode-spec.js'
import { negative, setPoint } from '../game/ep-move.js'
import { trim, crop, startOf, centre, diameter, lengths, playPlan } from '../game/ep-splice.js'
function session(style = 0, offsets = null) {
  const ep = assignment(style)
  ep.card = 1
  for (let i = 0; i < 4; i++) {
    const m = negative(i, style)
    if (offsets && i > 0 && i < 3) {
      for (let k = 0; k < points; k++) setPoint(m, k, offsets[i - 1])
    }
    assert.ok(record(ep, i, m))
  }
  assert.ok(ship(ep))
  return ep
}
test('trim handles, centre and sliders keep every crop and frame in bounds', () => {
  let total = 0
  for (let style = 0; style < 3; style++) {
    const e = session(style),
      d = e.draft
    for (let i = 0; i < 4; i++) {
      const pos = trim(d, i, true, -172)
      assert.equal(lengths(d)[i], 24)
      assert.equal(atFrame(d, pos).frame, d.cuts[i][1] - 1)
      trim(d, i, 1, 120)
      assert.equal(lengths(d)[i], sourceFrames - d.cuts[i][0])
      trim(d, i, 0, 1654)
      assert.equal(lengths(d)[i], 24)
      trim(d, i, 0, -2)
      assert.equal(lengths(d)[i], 120)
    }
    assert.deepEqual(decodeEdit(e, d), d)
    for (let k = 0; k < 2; k++) {
      d.adjust[k] = crop(d.adjust[k], 0, 1547)
      d.adjust[k] = crop(d.adjust[k], 1, -5000)
      d.adjust[k] = crop(d.adjust[k], 2, 1254)
      assert.deepEqual(d.adjust[k], [1547, -273, 273])
      d.adjust[k] = crop(d.adjust[k], 0, 1000)
      assert.deepEqual(d.adjust[k], [1000, 0, 0])
    }
    for (const join of [0, 1, 2]) {
      d.join = join
      const at = startOf(d, 2)
      for (let f = 0; f < totalFrames(d); f++) {
        const p = playPlan(d, f)
        assert.equal(p.i, atFrame(d, f).i)
        assert.equal(p.frame, atFrame(d, f).frame)
        assert.equal(p.flash > 0, join === 1 && f >= at - 3 && f <= at + 2)
        assert.equal(p.mix > 0, join === 2 && f >= at && f < at + 6)
        total++
      }
    }
  }
  assert.equal(total, 4320)
})
test('auto alignment fits reversed asymmetric offsets without changing the originals', () => {
  for (let s = 0; s < 3; s++) {
    const ep = session(s, [
        [0.24, -0.36, 0.018, 0],
        [-0.23, 0.271, -0.08, 0.055],
      ]),
      d = ep.draft
    const before = JSON.stringify(ep.rushes)
    trim(d, 2, false, 41)
    const init = diameter(ep, d)
    assert.ok(init.error > 0.14)
    const after = centre(ep, d)
    assert.ok(after.close)
    assert.ok(after.error < 0.004)
    assert.equal(JSON.stringify(ep.rushes), before)
    assert.deepEqual(decodeEpisode(ep, true), ep)
    const first = JSON.stringify(d)
    centre(ep, d)
    assert.equal(JSON.stringify(d), first)
  }
})
test('extreme pans or incompatible trims stay honest when a match is out of reach', () => {
  const ep = session(0, [
      [1, 1, 1, 1],
      [-1, -1, -1, -1],
    ]),
    d = ep.draft
  trim(d, 2, 1, 29)
  const old = JSON.stringify(d.cuts)
  assert.ok(!centre(ep, d, false).close)
  assert.equal(JSON.stringify(d.cuts), old)
  assert.ok(decodeEpisode(ep, true))
  assert.ok(!centre(ep, d).close)
  assert.ok(decodeEpisode(ep, true))
})
