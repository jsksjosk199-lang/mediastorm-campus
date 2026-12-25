import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { castSource } from './trace/source.mjs'
import { capTravel, mousePass } from '../game/attention.js'

// Sample the deforming hand itself, not the names or positions of its bones.
// Distances are measured normal to the desk, in millimetres.
test('EDIT04 hits the spacebar and the curved mouse without penetrating either', async () => {
  const { createActor, editorLook, keyboardHands } = await castSource('bake/edit-contact')
  const actor = createActor(editorLook)
  const { b, mesh } = actor
  const t = actor.look.tall
  const keys = { x: 0, y: 0.7695, z: 0.52, mouse: 1, wide: true, editing: true }
  b.root.position.set(0, 0.552 / t, -0.014)
  b.root.rotation.set(0.039, 0, 0)
  const { position: pos, skinIndex: si } = mesh.geometry.attributes
  const sets = Array.from({ length: 10 }, () => [])
  for (let i = 0; i < pos.count; i++) {
    const bone = mesh.skeleton.bones[si.getY(i)]
    const m = /^digit(-?1)_([0-4])_([0-2])/.exec(bone.name)
    if (m) sets[+m[2] + (m[1] === '1' ? 0 : 5)].push(i)
  }
  const c = Math.cos(0.081),
    s = Math.sin(0.081),
    v = new Vector3()
  const point = (i) => {
    mesh.applyBoneTransform(i, v.fromBufferAttribute(pos, i))
    const x = v.x * t,
      z = v.z * t
    v.set(1000 * (-0.198 - c * x + s * z), 8 + 1000 * v.y * t, 1000 * (-s * x - c * z))
  }
  // Position of the centre of the 5.8 unit spacebar.
  const kx = -187 + 20.63 * (1 + 1 + 1.08 + 1.52 + 2.9),
    kz = 2.5 * 19.67
  let clearance = Infinity,
    contact = 0,
    min = Infinity,
    max = -Infinity
  for (let j = 0; j <= 120; j++) {
    const press = Math.sin((Math.PI * j) / 120)
    b.spine.rotation.set(0.039, 1.07 * press * 0.292, 0.01)
    keyboardHands(b, t, keys, j / 60, 0, 0, press, press, mousePass(47))
    mesh.updateMatrixWorld(true)
    let gap = Infinity
    for (const i of sets[0]) {
      point(i)
      if (mesh.skeleton.bones[si.getY(i)].name !== 'digit1_0_2') {
        if (capTravel(press) > 0) clearance = Math.min(clearance, v.y - 779.5)
        continue
      }
      const x = v.x + 164,
        z = v.z + 474
      if (Math.abs(c * x + s * z - kx) > 58.8 || Math.abs(-s * x + c * z - kz) > 9) continue
      gap = Math.min(gap, v.y - 779.5 + 1000 * capTravel(press))
    }
    if (capTravel(press) > 0) {
      for (const set of sets.slice(1, 5)) {
        for (const i of set) {
          point(i)
          clearance = Math.min(clearance, v.y - 779.5)
        }
      }
      min = Math.min(min, gap)
      max = Math.max(max, gap)
      contact++
    }
  }
  console.log('spacebar', contact, min, max, 'clearance', clearance)
  assert.ok(clearance > 3)
  assert.ok(contact > 55 && min > -0.53 && max < 0.42)
  let through = Infinity,
    clicks = 0,
    touch = 0
  const mouse = {}
  for (let j = 0; j < 720; j++) {
    const u = j / 120
    mousePass(u * 24, mouse)
    if (mouse.grip < 0.12) continue
    b.spine.rotation.set(0.05 + 0.01 * Math.sin(2 * u), 0.105 * Math.sin(2 * u), 0.01)
    keyboardHands(b, t, keys, u + 23.244, 0.6, 0, 0, 0, mouse)
    mesh.updateMatrixWorld(true)
    const pads = sets.slice(5).map((ids) => {
      let gap = Infinity
      for (const i of ids) {
        point(i)
        const z = (v.z + 466 - 1000 * mouse.z) / 59.5
        if (Math.abs(z) > 1) continue
        const x = (v.x - 103 - 1000 * mouse.x) / (34.7 * (1 - 0.051 * z))
        const r = (Math.abs(x) ** (1 / 0.335) + Math.abs(z) ** (1 / 0.335)) ** 0.67
        if (r > 1) continue
        const top = 756 + 10.5 + Math.sqrt(1 - r) * (20.1 + 4.6 * z - 2.9 * z * z)
        gap = Math.min(gap, v.y - top)
      }
      return gap
    })
    through = Math.min(through, ...pads)
    if (mouse.click > 0.98) {
      touch = Math.max(touch, Math.abs(pads[1]), Math.abs(pads[2]))
      clicks++
    }
  }
  console.log('shell', clicks, through, touch)
  assert.ok(through > -0.61 && clicks > 12 && touch < 0.72)
  actor.dispose()
})
