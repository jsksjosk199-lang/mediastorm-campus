// Check the actual skinned fingers, watch, shirt cuffs, webbing and
// instruments. A correct wrist transform alone can hide an embedded finger.
import assert from 'node:assert/strict'
import { Box3, Matrix4, Ray, Vector3 } from 'three'
import { castSource } from './trace/source.mjs'
const { actors, createActor } = await castSource('bake/grip')
const point = () => new Vector3()
const tmp = point(),
  ray = new Ray()
function triangles(vertices, indices) {
  const out = []
  for (let i = 0; i < indices.length; i += 3) {
    const a = vertices[indices[i]],
      b = vertices[indices[i + 1]],
      c = vertices[indices[i + 2]]
    if (!a || !b || !c) continue
    out.push({ a, b, c, box: new Box3().setFromPoints([a, b, c]) })
  }
  return out
}
function crossing(from, to, tri) {
  ray.origin.copy(from)
  const range = ray.direction.subVectors(to, from).length()
  if (range < 1e-9) return false
  ray.direction.multiplyScalar(1 / range)
  if (!ray.intersectTriangle(tri.a, tri.b, tri.c, false, tmp)) return false
  const d = from.distanceTo(tmp)
  return d > 1e-8 && d < range - 1e-8
}
function intersects(a, b) {
  return crossing(a.a, a.b, b) || crossing(a.b, a.c, b) || crossing(a.c, a.a, b)
}
// Build the hierarchy once in the spine frame. Both the strap and the
// instrument stay in this frame even when the hand lets go.
function tree(items) {
  const box = new Box3()
  for (const q of items) box.union(q.box)
  if (items.length <= 9) return { box, items }
  const delta = box.getSize(point())
  const axis = delta.x > delta.y && delta.x > delta.z ? 'x' : delta.y > delta.z ? 'y' : 'z'
  items.sort((a, b) => a.box.min[axis] + a.box.max[axis] - b.box.min[axis] - b.box.max[axis])
  const half = items.length >> 1
  return { box, a: tree(items.slice(0, half)), b: tree(items.slice(half)) }
}
function meets(q, box) {
  if (!q.box.intersectsBox(box.box)) return false
  if (!box.items) return meets(q, box.a) || meets(q, box.b)
  for (const z of box.items)
    if (q.box.intersectsBox(z.box) && (intersects(q, z) || intersects(z, q))) return true
  return false
}
let count = 0
const distances = [],
  thumbs = []
