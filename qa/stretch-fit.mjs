import assert from 'node:assert/strict'
import { castSource } from './trace/source.mjs'
import { topSurface } from './trace/surface.mjs'
const {
  V,
  createActor,
  roles,
  actors,
  stretchPose,
  beatAt,
  bar,
  detailLevels,
  stowKit,
  gymKit,
  marks,
  soles,
} = await castSource('bake/stretch-fit')
const crew = [...roles, ...['li', 'yan', 'lin'].map((name) => actors.find((v) => v.id === name))]
const gaps = [],
  final = [],
  feet = []
let turn = 0,
  stride = 0
const count = 96
const planted = []
const contacts = [],
  palms = []
let armSpeed = 0
let swing = 0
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
    assert.notEqual(m.geometry, g)
    assert.equal(m.geometry.attributes.normal.count, m.geometry.attributes.position.count)
    for (const [level, n] of data.ranges.entries()) {
      const stop = from + data.court[level]
      assert(stop > from && stop <= from + n)
      for (let k = from; k < stop; k++) {
        const v = m.geometry.index.array[k]
        if (v >= m.geometry.attributes.position.count) assert.fail('missing vertex')
        if (v >= moved.from && v < moved.to) assert.fail(role.name + ' carried equipment')
      }
      from += n
    }
    restore()
    assert.equal(m.geometry, g)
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
  // Upper palm and lower palm share a plane only at the end of the
  // reach. Use the correct signed triangle gap even as the hands cross.
  const removeTraining = gymKit(actor, slot)
  const lower = []
  for (const k of tips[0]) lower[k] = k
  const working = ['arm', 'elbow', 'hand'].flatMap((n) => [b[n + '-1'], b[n + '1']])
  for (const reverse of [false, true]) {
    let previous
    for (let j = 0; j <= 148; j++) {
      const t = bar * 2 + (reverse ? 2.04 : 0) + j / 60
      const pose = beatAt(t)
      stretchPose(actor, 14.7 + t, pose)
      group.updateMatrixWorld(true)
      const next = working.map((p) => p.quaternion.clone())
      if (previous)
        next.forEach((n, k) => {
          armSpeed = Math.max(armSpeed, n.angleTo(previous[k]))
        })
      previous = next
      if (!(pose.up > 0.79)) continue
      const top = topSurface(m, lower, vertex)
      let gap = Infinity
      for (const k of tips[1]) {
        const p = vertex(k)
        gap = Math.min(gap, 1000 * (p.y - top(p)))
      }
      if (Number.isFinite(gap)) contacts.push(gap)
      if (pose.up === 1 && (look.id !== 'li' || pose.early === 1)) palms.push(gap)
    }
  }
  removeTraining()
  if (role.id === 'lin') {
    // Project the tee diagonally outwards, so both the side and the
    // front of the garment are under the planted fingers.
    const restore = gymKit(actor, slot)
    const { textile: material, position: base } = m.geometry.attributes
    const panel = []
    for (let i = position.count; i < base.count; i++) {
      const q = material.getZ(i)
      if (q > 0.16 && q < 0.18) panel[i] = i
    }
    assert(panel.filter(Boolean).length > 500)
    let last = null
    for (const seq of [0, 3, 5]) {
      last = null
      for (let j = 0; j <= 126; j++) {
        const t = bar * (1 + j / 126)
        const pose = beatAt(t)
        stretchPose(actor, 14.7 + t + seq * 2 * bar, pose)
        group.updateMatrixWorld(true)
        const angles = [b.arm1, b.elbow1, b.hand1].map((o) => o.quaternion.clone())
        if (last) for (let k = 0; k < 3; k++) swing = Math.max(swing, angles[k].angleTo(last[k]))
        last = angles
        if (pose.lift < 0.51) continue
        const inv = b.spine.matrixWorld.clone().invert()
        const sample = (k) => {
          const v = m
            .applyBoneTransform(k, V().fromBufferAttribute(base, k))
            .applyMatrix4(m.matrixWorld)
            .applyMatrix4(inv)
          return V((v.x - v.z) * Math.SQRT1_2, (v.x + v.z) * Math.SQRT1_2, v.y)
        }
        const top = topSurface(m, panel, sample)
        let min = Infinity
        for (const k of tips[1]) {
          const p = sample(k)
          if (p.z < -0.11 || p.z > 0.22 || p.y < -0.01) continue
          min = Math.min(min, 1000 * look.tall * (p.y - top(p)))
        }
        if (pose.lift === 1) planted.push(min)
        assert(min > 0.08, 'hand through shirt at ' + t)
      }
    }
    restore()
  }
  actor.dispose()
}
const span = (v) => [Math.min(...v), Math.max(...v)].map((i) => +i.toFixed(3))
console.log({
  roles: crew.length,
  positions: crew.length * 2 * (count + 10),
  closest: span(gaps)[0],
  held: span(final),
  waist: span(planted),
  overhead: span(palms),
  nearest: span(contacts)[0],
  armSpeed,
  swing,
  soles: span(feet),
  stride,
  turn,
})
assert(final.length >= 144 && Math.min(...final) > 0.16 && Math.max(...final) < 1.1)
assert(Math.min(...gaps) > 0.05)
assert(Math.min(...feet) > 34.5 && Math.max(...feet) < 35.5)
assert(stride < 0.24)
assert(planted.length >= 150 && Math.max(...planted) < 1.4)
assert(swing < 0.42)
assert(turn < 0.16)
assert(palms.length >= 18 && Math.max(...palms) < 1.28)
assert(Math.min(...contacts) > 0.18)
assert(armSpeed < 0.185)
