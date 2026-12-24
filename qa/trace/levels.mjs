// Reduce a skinned rig offline. Keep a shared vertex/attribute buffer and
// swap only the triangle range. A changed rig falls back to full resolution.
import { MeshoptSimplifier as simplify } from 'meshoptimizer'
import { writeFile } from 'node:fs/promises'
import { castSource } from './source.mjs'
import { strict as assert } from 'node:assert'
const { actors, createActor } = await castSource('bake/levels')
await simplify.ready
const pack = {}
function delta(tris) {
  const bytes = []
  let prior = 0
  for (const i of tris) {
    const d = i - prior
    prior = i
    let code = d < 0 ? -2 * d - 1 : 2 * d
    while (code > 127) {
      bytes.push((code & 127) | 128)
      code >>>= 7
    }
    bytes.push(code)
  }
  return Buffer.from(bytes).toString('base64')
}
function simplifyActor(actor) {
  const { mesh } = actor,
    g = mesh.geometry
  const { position: p, normal: n, textile: t, skinIndex: b, skinWeight: w, color: c } = g.attributes
  const input = g.index.array
  const layers = { skin: [], hands: [], eyes: [], frames: [], hair: [], fabric: [], props: [], other: [] }
  const uv = g.attributes.follicle
  const attrib = new Float32Array(p.count * 10)
  for (let j = 0; j < p.count; j++) {
    const i = j * 10
    for (let k = 0; k < 3; k++) {
      attrib[i + k] = n.getComponent(j, k)
      attrib[i + 3 + k] = Math.min(1, c.array[j * 3 + k])
    }
    const kind = Math.round(t.getW(j) * 8)
    if (kind === 1 && p.getY(j) > 1.43) {
      attrib[i + 6] = uv.getX(j) * uv.getZ(j)
      attrib[i + 7] = uv.getY(j) * uv.getZ(j)
    } else if (kind === 6 || kind === 7) {
      attrib[i + 6] = t.getX(j)
      attrib[i + 7] = t.getY(j)
    }
    // Penalise collapse across a joint boundary. Keep the skinning weights
    // of the selected vertex, including small animated jaw and lid weights.
    for (let l = 0; l < 4; l++) {
      const bone = b.getComponent(j, l),
        val = w.getComponent(j, l)
      attrib[i + 8] += val * Math.sin(bone * 1.373)
      attrib[i + 9] += val * Math.cos(bone * 1.373)
    }
  }
  for (let j = 0; j < input.length; j += 3) {
    const a = input[j],
      type = Math.round(t.getW(a) * 8)
    if (type === 2 || (type === 6 && t.getZ(a) > 0.53)) continue
    const group =
      type === 1 || type === 8
        ? p.getY(a) > 1.297 && Math.abs(p.getX(a)) < 0.127
          ? 'skin'
          : 'hands'
        : type === 3
          ? 'eyes'
          : type === 4
            ? 'frames'
            : type === 6
              ? 'hair'
              : type === 7
                ? 'fabric'
                : type === 5
                  ? 'props'
                  : 'other'
    layers[group].push(a, input[j + 1], input[j + 2])
  }
  // Independent components need their own budgets: a tiny eyeglass rim
  // matters more to recognition than a similarly-sized pocket fastener.
  const limits = {
    skin: [2550, 968],
    hands: [510, 218],
    eyes: [392, 181],
    frames: [390, 157],
    hair: [1180, 463],
    fabric: [2710, 1250],
    props: [998, 445],
    other: [682, 308],
  }
  const m = [],
    l = []
  for (const [group, source] of Object.entries(layers)) {
    if (!source.length) continue
    const hold = group === 'frames' || group === 'eyes'
    const weights = [0.007, 0.007, 0.007, 0.019, 0.019, 0.019, 0.072, 0.072, 0.013, 0.013]
    if (group === 'eyes') weights.fill(0.049, 3, 6)
    let ix = Uint32Array.from(source)
    for (const [k, target] of limits[group].entries()) {
      const flags = ['Sparse', 'RegularizeLight', 'ErrorAbsolute']
      if (!hold) flags.push('Prune')
      if (group !== 'fabric') flags.push('Permissive')
      if (ix.length > target * 3) {
        const [dst, error] = simplify.simplifyWithAttributes(
          ix,
          p.array,
          3,
          attrib,
          10,
          weights,
          null,
          3 * target,
          k ? 0.057 : 0.027,
          flags,
        )
        assert.ok(error < 0.058)
        ix = dst
      }
      for (const j of ix) {
        assert.ok(j < p.count)
        ;(k ? l : m).push(j)
      }
    }
  }
  const medium = Uint32Array.from(m),
    low = Uint32Array.from(l)
  if (medium.length > input.length * 0.45 || low.length > input.length * 0.23)
    throw Error('LOD budget exceeded for ' + (actor.desc.en || actor.desc.id))
  console.log(actor.desc.en || actor.desc.id, [input, medium, low].map((a) => a.length / 3).join('/'))
  return [p.count, input.length, medium.length, low.length, delta(medium), delta(low)]
}
for (const d of actors) {
  const a = createActor(d)
  pack[d.en || d.id] = simplifyActor(a)
  a.dispose()
}
const raw = JSON.stringify(pack)
console.log(raw.length + ' encoded bytes')
await writeFile('game/art/levels.json', raw)
