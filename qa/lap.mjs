// Measure the lowest hand vertex against the actual triangle underneath.
// The 2D index only rejects distant faces. Contact heights are barycentric.
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { topSurface } from './trace/surface.mjs'
import { castSource } from './trace/source.mjs'
const { actors, createActor, lapHands, plantSoles } = await castSource('bake/lap')
const point = () => new Vector3()
const values = []
let total = 0,
  joins = 0
for (const [i, d] of actors.slice(6).entries()) {
  const actor = createActor(d)
  const { mesh, b, look } = actor
  const { position, skinIndex, textile, normal } = mesh.geometry.attributes
  const used = new Set(mesh.geometry.index.array)
  const legs = [],
    hands = [[], []],
    seams = [],
    arm = new Map()
  const at = (i) => mesh.applyBoneTransform(i, point().fromBufferAttribute(position, i))
  const label = (i) =>
    point()
      .fromBufferAttribute(position, i)
      .toArray()
      .map((v) => Math.round(v * 1e6))
      .join(',')
  for (let j = 0; j < position.count; j++) {
    if (!used.has(j)) continue
    const name = mesh.skeleton.bones[skinIndex.getX(j)].name
    if (/^(hip|knee)/.test(name)) legs[j] = j
    if (Math.round(textile.getW(j) * 8) === 1 && position.getY(j) < 1.02) arm.set(label(j), j)
    if (textile.getW(j) > 0.999) {
      hands[Number(position.getX(j) > 0)].push(j)
      if (arm.has(label(j))) seams.push([j, arm.get(label(j))])
    }
  }
  if (arm.size) assert(seams.length > 36, d.id + ' wrist seam')
  joins += seams.length
  const count = 32
  for (let j = 0; j < count; j++) {
    const phase = i * 1.715 + (2 * Math.PI * j) / count
    const emphasis = j % 4 === 0 ? 0 : j / (count - 1)
    actor.pose(phase)
    b.root.position.set(0.014 * Math.sin(phase), 0.557 / look.tall, -0.014)
    b.root.rotation.set(0.015, 0, 0)
    b.spine.rotation.set(
      0.07 + 0.017 * Math.cos(phase * 1.693),
      0.16 * Math.cos(phase),
      0.033 * Math.sin(phase),
    )
    plantSoles(b, look.tall, 0)
    lapHands(b, look, i, phase, emphasis, false)
    mesh.updateMatrixWorld(true)
    const top = topSurface(mesh, legs, at, 0.115)
    for (const hand of hands) {
      let gap = Infinity
      for (const index of hand) {
        const p = at(index)
        gap = Math.min(gap, (p.y - top(p)) * look.tall * 1000)
      }
      assert(gap > -0.45, d.id + ' hand below lap ' + gap)
      if (!emphasis) {
        assert(gap < 4, d.id + ' hand above lap ' + gap)
        values.push(gap)
      }
    }
    for (const [a, c] of seams) {
      assert(at(a).distanceTo(at(c)) < 1e-6, d.id + ' open wrist')
      assert(
        point().fromBufferAttribute(normal, a).distanceTo(point().fromBufferAttribute(normal, c)) < 0.001,
      )
    }
    total++
  }
  actor.dispose()
}
assert.equal(total, 384)
console.log(
  total,
  'seated poses,',
  joins,
  'coincident wrist pairs. Resting gaps (mm)',
  Math.min(...values).toFixed(2),
  Math.max(...values).toFixed(2),
)
