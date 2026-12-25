import { castSource } from './trace/source.mjs'
import { Vector3 } from 'three'
import assert from 'node:assert/strict'
const { actors, editorLook, createActor, keyboardHands } = await castSource('bake/keys')
const pt = new Vector3()
const rows = []
const stats = []
for (const desc of actors.slice(6).concat(editorLook)) {
  const a = createActor(desc)
  const { mesh, b } = a
  const t = a.look.tall
  const { position: p, skinIndex: index } = mesh.geometry.attributes
  const sets = Array.from({ length: 10 }, () => [])
  for (let i = 0; i < p.count; i++) {
    const bone = mesh.skeleton.bones[index.getY(i)]
    const parts = /^digit(-?1)_([0-4])_([0-2])/.exec(bone.name)
    if (!parts) continue
    sets[Number(parts[2]) + (parts[1] === '1' ? 0 : 5)].push(i)
  }
  const keys = { x: 0, y: 0.769, z: 0.538, mouse: 1 }
  b.root.position.set(0, 0.552 / t, -0.014)
  b.root.rotation.set(0.039, 0, 0)
  const low = new Array(10).fill(1),
    high = new Array(10).fill(-1)
  let contact = 0
  const samples = 32
  for (let i = 0; i < samples; i++) {
    b.spine.rotation.set(0.104, 0, 0)
    keyboardHands(b, t, keys, i * 0.047, 1, 0, 0)
    mesh.updateMatrixWorld(true)
    const heights = sets.map((list, j) => {
      let min = Infinity
      for (const v of list) {
        mesh.applyBoneTransform(v, pt.fromBufferAttribute(p, v))
        min = Math.min(min, pt.y * t - keys.y)
      }
      assert.ok(Number.isFinite(min))
      low[j] = Math.min(low[j], min)
      high[j] = Math.max(high[j], min)
      return min
    })
    const minimum = 1000 * Math.min(...heights)
    if (minimum < 4) contact++
    stats.push(minimum)
  }
  rows.push([
    desc.id || desc.en,
    t,
    contact,
    low.map((v) => Math.round(v * 1e3)),
    high.map((v) => Math.round(v * 1e3)),
  ])
}
for (const [name, t, contact, lo, hi] of rows)
  console.log(name, t.toFixed(2), contact, lo.join(','), hi.join(','))
stats.sort((a, b) => a - b)
assert.ok(Math.min(...stats) > -2, 'Fingers below key travel')
assert.ok(
  rows.every((row) => row[2] > 6),
  'The hand must contact the keytops',
)
const percent = (p) => +stats[Math.floor((stats.length - 1) * p)].toFixed(2)
console.log('Millimetres to keys', [0, 0.1, 0.5, 0.9, 1].map(percent))
