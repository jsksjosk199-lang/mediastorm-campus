// Exercise all six rigs against the actual mitred top, not a bounding box.
import assert from 'node:assert/strict'
import { castSource } from './trace/source.mjs'
import { topSurface } from './trace/surface.mjs'
import { craneView } from '../game/bench-camera.js'
import { benchSeat, topY, seatDepth } from '../game/south-walk.js'
const { V, Batch, T, roles, createActor, benchPose, onBench, seatedEye, timberSeat } = await castSource(
  'bake/bench-fit',
  false,
  true,
)
const layer = new Batch(new T.Scene(), 'bench')
timberSeat(layer, { add() {} })
const seat = layer.finish().getObjectByName('三号楼 · 橙色长凳')
const geo = seat.geometry.clone()
const ids = Array.from({ length: geo.attributes.position.count }, (_, i) => i)
geo.setIndex(ids)
const height = topSurface({ geometry: geo }, ids, (i) =>
  V().fromBufferAttribute(geo.attributes.position, i),
)
const center = V(benchSeat.x, 0, benchSeat.z)
const front = V(benchSeat.sx, 0, benchSeat.sz)
assert.equal(height(center), -Infinity)
assert.ok(Math.abs(height(center.clone().addScaledVector(front, 0.125)) - topY) < 1e-5)
const mm = (v) => +(v * 1000).toFixed(3)
const limits = (a) => [mm(Math.min(...a)), mm(Math.max(...a))]
const checks = []
for (const r of roles) {
  const a = createActor(r),
    m = a.mesh
  const { position, skinIndex, textile } = m.geometry.attributes
  const shoes = [],
    legs = [],
    back = [],
    tips = [[], []],
    seatPatch = []
  for (const k of new Set(m.geometry.index.array)) {
    const name = m.skeleton.bones[skinIndex.getX(k)].name
    if (name.startsWith('ankle') && position.getY(k) < 0.06) shoes.push(k)
    if (name.startsWith('hip') || name.startsWith('knee')) legs[k] = k
    if ((name.startsWith('hip') || name.startsWith('knee') || name === 'root') && position.getY(k) < 0.997)
      seatPatch.push(k)
    if ((name === 'root' || name.includes('spine')) && position.getY(k) >= 0.997) back.push(k)
    if (textile.getW(k) > 0.999) tips[Number(position.getX(k) > 0)].push(k)
  }
  assert.ok(shoes.length > 400 && seatPatch.length > 300 && tips.every((group) => group.length > 600))
  const local = (k) => m.applyBoneTransform(k, V().fromBufferAttribute(position, k))
  const vertex = (k) => local(k).applyMatrix4(m.matrixWorld)
  const soles = [],
    skid = [],
    gap = [],
    end = [],
    motion = [],
    shoulder = [],
    hands = [],
    swing = [],
    distance = []
  let poses = 0
  for (const up of [false, true]) {
    let start
    for (let i = 0; i <= 60; i++) {
      const u = up ? 1 - i / 60 : i / 60
      const pose = benchPose(u, a.look.tall, up, r.style)
      onBench(a, pose, 2.43 + u, 0)
      a.group.updateMatrixWorld(true)
      const feet = [a.b['ankle-1'], a.b.ankle1].map((j) => j.getWorldPosition(V()))
      if (!start) start = feet
      for (let j = 0; j < 2; j++) skid.push(feet[j].distanceTo(start[j]))
      let low = Infinity,
        near = Infinity
      for (const k of shoes) {
        const v = vertex(k)
        low = Math.min(low, v.y)
        near = Math.min(near, v.sub(center).dot(front) - seatDepth / 2)
      }
      soles.push(low)
      distance.push(near)
      if (u > 0.3) {
        let lower = Infinity
        for (const k of seatPatch) {
          const v = vertex(k)
          lower = Math.min(lower, v.y - height(v))
        }
        if (Number.isFinite(lower)) motion.push(lower)
        if (u > 0.76) gap.push(lower)
        if (u === 1) end.push(lower)
      }
      if (i % 3 === 0 || u === 1) {
        const lap = topSurface(m, legs, local, 0.115)
        for (const group of tips) {
          let closest = Infinity
          for (const key of group) {
            const q = local(key)
            closest = Math.min(closest, (q.y - lap(q)) * a.look.tall)
          }
          if (Number.isFinite(closest)) swing.push(closest)
          if (u === 1) hands.push(closest)
        }
        for (const k of back) {
          const point = vertex(k),
            high = height(point)
          if (Number.isFinite(high)) shoulder.push(point.y - high)
        }
      }
      if (u === 1) {
        const eye = seatedEye(a)
        assert.ok(eye.y > 1.13 && eye.y < 1.32)
        assert.ok(Math.abs(eye.yaw + 0.736) < 0.04 && Math.abs(eye.pitch + 0.204) < 0.02)
        const angular = a.b.head.quaternion.angleTo(new T.Quaternion())
        assert.ok(angular < 1.2, 'excessive neck turn: ' + angular)
        for (const upright of [false, true]) {
          const frame = craneView(0, 390 / 844, true, eye.y, upright, eye)
          for (const k of ['x', 'y', 'z', 'yaw', 'pitch']) assert.ok(Math.abs(eye[k] - frame[k]) < 0.000001)
        }
      }
      poses++
    }
  }
  console.log(
    JSON.stringify({
      role: r.style,
      poses,
      soles: limits(soles),
      skid: mm(Math.max(...skid)),
      footEdge: mm(Math.min(...distance)),
      seat: limits(end),
      loading: limits(gap),
      min: mm(Math.min(...motion)),
      hands: limits(hands),
      swing: mm(Math.min(...swing)),
      back: shoulder.length ? mm(Math.min(...shoulder)) : null,
    }),
  )
  checks.push({ soles, skid, distance, poses, gap, end, hands, motion, swing, shoulder })
  a.dispose()
}
assert.equal(checks.length, 6)
for (const row of checks) {
  assert.equal(row.poses, 122)
  assert.ok(row.soles.every((d) => Math.abs(d) < 0.0002) && Math.max(...row.skid) < 0.0001)
  assert.ok(Math.min(...row.distance) > 0.07)
  assert.ok(row.hands.length === 4 && row.hands.every((d) => d >= 0 && d < 0.003))
  assert.ok(Math.min(...row.swing) > -0.001)
  assert.ok(row.shoulder.every((d) => d > 0))
  assert.ok(row.end.every((d) => d >= -0.001 && d < 0.002))
  assert.ok(Math.min(...row.motion) > -0.001 && Math.max(...row.gap) < 0.003)
}
console.log('Bench seating: all six costumes against the final surface, 732 poses')
