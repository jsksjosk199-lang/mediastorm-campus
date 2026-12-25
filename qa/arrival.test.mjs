import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import test from 'node:test'
import { performance } from 'node:perf_hooks'
import { Scene } from 'three'
import { castSource } from './trace/source.mjs'

// The desk shot may begin with a single populated chair. On leaving, every
// body, eye height, name, skin binding and seat must match a normal boot.
const badges = JSON.parse(fs.readFileSync(new URL('../game/art/badges.json', import.meta.url), 'utf8'))
const list = (p) => [...p.player, ...p.staff.map((x) => x.actor), ...p.seated.map((x) => x.actor)]
function geometry(a) {
  const h = createHash('sha256')
  const m = a.mesh
  const update = (x) => h.update(Buffer.from(x.buffer, x.byteOffset, x.byteLength))
  update(m.geometry.index.array)
  for (const id of Object.keys(m.geometry.attributes).sort()) {
    h.update(id)
    const data = m.geometry.getAttribute(id)
    update(data.array)
  }
  return [
    a.group.name,
    a.eyes,
    a.group.position.toArray(),
    m.skeleton.bones.map((b) => b.name),
    h.digest('hex'),
  ]
}
function signature(p) {
  return {
    faces: p.faces,
    portraits: p.portraits,
    seats: p.seated.map((w) => [w.id, w.face, w.x, w.y, w.z, w.yaw]),
    cast: list(p).map(geometry),
  }
}
test('the direct link assembles the same 31 bodies as a walk through campus', async () => {
  const { campus, populate } = await castSource('bake/arrival', true)
  const scene = new Scene()
  const world = campus(scene)
  const pending = []
  let start = performance.now()
  const quick = populate(scene, null, badges, world.footing, pending)
  const entry = performance.now() - start
  const anchors = list(quick).map((a) => a.group)
  assert.equal(anchors.length, 31)
  assert.equal(pending.length, 30)
  const local = quick.seated.find((o) => o.keys.editing)
  assert.equal(local.name, '齐远')
  assert.deepEqual(
    list(quick).filter((a) => a.mesh),
    [local.actor],
  )
  const initial = geometry(local.actor)
  const times = [],
    labels = []
  const groups = []
  for (const build of pending) {
    let group,
      count = 0
    do {
      start = performance.now()
      group = build()
      times.push(performance.now() - start)
      labels.push(group ? 'complete' : build.layer)
      assert(++count <= 90)
    } while (!group)
    groups.push(count)
    assert(anchors.includes(group) && group.parent === quick.root)
  }
  assert.equal(groups.filter((x) => x > 5).length, 18)
  assert.deepEqual(geometry(local.actor), initial)
  list(quick).forEach((o, i) => assert.equal(o.group, anchors[i]))
  const completed = signature(quick)
  quick.root.removeFromParent()
  start = performance.now()
  const all = populate(scene, null, badges, world.footing)
  const full = performance.now() - start
  const normal = signature(all)
  for (let i = 0; i < 31; i++) assert.deepEqual(completed.cast[i], normal.cast[i], normal.cast[i][0])
  assert.deepEqual(completed, normal)
  console.log('Body assembly only (ms)', {
    entry: Math.round(entry),
    campus: Math.round(full),
    steps: times.length,
    slowAt: times.indexOf(Math.max(...times)),
    worstLayers: [...new Set(labels)].map((k) => [
      k,
      Math.round(Math.max(...times.filter((_, j) => labels[j] === k))),
    ]),
    worstFive: [...times]
      .sort((a, b) => b - a)
      .slice(0, 5)
      .map(Math.round),
    longest: Math.round(Math.max(...times)),
    additional: Math.round(times.reduce((x, y) => x + y, 0)),
  })
})
