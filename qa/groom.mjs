import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3, Matrix4 } from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { castSource } from './trace/source.mjs'

const { actors, createActor } = await castSource('bake/silk')
let verts = 0,
  primitives = 0,
  bytes = 0,
  peak = 0,
  moving = 0
const renderer = { getCurrentViewport: (v) => v.set(0, 0, 1920, 1080) }
const camera = new PerspectiveCamera(48, 16 / 9, 0.02, 60)
const identity = new Matrix4()
for (const desc of actors) {
  const actor = createActor(desc)
  const head = actor.b.head
  const overlay = head.getObjectByName('Silk')
  const g = overlay.geometry
  const { position: p, contour: c, detail: d } = g.attributes
  assert.equal(overlay.parent, head)
  assert.equal(g.index.array.BYTES_PER_ELEMENT, 2)
  assert.ok(p.count < 65536 && p.count > 1000 && p.count % 2 === 0)
  assert.equal(g.index.count % 6, 0)
  assert(g.index.array.every((i) => i < p.count))
  const counts = g.userData.counts
  assert.equal(counts[0], 0)
  assert.equal(counts[32], g.index.count)
  for (let i = 1; i < counts.length; i++) assert(counts[i] > counts[i - 1] && counts[i] % 6 === 0)
  for (let i = 0; i < p.count; i += 2) {
    assert(c.getX(i) < 0 && c.getX(i + 1) === -c.getX(i))
    assert(d.getX(i) >= 0 && d.getX(i) <= 1)
    assert.equal(d.getX(i), d.getX(i + 1))
    assert(Math.abs(p.getX(i)) < 0.23 && Math.abs(p.getY(i)) < 0.485 && Math.abs(p.getZ(i)) < 0.31)
  }
  for (const a of Object.values(g.attributes)) {
    assert.equal(a.count, p.count)
    assert(a.normalized)
    bytes += a.array.byteLength
  }
  bytes += g.index.array.byteLength
  verts += p.count
  primitives += g.index.count / 3
  peak = Math.max(peak, p.count)
  let motion = false
  for (const t of [0, 0.035, 0.18, 0.27, 0.32, 0.47, 0.511, 0.59, 0.891]) {
    actor.pose(t, t * 13, 2.8, 0.23, 0.51)
    actor.group.updateMatrixWorld(true)
    const origin = new Vector3().setFromMatrixPosition(head.matrixWorld)
    let n = -1
    for (const distance of [14, 4.8, 2.25, 1.5, 1, 0.72, 0.31]) {
      camera.position.copy(origin)
      camera.position.z += distance
      camera.updateMatrixWorld(true)
      overlay.onBeforeRender(renderer, null, camera, g)
      assert(n <= g.drawRange.count)
      n = g.drawRange.count
      if (distance > 10) assert.equal(n, 0)
      if (distance < 0.32) assert.equal(n, g.index.count)
      const m = overlay.material.uniforms.drape.value
      if (n > 0) {
        assert(m.elements.every(Number.isFinite))
        if (!g.userData.drape) assert(m.equals(identity))
        else if (!m.equals(identity)) motion = true
      }
    }
  }
  if (g.userData.drape) {
    assert(motion)
    moving++
  }
  const other = clone(actor.mesh)
  const copy = other.getObjectByName('Silk')
  assert.equal(copy.geometry, g)
  assert.equal(copy.parent.name, 'head')
  assert.notEqual(copy.parent, head)
  assert.equal(copy.onBeforeRender, overlay.onBeforeRender)
  other.skeleton.dispose()
  actor.dispose()
}
assert.equal(actors.length, 18)
assert(moving >= 3)
assert(bytes < 22 * 1024 * 1024)
console.log(JSON.stringify({ actors: actors.length, verts, primitives, bytes, peak, moving }))
