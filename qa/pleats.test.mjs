import test from 'node:test'
import assert from 'node:assert/strict'
import {
  curtainZ,
  fittingRails,
  steps,
  nx,
  ny,
  length,
  pleat,
  hem,
  hemOffset,
  shoulderLift,
  fixWidth,
  topY,
  CurtainPull,
  insideBay,
} from '../game/pleats.js'
test('all nine runners stay on the rod and the fabric clears the floor and the frame', () => {
  const p = new Float32Array(3 * (nx + 1) * (ny + 1))
  const tmp = []
  let minGap = 1,
    maxWidthError = 0,
    minStep = 1
  for (let bay = 0; bay < fittingRails.length; bay++)
    for (let f = 0; f <= 32; f++) {
      const q = pleat(f / 32)
      for (let j = 0; j <= ny; j++) {
        const k0 = 3 * j * (nx + 1)
        for (let i = 0; i <= nx; i++) p.set(hem(q, i, j, bay, tmp), k0 + i * 3)
        fixWidth(p, j)
        let width = 0
        for (let i = 0; i <= nx; i++) {
          const k = k0 + 3 * i
          const x = p[k],
            y = p[k + 1],
            z = p[k + 2]
          if (i) {
            minStep = Math.min(minStep, x - p[k - 3])
            width += Math.hypot(x - p[k - 3], y - p[k - 2], z - p[k - 1])
          }
          minGap = Math.min(minGap, y)
          assert.ok(x >= -0.594 && x < 0.594 && z > -0.17 && z < 0.158)
          if (!j && i % steps === 0) {
            assert.ok(Math.abs(y - topY) < 1e-6)
            assert.ok(Math.abs(z) < 1e-6)
          }
        }
        maxWidthError = Math.max(maxWidthError, Math.abs(width - length))
      }
    }
  assert.ok(minGap > 0.018)
  assert.ok(minStep > 0.00075)
  assert.ok(maxWidthError < 1e-6)
  // Repeat the length check across the shoulder lift, not just the
  // unweighted folds of a flat panel. The centre and two corners of the
  // hem have quite different clearances when someone passes underneath.
  const out = []
  const q = pleat(0)
  for (let n = 0; n <= 58; n++) {
    const amount = (0.821 * n) / 58
    for (let j = 0; j <= ny; j++) {
      const head = 3 * j * (nx + 1)
      for (let i = 0; i <= nx; i++) {
        const v = hem(q, i, j, 0, out)
        const [dy, dz] = hemOffset(j, amount * shoulderLift(i), i)
        v[1] += dy
        v[2] += dz
        p.set(v, head + i * 3)
      }
      fixWidth(p, j)
      let arc = 0
      for (let i = 0; i <= nx; i++) {
        const k = head + i * 3
        if (i) arc += Math.hypot(p[k] - p[k - 3], p[k + 1] - p[k - 2], p[k + 2] - p[k - 1])
        if (!j && i % steps === 0) {
          assert.ok(Math.abs(p[k + 2]) < 1e-6)
          assert.ok(Math.abs(p[k + 1] - topY) < 1e-6)
        }
        if (j === ny) {
          const h = p[k + 1]
          assert.ok(h > 0.018)
          if (n === 58) {
            if (i === 0 || i === nx) assert.ok(h < 0.14)
            if (p[k] > -0.12 && p[k] < 0.28) assert.ok(h > 0.836)
          }
        }
      }
      assert.ok(Math.abs(arc - length) < 1e-5, String(arc))
    }
  }
})
test('rings lead the lower edge, settle identically at phone and desktop frame rates and allow reversal', () => {
  const state = []
  for (const hz of [20, 30, 60, 90, 120, 240]) {
    const q = new CurtainPull()
    for (let j = 0; j < hz * 0.1; j++) q.update(1, 1 / hz)
    assert.ok(q.rows[0] > 0.39)
    assert.equal(q.rows.at(-1), 0)
    for (let j = 0; j < hz * 0.3; j++) q.update(1, 1 / hz)
    assert.ok(q.rows.at(-1) > 0.86)
    state.push(Array.from(q.rows))
    for (let i = 0; i < 4 * hz; i++) {
      q.update(i < 0.3 * hz ? 0 : i < 1.5 * hz ? 0.8 : 0, 1 / hz)
      assert.ok(q.rows.every((r) => r >= 0 && r <= 1))
    }
    assert.ok(!q.update(0, 1 / hz))
    assert.ok(q.rows.every((r) => r === 0))
  }
  for (const frame of state.slice(1)) {
    assert.ok(frame.every((x, i) => Math.abs(x - state[0][i]) < 1e-9))
  }
})
test('a cut, reduced motion or an arrival in a fitting booth cannot leave cloth blocking the player', () => {
  for (const x of fittingRails) {
    const m = new CurtainPull(0.5)
    assert.ok(m.update(1, 0, true))
    assert.ok(m.rows.every((q) => q === 1))
    assert.ok(!m.update(1, 0.04, true))
    assert.ok(m.update(0, 1 / 60, true))
    assert.ok(m.rows.every((q) => q === 0))
    const y = 4.5
    for (let dx = -0.5; dx < 0.51; dx += 0.1) {
      const a = { x: x + dx, y, z: curtainZ }
      assert.equal(fittingRails.filter((t) => insideBay(a, t, y)).length, 1)
      assert.ok(!insideBay({ ...a, y: 0 }, x, y))
      assert.ok(!insideBay({ ...a, z: -20.23 }, x, y))
    }
  }
})
