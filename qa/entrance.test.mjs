import test from 'node:test'
import assert from 'node:assert/strict'
import { castSource } from './trace/source.mjs'
import {
  centre,
  front,
  lastFrame,
  finish,
  plateHash,
  readPlate,
  takeAddress,
  lineCast,
  hoist,
  opening,
  stepOut,
  lowStep,
  stroke,
  entranceFrame,
} from '../game/entrance.js'
import { curtainZ, fittingRails, ny, drop, hemOffset } from '../game/pleats.js'

test('every colour, role, angle and frame has exactly one short link', () => {
  const set = new Set()
  for (let role = 0; role < 6; role++) {
    const all = lineCast(role)
    assert.equal(all[2], role)
    assert.equal(new Set(all).size, 4)
    assert.ok(all.every((i) => i >= 0 && i < 6))
    for (let shade = 0; shade < 8; shade++)
      for (const side of [false, true])
        for (let frame = 0; frame <= lastFrame; frame++) {
          const pick = { role, shade, side, frame },
            tag = plateHash(pick)
          assert.deepEqual(readPlate(tag), pick)
          set.add(tag)
        }
  }
  assert.equal(set.size, 28608)
  assert.equal(entranceFrame(10), lastFrame)
  assert.equal(entranceFrame(-0.001), 0)
})
test('malformed takes and unrelated address data cannot be imported or copied', () => {
  for (const a of [
    undefined,
    null,
    0,
    1,
    {},
    '',
    '#four-00A122',
    '#four-18A000',
    '#four-11A298',
    '#four-11C117',
    '#four-22A-01',
    '#four-34A1',
    '#four-21A112 ',
    '#four-21A111?a=1',
  ])
    assert.equal(readPlate(a), null)
  const text = '#four-21B102',
    v = readPlate(text)
  assert.equal(
    takeAddress(text, new URL('file:///example/film.html?manual#old')),
    'https://jsksjosk199-lang.github.io/mediastorm-campus/play/' + text,
  )
  assert.equal(
    takeAddress(text, new URL('https://example.org/play/?manual#old')),
    'https://example.org/play/' + text,
  )
  for (const bad of [{ role: 6 }, { shade: -1 }, { frame: 54.6 }, { side: 0 }])
    assert.equal(plateHash({ ...v, ...bad }), '')
})
test('all three walking actors pass between the moving cloth edge and the doorpost', () => {
  for (let i = 1; i <= 3; i++) {
    for (let j = 0; j <= finish * 240; j++) {
      const t = j / 240,
        k = stepOut(i, t)
      assert.ok(k.speed >= 0 && k.speed < 1.66)
      if (Math.abs(k.z - curtainZ) > 0.247) continue
      for (const h of [0, 0.375, 0.5, 1]) {
        const cloth = fittingRails[i] + 0.593 - opening(i, t, h) * 0.965
        const post = fittingRails[i] + 0.574
        assert.ok(k.x - 0.32 > cloth && k.x + 0.32 < post, [t, i, h, k.x, cloth, post].join(','))
      }
    }
    assert.ok(stepOut(i, finish).z > curtainZ + 0.98)
  }
})
test('a passing hand leads the rings, and after the actor clears the opening the hem swings back', () => {
  for (let i = 1; i <= 3; i++) {
    let lead = 0,
      lag = 0,
      fall = 0
    for (let j = 0; j <= lastFrame; j++) {
      const t = j / 60
      lead = Math.max(lead, opening(i, t, 0.41) - opening(i, t, 0))
      lag = Math.max(lag, opening(i, t, 0) - opening(i, t, 1))
      fall = Math.max(fall, opening(i, t, 1) - opening(i, t, 0))
      if (t >= 2.201 && opening(i, t, 0) < 0.8) assert.ok(stepOut(i, t).z > curtainZ + 0.56)
    }
    assert.ok(lead > 0.046 && lag > 0.23 && fall > 0.17, [lead, lag, fall])
    const rest = [0, 0.022, 0.128, 0.143][i]
    assert.ok(Math.abs(opening(i, finish) - rest) < 0.000001)
    assert.ok(Math.abs(opening(i, finish, 1) - rest) < 0.005)
  }
})
test('the first hem gathers into folds with the same drop along the fabric', () => {
  let worst = 0
  for (let f = 0; f < finish * 240; f++) {
    const h = hoist(f / 240)
    let length = 0,
      py = 0,
      pz = 0
    for (let j = 1; j <= ny; j++) {
      const [dy, z] = hemOffset(j, h),
        y = (-drop * j) / ny + dy
      assert.ok(y < py && z >= 0)
      length += Math.hypot(y - py, z - pz)
      py = y
      pz = z
    }
    worst = Math.max(worst, Math.abs(length - drop))
  }
  assert.ok(worst < 0.00006, String(worst))
  assert.equal(hoist(finish), 0)
})
test('low performers plant both wrists, clear the hem and keep their wave inside the frame', async () => {
  const { roles, createActor, entrancePose, FLOOR, V } = await castSource('bake/check-hem')
  for (const id of new Set(roles.map((_, n) => lineCast(n)[0]))) {
    const o = createActor(roles[id])
    const tall = o.look.tall
    const { b, group } = o
    let max = 0,
      stamps = 0
    for (let frame = 0; frame <= 184; frame++) {
      entrancePose(o, 0, frame)
      group.updateMatrixWorld(true)
      const t = frame / 60,
        k = lowStep(t)
      for (const s of [-1, 1]) {
        const offset = stroke(k.phase + (s === 1 ? 0 : 1))
        if (offset.lift > 1e-8) continue
        const p = b['hand' + s].getWorldPosition(V())
        const localZ = 0.535 * tall + offset.z
        const target = V(
          k.x + s * 0.237 * Math.cos(k.yaw) + localZ * Math.sin(k.yaw),
          FLOOR + 0.014 + 0.036,
          k.z + localZ * Math.cos(k.yaw) - s * 0.237 * Math.sin(k.yaw),
        )
        stamps++
        max = Math.max(max, p.distanceTo(target))
      }
      const h = b.head.getWorldPosition(V())
      if (h.z > curtainZ - 0.11 && h.z < curtainZ + 0.21)
        assert.ok(h.y + 0.188 < FLOOR + hoist(t) + 0.027, String(frame))
    }
    assert.ok(stamps >= 185 && max < 0.0001, [id, stamps, max].join(','))
    const { mesh } = o,
      index = mesh.geometry.attributes.skinIndex,
      points = []
    for (let i = 0; i < index.count; i++) {
      if (mesh.skeleton.bones[index.getX(i)].name.startsWith('digit-1_')) points.push(i)
    }
    assert.ok(points.length > 100)
    const v = V()
    for (let frame = 250; frame <= lastFrame; frame++) {
      entrancePose(o, 0, frame)
      group.updateMatrixWorld(true)
      for (const i of points) {
        mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld)
        const u = 0.5 + ((v.x - centre) * (front.z - front.aim)) / ((front.z - v.z) * front.width)
        assert.ok(u > 0.019, [id, frame, u].join(','))
      }
    }
    o.dispose()
  }
})

