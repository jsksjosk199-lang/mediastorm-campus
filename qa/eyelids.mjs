// Rasterise a cross-section of the actual skinned face (no procedural
// fragments or fringe cards). Eye geometry must not pierce a closed eyelid.
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { castSource } from './trace/source.mjs'
const { actors, createActor } = await castSource('bake/eyelids')
const scale = 2.75,
  w = 390,
  h = 114
const angles = [0, -0.71, 0.71, -1.18, 1.18]
function setup(actor, closed) {
  const { mesh, b } = actor
  const { position: p, textile: t } = mesh.geometry.attributes,
    ix = mesh.geometry.index.array
  mesh.skeleton.pose()
  b.lid.position.y = 0.056 - 0.0124 * closed
  b.lid.position.z = 0.092 + 0.0024 * closed
  b.squint.position.y = 0.055 + 0.0016 * closed
  mesh.updateMatrixWorld(true)
  const v = new Vector3()
  const vertices = []
  const indices = []
  for (let i = 0; i < p.count; i++) {
    const layer = Math.round(t.getW(i) * 8)
    if ((layer !== 1 && layer !== 3 && layer !== 4) || p.getY(i) < 1.597 || p.getY(i) > 1.689) continue
    v.fromBufferAttribute(p, i)
    mesh.applyBoneTransform(i, v)
    vertices[i] = [v.x * 1000, v.y * 1000 - 1642, v.z * 1000 - (actor.look.f ? 113 : 118), layer]
  }
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i],
      b = ix[i + 1],
      c = ix[i + 2]
    if (vertices[a] && vertices[b] && vertices[c]) indices.push(a, b, c)
  }
  return { vertices, indices }
}
function coverage(face, yaw, debug = false) {
  const { vertices, indices } = face
  const depth = new Float32Array(w * h).fill(-1e5),
    visible = new Uint8Array(w * h)
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw)
  const screen = vertices.map(([x, y, z, id]) => [
    (x * cos - z * sin) * scale + w * 0.5,
    y * scale + h * 0.5,
    x * sin + z * cos,
    id,
  ])
  for (let i = 0; i < indices.length; i += 3) {
    const [x, y, z, layer] = screen[indices[i]]
    const [x1, y1, z1] = screen[indices[i + 1]],
      [x2, y2, z2] = screen[indices[i + 2]]
    const bx = x1 - x,
      by = y1 - y,
      cx = x2 - x,
      cy = y2 - y
    const lowX = Math.max(0, Math.ceil(Math.min(x, x1, x2))),
      highX = Math.min(w - 1, Math.max(x, x1, x2))
    const lowY = Math.max(0, Math.ceil(Math.min(y, y1, y2))),
      highY = Math.min(h - 1, Math.max(y, y1, y2))
    const d = bx * cy - cx * by
    if (Math.abs(d) < 1e-7) continue
    for (let v = lowY; v <= highY; v++)
      for (let u = lowX; u <= highX; u++) {
        const m = ((u - x) * cy - (v - y) * cx) / d,
          l = ((v - y) * bx - (u - x) * by) / d
        if (l < 0 || m < 0 || m + l > 1) continue
        const cell = v * w + u,
          hit = z + (z1 - z) * m + (z2 - z) * l
        if (hit > depth[cell]) {
          depth[cell] = hit
          visible[cell] = layer
        }
      }
  }
  let count = 0
  const span = [w, -w, h, -h]
  for (let i = 0; i < visible.length; i++)
    if (visible[i] === 3) {
      count++
      const x = i % w,
        y = (i / w) | 0
      span[0] = Math.min(span[0], x)
      span[1] = Math.max(span[1], x)
      span[2] = Math.min(span[2], y)
      span[3] = Math.max(span[3], y)
    }
  if (debug && count)
    console.log(
      yaw,
      count,
      span.map((x, i) => ((x - (i < 2 ? w : h) * 0.5) / scale).toFixed(1)),
    )
  return count
}
const bad = []
for (const desc of actors) {
  const id = desc.en || desc.id
  const actor = createActor(desc)
  const open = coverage(setup(actor, 0), 0)
  const close = setup(actor, 1)
  const totals = angles.map((y) => coverage(close, y, process.argv.includes(id)))
  if (Math.max(...totals) > 0 || open < 1410) bad.push(id)
  console.log(id, open, totals.join('/'))
  actor.dispose()
}
assert.deepEqual(bad, [], 'Visible holes or protruding eye whites, per angle')
