import { castSource } from './trace/source.mjs'
import { newRally, swing, advanceRally } from '../game/rally.js'
import test from 'node:test'
import assert from 'node:assert/strict'

// Measure skinned vertices at contact in the blade's own coordinate frame.
// An animated wrist bone in the right place does not imply curled fingers.
const hands = new WeakMap()
function handSamples(mesh) {
  if (hands.has(mesh.geometry)) return hands.get(mesh.geometry)
  const { skinIndex: index, skinWeight: weights } = mesh.geometry.attributes
  const samples = []
  const visible = new Set(mesh.geometry.index.array.subarray(0, mesh.geometry.drawRange.count))
  for (const i of visible) {
    let k = 0
    for (let j = 1; j < 4; j++) if (weights.getComponent(i, j) > weights.getComponent(i, k)) k = j
    const bone = mesh.skeleton.bones[index.getComponent(i, k)].name
    const m = /^digit-1_([0-4])_[0-2]/.exec(bone)
    if (!m && bone !== 'hand-1') continue
    const region = m ? Number(m[1]) : 5
    samples.push([i, region])
  }
  hands.set(mesh.geometry, samples)
  return samples
}

function distances(actor, pad, p, table) {
  const { mesh } = actor
  const pos = mesh.geometry.attributes.position
  const contact = [99, 99, 99, 99, 99, 99]
  const transform = pad.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
  for (const [i, region] of handSamples(mesh)) {
    mesh.applyBoneTransform(i, p.fromBufferAttribute(pos, i))
    if (table) {
      const w = p.clone().applyMatrix4(mesh.matrixWorld)
      if (Math.abs(w.z - table.z) < 1.37 && Math.abs(w.x - table.x) < 0.763 && w.y < table.y - 0.014 - 1e-6)
        assert.fail('hand through table')
    }
    p.applyMatrix4(transform).multiplyScalar(1000)
    const { x, y, z } = p
    const handle = Math.max((Math.hypot(x / 16.5, y / 13.8) - 1) * 14.9, Math.abs(z + 131.5) - 69.5)
    const stripe = Math.max(Math.abs(x) - 4.75, Math.abs(y) - 14.78, Math.abs(z + 131.5) - 65)
    const blade = Math.max((Math.hypot(x / 78.5, z / 84.5) - 1) * 80, Math.abs(y) - 6.85)
    const plug = Math.max((Math.hypot(x / 16.65, y / 13.95) - 1) * 14.9, Math.abs(z + 199) - 2)
    contact[region] = Math.min(contact[region], blade, stripe, handle, plug)
  }
  return contact
}

