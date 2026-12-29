import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { apron, texels, pavementLight, shadowEllipse } from '../game/path-shade.js'
import { sunDirections } from '../game/lighting.js'
import { timber, benchSeat } from '../game/south-walk.js'

const [w, h] = texels
const sample = (buf, x, z, c) => {
  const i = Math.floor(((x - apron.x) / apron.w + 0.5) * w)
  const j = Math.floor(((z - apron.z) / apron.d + 0.5) * h)
  assert.ok(i >= 0 && j >= 0 && i < w && j < h)
  return buf[4 * (j * w + i) + c]
}
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')

test('the projected crown is the trace of positive rays through the same ellipsoid', () => {
  for (const light of sunDirections) {
    for (const p of [
      [-17, 4, 59, 2, 1.4, 1.7],
      [-40, 6.13, 50.3, 3, 1.2, 2],
      [-21, 1.376, 61.11, 0.31, 0.204, 0.234],
    ]) {
      const [x, y, z, a, b, c] = p
      const q = shadowEllipse(p, light)
      const [u, v, w] = [light[0] / a, light[1] / b, light[2] / c]
      const length = u * u + v * v + w * w
      assert.ok(q.xx > 0 && q.zz > 0)
      let covered = 0,
        open = 0
      for (let i = -25; i <= 25; i++) {
        for (let j = -25; j <= 25; j++) {
          const X = (q.w * i) / 21,
            Z = (q.d * j) / 21
          const s = (q.x + X - x) / a,
            t = -y / b,
            r = (q.z + Z - z) / c
          const travel = Math.max(0, -(s * u + t * v + r * w) / length)
          const miss = (s + u * travel) ** 2 + (t + v * travel) ** 2 + (r + w * travel) ** 2
          const ellipse = X * X * q.xx + X * Z * q.xz + Z * Z * q.zz
          assert.ok(Math.abs(miss - ellipse) < 1e-7 || (miss > 1 && ellipse > 1))
          if (miss < 1) covered++
          else open++
        }
      }
      assert.ok(open > 0 && covered > 0)
    }
  }
})

test('timber contact stays put while tree shadows change with the sun', () => {
  const bare = pavementLight([], sunDirections)
  const row = [
    [-19, 3.8, 58.5, 1.2, 0.72, 1.7],
    [-29, 4.3, 57, 1.81, 0.67, 1.4],
  ]
  const shade = pavementLight(row, sunDirections)
  assert.notEqual(digest(bare), digest(shade))
  assert.equal(digest(shade), digest(pavementLight(row, sunDirections)))
  assert.equal(bare.length, w * h * 4)
  for (const [x, z] of [...timber, [benchSeat.x, benchSeat.z]]) {
    assert.ok(sample(bare, x, z, 0) < 139)
    assert.equal(sample(bare, x, z - 1.41, 0), 255)
    for (let k = 1; k < 4; k++) assert.equal(sample(bare, x, z, k), 255)
  }
  for (const [i, sun] of sunDirections.entries()) {
    // Choose an object whose projected center falls inside the texture
    // under each sun, including the nearly horizontal moon direction.
    const p = [apron.x + sun[0] / sun[1], 1, apron.z + sun[2] / sun[1], 0.8, 0.37, 0.78]
    const data = pavementLight([p], sunDirections, [])
    assert.ok(sample(data, apron.x, apron.z, i + 1) < 139)
    assert.equal(sample(data, apron.x, apron.z + 3.79, i + 1), 255)
  }
  assert.equal(digest(pavementLight([[24, 7, 16, 5, 2, 4]], sunDirections)), digest(bare))
})
