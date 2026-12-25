// Exercise both jackets on every invitation route and player rig, including
// the interpolated bias seams and a role with an existing wristwatch.
import assert from 'node:assert/strict'
import { castSource } from './trace/source.mjs'
const { V, createActor, actors, roles, gymKit, stowKit, followAt, explain, beatAt, delay } =
  await castSource('bake/warm-up', true)
const samples = new Array(5).fill(0)
for (let frame = 0; frame <= 988; frame++) {
  const cue = followAt(frame / 60)
  const shot = frame < 110 ? 1 : frame < 492 ? 2 : frame < 652 ? 0 : frame < 884 ? 2 : 3
  assert.equal(cue.shot, shot)
  assert.equal(cue.finished, frame === 988)
  if (frame < 988) samples[shot]++
  if (frame >= 110 && frame < 652) for (const d of delay) assert(beatAt(cue.time + d).lean > 0.909)
}
console.log('Live take, frames by lens', samples)
let n = 0,
  triples = 0,
  poses = 0
const wrist = V()
for (const list of [actors, roles]) {
  const visitor = list === actors
  const slot = visitor ? 4 : 5
  const side = visitor ? -1 : 1
  for (const desc of list) {
    const a = createActor(desc)
    const original = a.mesh.geometry
    const base = original.attributes.position.count
    const before = original.drawRange.count
    stowKit(a, true)
    const restore = gymKit(a, slot)
    const g = a.mesh.geometry
    const { position, skinIndex, skinWeight, normal } = g.attributes
    let extra = 0
    for (let i = base; i < position.count; i++) {
      let total = 0
      for (let k = i * 4; k < (i + 1) * 4; k++) {
        total += skinWeight.array[k]
        assert(skinIndex.array[k] < a.mesh.skeleton.bones.length)
      }
      assert.equal(total, 65535)
      assert(Number.isFinite(wrist.fromBufferAttribute(position, i).lengthSq()))
      assert(Number.isFinite(wrist.fromBufferAttribute(normal, i).lengthSq()))
      extra++
    }
    for (const j of g.index.array) assert(j < position.count)
    n += extra
    triples += g.index.count / 3
    const high = visitor ? 5.7 : 3.1
    let outer = 0,
      reach = 0,
      max = 0,
      step = 0,
      prev
    for (let j = -75; j <= 75; j++) {
      const time = high + j / 48
      a.pose(time, time * 7, 1.34, visitor ? 0.618 : -0.526, 0.813, { handsFree: true })
      explain(a, time, visitor)
      a.group.updateMatrixWorld(true)
      a.b['hand' + side].getWorldPosition(wrist)
      a.b.spine.worldToLocal(wrist)
      assert(Number.isFinite(wrist.lengthSq()))
      if (prev) step = Math.max(step, wrist.distanceTo(prev))
      prev = wrist.clone()
      outer = Math.max(outer, Math.abs(wrist.x))
      reach = Math.max(reach, wrist.z)
      max = Math.max(max, wrist.y)
      poses++
    }
    console.log(desc.id || desc.name, extra, [outer, reach, max, step].map((a) => a.toFixed(3)).join(' '))
    assert(outer < 0.535 && reach > 0.233 && reach < 0.628 && step < 0.095)
    restore()
    stowKit(a, false)
    assert.equal(a.mesh.geometry, original)
    assert.equal(a.mesh.geometry.drawRange.count, before)
    a.dispose()
  }
}
console.log('Jacket vertices', n, 'triangle references', triples, 'gestures', poses)
