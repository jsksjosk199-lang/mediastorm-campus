// A hand survey of the phone shelf in the main building, 08:58–09:21.
// All dimensions below are estimates in millimetres. The real wall is
// photographed at a slant and the far end of the bottom shelf is occluded.
export const wallX = -9.534,
  wallZ = -12.205
export const upperRail = { x: -984, y: 1756, width: 650 }
const silver = 0xc8c8c5,
  shell = 0x181b22,
  ink = 0x15181e,
  fog = 0xd3d2cb,
  peach = 0xd9a7a3
// x relative to the rail centre, width, height, gauge, corner radius,
// rear finish, trim profile, colour of the aerial caps, toe-in and lean.
const group = [
  [-242, 68, 118, 12.4, 10.2, 0xd6d5d0, 'twoTone', 0x14171b, 0.04, 0.149],
  [-159, 67.3, 117, 13.1, 10.7, 0x1c1d20, 'convex', null, -0.039, 0.119],
  [-72.5, 64.8, 117, 12.9, 10.1, 0x1b1d22, 'convex', null, -0.024, 0.178],
  [8.7, 59.8, 116, 9.7, 8.8, 0x111315, 'glass', null, 0.011, 0.133],
  [92.4, 60.2, 117.4, 9.7, 8.8, 0x151618, 'glass', null, 0.031, 0.181],
  [168.9, 68.7, 139.2, 7.4, 10.4, 0xb1afb0, 'bands', 0xdfdfdc, 0.036, 0.129],
  [257.8, 81.2, 158.6, 7.9, 10.8, peach, 'bands', 0xf7e7db, 0.014, 0.106],
]
export const originalSet = group.map(([x, w, h, d, r, paint, style, band, yaw, lean], i) => ({
  x: x + upperRail.x,
  y: upperRail.y,
  w,
  h,
  d,
  r,
  paint,
  style,
  band,
  yaw,
  lean,
  serial: i + 1,
}))
// Read left to right on each rail. Receding, partially hidden phones
// on the bottom right are estimates. Dimensions are independent of brands.
const archive = [
  { x: -984, y: 1210, paint: [0xd6b990, silver, 0x369adb, 0xd0ac83, 0x62676d, 0x13151a] },
  { x: -328, y: 1210, paint: [silver, ink, peach, shell, 0xeceef1, fog] },
  { x: 328, y: 1210, paint: [silver, 0x25272c, 0xb4d8c7, ink, 0xf7b72e] },
  { x: -984, y: 664, paint: [0x303e37, 0x202426, 0xf1f1e9, 0xb6b2a0, 0xd9c0ab, 0xdde8ed] },
  { x: -328, y: 664, paint: [fog, 0xe3cbcb, 0x607fac, 0x597091, 0xe6e6de] },
  { x: 328, y: 664, paint: [0x9da0cf, 0xc8c9f0, 0xefeee3, shell, 0xb0c9c0] },
  { x: 984, y: 664, paint: [0x1a1c23, 0x545557, fog, silver, 0x4893c7] },
]
export const rails = [upperRail, ...archive.map(({ x, y }) => ({ x, y, width: upperRail.width }))]
export const display = [...originalSet]
for (const [row, { x, y, paint }] of archive.entries()) {
  const spacing = (upperRail.width - (row === 0 ? 26 : 51)) / paint.length
  for (const [j, col] of paint.entries()) {
    const big = row >= 3 || (row === 1 && (j === 2 || j === 4))
    const w = big ? (j % 3 === 1 ? 71.8 : 77.9) : row === 0 && j < 3 ? 59.2 : 67.6
    const h = w * (big ? 2.046 : 2.039)
    const style =
      row === 0
        ? 'bands'
        : row < 3
          ? j % 3
            ? 'pair'
            : 'single'
          : (row === 3 && j === 5) || row === 5 || row === 6
            ? 'pair'
            : 'array'
    display.push({
      x: x + (j + 0.5 - paint.length / 2) * spacing,
      y,
      w,
      h,
      d: big ? 8.4 : 7.92,
      r: big ? 11 : 9.6,
      paint: col,
      style,
      band: style === 'bands' ? (col > 0x999999 ? 0xe1d9d3 : 0x676461) : null,
      yaw: 0.029 * Math.sin(j * 8 + row),
      lean: 0.138 + 0.023 * Math.sin(j * 5.1 + row),
      serial: display.length + 1,
    })
  }
}
