// Check the actual skinned fingers, watch, shirt cuffs and two solid
// instruments. A correct wrist transform alone can hide an embedded finger.
import assert from 'node:assert/strict'
import { Box3, Matrix4, Ray, Vector3 } from 'three'
import { castSource } from './trace/source.mjs'
const { actors, createActor, Rig, cameraBody, transmitter } = await castSource('bake/grip')
const point = () => new Vector3()
const tmp = point(),
  ray = new Ray()
function triangles(vertices, indices) {
  const out = []
  for (let i = 0; i < indices.length; i += 3) {
    const a = vertices[indices[i]],
      b = vertices[indices[i + 1]],
      c = vertices[indices[i + 2]]
    if (!a || !b || !c) continue
    out.push({ a, b, c, box: new Box3().setFromPoints([a, b, c]) })
  }
  return out
}
function tool(build) {
  const m = new Rig()
  m.bone('root', null, 0, 0, 0)
  build(m)
  const v = []
  for (let i = 0; i < m.n; i++) v.push(point().fromArray(m.v, 3 * i))
  return triangles(v, m.i)
}
function crossing(from, to, tri) {
  ray.origin.copy(from)
  const range = ray.direction.subVectors(to, from).length()
  if (range < 1e-9) return false
  ray.direction.multiplyScalar(1 / range)
  if (!ray.intersectTriangle(tri.a, tri.b, tri.c, false, tmp)) return false
  const d = from.distanceTo(tmp)
  return d > 1e-8 && d < range - 1e-8
}
function intersects(a, b) {
  return crossing(a.a, a.b, b) || crossing(a.b, a.c, b) || crossing(a.c, a.a, b)
}
function check(a, b, label) {
  for (const first of a)
    for (const other of b) {
      if (!first.box.intersectsBox(other.box)) continue
      if (intersects(first, other) || intersects(other, first)) assert.fail(label + ' at ' + tmp.toArray())
    }
}
const camera = tool(cameraBody),
  remote = tool(transmitter)
let count = 0
const distances = []
for (const desc of actors) {
  if (![2, 4].includes(desc.style) || desc.id === 'zhi') continue
  const id = desc.en || desc.id
  const actor = createActor(desc)
  const { mesh, b, group, look } = actor
  const { position, skinIndex, skinWeight, textile } = mesh.geometry.attributes
  const isCamera = desc.style === 2
  const instrument = isCamera ? camera : remote
  for (const speed of [0, 2.2]) {
    actor.pose(1.32, 0.673, speed, 0.1)
    group.updateMatrixWorld(true)
    const frame = new Matrix4().copy(b.spine.matrixWorld).invert().multiply(mesh.matrixWorld)
    const hands = []
    for (const s of [-1, 1]) {
      let distance = Infinity
      // Top of the shutter in the camera frame, stick cap in the tilted transmitter frame.
      const control = isCamera
        ? new Vector3(-0.067, 1.171, 0.234)
        : new Vector3(0.075 * s, 0.02, -0.048)
            .applyAxisAngle(new Vector3(1, 0, 0), 0.86)
            .add(new Vector3(0, 1.112, 0.216))
      const vertices = []
      const elbow = b['elbow' + s].userData.index,
        wrist = b['hand' + s].userData.index
      for (let i = 0; i < position.count; i++) {
        if (Math.sign(position.getX(i)) !== s) continue
        const skin = textile.getW(i) > 0.99
        let include = skin
        for (let j = 0; j < 4 && !include && position.getY(i) < 1.02; j++) {
          const tag = skinIndex.getComponent(i, j)
          if (skinWeight.getComponent(i, j) > 0.01 && (tag === elbow || tag === wrist)) include = true
        }
        if (!include) continue
        const p = point().fromBufferAttribute(position, i)
        mesh.applyBoneTransform(i, p).applyMatrix4(frame).add(b.spine.userData.base)
        p.z -= look.mount || 0
        vertices[i] = p
        if (skin) distance = Math.min(distance, p.distanceTo(control))
      }
      if (!isCamera || s === -1) {
        assert(distance < 0.007, id + ' hand off control ' + distance)
        distances.push(distance)
      }
      const hand = triangles(vertices, mesh.geometry.index.array)
      assert(hand.length > 3300)
      check(hand, instrument, id + ' through instrument ' + s)
      hands.push(hand)
    }
    check(hands[0], hands[1], id + ' between hands')
    count++
  }
  actor.dispose()
}
assert.equal(count, 8)
console.log(
  count,
  'idle / walking grips. Largest distance to a control (mm)',
  (1000 * Math.max(...distances)).toFixed(2),
)
