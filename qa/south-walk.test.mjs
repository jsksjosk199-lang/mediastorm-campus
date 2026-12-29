import test from 'node:test'
import assert from 'node:assert/strict'
import { castSource } from './trace/source.mjs'
import { spots } from '../game/data.js'
import { stops } from '../game/stops.js'
import { boardingZ, walks, perimeter } from '../game/approaches.js'
import { T } from '../game/kit.js'
import { crownPlan } from '../game/branch-plan.js'
import {
  lawnRims,
  timber,
  rails,
  seatDepth,
  topY,
  benchSeat,
  benchMark,
  recoverWalk,
} from '../game/south-walk.js'
import { craneView } from '../game/bench-camera.js'

const round = (x) => Math.round(x * 10000) / 10000
const mark = (x, z, y = 0) => ({ x, y, z })
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const { campus, T: engine } = await castSource('bake/walk-tests', true)
const world = campus(new engine.Scene())
const S = world.space

test('the turn, paving, guards and nearby stations agree in world units', () => {
  const slab = world.scene.getObjectByName('三号楼 · 橙色长凳')
  assert.ok(slab?.isMesh)
  const { position, normal } = slab.geometry.attributes
  const heights = Array.from({ length: position.count }, (_, i) => position.getY(i))
  assert.equal(round(Math.max(...heights)), topY)
  for (let i = 0; i < normal.count; i++) {
    const n = new T.Vector3().fromBufferAttribute(normal, i)
    assert.equal(round(n.length()), 1)
    if (i % 3 === 0 && heights.slice(i, i + 3).every((v) => round(v) === topY)) assert.equal(n.y, 1)
  }
  assert.equal(rails.length, timber.length - 1)
  for (const rail of rails) {
    const { x, z, c, s, span } = rail
    for (let t = 0; t <= span; t += 0.053) {
      const u = x + c * t,
        v = z + s * t
      assert.equal(S.obstacle(u, v, 0, 0.03)?.promenade, true)
      for (const side of [-1, 1]) {
        const end = mark(u + s * 0.79 * side, v - c * 0.79 * side)
        assert.ok(S.canStand(end.x, end.z, 0), JSON.stringify(end))
        S.move(end, -s * side * 1.58, c * side * 1.58)
        // A diagonal slide can already be beyond either free end. Check
        // the full capsule against every finite rail, including both caps.
        const along = (end.x - x) * c + (end.z - z) * s
        const normal = ((end.x - u) * s - (end.z - v) * c) * side
        const atEnd = (rail === rails[0] && along < 0) || (rail === rails.at(-1) && along > span)
        assert.ok(normal > 0.48 || (atEnd && normal > 0))
        for (const h of rails) {
          const dx = end.x - h.x,
            dz = end.z - h.z
          const m = Math.max(0, Math.min(h.span, dx * h.c + dz * h.s))
          assert.ok(Math.hypot(dx - m * h.c, dz - m * h.s) >= seatDepth / 2 + 0.295)
        }
      }
    }
  }
  assert.ok(S.canStand(benchMark.x, benchMark.z, 0, 0.34))
  for (const side of [-0.22, 0, 0.22]) {
    for (let offset = 0.34; offset <= 0.97; offset += 0.04) {
      const x = benchSeat.x + benchSeat.sx * offset + side
      const z = benchSeat.z + benchSeat.sz * offset
      assert.equal(world.footing.top(x, z, 0), 0)
    }
  }
  assert.equal(stops[8].garden, true)
  assert.deepEqual(
    spots.slice(-3).map((r) => r.action),
    ['carGate', 'boatGate', 'garden'],
  )
  assert.equal(spots[14].action, 'cat')
  assert.equal(spots[45].action, 'media')
  assert.equal(spots.at(-1).x, benchMark.x)
  assert.equal(spots.at(-1).z, benchMark.z)
})

