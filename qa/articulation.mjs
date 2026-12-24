import assert from 'node:assert/strict'
import { Vector3, Matrix4 } from 'three'
import { castSource } from './trace/source.mjs'
const { actors, createActor, speak, mouthCue } = await castSource('bake/speech')

let frames = 0
const stats = []
for (const desc of actors) {
  let sampleCount = 0
  const person = {}
  const actor = createActor(desc)
  const { mesh, b } = actor
  const { position: p } = mesh.geometry.attributes
  const start = mesh.geometry.userData.faceOffset
  assert(start + 540 < p.count, 'face seam missing')
  const toHead = new Matrix4()
  function access(i) {
    const v = new Vector3().fromBufferAttribute(p, start + i)
    mesh.applyBoneTransform(start + i, v)
    return v.applyMatrix4(mesh.matrixWorld).applyMatrix4(toHead).multiplyScalar(1000)
  }
  function sample(cue, time) {
    actor.pose(time, 0, 0, 0, 1, { cue })
    mesh.updateMatrixWorld(true)
    toHead.copy(b.head.matrixWorld).invert()
    sampleCount++
    const top = access(537),
      bottom = access(540)
    return [top.y - bottom.y, top.z]
  }
  const rest = sample(null, 0)
  const tight = sample({ open: 0, press: 1 }, 0.27)
  const open = sample({ open: 0.82, round: 0.02 }, 0.55)
  const roll = sample({ open: 0.33, round: 0.956 }, 0.73)
  const wide = sample({ open: 0.33, wide: 0.86 }, 0.73)
  const id = desc.id || desc.en
  stats.push([id, rest[0], tight[0], open[0], roll[1] - wide[1]])
  speak(person, '拍，我们把主楼拍下来。', 0.13)
  const keys = person.speech.keys
  assert(keys.every((k, i) => i === 0 || k[0] > keys[i - 1][0]))
  assert.equal(keys[1][4], 1, 'bilabial not closed')
  assert.equal(mouthCue(person, keys[1][0], true).open, 0)
  assert.equal(mouthCue(person, keys[3][0], false), null)
  assert.equal(mouthCue(person, person.speech.end + 0.001, true), null)
  let last = null,
    pauses = 0
  for (let frame = 0; frame < person.speech.end * 60; frame++) {
    const time = frame / 60
    const cue = mouthCue(person, time, true)
    if (!cue) pauses++
    const [gap] = sample(cue, time)
    assert(Number.isFinite(gap) && Math.abs(gap) < 15, JSON.stringify({ id, frame, start, gap, cue, rest }))
    if (last != null) assert(Math.abs(gap - last) < 8, 'jaw popped between frames')
    last = gap
  }
  assert(pauses >= 22)
  frames += sampleCount
  actor.dispose()
}
const ranges = [1, 2, 3, 4].map((j) =>
  [Math.min(...stats.map((s) => s[j])), Math.max(...stats.map((s) => s[j]))].map((f) =>
    Number(f.toFixed(2)),
  ),
)
console.log({
  actors: actors.length,
  frames,
  mm: { rest: ranges[0], closure: ranges[1], open: ranges[2], protrusion: ranges[3] },
})
assert(ranges[0][1] < 0.12 && ranges[0][0] > -1.25)
assert(ranges[1][1] < 0.05 && ranges[1][0] > -2.5)
assert(ranges[2][0] > 4 && ranges[2][1] < 11)
assert(ranges[3][0] > 2 && ranges[3][1] < 8)
