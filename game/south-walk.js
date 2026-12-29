// Fixed ground plan for the south walk. Dimensions use game coordinates.
// Every consumer reads the same turn, including the flat visitor map.
export const lawnRims = [
  [
    [-44.353, 46.389],
    [-11.416, 46.389],
    [-10.718, 48.298, -12.282, 49.126, -15.444, 49.537],
    [-18.016, 49.903, -20.658, 49.287, -23.848, 50.554],
    [-27.577, 52.134, -31.351, 51.26, -35.315, 50.676],
    [-39.516, 50.104, -42.635, 49.892, -44.353, 46.389],
  ],
  [
    [-45.71, 62.209],
    [-45.71, 54.813],
    [-42.464, 53.174, -40.411, 52.932, -39.411, 54.82],
    [-38.344, 56.99, -39.381, 59.434, -41.586, 62.274],
    [-45.71, 62.209],
  ],
  [
    [-32.437, 62.252],
    [-30.817, 59.987, -26.351, 59.242, -22.58, 58.055],
    [-17.483, 56.483, -13.008, 53.159, -8.937, 52.51],
    [-7.813, 52.331, -6.765, 52.258, -5.984, 52.4],
    [-4.276, 53.402, -4.68, 58.033, -3.633, 62.344],
    [-32.437, 62.252],
  ],
]
export const avenueTrees = [
  [-42.642, 57.513, 9.231, 0],
  [-40.192, 55.682, 8.723, 2],
  [-23.262, 61.637, 7.187, 1],
  [-18.058, 61.263, 10.608, 0],
  [-14.103, 61.156, 12.391, 1],
  [-9.664, 60.438, 13.125, 1],
  [-6.315, 58.581, 11.452, 0],
]
export const avenueBeds = [
  [-25.833, 61.164, 6.344, 1.056, 0.534, 2],
  [-12.607, 55.963, 3.168, 1.275, 0.628, 0],
]
// The timber line bends away from the pavement at the west end.
export const timber = [
  [-35.47, 57.91],
  [-34.04, 58.295],
  [-33.29, 58.39],
  [-32.57, 58.276],
  [-30.4, 57.56],
  [-23.96, 55.17],
]
export const seatDepth = 0.478
export const topY = 0.423
export const rails = timber.slice(1).map(([x1, z1], i) => {
  const [x, z] = timber[i],
    dx = x1 - x,
    dz = z1 - z,
    span = Math.hypot(dx, dz)
  return { x, z, dx, dz, span, c: dx / span, s: dz / span, yaw: Math.atan2(-dz, dx) }
})
// Use narrow overlapping boxes along the angled pieces. At its steepest
// point the extra strip outside the board is less than a shoe width.
export function edgeGuards(space) {
  for (const { x, z, dx, dz, span, c, s } of rails) {
    const steps = Math.ceil(span / 0.205)
    const w = Math.abs(dx) / steps + Math.abs(s) * seatDepth
    const d = Math.abs(dz) / steps + c * seatDepth
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps
      space.add(x + t * dx, z + t * dz, w, d, topY, 0, false, { promenade: true })
    }
  }
}

// Older saves can land in the new timber or a shifted tree. Preserve
// all other progress and look for the closest open ground on this walk.
export function recoverWalk(last, space) {
  if (!last || last.y !== 0 || !Number.isFinite(last.x) || !Number.isFinite(last.z)) return last
  if (!space.obstacle(last.x, last.z, last.y, 0.286)?.promenade) return last
  const step = Math.PI / 12
  for (let i = 1; i <= 18; i++) {
    for (let j = 0; j < 24; j++) {
      const x = last.x + 0.12 * i * Math.sin(j * step),
        z = last.z - 0.12 * i * Math.cos(j * step)
      if (space.canStand(x, z, 0, 0.37)) return { ...last, x, z }
    }
  }
  return last
}
const longRail = rails[rails.length - 1]
export const benchSeat = {
  x: longRail.x + longRail.dx / 2,
  z: longRail.z + longRail.dz / 2,
  sx: longRail.s,
  sz: -longRail.c,
  yaw: longRail.yaw,
}
export const benchMark = {
  x: benchSeat.x + 1.12 * benchSeat.sx,
  z: benchSeat.z + 1.12 * benchSeat.sz,
  y: 0,
  yaw: benchSeat.yaw,
  pitch: 0.061,
  pace: 3.32,
}
