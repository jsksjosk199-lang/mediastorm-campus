// The hands of a seated crew member should clear the tray, crockery,
// utensils and table rim. Test the skinned triangles and the actual draw
// ranges used to put away a camera or radio controller during lunch.
import assert from 'node:assert/strict'
import { Vector3, Triangle, Box3 } from 'three'
import { castSource } from './trace/source.mjs'
const { actors, createActor, Lunch, lunchTable, detailLevels } = await castSource('bake/dining', true)
const { sin, cos, abs } = Math
const { x, z, h, trays } = lunchTable
const box = (a, b, c, w, r, d) =>
  new Box3().setFromCenterAndSize(new Vector3(a, b, c), new Vector3(w, r, d))
const table = [box(0, h - 0.041, 0, 0.822, 0.082, 1.909), box(0, h - 0.004, 0, 0.762, 0.016, 1.85)]
// Conservative local boxes around the objects made by meal() in dining.js.
const service = [
  box(0, 0.0105, 0, 0.438, 0.021, 0.297),
  box(-0.046, 0.064, 0.002, 0.308, 0.128, 0.233),
  box(0.154, 0.056, -0.069, 0.104, 0.115, 0.104),
  box(0.154, 0.024, 0.071, 0.085, 0.019, 0.112),
  box(-0.081, 0.026, 0.131, 0.241, 0.01, 0.029),
]
const tri = new Triangle()
const rests = []
let total = 0,
  kit = 0
for (const [i, desc] of actors.entries()) {
  const a = createActor(desc)
  const id = desc.id || desc.en
  detailLevels(a)
  const { mesh, look, b, group } = a
  const { geometry: g, userData: data } = mesh
  const { position, textile, skinIndex, skinWeight } = g.attributes
  const { ranges, packedCounts } = data
  assert(ranges && ranges.length === 3)
  if (look.equipment) {
    const { loop, end } = look.equipment
    let at = 0
    for (const [k, length] of ranges.entries()) {
      const count = packedCounts[k]
      assert(count < length && count > 0)
      for (let j = 0; j < length; j++) {
        const v = g.index.getX(at + j)
        assert.equal(v >= loop && v < end, j >= count, id + ' packed kit ' + k)
      }
      kit++
      at += length
    }
  }
  const player = i < 6
  const state = { population: { player: [a] }, state: { role: 0 }, lunch: { o: { actor: a }, start: 0 } }
  const tray = trays[player ? 0 : 1],
    c = cos(tray.yaw),
    s = sin(tray.yaw)
  const vertices = [],
    local = [],
    indices = [],
    hands = [],
    active = []
  for (let j = 0; j < position.count; j++) {
    const hand = textile.getW(j) > 0.99
    let keep = hand
    for (let k = 0; !keep && k < 4; k++) {
      if (skinWeight.getComponent(j, k) < 0.01) continue
      const name = mesh.skeleton.bones[skinIndex.getComponent(j, k)].name
      if (/^(arm|elbow|hand|digit)/.test(name)) keep = true
    }
    if (!keep) continue
    vertices[j] = new Vector3()
    local[j] = new Vector3()
    active.push(j)
    if (hand) hands.push(j)
  }
  const drawn = packedCounts?.[0] ?? ranges[0]
  for (let j = 0; j < drawn; j += 3) {
    const u = g.index.getX(j),
      v = g.index.getX(j + 1),
      w = g.index.getX(j + 2)
    if (vertices[u] && vertices[v] && vertices[w]) indices.push([u, v, w])
  }
  assert(indices.length > 6500 && hands.length > 3000)
  const t = process.argv.includes('--all') ? 80 : 16
  for (let k = 0; k < t; k++) {
    state.t = 2.43 + k * 0.177 + i * 0.813
    state.lunch.start = k < t - 2 ? state.t - (0.038 + (k * 3.5) / (t - 2)) : state.t - 7
    state.lunch.photo = k === t - 1
    Lunch.lunchPose.call(state, player)
    group.updateMatrixWorld(true)
    if (look.equipment) {
      assert.equal(data.stowed, true, id + ' did not stow kit')
      assert.deepEqual(g.attributes.occlusion.array, a.gripLight.rest.array)
    }
    for (const j of active) {
      const p = mesh
        .applyBoneTransform(j, vertices[j].fromBufferAttribute(position, j))
        .applyMatrix4(mesh.matrixWorld)
      p.x -= x
      p.z -= z
      const u = p.x - tray.x,
        v = p.z - tray.z
      local[j].set(u * c - v * s, p.y - h - 0.006, u * s + v * c)
    }
    for (const [u, v, w] of indices) {
      if (Math.min(vertices[u].y, vertices[v].y, vertices[w].y) > h + 0.142) continue
      tri.set(vertices[u], vertices[v], vertices[w])
      for (const boundary of table)
        if (boundary.intersectsTriangle(tri)) assert.fail(id + ' table contact ' + k)
      if (
        Math.min(local[u].x, local[v].x, local[w].x) > 0.24 ||
        Math.max(local[u].x, local[v].x, local[w].x) < -0.24
      )
        continue
      tri.set(local[u], local[v], local[w])
      for (const object of service)
        if (object.intersectsTriangle(tri)) assert.fail(id + ' tray contact ' + k)
    }
    if (state.lunch.photo) {
      const closest = [Infinity, Infinity]
      for (const j of hands) {
        const p = vertices[j]
        if (abs(p.x) > 0.381 || abs(p.z) > 0.925) continue
        const side = Number(position.getX(j) > 0)
        closest[side] = Math.min(closest[side], 1000 * (p.y - h - 0.004))
      }
      for (const gap of closest) {
        assert(gap > 0.55 && gap < 3.8, id + ' resting gap ' + gap)
        rests.push(gap)
      }
    }
    total++
  }
  Lunch.leaveLunch.call(state)
  if (look.equipment) {
    assert.equal(data.stowed, false)
    assert.equal(g.drawRange.count, ranges[0])
  }
  a.dispose()
}
assert.equal(kit, 12)
assert.equal(rests.length, 36)
console.log(
  total,
  'lunch poses,',
  kit,
  'kit levels. Resting hand gaps (mm)',
  Math.min(...rests).toFixed(2),
  Math.max(...rests).toFixed(2),
)
