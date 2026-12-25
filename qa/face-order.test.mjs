// Building a coworker for a portrait must not depend on which head was made first.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { castSource } from './trace/source.mjs'

async function visit(tag, permutation) {
  const { actors, createActor } = await castSource('bake/face-order-' + tag)
  const out = []
  for (let j = 0; j < actors.length; j++) {
    const i = permutation(j, actors.length)
    const a = createActor(actors[i])
    const hash = createHash('sha256')
    a.mesh.traverse((o) => {
      if (!o.isMesh) return
      hash.update(o.name)
      for (const [k, attr] of Object.entries(o.geometry.attributes)) hash.update(k).update(attr.array)
      if (o.geometry.index) hash.update(o.geometry.index.array)
    })
    out[i] = [a.look.id || a.look.en, hash.digest('hex')]
    a.dispose()
  }
  return out
}
test('every face, attached lens and hair layer stays identical after a shuffled build', async () => {
  const before = await visit('a', (i) => i)
  assert.equal(before.length, 18)
  const after = await visit('b', (i, n) => (i * 7 + 3) % n)
  assert.deepEqual(after, before)
})
