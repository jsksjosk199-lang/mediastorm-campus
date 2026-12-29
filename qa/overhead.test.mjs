import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Space } from '../game/space.js'
import { Batch, T } from '../game/kit.js'
import { arcadeColumn } from '../game/court.js'
import { canopyPlan, canopyGrid, approachColumns } from '../game/arcade-plan.js'
import { moveSurvey, parkedCamera, surveyHeight } from '../game/survey.js'
import { walks, signPosition, boardingZ, beyond, blockedHint } from '../game/approaches.js'
import { spots } from '../game/data.js'

test('elevated view on the way into No. 3 cannot get above the arcade', () => {
  const space = new Space()
  const [x, z, w, d, , h] = canopyPlan.walk
  const ceiling = space.canopy(x, z, w, d, h)
  assert.equal(space.slabs.length, 0)
  const player = { x: -1.3, y: 0, z: 40.31 }
  const target = { ...player, y: 1.184 }
  for (const y of [4.8, 5.462, 7.2]) {
    const want = { x: 2.21, z: 40.31, y }
    const f = space.trace(target, want, false, 0.141, 0.159)
    assert.ok(f > 0.42 && f < 1)
    assert.ok(target.y + (y - target.y) * f < ceiling.y0)
  }
  assert.equal(space.trace(target, { ...target, y: 2.6 }, false, 0.141), 1)
  assert.equal(
    space.trace(target, { ...target, y: 5.9 }, true, 0.141),
    1,
    'roof does not change NPC interaction queries',
  )
  assert.equal(space.trace({ x: 6, y: 1.4, z: 35 }, { x: 6, y: 7, z: 36 }), 1)
  assert.equal(space.trace({ x: 5, y: 1.4, z: 40 }, { x: 0, y: 6, z: 40 }) < 1, true, 'side entry')
  assert.equal(space.trace({ x: 5, y: 1.4, z: 40 }, { x: 1, y: 2, z: 40 }), 1)
  assert.equal(space.clear(player.x, player.z, 0, 0.295, 6.7), true)
  assert.equal(space.height(player.x, player.z, 4.5), -50)
  assert.equal(space.inBounds(player.x, player.z, 4.5), false)
  space.move(player, 0.183, 0.22)
  assert.ok(Math.abs(player.x + 1.117) < 1e-7 && Math.abs(player.z - 40.53) < 1e-7)
})

test('camera retreat is frame-rate independent and never overshoots the closest obstacle', () => {
  const s = new Space()
  assert.equal(s.follow(0.45, 0.97, 1 / 60), 0.45)
  assert.equal(s.follow(0.98, 0.31, null), 0.98)
  assert.equal(s.follow(0.98, null, 1 / 60), 0.98)
  assert.equal(s.follow(0.98, 0.5, 0), 0.5)
  const endpoints = []
  for (const hz of [24, 30, 60, 120]) {
    let f = 0.45
    for (let i = 0; i < hz / 2; i++) {
      const z = s.follow(0.975, f, 1 / hz)
      assert.ok(z > f && z < 0.975)
      f = z
    }
    assert.ok(f > 0.97)
    endpoints.push(f)
  }
  assert.ok(Math.max(...endpoints) - Math.min(...endpoints) < 1e-8)
})

test('the nearest existing obstacle still wins on both sides of the canopy', () => {
  const s = new Space()
  s.canopy(0, 30, 7.8, 25.8, 4.308)
  const a = { x: 0, y: 1.2, z: 30 },
    b = { x: 4, y: 6, z: 30 }
  const roof = s.trace(a, b, false, 0.141)
  s.wall(1, 30, 0.42, 0.42, 4, 0)
  const hit = s.trace(a, b, false, 0.141)
  assert.ok(hit > 0 && hit < roof)
  assert.ok(Math.abs(hit - s.trace(a, b, true, 0.141)) < 1e-7)
})

test('all six canopy schedules use the actual roof and do not obstruct a low camera', () => {
  const all = new Space()
  const tickets = []
  const seen = new Set()
  for (const [name, [x, z, w, d, , h]] of Object.entries(canopyPlan)) {
    const roof = all.canopy(x, z, w, d, h)
    const [nx, nz] = canopyGrid(w, d)
    tickets.push([name, nx, nz])
    for (const a of [-0.47, 0, 0.47]) {
      for (const b of [-0.47, 0, 0.47]) {
        const p = { x: x + w * a, z: z + d * b, y: 1.2 }
        assert.equal(all.trace(p, { ...p, y: 3.6 }, false, 0.1), 1)
        assert.ok(all.trace(p, { ...p, y: 7 }, false, 0.1) < (roof.y0 - p.y) / 5.8)
        assert.equal(all.trace(p, { ...p, y: 7 }, true, 0.1), 1)
      }
    }
  }
  assert.deepEqual(tickets, [
    ['walk', 7, 21],
    ['turn', 12, 4],
    ['street', 34, 5],
    ['gate', 9, 7],
    ['court', 16, 8],
    ['end', 16, 3],
  ])
  assert.equal(all.slabs.length, 0)
  approachColumns((x, z, w, d, h) => {
    const marker = [x, z].join('/')
    assert.equal(seen.has(marker), false)
    seen.add(marker)
    all.wall(x, z, w, d, h)
  })
  assert.equal(seen.size, 30)
  for (let z = 18; z <= 47.8; z += 0.25) assert.equal(all.clear(0.2, z, 0, 0.295, 1.8), true)
})

