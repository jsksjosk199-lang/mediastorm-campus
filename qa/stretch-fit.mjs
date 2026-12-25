import assert from 'node:assert/strict'
import { castSource } from './trace/source.mjs'
import { topSurface } from './trace/surface.mjs'
const {
  V,
  createActor,
  roles,
  people,
  stretchPose,
  beatAt,
  bar,
  detailLevels,
  stowKit,
  gymKit,
  marks,
  soles,
} = await castSource('bake/stretch-fit')
const crew = [...roles, ...['li', 'yan', 'lin'].map((name) => people.find((v) => v.id === name))]
const gaps = [],
  final = [],
  feet = []
let turn = 0,
  stride = 0
const count = 96
for (const [id, role] of crew.entries()) {
  const actor = createActor(role),
    { b, mesh: m, look, group } = actor
  const g = m.geometry
  const { position, skinIndex, textile, color } = g.attributes
  const head = [],
    tips = [[], []],
    shoes = []
  // The test uses the actual triangles, not an ellipsoid around the face.
  for (const k of new Set(g.index.array)) {
    const name = m.skeleton.bones[skinIndex.getX(k)].name
    if (name === 'head' && position.getY(k) > 1.6) head[k] = k
    if (textile.getW(k) > 0.999) tips[Number(position.getX(k) > 0)].push(k)
    if (name.startsWith('ankle') && position.getY(k) < 0.07) shoes.push(k)
  }
  assert(
    head.filter(Boolean).length > 4000 && tips.every((hand) => hand.length > 700) && shoes.length > 400,
  )
  const top = topSurface(m, head, (k) =>
    V()
      .fromBufferAttribute(position, k)
      .sub(V(0, 1.584, -0.004)),
  )
  detailLevels(actor)
  const data = m.userData
  assert(data.ranges, role.name + ' clothing levels')
  const indices = g.index.array.slice(),
    pigment = color.array.slice(),
    cloth = textile.array.slice()
  const slot = id < 6 ? 1 : [0, 2, 3][id - 6]
  const mark = marks[slot]
  for (const stowed of [true, false]) {
    stowKit(actor, stowed)
    const before = { ...g.drawRange }
    const restore = gymKit(actor, slot)
    let from = 0
    const moved = look.uniform
    for (const [level, n] of data.ranges.entries()) {
      const stop = from + data.court[level]
      assert(stop > from && stop <= from + n)
      for (let k = from; k < stop; k++) {
        const v = g.index.array[k]
        if (v >= moved.from && v < moved.to) assert.fail(role.name + ' carried equipment')
      }
      from += n
    }
    restore()
    assert.deepEqual(before, g.drawRange)
    assert.deepEqual(pigment, color.array)
    assert.deepEqual(indices, g.index.array)
    assert.deepEqual(cloth, textile.array)
  }
  group.position.set(mark.x, soles, mark.z)
  group.rotation.y = -Math.PI * 0.5
  const vertex = (k) =>
    m.applyBoneTransform(k, V().fromBufferAttribute(position, k)).applyMatrix4(m.matrixWorld)
  for (const side of [-1, 1]) {
    const clocks = Array.from({ length: count + 1 }, (_, i) => (i / count) * 1.419)
    clocks.push(1.59, 1.764, 2.103, 2.63, 3.1, 3.258, 3.71, 3.958, 4.028)
    let last = null
    const arm = ['arm', 'elbow', 'hand'].map((id) => b[id + side])
    for (const [step, elapsed] of clocks.entries()) {
      const t = elapsed + (side === -1 ? bar : 0),
        pose = beatAt(t)
      stretchPose(actor, t + 14.7, pose)
      group.updateMatrixWorld(true)
      const angles = arm.map((a) => a.quaternion.clone())
      if (last && step <= count)
        for (let j = 0; j < 3; j++) turn = Math.max(turn, angles[j].angleTo(last[j]))
      last = angles
      const inverse = b.head.matrixWorld.clone().invert()
      let min = Infinity
      for (const k of tips[Number(side > 0)]) {
        const p = vertex(k).applyMatrix4(inverse)
        if (p.y < 0.068 || Math.abs(p.x) > 0.151 || Math.abs(p.z) > 0.162) continue
        const gap = (p.y - top(p)) * 1000 * look.tall
        if (gap < min) min = gap
      }
      if (Number.isFinite(min)) gaps.push(min)
      if (pose.lift > 0.99999) final.push(min)
      if (step % 8 === 0 || step >= count) {
        let lowest = Infinity
        for (const k of shoes) lowest = Math.min(lowest, vertex(k).y)
        feet.push(lowest * 1000)
      }
      for (const s of [-1, 1]) {
        const ankle = b['ankle' + s].getWorldPosition(V())
        stride = Math.max(stride, Math.abs(ankle.z - mark.z), Math.abs(ankle.x - mark.x))
      }
    }
  }
  actor.dispose()
}
const span = (v) => [Math.min(...v), Math.max(...v)].map((i) => +i.toFixed(3))
console.log({
  roles: crew.length,
  positions: crew.length * 2 * (count + 10),
  closest: span(gaps)[0],
  held: span(final),
  soles: span(feet),
  stride,
  turn,
})
assert(final.length >= 144 && Math.min(...final) > 0.16 && Math.max(...final) < 1.1)
assert(Math.min(...gaps) > 0.05)
assert(Math.min(...feet) > 34.5 && Math.max(...feet) < 35.5)
assert(stride < 0.24)
assert(turn < 0.16)