test('all six roles and the opponent plant their feet and keep the bat in the hand through the cut', async () => {
  const { createActor, roles, people, T, V, rallyPose, playAtTable, restPaddles } =
    await castSource('bake/paddle-stance')
  const table = {
    x: -16.382,
    y: 5.278,
    z: 35.025,
    pads: [new T.Group(), new T.Group()],
    ball: new T.Group(),
    shade: new T.Mesh(),
  }
  const opponent = createActor(people.find((o) => o.id === 'zhi'))
  const s = newRally()
  swing(s)
  for (let count of [78, 67, 56]) {
    advanceRally(s, count / 60 - s.time)
    assert.equal(swing(s), 'armed')
    advanceRally(s, 0.78)
  }
  const events = [0, ...s.legs.map((l) => l.end)]
  const clock = events.concat(Array.from({ length: 349 }, (_, k) => (k + 0.219) / 60)).sort((a, b) => a - b)
  const max = [0, 0, 0, 0]
  const tight = [Infinity, -Infinity]
  for (const role of roles) {
    const player = createActor(role)
    const actors = [opponent, player]
    const uniform = actors.map((a) => a.mesh.geometry)
    const staff = [{ id: 'zhi', actor: opponent, x: -20.7, y: 4.5, z: 38.2, angle: 0.49 }]
    const g = {
      staff,
      state: { role: 0 },
      population: { player: [player] },
      world: { ping: table },
      camera: { aspect: 1.6 },
    }
    const session = playAtTable(g)
    for (const [i, a] of actors.entries()) {
      assert.notEqual(a.mesh.geometry, uniform[i])
      assert.ok(a.mesh.userData.court)
    }
    const start = []
    for (const now of clock) {
      s.clock = now
      const arm = rallyPose(table, actors, s)
      const which = events.indexOf(now)
      for (let i = 0; i < 2; i++) {
        const a = actors[i],
          b = a.b,
          pad = table.pads[i]
        max[0] = Math.max(max[0], arm[i])
        a.group.updateMatrixWorld(true)
        pad.updateMatrixWorld(true)
        const feet = [b.ankle1, b['ankle-1']].map((f) => f.getWorldPosition(V()))
        const wrist = pad.worldToLocal(b['hand-1'].getWorldPosition(V()))
        if (!start[i]) start[i] = { feet, wrist }
        max[1] = Math.max(max[1], ...feet.map((v, k) => v.distanceTo(start[i].feet[k])))
        max[2] = Math.max(max[2], wrist.distanceTo(start[i].wrist))
        if (which < 0 || which % 2 !== i) continue
        const local = pad.worldToLocal(table.ball.position.clone())
        const goal = 0.00685 + 0.021 / a.look.tall
        max[3] = Math.max(max[3], local.distanceTo(V(0, -goal, 0)))
        if (i || role === roles[0]) {
          const c = distances(a, pad, V())
          tight[0] = Math.min(tight[0], ...c)
          tight[1] = Math.max(tight[1], ...c)
          if (c.some((g) => !(g >= -0.06 && g < 2)))
            console.log(
              'grip',
              role.name,
              i,
              which,
              c.map((g) => g.toFixed(3)),
            )
        }
      }
    }
    assert.ok(player.group.position.z < table.z - 1.65)
    assert.ok(opponent.group.position.z > table.z + 1.65)
    session.leave()
    assert.equal(g.tableMatch, null)
    assert.equal(g.rallyReverse, false)
    for (const [i, a] of actors.entries()) {
      assert.equal(a.mesh.geometry, uniform[i])
      assert.equal(a.mesh.userData.court, undefined)
    }
    restPaddles(table)
    assert.ok(Math.abs(table.ball.position.z - (table.z - 0.943)) < 1e-6)
    assert.ok(Math.abs(table.ball.position.x - (table.x - 0.091)) < 1e-6)
    assert.equal(table.shade.visible, false)
    // Start the preview once per role and inspect the complete skinned
    // hand approaching from the end of the grip. At contact, all five
    // fingers and the palm must keep touching as the paddle rises.
    Object.assign(g, { t: 0, p: { settings: { reduce: false } } })
    const walk = playAtTable(g, true)
    for (const [i, actor] of actors.entries()) {
      if (!i && role !== roles[0]) continue
      const pad = table.pads[i],
        tip = V()
      let held = null
      for (let frame = -23; frame <= 29; frame++) {
        g.t = (i ? 7.193 : 4.772) + frame / 36
        walk.draw()
        actor.group.updateMatrixWorld(true)
        pad.updateMatrixWorld(true)
        const c = distances(actor, pad, tip, table)
        assert.ok(Math.min(...c) >= -0.06, role.name + ' pickup clearance ' + frame)
        if (frame < 0) continue
        const wrist = pad.worldToLocal(actor.b['hand-1'].getWorldPosition(V()))
        held ??= wrist.clone()
        assert.ok(held.distanceTo(wrist) < 1e-5)
        assert.ok(Math.max(...c) < 2, role.name + ' let go ' + frame)
      }
    }
    walk.leave()
    assert.equal(g.tableMatch, null)
    for (const [i, a] of actors.entries()) assert.equal(a.mesh.geometry, uniform[i])
    player.dispose()
  }
  opponent.dispose()
  console.log('reach, foot slip, wrist drift, impact gap in metres', max)
  console.log('finger and palm clearances in millimetres', tight)
  assert.ok(max[0] < 0.551)
  assert.ok(max.slice(1).every((n) => n < 0.00001))
  assert.ok(tight[0] >= -0.06 && tight[1] < 2)
})
