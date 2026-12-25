import { T } from './kit.js'
import { stowKit } from './detail-level.js'
import { bytes } from './rig.js'
import cuts from './art/textiles.json'
import { trainingClothes, waistband } from './warm-up.js'

// Reuse the same exposed-arm scan as the crew-neck tee. Its cuff lands
// inside the wrist mesh. The source hierarchy is a subset of the skeleton.
function bareArms(m, look) {
  const [p, i] = cuts.mesh[look.f ? 'sleevef' : 'sleevem']
  const points = new Int16Array(bytes(p))
  const idx = new Uint16Array(bytes(i))
  const bones = cuts.bones.map((id) => m.b[id].userData.index)
  const start = m.n
  for (let k = 0; k < points.length; k += 8) {
    const x = (points[k] * look.broad) / 16,
      y = points[k + 1] / 16,
      z = points[k + 2] / 16
    const j = m.n * 4
    m.vert(x, y, z, look.skin)
    const ids = points[k + 5]
    const w = points[k + 6],
      a = w & 255,
      b = (w >> 8) & 255,
      c = points[k + 7] & 255
    for (let n = 0; n < 4; n++) m.skin[j + n] = bones[(ids >> (4 * n)) & 15]
    m.weights[j] = a / 255
    m.weights[j + 1] = b / 255
    m.weights[j + 2] = c / 255
    m.weights[j + 3] = 1 - (a + b + c) / 255
  }
  for (let k = 0; k < idx.length; k += 3) {
    if ([0, 1, 2].every((d) => points[idx[k + d] * 8 + 1] < 865 * 16)) continue
    m.i.push(start + idx[k], start + idx[k + 1], start + idx[k + 2])
  }
}
function tailor(actor, slot, base) {
  const { look, mesh } = actor
  const { cut, neck, collar, hands, watch, from, to } = look.uniform
  const { m, body, arms, tee, pants } = trainingClothes(actor, slot)
  const clothEnd = m.n
  const bare = tee || slot === 5
  if (bare && cut !== 3) bareArms(m, look)
  const offset = base.attributes.position.count
  const extra = new T.BufferGeometry()
  extra.setAttribute('position', new T.Float32BufferAttribute(m.v, 3))
  extra.setIndex(m.i)
  extra.computeVertexNormals()
  const g = new T.BufferGeometry()
  g.userData = { ...base.userData }
  for (const [key, attr] of Object.entries(base.attributes)) {
    const data = new attr.array.constructor(attr.array.length + m.n * attr.itemSize)
    data.set(attr.array)
    g.setAttribute(key, new T.BufferAttribute(data, attr.itemSize, attr.normalized))
  }
  const { position, normal, color, textile, occlusion, skinIndex, skinWeight } = g.attributes
  position.array.set(m.v, 3 * offset)
  color.array.set(m.c, 3 * offset)
  skinIndex.array.set(m.skin, 4 * offset)
  const normals = extra.attributes.normal.array
  for (let i = 0; i < m.n; i++) {
    const k = i + offset,
      j = i * 3
    normal.setXYZ(k, normals[j], normals[j + 1], normals[j + 2])
    let sum = 0,
      largest = 0
    for (let l = 0; l < 4; l++) {
      const n = 4 * i + l
      const q = Math.round(m.weights[n] * 65535)
      if (m.weights[n] > m.weights[i * 4 + largest]) largest = l
      skinWeight.array[k * 4 + l] = q
      sum += q
    }
    skinWeight.array[k * 4 + largest] += 65535 - sum
    if (i < clothEnd) {
      const panel = i < body ? (tee ? 0.17 : 0.06) : i < arms ? 0.47 : 0.73
      textile.setXYZW(k, 0, 0, panel, 7.313 / 8)
    } else textile.setW(k, 1 / 8)
  }
  extra.dispose()
  // Keep the lower half of each person's own trousers, tuck in the
  // leggings under the split hems. The shoes and soles never change.
  const first = new Int16Array(bytes(cuts.mesh[cut][0]))
  const keep = new Uint8Array(offset)
  keep.fill(1, first.length / 8, neck)
  if (bare && cut === 3) keep.fill(1, collar, hands)
  keep.fill(1, hands, bare ? from : Math.min(from, watch))
  keep.fill(1, to)
  const c = new T.Color(pants)
  for (let k = 0; k < first.length / 8; k++) {
    if (first[k * 8 + 7] >> 8 !== 1) continue
    keep[k] = 1
    const x = position.getX(k),
      y = position.getY(k),
      z = position.getZ(k)
    const pivot = look.broad * 0.096 * Math.sign(x)
    const lower = 1 - T.MathUtils.smoothstep(y, 0.699, 0.859)
    const tights = tee && slot !== 6
    const widen = slot === 0 ? 0.133 : tights ? -0.248 : -0.045
    const tight = (tights ? -0.24 : -0.04) * T.MathUtils.smoothstep(y, 0.545, 0.755)
    const waist = T.MathUtils.smoothstep(y, 0.835, 0.937)
    const size = 1 + lower * widen + tight + (tights ? 0.043 : 0)
    const [px, , pz] = waistband((pivot + (x - pivot) * size) * 1000, y * 1000, z * size * 1000, look.broad)
    position.setXYZ(k, px * 0.001, y, pz * 0.001)
    const shade = 0.916 + 0.036 * Math.sin(135 * y + 28 * x) - 0.17 * waist
    color.setXYZ(k, c.r * shade, c.g * shade, c.b * shade)
    textile.setXYZW(k, 0, 0, 0.948, 7.313 / 8)
    occlusion.setX(k, Math.min(0.18, 0.51 * occlusion.getX(k)))
  }
  const index = base.index.array
  const layers = mesh.userData.ranges ?? [index.length]
  // Keep both hands at their authored resolution. Coarse triangles
  // can bridge the gaps between fingers and cut into the other palm.
  const palms = []
  const wrist = (k) => k >= collar && k < from
  for (let i = 0; i < layers[0]; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2]
    if (keep[a] && keep[b] && keep[c] && (wrist(a) || wrist(b) || wrist(c))) palms.push(a, b, c)
  }
  const total = new (offset + m.n >= 65535 ? Uint32Array : Uint16Array)(
    index.length + m.i.length * layers.length + palms.length * (layers.length - 1),
  )
  let at = 0,
    cursor = 0
  const counts = layers.map((count) => {
    const begin = cursor
    const end = at + count
    for (; at < end; at += 3) {
      const a = index[at],
        b = index[at + 1],
        c = index[at + 2]
      if (!keep[a] || !keep[b] || !keep[c] || wrist(a) || wrist(b) || wrist(c)) continue
      total[cursor++] = a
      total[cursor++] = b
      total[cursor++] = c
    }
    total.set(palms, cursor)
    cursor += palms.length
    for (const k of m.i) total[cursor++] = offset + k
    return cursor - begin
  })
  g.setIndex(new T.BufferAttribute(total.subarray(0, cursor), 1))
  return { g, counts }
}
function choose(g, counts, tier) {
  const start = tier === 0 ? 0 : tier === 1 ? counts[0] : counts[0] + counts[1]
  g.setDrawRange(start, counts[tier])
}
// Keep the complete original buffer, including contact shadows and face
// offsets. Only on-camera performers allocate a second skin.
// A detour, a role change, and the transition from the hall to the mats
// all need to hand back the original uniform, including any hidden gear.
export function tracksuit(actor, slot) {
  const stowed = !!actor.mesh.userData.stowed
  stowKit(actor, true)
  const putBack = gymKit(actor, slot)
  return () => {
    putBack()
    stowKit(actor, stowed)
  }
}
export function gymKit(actor, slot) {
  const mesh = actor.mesh
  const base = mesh.geometry,
    info = mesh.userData
  const ranges = info.ranges
  const { g, counts } = tailor(actor, slot, base)
  mesh.geometry = g
  if (ranges) info.ranges = counts
  info.court = counts
  choose(g, counts, info.tier ?? 0)
  return () => {
    mesh.geometry = base
    g.dispose()
    delete info.court
    if (ranges) {
      info.ranges = ranges
      const tier = info.tier ?? 0
      choose(base, ranges, tier)
      if (info.stowed && info.packedCounts) base.drawRange.count = info.packedCounts[tier]
    }
  }
}
