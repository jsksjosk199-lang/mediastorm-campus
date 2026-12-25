// Shared survey for the walkable waterfront, the meshes and their lightmap
// compiler. Every position is in metres. Positive Z faces the river.
export const WALK = 0.143
export const quay = { minX: 110.82, maxX: 204.68, minZ: 85.41, maxZ: 223.193 }
export const SHOP = 153.42
export const TURNOUT = { x: 132.83, z: 94.71, y: WALK }
export const GATE = { x: 153.42, y: WALK, z: 103.76 }
export const plots = [
  // Key, side, shop face, centre, width, depth, clear height, ridge, paint
  ['lab', -1, 146.61, 113.716, 16.91, 25.625, 8.166, 11.522, 0xead8b8],
  ['house', 1, 160.13, 115.82, 20.476, 26.216, 7.746, 10.441, 0xc7baad],
  ['night', -1, 146.61, 129.46, 14.513, 21.344, 7.671, 9.031, 0xe6e1d3],
  ['cinema', 1, 161.342, 141.446, 25.458, 30.729, 11.241, 14.611, 0xcfd2cd],
  ['book', -1, 143.221, 150.662, 20.226, 20.734, 8.393, 11.538, 0xe4d7c0],
  ['canteen', 1, 159.303, 165.949, 16.51, 23.516, 5.241, 7.889, 0xcca996],
  ['kite', -1, 146.566, 168.25, 14.722, 24.007, 5.981, 8.327, 0xddd1c2],
]
// A local drawing in the facade plane. U increases to a customer's
// right, V points out of the shop towards the pavement.
export function frame2(x = 0, z = 0, yaw = 0, y = 0) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  return {
    x,
    z,
    c,
    s,
    y,
    yaw,
    at(u, v) {
      return [x + u * c + v * s, z - u * s + v * c]
    },
  }
}
export function lot(row) {
  const [id, side, x, z, width, depth, eave, ridge, tone] = row
  return {
    id,
    side,
    x,
    z,
    width,
    depth,
    eave,
    ridge,
    tone,
    frame: frame2(x, z, (-side * Math.PI) / 2, WALK),
  }
}
export const shops = plots.map(lot)
export const lookup = (id) => shops.find((o) => o.id === id)
export const local = (q, x, z) => {
  const dx = x - q.x,
    dz = z - q.z
  return [dx * q.c - dz * q.s, dx * q.s + dz * q.c]
}
export function rect(q, x, z, w, d, height, tag = '') {
  const [a, b] = q.at(x, z)
  return { x: a, z: b, c: q.c, s: q.s, w: w * 0.5, d: d * 0.5, y: q.y, h: q.y + height, tag }
}
