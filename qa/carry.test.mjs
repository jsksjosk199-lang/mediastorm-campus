// CPU verification of the actual skinned hand, including frames in between
// the contact keys. Distances are millimetres in the prop's local coordinates.
import test from 'node:test'
import assert from 'node:assert/strict'
import { castSource } from './trace/source.mjs'
import { walkEnd, cameraRole, shelfApproach, tapTime, trayPose } from '../game/turnover.js'
const { MediaBench, V, T, createActor, roles } = await castSource('bake/check-handoff')
const scene = new T.Scene()
const actor = createActor(roles[cameraRole])
const player = []
player[cameraRole] = actor
const item = new T.Group()
const bench = new MediaBench({ world: { scene, cardLibrary: { item } }, population: { player } })
bench.bind(null, 'A2')
function distances(hand, key) {
  const { mesh } = hand
  const a = mesh.geometry.attributes
  const target = key === 'box' || key === 'pass' ? bench.box : key === 'scan' ? bench.phone : bench.card
  const map = target.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
  const lid = bench.lid.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
  const p = V(),
    v = V()
  const d = [1000, 1000, 1000, 1000, 1000, 1000]
  mesh.skeleton.update()
  for (let i = 0; i < a.position.count; i++) {
    mesh.getVertexPosition(i, v)
    p.copy(v).applyMatrix4(map).multiplyScalar(1000)
    const { x, y, z } = p
    let dist
    if (key === 'box' || key === 'pass') {
      dist = Math.max(Math.abs(x) - 36, Math.abs(y) - 43, Math.abs(z + 0.79) - 4.215)
      v.applyMatrix4(lid).multiplyScalar(1000)
      dist = Math.min(
        dist,
        Math.max(Math.abs(v.x + 36) - 36, Math.abs(v.y - 13) - 30, Math.abs(v.z + 0.82) - 0.91),
      )
    } else if (key === 'scan') {
      dist = Math.max(Math.abs(x) - 44, Math.abs(y) - 84.5, Math.abs(z + 3.47) - 4.66)
    } else {
      dist = Math.max(Math.abs(x) - 20.5, Math.abs(y) - 27, Math.abs(z) - 2.606)
    }
    let id = 0
    for (let s = 1; s < 4; s++)
      if (a.skinWeight.getComponent(i, s) > a.skinWeight.getComponent(i, id)) id = s
    id = Math.floor((a.skinIndex.getComponent(i, id) + 1) / 3)
    if (dist < d[id]) {
      d[id] = dist
    }
  }
  return d
}

test('both grips stay outside the fitted solids and hold the objects through a rewind', () => {
  for (const side of ['left', 'right']) {
    const { textile, position } = bench[side].mesh.geometry.attributes
    assert.equal(textile.count, position.count)
    for (let i = 0; i < textile.count; i++)
      assert.equal(textile.getW(i), 1, 'hand and bare wrist must share the skin shader')
  }
  for (const key of ['seal', 'box', 'scan', 'pass']) {
    let nearest = Infinity,
      touched = false
    for (let i = 0; i <= 180; i++) {
      // Interleave frames from each end, to catch state carried between poses.
      const u = i % 2 ? (180 - (i - 1) / 2) / 180 : i / 360
      const t = key === 'scan' ? walkEnd + (1 - walkEnd) * u : u
      bench.sync(key, t)
      scene.updateMatrixWorld(true)
      if (key === 'box' || key === 'pass') {
        assert.equal(bench.card.parent, bench.box)
        assert.ok(bench.card.position.distanceTo(V(0, 0.011, 0)) < 1e-8)
      }
      if (key !== 'pass') assert.ok(bench.left.mount.visible)
      for (const h of ['left', 'right']) {
        if (!bench[h].mount.visible) continue
        const d = distances(bench[h], key)
        const min = Math.min(...d)
        nearest = Math.min(nearest, min)
        if (h === 'left') assert.ok(Math.max(d[1], d[2]) < 0.38, [key, h, t, d])
        if (h === 'right' && key === 'box') {
          assert.ok(d[2] < 0.32 && d[3] < 0.32)
          if (t < 0.72) assert.ok(d[1] < 0.34)
        }
        if (key === 'pass' && t < 0.17) assert.ok(Math.max(d[1], d[2]) < 0.43)
        if (key === 'scan' && h === 'right') {
          assert.ok(d[2] < 0.35 && d[3] < 0.35)
          if (Math.abs(u - 0.483) < 0.008 && d[1] < 0.19) touched = true
        }
      }
    }
    assert.ok(nearest >= 0, [key, nearest])
    if (key === 'scan') assert.ok(touched)
  }
})

test('the handoff uses the same wrist and finger poses as the walk-in', () => {
  let worst = 0
  for (let j = 0; j < 157; j++) {
    const t = (walkEnd * j) / 157
    bench.sync('scan', t)
    bench.walk(actor, t)
    scene.updateMatrixWorld(true)
    actor.group.updateMatrixWorld(true)
    for (const s of [1, -1]) {
      const target = bench[s === 1 ? 'left' : 'right'].mesh
      const hand = actor.b['hand' + s]
      const dist = hand.getWorldPosition(V()).distanceTo(target.getWorldPosition(V()))
      worst = Math.max(worst, dist)
      assert.ok(
        hand.getWorldQuaternion(new T.Quaternion()).angleTo(target.getWorldQuaternion(new T.Quaternion())) <
          0.000003,
      )
      assert.ok(hand.quaternion.angleTo(new T.Quaternion()) < 0.71)
      for (let k = 0; k < 15; k++) {
        const b = actor.b['digit' + s + '_' + Math.floor(k / 3) + '_' + (k % 3)]
        assert.ok(b.quaternion.angleTo(target.skeleton.bones[k + 2].quaternion) < 1e-6)
      }
    }
  }
  assert.ok(worst < 0.000001, worst)
})

test('the tray waits for the tap and the two views share the same stopping point', () => {
  let last = -1
  for (let i = 0; i <= 410; i++) {
    const t = i / 410
    const { distance, speed } = shelfApproach(t)
    assert.ok(distance >= last && speed >= 0)
    if (t < walkEnd) assert.ok(speed > 0)
    else assert.ok(speed < 1e-8)
    if (tapTime(t) <= 0.49) assert.equal(trayPose('scan', t)[0], 0)
    last = distance
  }
  assert.equal(shelfApproach(1).distance, shelfApproach(walkEnd).distance)
  assert.deepEqual(trayPose('pass', 0), [1, 1])
  assert.deepEqual(trayPose('pass', 1), [0, 0])
})
