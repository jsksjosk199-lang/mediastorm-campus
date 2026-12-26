import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { framePair, pairProjection } from '../game/group-frame.js'

function view(base, side, aspect) {
  const shot = {
    cam: { x: 0, y: 1.612, z: base * 0.0691, yaw: 0, pitch: Math.atan2(0.435, base * 0.0691) },
    lens: base,
  }
  const { cam, lens } = framePair(shot, side)
  const v = new PerspectiveCamera(
    (2 * Math.atan((10.125 / lens) * Math.max(1, 16 / 9 / aspect)) * 180) / Math.PI,
    aspect,
    0.036,
    1820,
  )
  v.position.set(cam.x, cam.y, cam.z)
  v.rotation.set(-cam.pitch, cam.yaw, 0, 'YXZ')
  v.updateMatrixWorld()
  pairProjection(v, cam.pairShift)
  return (x, y, z = 0) => {
    const p = new Vector3(x, y, z).project(v)
    return [
      0.5 + 0.5 * p.x * Math.max(1, (aspect * 9) / 16),
      0.5 - 0.5 * p.y * Math.max(1, 16 / 9 / aspect),
    ]
  }
}

test('An off-centre pair uses the same tripod and does not edit the original two-shot', () => {
  const old = { cam: { x: 8, y: 1.62, z: 8, yaw: 2.6, pitch: 0.2 }, lens: 28 }
  const frozen = structuredClone(old)
  for (const side of [1, 2, 0]) {
    const { cam, lens } = framePair(old, side)
    assert.deepEqual(old, frozen)
    for (const k of ['x', 'y', 'z', 'yaw']) assert.equal(cam[k], old.cam[k])
    if (!side) {
      assert.equal(cam, old.cam)
      assert.equal(lens, old.lens)
    } else assert.ok(lens < old.lens)
  }
})

test('Centred and shifted viewfinders save the same 16:9 cut on portrait and ultrawide screens', () => {
  for (const lens of [14, 18, 24, 28, 35]) {
    for (const side of [0, 1, 2]) {
      const expected = view(lens, side, 16 / 9)
      for (const aspect of [390 / 844, 320 / 568, 1, 4 / 3, 844 / 390, 32 / 9]) {
        const seen = view(lens, side, aspect)
        for (const point of [
          [-0.3715, 1.72],
          [0.3715, 0.12],
          [2, 1.6, -3.4],
          [-0.12, 0.4, -1.1],
        ]) {
          const a = expected(...point),
            b = seen(...point)
          assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-10)
        }
      }
    }
  }
})

test('Two thirds positions keep both faces, hands and shoes inside the 28 mm tripod view', () => {
  for (const side of [1, 2]) {
    const seen = view(28, side, 16 / 9)
    const x = seen(0, 1)[0]
    assert.ok(Math.abs(x - (side === 1 ? 2 / 3 : 1 / 3)) < 1e-9)
    for (const h of [0.01, 1.71, 1.94]) {
      for (const r of [-0.79, 0.79]) {
        const [x, y] = seen(r, h, 0.068)
        assert.ok(x > 0.036 && x < 0.964 && y > 0.035 && y < 0.975)
      }
    }
  }
})
