import { rails, seatDepth } from './south-walk.js'

// The paving and light texture share these limits. Distances are in game
// units. +Z runs toward the street, including in the texture's row order.
export const apron = { x: -25.031, z: 54.883, w: 40.774, d: 15.696 }
export const texels = [576, 224]
const [columns, rows] = texels
const dx = apron.w / columns,
  dz = apron.d / rows
const start = apron.x - apron.w / 2,
  front = apron.z - apron.d / 2

// Orthogonal projection of a crown ellipsoid along a direction toward
// the ground. The two horizontal coordinates are correlated at low sun.
export function shadowEllipse([x, y, z, a, b, c], [sx, sy, sz]) {
  const ax = sx / sy,
    az = sz / sy
  const xx = a * a + (b * ax) ** 2
  const zz = c * c + (b * az) ** 2
  const xz = ax * az * b * b
  const inv = 1 / (xx * zz - xz * xz)
  return {
    x: x - y * ax,
    z: z - y * az,
    w: Math.sqrt(xx),
    d: Math.sqrt(zz),
    xx: zz * inv,
    xz: -2 * xz * inv,
    zz: xx * inv,
  }
}
const col = (x) => (x - start) / dx - 0.5
const row = (z) => (z - front) / dz - 0.5
function attenuate(buf, q, channel, density) {
  const endX = Math.min(columns - 1, Math.floor(col(q.x + q.w)))
  const endZ = Math.min(rows - 1, Math.floor(row(q.z + q.d)))
  const firstX = Math.max(0, Math.ceil(col(q.x - q.w)))
  const firstZ = Math.max(0, Math.ceil(row(q.z - q.d)))
  if (endX < firstX || endZ < firstZ) return
  for (let j = firstZ; j <= endZ; j++) {
    const z = front + (j + 0.5) * dz - q.z
    const cross = z * q.xz,
      tail = z * z * q.zz
    let k = (columns * j + firstX) * 4 + channel
    for (let i = firstX; i <= endX; i++, k += 4) {
      const x = start + (i + 0.5) * dx - q.x
      const d = x * (x * q.xx + cross) + tail
      if (d < 1) {
        const a = Math.min(1, (1 - d) * 2.24)
        buf[k] = Math.round(buf[k] * (1 - density * a * a * (3 - 2 * a)))
      }
    }
  }
}
function beamShade(buf, rail) {
  const { x, z, dx: tx, dz: tz, c, s, span } = rail
  const left = Math.max(0, Math.floor(col(x - 1.32)))
  const right = Math.min(columns - 1, Math.ceil(col(x + tx + 1.32)))
  const z0 = Math.max(0, Math.floor(row(Math.min(z, z + tz) - 1.32)))
  const z1 = Math.min(rows - 1, Math.ceil(row(Math.max(z, z + tz) + 1.32)))
  for (let j = z0; j <= z1; j++) {
    const v = front + (j + 0.5) * dz - z
    for (let i = left; i <= right; i++) {
      const u = start + (i + 0.5) * dx - x
      const near = Math.min(span, Math.max(0, u * c + v * s))
      const d2 = (u - c * near) ** 2 + (v - s * near) ** 2
      const k = (columns * j + i) * 4
      // The same cross section meets in a mitre at the corner.
      // Adjacent planks do not darken that join twice.
      const e = d2 / (seatDepth * seatDepth)
      buf[k] = Math.min(buf[k], Math.round(255 - 131 * Math.exp(-1.43 * e)))
    }
  }
}

// R stores broad, local sky occlusion. GBA store the three sun positions.
// This only models the partly open leaf cover. Solid scenery and the
// moving player still use the engine's shadow maps.
export function pavementLight(pieces, directions, planks = rails) {
  const pixels = new Uint8Array(4 * columns * rows)
  pixels.fill(255)
  const up = [0, 1, 0]
  for (const piece of pieces) {
    const [x, y, z, w, h, d] = piece
    if (z < 28 || z > 84 || x > 7 || x < -105) continue
    const soft = shadowEllipse([x, y, z, w * 1.21, h, d * 1.21], up)
    attenuate(pixels, soft, 0, 0.113)
    for (let i = 0; i < 3; i++) {
      const q = shadowEllipse(piece, directions[i])
      attenuate(pixels, q, i + 1, i === 0 ? 0.55 : 0.68)
    }
  }
  for (const rail of planks) beamShade(pixels, rail)
  return pixels
}
