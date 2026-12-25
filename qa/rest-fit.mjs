// Measure the deformation and the pose against the rendered triangles of all
// six outfits. Clamping only the ankles or only the centre of the cloth
// misses a floating palm, a heel inside the step or a trouser clipping a seam.
import assert from 'node:assert/strict'
import { castSource } from './trace/source.mjs'
import { topSurface } from './trace/surface.mjs'
const { T, V, Batch, FLOOR, roles, quietSeat, quietCorner, createActor, pausePose, sink } =
  await castSource('bake/rest-fit')
const world = { space: { add() {} } }
const b = new Batch(new T.Scene(), 'club')
quietCorner(world, b)
b.finish().updateMatrixWorld(true)
const seat = world.windowSeat
const ix = Array.from({ length: seat.geometry.attributes.position.count }, (_, i) => i)
const origin = V(quietSeat.x, FLOOR, quietSeat.z)
const relative = V(quietSeat.x, 0, quietSeat.z)
const profiles = new Map()
function surface(w) {
  if (!profiles.has(w)) {
    seat.morphTargetInfluences[0] = w
    profiles.set(
      w,
      topSurface(seat, ix, (i) =>
        seat.getVertexPosition(i, V()).applyMatrix4(seat.matrixWorld).sub(relative),
      ),
    )
  }
  return profiles.get(w)
}
const mm = (v) => +(1000 * v).toFixed(3)
const range = (a) => [mm(Math.min(...a)), mm(Math.max(...a))]
const soles = [],
  hands = [],
  loaded = [],
  contact = [],
  swing = []
let count = 0
for (const role of roles) {
  const actor = createActor(role)
  const { mesh: m, b, group, look } = actor
  const { position, skinIndex, textile } = m.geometry.attributes
  const shoes = [],
    cloth = [],
    tips = [[], []],
    legs = []
  for (const k of new Set(m.geometry.index.array)) {
    const name = m.skeleton.bones[skinIndex.getX(k)].name
    if (name.startsWith('ankle') && position.getY(k) < 0.06) shoes.push(k)
    if (name.startsWith('hip') || name.startsWith('knee')) legs[k] = k
    if ((name.startsWith('hip') || name === 'root') && position.getY(k) < 0.995) cloth.push(k)
    if (textile.getW(k) > 0.999) tips[Number(position.getX(k) > 0)].push(k)
  }
  assert(shoes.length > 400 && cloth.length > 300 && tips.every((hand) => hand.length > 600))
  const local = (k) => m.applyBoneTransform(k, V().fromBufferAttribute(position, k))
  const vertex = (k) => local(k).applyMatrix4(m.matrixWorld).sub(origin)
  for (const up of [false, true]) {
    let heels
    for (let j = 0; j <= 60; j++) {
      const u = up ? 1 - j / 60 : j / 60
      const pose = sink(u, look.tall, up)
      pausePose(actor, pose, j / 60 + role.style, up ? 1 : 0, j % 3)
      group.updateMatrixWorld(true)
      const ankles = [b['ankle-1'], b.ankle1].map((q) => q.getWorldPosition(V()))
      if (!heels) heels = ankles
      for (let i = 0; i < 2; i++) {
        assert(heels[i].distanceTo(ankles[i]) < 0.0001, role.name + ' foot skid')
      }
      let min = Infinity,
        edge = Infinity
      for (const i of shoes) {
        const v = vertex(i)
        min = Math.min(min, v.y)
        edge = Math.min(edge, v.z)
      }
      assert(edge + quietSeat.z > 30.95)
      assert(Math.abs(min - 0.012) < 0.0002, role.name + ' shoe')
      soles.push(min)
      if (u > 0.4) {
        const top = surface(pose.load)
        let gap = Infinity
        for (const i of cloth) {
          const v = vertex(i)
          gap = Math.min(gap, v.y - top(v))
        }
        if (pose.load > 0.2) contact.push(gap)
        if (u === 1) loaded.push(gap)
      }
      if (j % 3 === 0 || u === 1) {
        const top = topSurface(m, legs, local, 0.115)
        for (const hand of tips) {
          let gap = Infinity
          for (const k of hand) {
            const v = local(k)
            gap = Math.min(gap, (v.y - top(v)) * look.tall)
          }
          if (Number.isFinite(gap)) swing.push(gap)
          if (u === 1) hands.push(gap)
        }
      }
      count++
    }
  }
  actor.dispose()
}
console.log('Poses', count, 'shoe heights, palm and hip clearance, mm:', {
  shoe: range(soles),
  palm: range(hands),
  swingMin: mm(Math.min(...swing)),
  seated: range(loaded),
  loading: range(contact),
})
assert.equal(count, 2 * 61 * 6)
assert.equal(hands.length, 24)
assert.equal(loaded.length, 12)
assert(hands.every((v) => v > 0 && v < 0.002))
assert(swing.every((v) => v > -0.001))
assert(loaded.every((v) => v > -0.003 && v < 0.0005))
assert(contact.every((v) => v > -0.01 && v < 0.01))