let transitions = 0
for (const desc of actors) {
  if (![2, 4].includes(desc.style) || desc.id === 'zhi') continue
  const name = desc.en || desc.id,
    a = createActor(desc)
  const { mesh, b, group, look } = a
  const { skinIndex, skinWeight, textile, position } = mesh.geometry.attributes
  const { loop, gear, end } = look.equipment
  const eq = (from, to) => {
    const p = []
    for (let i = from; i < to; i++) p[i] = point().fromBufferAttribute(position, i)
    const tris = triangles(p, mesh.geometry.index.array)
    return tree(tris)
  }
  assert(loop < gear && gear < end)
  const rig = [eq(loop, gear), eq(gear, end)]
  const hands = []
  for (let s of [-1, 1]) {
    const wrist = b['hand' + s].userData.index,
      elbow = b['elbow' + s].userData.index
    const pts = [],
      inds = []
    for (let i = 0; i < position.count; i++) {
      if (Math.sign(position.getX(i)) !== s) continue
      let keep = textile.getW(i) > 0.99
      for (let j = 0; j < 4 && !keep && position.getY(i) < 1.054; j++)
        if (skinWeight.getComponent(i, j) > 0.01 && [wrist, elbow].includes(skinIndex.getComponent(i, j)))
          keep = true
      if (keep) {
        pts[i] = point().fromBufferAttribute(position, i)
        inds.push(i)
      }
    }
    const items = triangles(pts, mesh.geometry.index.array)
    assert(items.length > 3300)
    hands.push({ s, inds, pts, items })
  }
  function pose(t, gait, speed, options = {}, mounted = false) {
    a.pose(t, gait, speed, 0.1, 0, options)
    group.updateMatrixWorld(true)
    const frame = new Matrix4().copy(b.spine.matrixWorld).invert().multiply(mesh.matrixWorld)
    const at = () => name + ' ' + JSON.stringify({ t, gait, speed, options })
    for (const { s, inds, pts, items } of hands) {
      for (const i of inds)
        mesh
          .applyBoneTransform(i, pts[i].fromBufferAttribute(position, i))
          .applyMatrix4(frame)
          .add(b.spine.userData.base)
      for (const tri of items) {
        tri.box.setFromPoints([tri.a, tri.b, tri.c])
        if (meets(tri, rig[0])) assert.fail(at() + ' hand through strap ' + s + ' ' + tmp.toArray())
        if (meets(tri, rig[1])) assert.fail(at() + ' hand through housing ' + s + ' ' + tmp.toArray())
      }
      if (!mounted) continue
      // The right index finger rests on the shutter and the thumb braces
      // the back plate. The operator's two thumbs sit on the stick caps.
      function gap(target, id) {
        target.z += look.mount
        const joint = b['digit' + s + '_' + id + '_2'].userData.index
        let best = Infinity
        for (const i of inds) {
          if (textile.getW(i) < 0.99) continue
          for (let j = 0; j < 4; j++) {
            if (skinIndex.getComponent(i, j) === joint && skinWeight.getComponent(i, j) > 0.24) {
              best = Math.min(best, pts[i].distanceTo(target))
              break
            }
          }
        }
        return best
      }
      if (desc.style === 2) {
        if (s === -1) {
          distances.push(gap(new Vector3(-0.067, 1.171, 0.234), 1))
          thumbs.push(gap(new Vector3(-0.048, 1.14, 0.1415), 0))
        }
      } else {
        distances.push(
          gap(
            new Vector3(s * 0.075, 0.02, -0.048)
              .applyAxisAngle(new Vector3(1, 0, 0), 0.86)
              .add(new Vector3(0, 1.112, 0.216)),
            0,
          ),
        )
      }
    }
    if (mounted) {
      const other = tree(hands[0].items)
      for (const tri of hands[1].items) if (meets(tri, other)) assert.fail(at() + ' between hands')
      count++
    } else transitions++
  }
  for (const speed of [0, 2.2]) pose(1.32, 0.673, speed, {}, true)
  for (let i = 0; i <= 36; i++) {
    const wave = i / 36
    pose(1.8 + wave, 6 * wave, 0, { wave })
    pose(3.4 + wave, 14 * wave, 5.8, { wave, air: Math.sin(wave * Math.PI) })
  }
  for (let i = 0; i <= 8; i++) pose(6.1 + i * 0.062, 1.06, 0, { sit: i / 8 })
  // Letting go restores just the waving hand. The desk clone and lunch
  // pose share the neutral buffer without retaining dark contact patches.
  a.pose(0)
  const contact = mesh.geometry.attributes.occlusion
  const rest = a.gripLight.rest.array
  const held = contact.array.slice()
  const changed = ({ inds }) => inds.filter((i) => contact.array[i * 2] > rest[i * 2]).length
  assert(hands.every((h) => changed(h) > 80))
  a.pose(0.5, 0, 0, 0, 0, { wave: 1 })
  assert.equal(changed(hands[0]), 0)
  assert(changed(hands[1]) > 80)
  a.pose(1, 0, 0, 0, 0, { handsFree: true })
  assert.deepEqual(contact.array, rest)
  a.pose(2)
  assert.deepEqual(contact.array, held)
  a.dispose()
}
assert.equal(count, 8)
assert.equal(distances.length, 12)
assert.equal(thumbs.length, 4)
assert.equal(transitions, 332)
console.log(
  count,
  'idle / walking grips. Largest distance to a control (mm)',
  (1000 * Math.max(...distances)).toFixed(2),
)
console.log(
  transitions,
  'release / return, jump and seated poses. Rear thumb target (mm)',
  (1000 * Math.max(...thumbs)).toFixed(2),
)
assert(Math.max(...distances) < 0.003)
assert(Math.max(...thumbs) < 0.003)