test('a manual aerial turns back at full speed, can follow the perimeter and slows without a frame jump', () => {
  for (const hz of [24, 30, 60, 144]) {
    const a = { x: -60, z: 56, y: 48 }
    for (let i = 0; i < hz; i++) moveSurvey(a, -8 / hz, 0, 4 / hz)
    const expected = -67 + 7 * Math.exp(-1) - 1
    assert.ok(Math.abs(a.x - expected) < 1e-9)
    assert.ok(Math.abs(a.z - 60) < 1e-9)
    assert.ok(moveSurvey(a, -29, 0, 0))
    assert.equal(a.x, -67)
    assert.equal(moveSurvey(a, 0, 0, 9), false)
    assert.equal(a.z > 68.999, true)
    assert.equal(moveSurvey(a, 4, 0, 0), false)
    assert.equal(a.x, -63)
  }
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const a = { x: 0, y: 44, z: 0 }
      assert.ok(moveSurvey(a, sx * 250, 176, sz * 250))
      assert.deepEqual(a, { x: sx === -1 ? -67 : 68, y: 83, z: sz === -1 ? -67 : 112 })
    }
})

test('manual and wheel descent respect the same roof clearance and parked views keep no running tween', () => {
  const a = {
    x: -1,
    z: 109,
    y: 19,
    yaw: 0.8,
    pitch: -0.01,
    orbit: { angle: 2 },
    edgeUntil: 100,
    start: {},
    from: {},
  }
  assert.equal(moveSurvey(a, 0, -20, 0), false)
  assert.equal(a.y, surveyHeight(109, 0))
  assert.ok(a.y > 26)
  const saved = parkedCamera(a)
  assert.deepEqual(Object.keys(saved), ['x', 'y', 'z', 'yaw', 'pitch'])
  a.x = 22
  assert.equal(saved.x, -1)
  assert.ok(surveyHeight(20, 10) === 15.56 && surveyHeight(113, 200) === 83)
})

test('outer stops share the painted crossing, remain clear of signs and append without renumbering', () => {
  const space = new Space()
  assert.equal(spots[14].action, 'cat')
  assert.deepEqual(
    spots.slice(20, 22).map((s) => s.action),
    ['slide', 'slide'],
  )
  for (const w of walks) {
    const stop = spots.find((s) => s.action === w.action)
    assert.equal(stop.x, w.centre)
    assert.equal(stop.z, boardingZ)
    const sign = signPosition(w)
    assert.ok(Math.abs(sign - w.centre) - 0.624 > w.mouth)
    space.add(sign, boardingZ - 0.301, 1.248, 0.107, 0.677, 1.353)
    assert.ok(space.canStand(stop.x, stop.z, 0))
    assert.equal(blockedHint({ x: stop.x, y: 0, z: 65.48 }, beyond), '')
    assert.equal(space.clear(w.centre, 65.8, 0), false)
  }
  assert.equal(space.obstacle(0, 66), beyond)
  assert.match(blockedHint({ x: 22, y: 0, z: 65.41 }, beyond), /南门/)
})

test('the contact query distinguishes glass, the pool and solid walls; camera caps never block feet', () => {
  const s = new Space()
  const glass = s.wall(-9.157, -8.855, 0.384, 34.27, 8.249, 0, { glass: true })
  const pond = s.add(0, -7.76, 9.466, 28.622, 0.324, -0.125, false, { noTrace: true, pond: true })
  const wall = s.wall(9, 3, 1, 4)
  s.canopy(12, 34, 8, 12, 4.3)
  assert.equal(s.obstacle(-8.7, -2), glass)
  assert.equal(s.obstacle(-8.4, -2), null)
  assert.equal(s.obstacle(0, 0), pond)
  assert.equal(s.obstacle(9, 3), wall)
  assert.equal(s.obstacle(12, 35, 0, 0.3, 6), null)
  assert.match(blockedHint({ y: 0 }, glass), /玻璃/)
  assert.match(blockedHint({ y: 0 }, pond), /池边/)
  assert.equal(blockedHint({ y: 4.5 }, glass), '')
  assert.equal(blockedHint({ y: 0 }, wall), '')
})

test('all approach posts share one painted shaft mesh, matching the foot centres and physical height', () => {
  const scene = new T.Scene(),
    batch = new Batch(scene, 'arcade-test'),
    space = new Space()
  const fixed = []
  approachColumns((x, z, w, d, h) => {
    fixed.push([x, z, w, d, h])
    arcadeColumn(batch, space, x, z, w, d, h)
  })
  const group = batch.finish()
  const shaft = group.children.find((o) => o.isInstancedMesh && o.count === fixed.length)
  assert.ok(shaft)
  const geo = shaft.geometry
  geo.computeBoundingBox()
  const size = geo.boundingBox.getSize(new T.Vector3())
  assert.ok(size.distanceTo(new T.Vector3(1, 1, 1)) < 1e-6)
  assert.equal((geo.index?.count ?? geo.attributes.position.count) / 3, 44)
  assert.equal(shaft.material.roughness, 0.48)
  assert.equal(shaft.material.metalness, 0.025)
  for (const [i, [x, z, w, d, h]] of fixed.entries()) {
    const m = new T.Matrix4()
    shaft.getMatrixAt(i, m)
    const box = geo.boundingBox.clone().applyMatrix4(m)
    assert.ok(box.max.distanceTo(new T.Vector3(x + w / 2, h, z + d / 2)) < 1e-5)
    assert.ok(box.min.distanceTo(new T.Vector3(x - w / 2, 0.171, z - d / 2)) < 1e-5)
    assert.ok(space.obstacle(x, z)?.wall)
  }
})
