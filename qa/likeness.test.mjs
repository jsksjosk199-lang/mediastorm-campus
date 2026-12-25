import test from 'node:test'
import assert from 'node:assert/strict'
import { castSource } from './trace/source.mjs'
import { nearFace } from '../game/near-face.js'
import { sculptDesk, smileSculpt, liveCheeks } from '../game/likeness.js'
test('each seated head has distinct shape, an invertible local warp and intact body anchors', async () => {
  const { costumes: actors, createActor, deskWardrobes } = await castSource('bake/desk-shapes')
  assert.equal(deskWardrobes.length, 13)
  assert.equal(new Set(deskWardrobes).size, 13)
  let elapsed = 0,
    bytes = 0
  for (const [i, style] of deskWardrobes.entries()) {
    const a = createActor(actors[style])
    const g = a.mesh.geometry
    const p = g.attributes.position,
      n = g.attributes.normal
    const begin = performance.now()
    const dst = p.clone(),
      norm = n.clone()
    const diag = sculptDesk(dst, norm, i, a.look.f)
    elapsed += performance.now() - begin
    bytes += dst.array.byteLength + norm.array.byteLength
    const [lo, hi] = a.mesh.userData.faceRange
    let moved = 0,
      drift = 0,
      largest = 0,
      changed = 0
    for (let j = 0; j < p.count; j++) {
      const shift = Math.hypot(...[0, 1, 2].map((k) => (p.array[3 * j + k] - dst.array[3 * j + k]) * 1000))
      assert.ok(Number.isFinite(shift) && shift < 9)
      if (p.getY(j) <= 1.469) assert.equal(shift, 0)
      if (j >= lo && j < hi) {
        moved += Number(shift > 0.6)
        largest = Math.max(largest, shift)
        const prev = Math.hypot(n.getX(j), n.getY(j), n.getZ(j))
        const next = Math.hypot(norm.getX(j), norm.getY(j), norm.getZ(j))
        if (prev > 0.99) drift = Math.max(Math.abs(next - prev), drift)
        if (n.getX(j) !== norm.getX(j)) changed++
      }
    }
    console.log(
      'head',
      i,
      style,
      'vertices',
      moved,
      changed,
      'peak',
      largest.toFixed(2),
      'mm',
      'volume',
      diag.min.toFixed(2),
      diag.max.toFixed(2),
    )
    assert.ok(diag.min > 0.4 && diag.max < 1.85)
    assert.ok(drift < 0.0001)
    assert.ok(largest > 2.1 && moved > 450 && changed > 600)
    if (i === 12) {
      const neutral = p.array.slice(),
        surface = n.array.slice()
      const apply = liveCheeks(g, a.look)
      assert.equal(apply(0.731), 0)
      assert.notDeepEqual(p.array, neutral)
      assert.notDeepEqual(n.array, surface)
      const x = p.array.slice(),
        y = n.array.slice(),
        stamp = p.version
      apply(0.731)
      assert.equal(p.version, stamp)
      for (let j = 0; j < 60; j++) apply((Math.sin(7 * j) + 1) / 2)
      apply(0.731)
      assert.deepEqual(p.array, x)
      assert.deepEqual(n.array, y)
      assert.equal(p.updateRanges.length, 1)
      assert.equal(n.updateRanges.length, 1)
      console.log('smile buffer', p.updateRanges[0].count, p.array.length)
      apply(0)
      assert.deepEqual(p.array, neutral)
      assert.deepEqual(n.array, surface)
    }
    const smile = smileSculpt(g, a.look)
    console.log('cheeks', i, smile)
    assert.ok(smile.min > 0.4 && smile.max < 1.85 && smile.changed > 200 && smile.reach > 0.0003)
    a.dispose()
  }
  console.log('All 13 desk faces', elapsed.toFixed(1), 'ms', bytes, 'extra attribute bytes')
})

test('close-up edge splits preserve skin bindings, UV layers and source geometry', async () => {
  const { costumes: actors, createActor } = await castSource('bake/near-shapes')
  let added = 0,
    extra = 0,
    weak = 0
  for (const desc of actors) {
    const a = createActor(desc)
    const src = a.mesh.geometry,
      verts = src.attributes.position.count
    const original = src.index.count
    const g = nearFace(src, original)
    const p = g.attributes.position,
      n = g.attributes.normal
    const w = g.attributes.skinWeight.array,
      b = g.attributes.skinIndex.array
    const joints = a.mesh.skeleton.bones.length
    assert.ok(p.count > verts + 1000 && p.count < verts * 2)
    assert.equal(g.index.count % 3, 0)
    for (const i of g.index.array) assert.ok(i < p.count)
    for (const [key, v] of Object.entries(src.attributes)) {
      const target = g.attributes[key]
      assert.equal(target.count, p.count)
      assert.equal(target.normalized, v.normalized)
      assert.notEqual(target.array.buffer, v.array.buffer)
      assert.deepEqual(target.array.subarray(0, v.array.length), v.array)
      extra += target.array.byteLength - v.array.byteLength
    }
    for (let i = verts; i < p.count; i++) {
      assert.ok([p.getX(i), p.getY(i), p.getZ(i)].every(Number.isFinite))
      assert.ok(p.getY(i) > 1.33 && p.getY(i) < 1.9)
      const len = Math.hypot(n.getX(i), n.getY(i), n.getZ(i))
      assert.ok(Number.isFinite(len) && len <= 1.001)
      if (len < 0.993) weak++
      const k = i * 4
      for (let j = k; j < k + 4; j++) assert.ok(b[j] < joints)
      assert.equal(w[k] + w[k + 1] + w[k + 2] + w[k + 3], 65535)
      added++
    }
    assert.equal(src.index.count, original)
    g.dispose()
    a.dispose()
  }
  console.log(
    actors.length,
    'heads, midpoints',
    added,
    'weak normals',
    weak,
    'max one temporary mesh per sitting; mean extra',
    Math.round(extra / actors.length),
    'bytes',
  )
  assert.equal(weak, 0)
})
