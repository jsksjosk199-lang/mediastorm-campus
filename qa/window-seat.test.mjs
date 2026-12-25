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
function materialCheck(obj, weight) {
  const geometry = obj.geometry
  const attrs = geometry.attributes
  const p = attrs.position
  const smooth = geometry.morphAttributes.normal?.[0]
  const dye = geometry.morphAttributes.color?.[0]
  if (obj.morphTargetInfluences) obj.morphTargetInfluences[0] = weight
  const points = Array.from({ length: p.count }, (_, i) => obj.getVertexPosition(i, V()))
  const normals = Array.from({ length: p.count }, (_, i) => {
    const n = V().fromBufferAttribute(attrs.normal, i)
    if (smooth) n.lerp(V().fromBufferAttribute(smooth, i), weight)
    return n.normalize()
  })
  const tr = new T.Triangle(),
    face = V()
  const ids = geometry.index.array
  let low = Infinity,
    corners = 0,
    contact = 0
  for (let i = 0; i < ids.length; i += 3) {
    const a = ids[i],
      b = ids[i + 1],
      c = ids[i + 2]
    tr.set(points[a], points[b], points[c])
    tr.getNormal(face)
    const dot = Math.min(normals[a].dot(face), normals[b].dot(face), normals[c].dot(face))
    low = Math.min(low, dot)
    if (dot < 0) corners++
  }
  if (dye)
    for (let i = 0; i < p.count; i++) {
      const d = dye.getX(i)
      assert.ok(Number.isFinite(d) && d > 0 && d < 2)
      if (d < 0.75 * attrs.color.getX(i)) contact++
    }
  return { low, corners, contact }
}
test('corduroy highlights do not flip when the fill compresses and rebounds', () => {
  const { seats, seat } = build()
  assert.equal(seat.userData.noBake, true)
  for (const c of seats) {
    const steps = c === seat ? 16 : 0
    for (let i = 0; i <= steps; i++) {
      const { low, corners, contact } = materialCheck(c, steps ? i / steps : 0)
      assert.equal(corners, 0)
      assert.ok(low > 0.03, 'a face lies across its smoothing normal')
      if (c === seat) assert.ok(contact > 100, 'missing contact shade under the hips')
    }
  }
})

test('the three steps, corduroy seats and the window shelf stay inside the platform', () => {
  const { room, bounds, seats, seat } = build()
  assert.equal(seats.length, 4)
  assert.equal(new Set(seats.map((c) => c.material)).size, 1)
  const footprint = [-20.993, 30.291, 11.65, 1.298, 1.053, FLOOR]
  for (let i = 0; i < footprint.length; i++) assert(Math.abs(bounds[i] - footprint[i]) < 1e-5)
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
