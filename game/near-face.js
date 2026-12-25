// A second, curved surface only for the active close-up. It shares neither
// storage nor draw ranges with the three crowd LODs. The rig and atlas UVs
// are interpolated on each edge; both triangles use the same new vertex.
import { BufferAttribute, BufferGeometry } from 'three'
export function nearFace(source, count) {
  const attrs = source.attributes
  const { position: p, textile: tex, normal: n, skinIndex: bones, skinWeight: weights } = attrs
  const ix = source.index.array
  const size = p.count
  const mark = new Uint8Array(size)
  for (let i = 0; i < size; i++) {
    if (p.getY(i) > 1.36 && Math.round(tex.getW(i) * 8) === 1) mark[i] = 1
  }
  const mid = new Map(),
    edges = [],
    triangles = []
  function cut(a, b) {
    const key = a < b ? a * size + b : b * size + a
    let q = mid.get(key)
    if (q === undefined) {
      q = size + edges.length / 2
      mid.set(key, q)
      edges.push(a, b)
    }
    return q
  }
  for (let i = 0; i < count; i += 3) {
    const a = ix[i],
      b = ix[i + 1],
      c = ix[i + 2]
    const total = mark[a] + mark[b] + mark[c]
    if (total === 3) {
      const x = cut(a, b),
        y = cut(b, c),
        z = cut(c, a)
      triangles.push(a, x, z, x, b, y, z, y, c, x, y, z)
    } else if (total === 2) {
      const u = !mark[a] ? b : !mark[b] ? c : a
      const v = !mark[a] ? c : !mark[b] ? a : b
      const w = !mark[a] ? a : !mark[b] ? b : c
      const j = cut(u, v)
      triangles.push(u, j, w, j, v, w)
    } else triangles.push(a, b, c)
  }
  const dst = new BufferGeometry(),
    total = size + edges.length / 2
  const plain = []
  for (const [key, attr] of Object.entries(attrs)) {
    const k = attr.itemSize
    const next = new attr.array.constructor(total * k)
    next.set(attr.array)
    dst.setAttribute(key, new BufferAttribute(next, k, attr.normalized))
    if (!['position', 'normal', 'skinIndex', 'skinWeight'].includes(key)) plain.push([k, attr.array, next])
  }
  const out = dst.attributes
  const indices = out.skinIndex.array,
    weight = out.skinWeight.array
  const ids = new Uint16Array(8),
    ws = new Uint32Array(8)
  for (let i = 0; i < edges.length; i += 2) {
    const a = edges[i],
      b = edges[i + 1],
      j = size + i / 2
    for (const [k, d, t] of plain) {
      for (let v = 0; v < k; v++) t[j * k + v] = (d[a * k + v] + d[b * k + v]) * 0.5
    }
    const ax = n.getX(a),
      ay = n.getY(a),
      az = n.getZ(a)
    const bx = n.getX(b),
      by = n.getY(b),
      bz = n.getZ(b)
    const x = p.getX(a),
      y = p.getY(a),
      z = p.getZ(a)
    const dx = p.getX(b) - x,
      dy = p.getY(b) - y,
      dz = p.getZ(b) - z
    // Evaluate a cubic point-normal arc at t=1/2. Back off on folded
    // inner lips and steep corners so they keep a positive clearance.
    const scale = 0.125 * Math.max(0, Math.min(1, (ax * bx + ay * by + az * bz - 0.45) * 3))
    const h = (ax * dx + ay * dy + az * dz) * scale,
      k = (bx * dx + by * dy + bz * dz) * scale
    out.position.setXYZ(
      j,
      x + dx * 0.5 + bx * k - ax * h,
      y + dy * 0.5 + by * k - ay * h,
      z + dz * 0.5 + bz * k - az * h,
    )
    const len = Math.hypot(ax + bx, ay + by, az + bz) || 1
    out.normal.setXYZ(j, (ax + bx) / len, (ay + by) / len, (az + bz) / len)
    let used = 0
    for (let q = 0; q < 8; q++) {
      const idx = (q < 4 ? a : b) * 4 + (q & 3)
      const w = weights.array[idx]
      if (!w) continue
      const id = bones.array[idx]
      let t = 0
      while (t < used && ids[t] !== id) t++
      if (t === used) {
        ids[used] = id
        ws[used++] = w
      } else ws[t] += w
    }
    const slots = Math.min(used, 4)
    let sum = 0,
      rounded = 0
    for (let slot = 0; slot < slots; slot++) {
      for (let q = slot + 1; q < used; q++)
        if (ws[q] > ws[slot]) {
          const prev = ws[slot],
            bone = ids[slot]
          ws[slot] = ws[q]
          ids[slot] = ids[q]
          ws[q] = prev
          ids[q] = bone
        }
      sum += ws[slot]
    }
    for (let slot = 0; slot < slots; slot++) {
      const k = 4 * j + slot
      indices[k] = ids[slot]
      weight[k] = Math.round((65535 * ws[slot]) / sum)
      rounded += weight[k]
    }
    weight[4 * j] += 65535 - rounded
  }
  dst.setIndex(triangles)
  dst.boundingSphere = source.boundingSphere?.clone() || null
  return dst
}
