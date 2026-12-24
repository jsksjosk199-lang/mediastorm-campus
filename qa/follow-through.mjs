import { castSource } from './trace/source.mjs'
import { Matrix4, Vector3 } from 'three'
import assert from 'node:assert/strict'

const { actors, createActor } = await castSource('bake/secondary')
const point = new Vector3(),
  local = new Matrix4()
let samples = 0,
  attachments = 0,
  closest = Infinity,
  back = Infinity
for (const desc of actors) {
  const actor = createActor(desc),
    { b, mesh } = actor
  if (!b.clasp && !b.fall) {
    actor.dispose()
    continue
  }
  attachments += Number(!!b.clasp) + Number(!!b.fall)
  const { position: p, skinIndex: idx, skinWeight: weight, textile: m } = mesh.geometry.attributes
  const fabric = [],
    plates = [],
    tips = [],
    isCloth = new Uint8Array(p.count)
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      z = p.getZ(i),
      x = p.getX(i)
    if (Math.round(m.getW(i) * 8) === 7 && y > 1.04 && y < 1.52 && Math.abs(x) < 0.178) {
      fabric.push(i)
      isCloth[i] = 1
    }
    if (b.clasp && idx.getX(i) === b.clasp.userData.index && weight.getX(i) > 0.999 && y < 1.216)
      plates.push(i)
    if (b.fall && idx.getY(i) === b.fall.userData.index && weight.getY(i) > 0.71 && z < -0.05 && y < 1.46)
      tips.push(i)
  }
  assert.ok(!b.clasp || plates.length > 20)
  const read = (i) =>
    mesh
      .applyBoneTransform(i, point.fromBufferAttribute(p, i))
      .applyMatrix4(mesh.matrixWorld)
      .applyMatrix4(local)
  // In torso space, compare each rigid pass and lower ponytail to nearby
  // fabric samples. This is a local 3 mm sampling check, not a cloth solver.
  const positions = new Float32Array(p.count * 3)
  const surface = [],
    ix = mesh.geometry.index.array
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i],
      b = ix[i + 1],
      c = ix[i + 2]
    if (isCloth[a] && isCloth[b] && isCloth[c]) surface.push(3 * a, 3 * b, 3 * c)
  }
  const span = 154,
    front = new Float32Array(span * span),
    rear = front.slice()
  const key = () => Math.round(point.x * 320 + 77) + span * Math.round(point.y * 320)
  // Rasterize the posed shirt surface in the shoulder frame. A few pieces
  // of clothing use large triangles with no vertex near the badge corners.
  const raster = () => {
    const v = positions
    for (const i of fabric) {
      read(i)
      v[3 * i] = point.x * 320 + 77
      v[3 * i + 1] = point.y * 320
      v[3 * i + 2] = point.z
    }
    for (let i = 0; i < surface.length; i += 3) {
      const a = surface[i],
        b = surface[i + 1],
        c = surface[i + 2]
      const x = v[a],
        y = v[a + 1],
        z = v[a + 2],
        u = v[b] - x,
        w = v[c] - x,
        h = v[b + 1] - y,
        j = v[c + 1] - y
      const det = u * j - w * h
      if (Math.abs(det) < 0.00001) continue
      const xa = Math.ceil(Math.min(x, v[b], v[c])),
        xb = Math.floor(Math.max(x, v[b], v[c]))
      const ya = Math.ceil(Math.min(y, v[b + 1], v[c + 1])),
        yb = Math.floor(Math.max(y, v[b + 1], v[c + 1]))
      for (let l = ya; l <= yb; l++)
        for (let k = xa; k <= xb; k++) {
          const f = ((k - x) * j - (l - y) * w) / det,
            g = ((l - y) * u - (k - x) * h) / det
          if (f < 0 || g < 0 || f + g > 1) continue
          const q = z * (1 - f - g) + v[b + 2] * f + v[c + 2] * g
          const buf = q > 0 ? front : rear
          const id = k + span * l
          buf[id] = Math.max(buf[id], Math.abs(q))
        }
    }
  }
  const dist = (list, sign, buf) => {
    let result = Infinity
    for (const i of list) {
      read(i)
      const a = key()
      let depth = 0
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++) depth = Math.max(depth, buf[a + j * span + k] || 0)
      if (depth > 0) result = Math.min(result, point.z * sign - depth)
    }
    return result
  }
  let min = Infinity,
    hair = Infinity
  const rates = []
  for (const fps of [24, 30, 60, 120]) {
    let arc = 0
    actor.pose(0, 0, 0, 0, 0, { portrait: { yaw: 0, tilt: 0 } })
    for (let k = 1; k <= fps * 2; k++) {
      const time = k / fps,
        speed = time < 1.13 ? 2.31 : 0
      actor.pose(time, Math.min(1.13, time) * 10.94, speed, 0.623 * Math.sin(time * 6))
      samples++
      for (const bone of [b.fall, b.clasp])
        if (bone) {
          assert.ok(Math.abs(bone.rotation.x) < 0.26 && Math.abs(bone.rotation.z) < 0.165)
          arc = Math.max(arc, Math.abs(bone.rotation.z))
        }
      if (k % Math.round(fps / 15) !== 1) continue
      actor.group.updateMatrixWorld(true)
      local.copy(b.spine.matrixWorld).invert()
      front.fill(0)
      rear.fill(0)
      raster()
      min = Math.min(min, dist(plates, 1, front))
      hair = Math.min(hair, dist(tips, -1, rear))
    }
    rates.push(arc)
    actor.pose(2.85, 0, 0, 0, 0, { portrait: { yaw: 0, tilt: 0 } })
    for (const bone of [b.fall, b.clasp])
      if (bone) assert.ok(bone.rotation.x === 0 && bone.rotation.z === 0)
  }
  console.log(
    desc.en || desc.id,
    plates.length,
    tips.length,
    plates.length ? (min * 1000).toFixed(2) : '-',
    tips.length ? (hair * 1000).toFixed(2) : '-',
    rates.map((v) => v.toFixed(3)).join('/'),
  )
  assert.ok(!plates.length || min > 0.001, 'Pass touches fabric on ' + (desc.en || desc.id))
  assert.ok(!tips.length || hair > 0.0005, 'Hair touches coat on ' + (desc.en || desc.id))
  assert.ok(Math.min(...rates) > 0.008 && Math.max(...rates) - Math.min(...rates) < 0.035)
  closest = Math.min(closest, min)
  back = Math.min(back, hair)
  actor.dispose()
}
console.log('follow-through', attachments, samples, 'sample clearances mm', closest * 1000, back * 1000)
assert.ok(attachments > 4 && Number.isFinite(closest) && Number.isFinite(back))
