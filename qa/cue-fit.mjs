// Validate the vertices that the player actually sees, including the
// wristwatch and all fingertips. A wrist target alone misses the shaft.
import assert from 'node:assert/strict'
import { castSource } from './trace/source.mjs'
import { shotOffset, trickSetup } from '../game/trick-ball.js'
import { cloth } from '../game/billiards.js'
const {
  T,
  visitTable,
  V,
  createActor,
  actors,
  gymKit,
  stowKit,
  breakFoot,
  baize,
  cueAt,
  cuePose,
  contactTime,
} = await castSource('bake/cue-fit', true)
const actor = createActor(actors.find((d) => d.id === 'ke'))
stowKit(actor, true)
const restore = gymKit(actor, 6)
const { mesh, group } = actor
function cueRadius(d) {
  if ([1.478, 1.468, 1.111, 1.083, 0.812].some((x) => d >= x && d <= x + 0.006)) return 0.0177
  return d >= 1.043
    ? 0.017
    : d >= 0.679 && d <= 0.821
      ? 0.0166
      : d >= 0.741
        ? 0.014
        : d >= 0.33
          ? 0.011
          : d < 0.006
            ? 0.0087
            : 0.008
}
function sampleSkin(mesh) {
  const g = mesh.geometry
  const { skinIndex, skinWeight } = g.attributes
  return [...new Set(g.index.array.subarray(g.drawRange.start, g.drawRange.start + g.drawRange.count))].map(
    (i) => {
      let j = i * 4
      for (let k = j + 1; k < i * 4 + 4; k++) if (skinWeight.array[k] > skinWeight.array[j]) j = k
      const name = mesh.skeleton.bones[skinIndex.array[j]].name
      return {
        i,
        name,
        hand: /hand|digit/.test(name) ? (name.includes('-1') ? 'grip' : 'bridge') : 'shaft',
      }
    },
  )
}
const parts = sampleSkin(mesh)
const ball = trickSetup().state.balls[0],
  contact = cueAt(contactTime)
assert(Math.abs(-ball.x - cloth.r - contact.z) < 1e-7)
assert.equal(ball.z, shotOffset)
assert(Math.abs(contact.y - baize - cloth.r) < 0.008)
const best = { shaft: 99, bridge: 99, grip: 99, table: 99, rail: 99, spare: 99, forearm: 99, floor: 99 }
const point = V()
group.position.set(breakFoot.x, 0.012, breakFoot.z)
const frames = 213
for (let frame = 0; frame <= frames; frame++) {
  const t = frame / 60
  const c = cuePose(actor, t)
  group.updateMatrixWorld(true)
  best.forearm = Math.min(best.forearm, 0.562 - Math.max(c.rear, c.reach))
  const co = Math.cos(c.angle),
    sn = Math.sin(c.angle)
  for (const { i, hand } of parts) {
    mesh.getVertexPosition(i, point)
    point.applyMatrix4(mesh.matrixWorld)
    const { x, y, z } = point
    const d = (c.z - z) * co + (y - c.y) * sn
    if (d > 0.003 && d < 1.491) {
      const dy = (y - c.y) * co - (c.z - z) * sn
      const r = cueRadius(d)
      best[hand] = Math.min(best[hand], Math.hypot(x - c.x, dy) - r)
    }
    best.floor = Math.min(best.floor, y)
    for (let delta of [0, shotOffset]) {
      const w = Math.abs(x + delta)
      if (z >= -1.56 && w < 0.889 && (z <= -1.391 || w > 0.734)) best.rail = Math.min(best.rail, y - 0.897)
      if (z > -1.393 && w < 0.734) best.table = Math.min(best.table, y - baize)
    }
    if (z >= -1.326 && z < -0.987 && Math.abs(x + shotOffset + 0.306) < 0.184 + (z + 0.987) * 0.528)
      best.spare = Math.min(best.spare, y - baize - 0.063)
  }
}
restore()
console.log(
  'Cue fit:',
  frames + 1,
  'poses, closest distances in mm',
  Object.fromEntries(Object.entries(best).map(([k, v]) => [k, +(v * 1000).toFixed(2)])),
)
for (const k of ['table', 'bridge', 'grip', 'rail']) {
  assert(best[k] >= 0.0001 && best[k] < 0.0018, k)
}
assert(best.shaft > 0.009 && best.forearm > 0.002 && best.spare > 0.004)
assert(best.floor > -0.005 && best.floor < 0.036, 'shoe soles')

// After impact the visitor closes the gap. Measure in the moving cue's
// local space so that the same test covers the stride, turn and re-grip.
const visitor = createActor(actors.find((p) => p.id === 'zhi'))
stowKit(visitor, true)
const change = gymKit(visitor, 4)
const rod = new T.Group()
visitor.b.spine.add(rod)
const skin = sampleSkin(visitor.mesh),
  inv = new T.Matrix4()
const closest = { body: 99, grip: 99, reach: 99 }
for (let frame = 0; frame < 390; frame++) {
  const reach = visitTable(visitor, rod, frame / 60)
  visitor.group.updateMatrixWorld(true)
  inv.copy(rod.matrixWorld).invert().multiply(visitor.mesh.matrixWorld)
  closest.reach = Math.min(closest.reach, 0.562 - reach)
  for (const { i, name } of skin) {
    visitor.mesh.getVertexPosition(i, point)
    point.applyMatrix4(inv)
    const d = -point.x
    if (d < 0 || d > 1.491) continue
    const area = /digit1|hand1/.test(name) ? 'grip' : 'body'
    closest[area] = Math.min(closest[area], Math.hypot(point.y, point.z) - cueRadius(d))
  }
}
change()
console.log(
  'Spare cue: 390 poses, closest distances in mm',
  Object.fromEntries(Object.entries(closest).map(([k, v]) => [k, +(v * 1000).toFixed(2)])),
)
assert(closest.body > 0.009 && closest.reach > 0.01)
assert(closest.grip > 0.0001 && closest.grip < 0.0015)
