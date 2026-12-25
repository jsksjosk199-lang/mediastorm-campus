// Export the same bind-pose vertices the renderer uses, in the same order.
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { castSource } from './source.mjs'
const dir = path.resolve(process.argv[2] || 'bake/people')
const { createActor, costumes: actors } = await castSource(dir)
const ids = process.argv.slice(3)
for (const desc of actors) {
  const id = desc.en || desc.id
  if (ids.length && !ids.includes(id)) continue
  const a = createActor(desc)
  const g = a.mesh.geometry
  const { position, normal, textile } = g.attributes
  const which = new Uint8Array(position.count)
  for (let i = 0; i < position.count; i++) which[i] = Math.round(textile.getW(i) * 8)
  const header = new Uint32Array([position.count, g.index.count / 3])
  const normals = Float32Array.from(normal.array, (_, k) => normal.getComponent(Math.floor(k / 3), k % 3))
  const buf = Buffer.concat(
    [header, position.array, normals, new Uint32Array(g.index.array), which].map((v) =>
      Buffer.from(v.buffer),
    ),
  )
  const chunks = [buf]
  if (a.look.equipment) {
    // Export a second pose for short range hand-to-prop occlusion. The
    // fitting and the skin weights are exactly the ones used at runtime.
    const { loop, end } = a.look.equipment
    const zone = new Uint8Array(position.count)
    const xyz = new Float32Array(position.count * 3)
    const directions = new Float32Array(position.count * 3)
    const v = a.group.position.clone()
    const axis = v.clone()
    a.pose(0)
    a.group.updateMatrixWorld(true)
    for (let i = 0; i < position.count; i++) {
      if (which[i] === 8) zone[i] = position.getX(i) < 0 ? 1 : 2
      if (i >= loop && i < end) zone[i] = 3
      if (!zone[i]) continue
      v.fromBufferAttribute(position, i)
      axis.fromBufferAttribute(normal, i).multiplyScalar(0.01).add(v)
      a.mesh.applyBoneTransform(i, v).toArray(xyz, i * 3)
      a.mesh
        .applyBoneTransform(i, axis)
        .sub(v)
        .normalize()
        .toArray(directions, i * 3)
    }
    chunks.push(Buffer.from(zone.buffer), Buffer.from(xyz.buffer), Buffer.from(directions.buffer))
  }
  await writeFile(path.join(dir, id + '.rig'), Buffer.concat(chunks))
  console.log(id, header[0], header[1])
  a.dispose()
}
