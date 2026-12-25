import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera } from 'three'
import { AirCam } from '../game/aircam.js'
import { traceway } from '../game/traceway.js'
import { choreography } from '../game/pelagic.js'
import { sequenceAt, period, framed, nightShots } from '../game/gala-book.js'
test('All three light sculptures address one stable point set', () => {
  const list = choreography()
  assert.equal(list.length, 2148)
  for (const v of list) {
    for (const shape of [v, v.aperture, v.floret]) {
      assert.ok(shape.p.every(Number.isFinite))
      assert.ok(shape.c.every((x) => x >= 0 && x < 4))
      assert.ok(Math.hypot(...shape.p) < 131)
    }
  }
  assert.equal(new Set(list.map((v) => v.aperture)).size, list.length)
  assert.equal(new Set(list.map((v) => v.floret)).size, list.length)
})
test('Framing checks the 16:9 photo, including after an orientation change', () => {
  const g = {
    camera: new PerspectiveCamera(52, 16 / 9, 0.031, 2000),
    t: 0,
    district: { route: traceway() },
    p: { settings: {} },
  }
  const air = new AirCam(g, 6)
  for (const aspect of [16 / 9, 9 / 16, 1, 2.4]) {
    for (let i = 0; i < 3; i++) {
      const { time } = nightShots[i]
      g.camera.aspect = aspect
      air.select(6, i)
      g.t = time
      air.pose(0)
      for (const loop of [-3, 0, 1, 17]) {
        assert.equal(sequenceAt(time + period * loop), i)
        assert.ok(framed(air, i, time + period * loop))
      }
      air.toggle()
      air.turn(Math.PI, 0)
      air.pose(0)
      assert.ok(!framed(air, i, time))
    }
  }
  for (const t of [14.21, 28.03, 43.52]) assert.equal(sequenceAt(t), -1)
})
