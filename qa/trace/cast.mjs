// Export the same bind-pose vertices the renderer uses, in the same order.
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { castSource } from './source.mjs'
const dir = path.resolve(process.argv[2] || 'bake/people')
const { createActor, actors } = await castSource(dir)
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
  await writeFile(path.join(dir, id + '.rig'), buf)
  console.log(id, header[0], header[1])
  a.dispose()
}
