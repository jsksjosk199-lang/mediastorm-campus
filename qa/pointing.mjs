// Check the dressed actor. Elbow / finger landmarks alone cannot detect
// a cuff which crosses the neck, or a fingertip inside the rolled bracket.
import assert from 'node:assert/strict'
import { castSource } from './trace/source.mjs'
import { wallX, wallZ } from '../game/archive-wall.js'
const { createActor, actors, V, pointPath, showCase } = await castSource('bake/shelfPose')
const a = createActor(actors.find((p) => p.id === 'gao'))
const { mesh, group, b } = a
const { skinIndex, position } = mesh.geometry.attributes
const parts = mesh.skeleton.bones.map((j) => j.name),
  ids = []
for (let i = 0; i < position.count; i++) {
  const part = parts[skinIndex.getX(i)]
  if (/^(hand1|elbow1|digit1_)/.test(part)) ids.push(i)
}
const hand = V(),
  head = V(),
  q = V(),
  v = V(),
  elbow = V(),
  p = V(),
  prev = V(),
  target = V(),
  theta = V()
const D = 180 / Math.PI
const keep = {},
  limits = {}
function mark(k, d, low = true, which) {
  if (keep[k] == null || (low ? d < keep[k] : d > keep[k])) {
    keep[k] = d
    limits[k] = [s, n, j, which || ''].join('/')
  }
}
let s,
  n,
  j,
  poses = 0
const all = !process.argv.includes('--quick')
const pairs = all ? Array.from({ length: 8 }, (_, i) => i) : [0, 1, 7]
for (s of pairs)
  for (n = 0; n <= 7; n++) {
    if (n === s) continue
    const arc = pointPath(n, false, s ? pointPath(s, true) : null)
    const steps = Math.ceil(arc.duration * (all ? 60 : 30))
    let speed = 0
    for (j = 0; j <= steps; j++) {
      if (j) arc.advance(arc.duration / steps)
      const markTime = 3.3 + 0.177 * s + 0.45 * n + j / 60
      const goal = showCase(a, arc, markTime)
      assert.ok(goal && arc.elapsed <= arc.duration)
      group.updateMatrixWorld(true)
      mesh.skeleton.update()
      const w = b.hand1.getWorldPosition(hand)
      b.elbow1.getWorldPosition(elbow)
      head.set(0, 0.057, 0.029).applyMatrix4(b.head.matrixWorld)
      const err = group.worldToLocal(p.copy(w)).distanceTo(goal)
      mark('wristMiss', err, false)
      if (j) {
        speed = (prev.distanceTo(elbow) * steps) / arc.duration
        mark('elbowVelocity', speed, false)
      }
      prev.copy(elbow)
      const bend =
        v
          .copy(elbow)
          .sub(w)
          .normalize()
          .angleTo(theta.set(0, 1, 0).transformDirection(b.hand1.matrixWorld)) * D
      mark('bend', bend, false)
      const dst = arc.at
      target.set(wallX - dst.z, dst.y, wallZ + dst.x)
      let dTip = 1,
        nearest = 10,
        boss = 0,
        wall = 10,
        plate = 10,
        caseGap = 10,
        low = 10
      for (let i of ids) {
        q.fromBufferAttribute(position, i)
        mesh.applyBoneTransform(i, q).applyMatrix4(mesh.matrixWorld)
        const surface = wallX - q.x
        if (surface < wall) wall = surface
        if (surface < 0.172) {
          const y = q.y
          // Enlarged bounding boxes for the rolled lip, covers and lower rail.
          const edge = Math.hypot(Math.max(0, surface - 0.085), Math.max(0, Math.abs(y - 1.749) - 0.011))
          if (edge < plate) plate = edge
          if (y >= 1.759 && y < 1.922) caseGap = Math.min(caseGap, surface - 0.061)
          if (y >= 1.181 && y <= 1.405) low = Math.min(low, surface - 0.085)
        }
        const d = q.distanceToSquared(head)
        if (d < nearest) {
          nearest = d
          boss = i
        }
        if (j === steps && parts[skinIndex.getX(i)].startsWith('digit1_1'))
          dTip = Math.min(dTip, q.distanceToSquared(target))
      }
      mark('head', Math.sqrt(nearest), true, parts[skinIndex.getX(boss)])
      mark('wall', wall)
      mark('rail', plate)
      mark('cases', caseGap)
      mark('lower', low)
      if (j === steps) mark('tip', Math.sqrt(dTip), false)
      poses++
    }
  }
console.log(poses, ids.length, poses * ids.length)
for (const k in keep) console.log(k, +keep[k].toFixed(6), limits[k])
assert.ok(ids.length > 1800)
assert.ok(poses >= (all ? 1200 : 280))
assert.ok(keep.wristMiss < 0.0001 && keep.tip < 0.002)
assert.ok(keep.bend < 28 && keep.elbowVelocity < 3)
assert.ok(keep.head > 0.145 && keep.wall > 0.067)
assert.ok(Math.min(keep.rail, keep.cases, keep.lower) > 0.003)
console.log('Pointing, dressed hand clearance and all seven targets OK')
