// Every alternate index reuses vertices from the near model. Reducing a
// swept surface as a grid preserves body lines and tangent normals better
// than independently dropping small triangles. Small trim disappears last.
export function ranges(sheet, buf) {
  const chunks = sheet.chunks
  if (!chunks?.length || buf.index.count < 13000) return
  const original = buf.index.array
  const tiers = [[0, original.length]]
  let offset = original.length
  const reduced = []
  for (const step of [2, 4]) {
    const add = []
    let cursor = 0
    function copy(to) {
      for (; cursor < to; cursor++) add.push(original[cursor])
    }
    for (const a of chunks) {
      copy(a.begin)
      const { kind, start, n, m, r } = a
      if (kind === 'loft') {
        // Keep the edges of the wheel wells where the boundary itself
        // is curved tightly. Simplify across the width only there.
        const stride = n > 40 || m >= 24 ? 2 : step
        const dx = n >= 100 || n < 8 ? 1 : stride,
          dy = m <= 4 ? 1 : stride
        for (let j = 0; j < m; j += dy)
          for (let i = 0; i < n; i += dx) {
            const first = start + j * (n + 1) + i
            const last = first + Math.min(n - i, dx)
            const advance = Math.min(m - j, dy) * (n + 1)
            add.push(first, last, last + advance, first, last + advance, first + advance)
          }
      } else if (kind === 'rail' && n > 12) {
        const advance = n > 76 ? 1 : step === 2 ? 2 : n > 30 ? 3 : 2
        for (let k = 0; k < n; k += advance) {
          const first = start + k * 4
          const last = start + (Math.min(n, k + advance) - 1) * 4
          add.push(first, last + 1, last + 2, first, last + 2, first + 3)
        }
      } else if (kind === 'wire' && r >= (step === 2 ? 0.0027 : 0.0041)) {
        if (m > 0) copy(a.end)
        else {
          const pick = step === 2 && r > 0.014 ? 1 : 2
          for (let k = 0; k < n; k++) {
            const f = start + 18 * k
            for (let i = 0; i < 8; i += pick) {
              const b = f + 2 * i,
                e = b + 2 * pick
              add.push(b, b + 1, e, e, b + 1, e + 1)
            }
          }
        }
      } else if (kind === 'dial' && r >= (step === 2 ? 0.005 : 0.015)) {
        copy(a.end)
      } else if (kind === 'edge') {
        // Draw a single chamfer instead of opening up the panel seam.
        for (let j = a.begin; j < a.end; j += 12) {
          const k = original[j]
          add.push(k, k + 4, k + 1, k + 1, k + 4, k + 5)
        }
      }
      cursor = a.end
    }
    copy(original.length)
    reduced.push(add)
    tiers.push([offset, add.length])
    offset += add.length
  }
  const packed = new original.constructor(offset)
  packed.set(original, 0)
  for (let i = 0; i < reduced.length; i++) packed.set(reduced[i], tiers[i + 1][0])
  buf.index.array = packed
  buf.index.count = packed.length
  buf.setDrawRange(...tiers[0])
  buf.userData.carLevels = tiers
}
export function updateDetail(group, center, g) {
  const c = g.camera
  const d = center.distanceTo(c.position)
  const size = Math.abs(c.projectionMatrix.elements[5]) / Math.max(0.1, d)
  const wide = g.quality === 2
  const tier = size > (wide ? 0.298 : 0.447) ? 0 : size > (wide ? 0.174 : 0.249) ? 1 : 2
  for (const o of group.children) {
    const b = o.geometry
    const levels = b?.userData.carLevels
    if (!levels) continue
    const slot = levels[tier]
    if (b.drawRange.start !== slot[0]) b.setDrawRange(slot[0], slot[1])
  }
}