test('No. 3, both crossings and the canal pavement reach the bench both ways', () => {
  const places = [
    mark(stops[8].view.x, stops[8].view.z),
    ...walks.map((w) => mark(w.centre, boardingZ)),
    mark(-37.65, 64.06),
    mark(-36.62, 53.756),
  ]
  for (const pos of places) {
    for (const [from, to] of [
      [pos, benchMark],
      [benchMark, pos],
    ]) {
      const path = S.route(from, to)
      assert.ok(path.length, JSON.stringify([from, to]))
      for (const speed of [1.72, 3.32, 4.177, 5.53]) {
        for (const dt of [1 / 60, 1 / 29, 0.077, 0.113]) {
          const actor = { ...from }
          for (const target of path) {
            let i = 0
            while (distance(actor, target) >= 0.053 && i++ < 3200) {
              const ratio = Math.min(1, (speed * dt) / distance(actor, target))
              S.move(actor, (target.x - actor.x) * ratio, (target.z - actor.z) * ratio)
            }
            assert.ok(i < 3200, JSON.stringify({ target, actor, speed, dt }))
          }
          assert.ok(distance(actor, to) < 0.054)
        }
      }
    }
  }
})

test('only obstructed checkpoints on the changed walk are displaced', () => {
  assert.equal(recoverWalk(undefined, S), undefined)
  for (const bad of [mark(1000, 0), mark(0, 0), mark(NaN, 2), mark(-28, 59, 4.5)])
    assert.equal(recoverWalk(bad, S), bad)
  let blocked = 0,
    free = 0
  for (let i = -440; i < -65; i++) {
    for (let j = 509; j < 631; j++) {
      const r = Object.freeze({
        x: i / 10,
        z: j / 10,
        y: 0,
        day: 2,
        yaw: 0.42,
        pitch: -0.58,
        role: 4,
        mode: 1,
      })
      const fixed = recoverWalk(r, S)
      if (S.obstacle(r.x, r.z, 0, 0.286)?.promenade) {
        blocked++
        assert.ok(distance(r, fixed) <= 1.21)
        assert.ok(S.canStand(fixed.x, fixed.z, 0, 0.36))
        assert.deepEqual({ ...fixed, x: r.x, z: r.z }, r)
        assert.equal(recoverWalk(fixed, S), fixed)
      } else {
        free++
        assert.equal(fixed, r)
      }
    }
  }
  assert.ok(blocked > 3000 && free > 36000)
})

test('the camera keeps the same bend in frame throughout the climb and return', () => {
  const ground = craneView(0, 16 / 9)
  const wide = craneView(1, 16 / 9)
  assert.deepEqual([wide.x, wide.y, wide.z].map(round), [-54.8062, 82.4066, 112])
  assert.equal(round(wide.fov), 48.152)
  assert.ok(ground.y > 1.2 && ground.y < 1.9)
  const sites = world.canopyPoints.map(([x, z, h, kind, w]) => ({
    x,
    z,
    h,
    type: [1, 2, 0, 1, 3][kind],
    w: Math.min(0.923, 0.852 * w),
    near: 37,
    y: 0.006,
  }))
  for (const [x, z, h, k, w = 1] of world.distantTrees) {
    assert.ok(
      x < perimeter.x0 || x > perimeter.x1 || z < perimeter.z0 || z > perimeter.z1,
      'Distant grove planted inside the walking set at ' + [x, z],
    )
    sites.push({ x, z, h, w: 0.844 * w, type: [2, 1, 0, 1, 3][k % 5], near: 19, y: -0.614 })
  }
  const { pieces } = crownPlan(sites.filter((p) => p.z > 44 && p.x < -8))
  assert.ok(pieces.length > 70)
  const camera = new T.PerspectiveCamera(50, 16 / 9, 0.036, 1820)
  for (const first of [false, true]) {
    let maxPitch = 0,
      previous = null,
      minClearance = Infinity
    for (let i = 0; i <= 384; i++) {
      const at = i / 384
      const eye = craneView(at, camera.aspect, first)
      assert.equal(eye.allowPlayer, !first)
      assert.ok(eye.lens >= 14 && eye.lens <= 135)
      if (previous) {
        maxPitch = Math.max(maxPitch, Math.abs(eye.pitch - previous.pitch))
        assert.ok(eye.y >= previous.y)
      }
      previous = eye
      if (eye.y < 15)
        for (const [x, y, z, w, h, d] of pieces)
          minClearance = Math.min(
            minClearance,
            Math.hypot((eye.x - x) / w, (eye.y - y) / h, (eye.z - z) / d),
          )
      camera.position.set(eye.x, eye.y, eye.z)
      camera.rotation.set(-eye.pitch, eye.yaw, 0, 'YXZ')
      camera.fov = eye.fov
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      const line = new T.Vector3(benchSeat.x, topY, benchSeat.z).project(camera)
      if (!first || at >= 0.5) {
        assert.ok(Math.abs(line.x) < 0.17)
        assert.ok(Math.abs(line.y + 0.41075) < 0.0001)
      }
      for (const aspect of [344 / 882, 390 / 844, 568 / 320, 21 / 9]) {
        const phone = craneView(at, aspect, first)
        const gate = Math.tan((phone.fov * Math.PI) / 360) * Math.min(1, (aspect * 9) / 16)
        assert.ok(Math.abs(gate - 10.125 / eye.lens) < 1e-7)
        assert.equal(phone.y, eye.y)
        assert.equal(phone.yaw, eye.yaw)
        const portrait = craneView(at, aspect, first, 1.17, true)
        const high = Math.tan((portrait.fov * Math.PI) / 360) * Math.min(1, (aspect * 16) / 9)
        assert.ok(Math.abs(high - 18 / eye.lens) < 1e-7)
        for (const field of ['x', 'y', 'z', 'yaw', 'pitch', 'lens'])
          assert.equal(portrait[field], phone[field])
      }
    }
    assert.ok(maxPitch < 0.009)
    assert.ok(minClearance > 1.16, String(minClearance))
  }
})

