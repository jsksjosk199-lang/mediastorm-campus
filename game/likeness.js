// A set of original, fictional adult faces. Values are millimetres on the
// neutral rig. The desk cast retain the wardrobe, joint order and LODs of
// the field rigs. Their skulls and soft-tissue shapes are individual.
const profiles = [
  // jaw, bone, chin, projection, nose, nostril, brow, lip, temples, orbits, cant
  [-4, 2, -2, -2, 1.0, -0.7, 1.4, -1.7, 1.7, -0.7, -0.35], // 程昕
  [5, 3, -4, 2, -2.4, 1.2, -1.3, 1.8, 2.6, 0.9, 0.26], // 沈南
  [-5, -2, 3, -1, 2.4, -0.9, 0.7, -1.9, -1.8, -0.8, 0.17],
  [-4, 3, 4, 2, 3.3, 1.3, -1.9, 1.4, -2, -0.3, -0.52],
  [-4.5, -2, -3, 1, -1.8, 0.8, 1.6, 1.2, 2.5, 0.8, 0.41],
  [2.2, 2.4, -3, -2, 2.7, -0.8, 2.3, -1.5, 1.3, -0.8, 0.33], // 方川
  [3, 2, -3, 1, -1.2, 0.7, -1.1, 1.8, 1.6, 0.6, -0.23],
  [5, 1, -4, 3, 1.8, 1.1, -1.7, 1.5, 1.2, 0.9, 0.25],
  [-4, 1, 3, -2, 1.4, -0.5, 0.9, -1.6, -2, -0.7, -0.32],
  [4, 3, -2, -1, -1.7, 0.9, 1.2, 1.7, 2.7, 0.9, 0.18],
  [3, -2, 3, 2, -1.2, 0.3, -1.5, 1.6, 1.8, 0.4, -0.35],
  [2.3, 3, -2.5, 2, -2.2, 1.1, -1.2, 1.8, 2.8, 0.8, -0.32], // 小伍
  [3.4, 2.6, -2.85, -1.45, 1.2, -0.9, 1.8, 1.6, 1.8, -0.8, 0.45], // 齐远
]
function fields(index, female) {
  const [jaw, cheek, length, chin, bridge, nose, arch, lips, temples, orbital, cant] = profiles[index]
  const mouth = female ? -72 : -81
  const front = female ? 42 : 51
  const nodes = []
  function add(x, y, z, rx, ry, rz, u, v, w) {
    nodes.push([x, y, z, 1 / (rx * rx), 1 / (ry * ry), 1 / (rz * rz), u, v, w])
  }
  // Compact C2 displacement fields cover the whole face and the geometry in
  // front of it, including eyelashes, brows, the wet eye shell and glasses.
  for (const s of [-1, 1]) {
    add(52 * s, mouth + 3, 1, 51, 61, 84, s * jaw, -0.35 * length, 0.25 * jaw)
    add(45 * s, -32, front - 15, 43, 41, 62, s * cheek, 0.5 * s * cant, 0.51 * cheek)
    add(68 * s, 27, 0, 60, 111, 150, s * temples, 0.32 * arch, 0)
    add(31 * s, 1, front - 10, 32, 31, 53, s * orbital, 0.63 * s * cant, 0)
    add(32 * s, 21, front - 3, 37, 18, 46, 0, arch + s * cant, 0.22 * arch)
    add(12 * s, -46, front + 4, 15, 19, 23, s * nose, 0.13 * bridge, 0.23 * bridge)
    add(21 * s, mouth, front, 21, 20, 32, s * lips, s * cant - 0.17 * length, 0.25 * lips)
  }
  add(0, mouth - 28, front - 13, 68, 50, 76, 0, -length, chin)
  add(0, -39, front + 13, 22, 43, 44, 0, 0.18 * bridge, bridge)
  return nodes
}
// One nearby performer changes expression while filmed. Interpolate only
// the affected coordinates and normals before skinning. All the sampler
// slots on a 16-unit mobile renderer are already used by this material.
export function liveCheeks(g, look) {
  const p = g.attributes.position,
    n = g.attributes.normal
  const position = p.clone(),
    normal = n.clone()
  smileSculpt({ attributes: { position, normal, textile: g.attributes.textile } }, look)
  const points = []
  for (let i = 0; i < p.array.length; i++) {
    if (position.array[i] !== p.array[i] || normal.array[i] !== n.array[i]) points.push(i)
  }
  const first = points[0],
    count = points[points.length - 1] - first + 1
  const indices = new Uint32Array(points)
  const patch = (a, b) => {
    const rest = new Float32Array(indices.length),
      motion = new Float32Array(indices.length)
    for (let k = 0; k < indices.length; k++) {
      const i = indices[k]
      rest[k] = a.array[i]
      motion[k] = b.array[i] - rest[k]
    }
    return (u) => {
      for (let k = 0; k < indices.length; k++) a.array[indices[k]] = rest[k] + motion[k] * u
      a.clearUpdateRanges()
      a.addUpdateRange(first, count)
      a.needsUpdate = true
    }
  }
  const shape = patch(p, position),
    lighting = patch(n, normal)
  let last = 0
  return (smile) => {
    const was = last
    const weight = Math.round(Math.max(0, Math.min(1, smile)) * 256) / 256
    if (weight !== last && indices.length) {
      last = weight
      shape(weight)
      lighting(weight)
    }
    return was
  }
}
// The normal transforms by the inverse transpose of the field Jacobian.
// Preserve the carefully smoothed hair, optical and neck normals; do not
// average unrelated triangles or recompute normals over three LODs.
export function sculptDesk(positions, normals, index, female) {
  return warp(positions, normals, fields(index, female))
}
// A smile lifts a broad patch of cheek towards the outer eye. The fold next
// to the nose is the boundary of the lifted patch, not a painted dark line.
// Displacements here are in mm; the eyelids and lips keep their rig weights.
export function smileSculpt(g, look) {
  const f = look.features
  const smile = 0.92 + 0.18 * Math.sin(f.seed * 0.763) + 0.12 * (f.liftScale - 1)
  const field = []
  const lip = look.f ? -73 : -81
  for (const side of [-1, 1]) {
    const k = smile * (1 + side * (0.075 * Math.sin(f.seed * 0.514) + 0.091 * f.skew))
    const add = (x, y, z, rx, ry, rz, dx, dy, dz) =>
      field.push([
        side * x,
        y,
        z,
        1 / (rx * rx),
        1 / (ry * ry),
        1 / (rz * rz),
        side * dx * k,
        dy * k,
        dz * k,
      ])
    add(37, -32, 21, 39, 38, 42, 1.36, 3.1, 2.34)
    add(43, -47, 16, 31, 40, 35, 1.57, 2.88, 2.82)
    add(2.9, lip, 34, 18, 23, 30, 0.05, 0.43, 0.163)
    add(13, lip + 5, 26, 17, 15, 34, 0.35, -0.58, -0.06)
    add(37, lip + 14, 16, 27, 27, 39, 1.48, 1.73, 0.87)
    add(18, -44, 28, 12, 19, 25, 0.59, 0.52, -0.48)
    add(25, lip + 23, 23, 12, 19, 30, 0.19, 0, -0.96)
    add(30, lip + 4, 25, 13, 16, 30, 0, 0.23, -1.64)
    add(53, -7, 7, 18, 20, 30, 0.14, 1.27, 0.66)
  }
  return warp(g.attributes.position, g.attributes.normal, field, g.attributes.textile)
}
function warp(positions, normals, field, mask) {
  const p = positions.array,
    n = normals.array
  let min = 1,
    max = 1,
    changed = 0,
    reach = 0
  for (let i = 0; i < p.length; i += 3) {
    if (p[i + 1] < 1.47) continue
    if (mask && Math.round(8 * mask.getW(i / 3)) !== 1) continue
    const x = p[i] * 1000,
      y = p[i + 1] * 1000 - 1642,
      z = p[i + 2] * 1000 - 77
    if (z < -151 || Math.abs(x) > 130 || y > 139) continue
    let u = 0,
      v = 0,
      w = 0,
      a = 1,
      b = 0,
      c = 0,
      d = 0,
      e = 1,
      f = 0,
      g = 0,
      h = 0,
      k = 1
    for (let j = 0; j < field.length; j++) {
      const m = field[j],
        dx = x - m[0],
        dy = y - m[1],
        dz = z - m[2]
      const q = 1 - dx * dx * m[3] - dy * dy * m[4] - dz * dz * m[5]
      if (q <= 0) continue
      const t = q * q * q,
        s = -6 * q * q,
        r = dx * m[3] * s,
        l = dy * m[4] * s,
        o = dz * m[5] * s
      u += t * m[6]
      v += t * m[7]
      w += t * m[8]
      a += r * m[6]
      b += l * m[6]
      c += o * m[6]
      d += r * m[7]
      e += l * m[7]
      f += o * m[7]
      g += r * m[8]
      h += l * m[8]
      k += o * m[8]
    }
    const len = u * u + v * v + w * w
    if (len < 1e-9) continue
    const determinant = a * (e * k - h * f) + b * (f * g - d * k) + c * (d * h - e * g)
    min = Math.min(min, determinant)
    max = Math.max(max, determinant)
    reach = Math.max(reach, len)
    changed++
    p[i] += u * 0.001
    p[i + 1] += v * 0.001
    p[i + 2] += w * 0.001
    const l = n[i],
      m = n[i + 1],
      r = n[i + 2]
    const nx = (e * k - f * h) * l + (f * g - d * k) * m + (d * h - e * g) * r
    const ny = (c * h - b * k) * l + (a * k - c * g) * m + (b * g - a * h) * r
    const nz = (b * f - c * e) * l + (c * d - a * f) * m + (a * e - b * d) * r
    const factor = 32767 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
    n[i] = Math.round(nx * factor)
    n[i + 1] = Math.round(ny * factor)
    n[i + 2] = Math.round(nz * factor)
  }
  return { min, max, changed, reach: Math.sqrt(reach) }
}
