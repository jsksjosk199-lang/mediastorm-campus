import { T } from './kit.js'
import { bytes } from './rig.js'
import cuts from './art/textiles.json'

const dye = [
  [0xe4cfd6, 0xd4cdd3],
  [0x202023, 0x24232a],
  [0x90978f, 0x25262a],
  [0x27272b, 0x29282c],
]
// Keep each person's face, watch, sneakers, garment seams, skin weights
// and animations. Only put away work accessories, down to the last radio
// clip and apron buckle. Save both buffers so rejoining the tour (including
// the two different stowed-camera states) is a byte-for-byte round trip.
export function gymKit(actor, slot) {
  const { mesh, look } = actor
  const g = mesh.geometry,
    info = mesh.userData
  const { cut, neck, collar, from, to } = look.uniform
  const first = new Int16Array(bytes(cuts.mesh[cut][0]))
  const { color, textile } = g.attributes
  const fabric = slot === 0 ? textile.array.slice(0, first.length / 2) : null
  const colors = color.array.slice(0, collar * 3)
  const ids = g.index.array,
    indices = ids.slice()
  const shade = dye[slot].map((x) => new T.Color(x))
  for (let i = 0; i < first.length / 8; i++) {
    const panel = first[8 * i + 7] >> 8
    if (panel > 1) continue
    // Still rounds to fabric class 7. The quarter-step marks a pale
    // material so the denim exposure does not blow out the weave.
    if (fabric) textile.setW(i, 6.75 / 8)
    const c = shade[panel]
    color.setXYZ(i, c.r, c.g, c.b)
  }
  for (let i = neck; i < collar; i++)
    color.setXYZ(i, shade[0].r * 0.87, shade[0].g * 0.87, shade[0].b * 0.87)
  color.needsUpdate = true
  if (fabric) textile.needsUpdate = true
  let at = 0
  const keep = (i) => i < from || i >= to
  const counts = (info.ranges ?? [ids.length]).map((n) => {
    let j = at
    const end = at + n
    for (let k = at; k < end; k += 3) {
      if (!keep(indices[k]) || !keep(indices[k + 1]) || !keep(indices[k + 2])) continue
      ids[j++] = indices[k]
      ids[j++] = indices[k + 1]
      ids[j++] = indices[k + 2]
    }
    const count = j - at
    at = end
    return count
  })
  g.index.needsUpdate = true
  info.court = counts
  const setCount = (values) => {
    const layer = info.tier ?? 0
    g.setDrawRange(layer === 0 ? 0 : layer === 1 ? values[0] : values[0] + values[1], values[layer])
  }
  // The offsets of tiers are still measured in the complete buffer.
  const tier = info.tier ?? 0
  g.setDrawRange(g.drawRange.start, counts[tier])
  return () => {
    ids.set(indices)
    g.index.needsUpdate = true
    color.array.set(colors)
    color.needsUpdate = true
    if (fabric) {
      textile.array.set(fabric)
      textile.needsUpdate = true
    }
    delete info.court
    if (info.ranges) {
      setCount(info.ranges)
      if (info.stowed && info.packedCounts) g.drawRange.count = info.packedCounts[info.tier ?? 0]
    } else g.setDrawRange(0, ids.length)
  }
}
