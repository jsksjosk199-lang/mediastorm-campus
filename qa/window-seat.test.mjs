import test from 'node:test'
import assert from 'node:assert/strict'
import { T, Batch, V } from '../game/kit.js'
import { quietCorner, quietSeat } from '../game/quiet-corner.js'
import { FLOOR } from '../game/data.js'
function build() {
  let bounds
  const world = {
    space: {
      add(...a) {
        bounds = a
      },
    },
  }
  const b = new Batch(new T.Scene(), 'Window seat')
  quietCorner(world, b)
  const room = b.finish()
  room.updateMatrixWorld(true)
  const seats = room.children.filter((c) => c.name.startsWith('Corduroy'))
  return { room, bounds, seats, seat: world.windowSeat }
}
function envelope(obj) {
  const geometry = obj.geometry,
    indices = geometry.index.array
  const p = geometry.getAttribute('position')
  const points = Array.from({ length: p.count }, (_, i) =>
    obj.getVertexPosition(i, V()).applyMatrix4(obj.matrixWorld),
  )
  const bounds = new T.Box3().setFromPoints(points)
  const size = bounds.getSize(V())
  const tri = new T.Triangle()
  const tmp = V()
  let volume = 0
  for (let i = 0; i < indices.length; i += 3) {
    const a = points[indices[i]],
      b = points[indices[i + 1]],
      c = points[indices[i + 2]]
    tri.set(a, b, c)
    assert(tri.getArea() > 1e-8, 'collapsed face ' + i / 3)
    volume += a.dot(tmp.crossVectors(b, c)) / 6
  }
  assert(volume > 0 && volume < size.x * size.y * size.z)
  return { volume, size, ...bounds }
}
test('the three steps, corduroy seats and the window shelf stay inside the platform', () => {
  const { room, bounds, seats, seat } = build()
  assert.equal(seats.length, 4)
  assert.equal(new Set(seats.map((c) => c.material)).size, 1)
  assert.deepEqual(bounds, [-19.217, 30.342, 15.211, 1.176, 1.053, FLOOR])
  assert.equal(seat.position.x, quietSeat.x)
  for (const c of seats) {
    const { min, max } = envelope(c)
    assert(min.z > 29.905 && max.z < 30.941)
    assert(min.x > bounds[0] - bounds[2] / 2 && max.x < bounds[0] + bounds[2] / 2)
    assert(max.y < bounds[4])
    const n = c.geometry.getAttribute('normal')
    const u = V()
    for (let i = 0; i < n.count; i++) assert(Math.abs(1 - u.fromBufferAttribute(n, i).length()) < 0.001)
  }
  assert(room.visible)
})
test('seat yields under load and expands sideways without moving its base', () => {
  const { seat } = build(),
    rest = envelope(seat)
  let prev = rest
  for (let k = 1; k <= 8; k++) {
    seat.morphTargetInfluences[0] = k / 8
    const box = envelope(seat)
    assert(box.size.x > prev.size.x)
    assert(box.size.y < prev.size.y)
    assert(box.volume < prev.volume && box.volume > rest.volume * 0.81)
    assert(Math.abs(box.min.y - rest.min.y) < 0.003)
    assert(box.max.z < 30.941 && box.min.z > 29.905)
    prev = box
  }
  seat.morphTargetInfluences[0] = 0
  assert.deepEqual(envelope(seat), rest)
})
