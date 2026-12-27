// Metres and seconds for the two stools facing the south end of the island.
// A stool is stowed again before movement resumes in the room.
export const islandCentre = 19.445
export const stoolOffset = 1.146 * 0.933
export const slotZ = 0.122
export const railTravel = 1.054
export const hubRadius = 0.034
export const seatTop = 0.445
export const gripLevel = 0.372
export const gripZ = 0.261
export const gripX = -0.061
export const bodyCut = 1.363
export const seatedAt = bodyCut + 1.248
export const stoolX = (side) => islandCentre + side * stoolOffset
export const fullZ = slotZ + railTravel
export function stepAt(t, a, b) {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return u * u * u * (10 + u * (6 * u - 15))
}

export function pullAt(t) {
  const grip = stepAt(t, 0.006, 0.226) - stepAt(t, 1.067, 1.341)
  const travel = railTravel * stepAt(t, 0.239, 1.051)
  return {
    grip,
    travel,
    wheel: travel / hubRadius,
    z: slotZ + travel,
    cut: t >= bodyCut,
    bend: Math.min(1, Math.max(0, (t - bodyCut) / (seatedAt - bodyCut))),
  }
}

// A wider monitor shouldn't expose the join at the end of the arm.
// Frame each handheld still from the hand path and the back of the drawer.
export function pullLens(t, aspect) {
  const w = stepAt(t, 0.12, 1.32)
  const fov =
    (360 / Math.PI) *
    Math.atan(Math.tan(Math.PI / 8) * Math.min(1, 1.78 / aspect) * Math.max(1, 0.865 / aspect))
  return [
    -0.282 - 0.1 * w,
    0.757 + 0.195 * w,
    0.806 + 0.008 * w,
    -0.016 + 0.002 * w,
    0.326 + 0.014 * w,
    0.17 - 0.103 * w,
    fov,
  ]
}