test('street trunks stay inside the grass and the number 3 stays visible from the bench', () => {
  // Use the same nine sections per arc as the turf geometry. Test both the
  // centre and the rim of each trunk, not just its distance to the walk.
  const patches = lawnRims.map((points) => {
    const path = new T.Shape()
    path.moveTo(...points[0])
    for (const p of points.slice(1)) {
      if (p.length === 2) path.lineTo(...p)
      else path.bezierCurveTo(...p)
    }
    path.closePath()
    return path.getPoints(9)
  })
  function inside(x, z, ring) {
    let yes = false
    for (let i = 1; i < ring.length; i++) {
      const a = ring[i - 1],
        b = ring[i]
      if (a.y > z !== b.y > z && x < a.x + ((z - a.y) * (b.x - a.x)) / (b.y - a.y)) yes = !yes
    }
    return yes
  }
  const street = world.canopyPoints.filter(([x, z]) => x > -46 && x < -5 && z > 47 && z < 63)
  assert.ok(street.length >= 17)
  for (const [x, z, h] of street) {
    const size = h * 0.026 + 0.082
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      assert.ok(
        patches.some((r) => inside(x + size * Math.cos(a), z + size * Math.sin(a), r)),
        String([x, z]),
      )
    }
  }
  const crowns = crownPlan(
    street.map(([x, z, h, kind, w]) => ({
      x,
      z,
      h,
      type: [1, 2, 0, 1, 3][kind],
      w: w * 0.852,
      y: 0.006,
      near: 37,
    })),
  )
  // Four extremes and a point in the middle of the numeral on the gate.
  for (const height of [1.06, 1.31]) {
    for (const offset of [-0.095, 0.095]) {
      const x = benchSeat.x + offset,
        z = benchSeat.z - 0.068
      for (const [u, v] of [
        [0, 0],
        [-0.42, -0.7],
        [0.37, -0.7],
        [0.37, 0.7],
        [-0.42, 0.7],
      ]) {
        const to = new T.Vector3(-4.975 + u, 6.781 + v, 46.39)
        const from = new T.Vector3(x, height, z)
        for (const [cx, cy, cz, a, b, c] of crowns.pieces) {
          const center = new T.Vector3(cx, cy, cz)
          const axes = new T.Vector3(a, b, c)
          const segment = new T.Line3(
            from.clone().sub(center).divide(axes),
            to.clone().sub(center).divide(axes),
          )
          const clearance = segment.closestPointToPoint(new T.Vector3(), true, new T.Vector3()).length()
          assert.ok(clearance > 1.11, 'Crown covers the doorway numeral: ' + [cx, cy, cz])
        }
      }
    }
  }
})