test('the second performer leans across planted feet and grazes the cheek without clipping', async () => {
  const { roles, createActor, entrancePose, FLOOR, V } = await castSource('bake/check-stage')
  for (const id of new Set(roles.map((_, n) => lineCast(n)[1]))) {
    const o = createActor(roles[id]),
      { b, group, mesh } = o
    const index = mesh.geometry.attributes.skinIndex,
      bones = mesh.skeleton.bones
    const hand = [],
      face = []
    for (let i = 0; i < index.count; i++) {
      const n = bones[index.getX(i)].name
      if (n === 'hand-1' || n.startsWith('digit-1_') || n === 'elbow-1') hand.push(i)
      if (n === 'head') face.push(i)
    }
    // Use the actual skinned points. A wrist touching the skull can put
    // the fingers through a cheek or a pair of glasses.
    let shoe,
      low = Infinity,
      far = 0,
      best = Infinity
    const p = V(),
      cell = 0.02
    const key = (x, y, z) => x * 1024 * 1024 + y * 1024 + z
    for (let f = 162; f <= 246; f++) {
      entrancePose(o, 1, f)
      group.updateMatrixWorld(true)
      const soles = [-1, 1].map((s) => b['ankle' + s].getWorldPosition(V()))
      shoe ??= soles
      assert.ok(soles.every((v, i) => v.distanceTo(shoe[i]) < 1e-5))
      low = Math.min(low, b.head.getWorldPosition(p).y - FLOOR)
      if (f % 3) continue
      const cells = new Map()
      for (const i of hand) {
        mesh.getVertexPosition(i, p)
        const k = key(Math.floor(p.x / cell), Math.floor(p.y / cell), Math.floor(p.z / cell))
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k).push(p.clone())
      }
      let d = 1
      for (const i of face) {
        mesh.getVertexPosition(i, p)
        const x = Math.floor(p.x / cell),
          y = Math.floor(p.y / cell),
          z = Math.floor(p.z / cell)
        for (let a = -1; a <= 1; a++)
          for (let b = -1; b <= 1; b++)
            for (let c = -1; c <= 1; c++) {
              const list = cells.get(key(x + a, y + b, z + c))
              if (list) for (const q of list) d = Math.min(d, q.distanceToSquared(p))
            }
      }
      best = Math.min(best, Math.sqrt(d))
      if (f >= 186 && f <= 240) far = Math.max(far, Math.sqrt(d))
    }
    assert.ok(low < 1.27 && best > 0.003 && far < 0.024, [id, low, best, far].join(','))
    o.dispose()
  }
})
