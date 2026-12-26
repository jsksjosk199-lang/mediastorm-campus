// The old two-shot remains the default. Choose a wider field for the
// surroundings without moving either person or the collision-tested camera.
export function framePair(shot, placement) {
  if (!placement) return { cam: shot.cam, lens: shot.lens }
  const lens = Math.max(10, Math.round((shot.lens * 17) / 28))
  const pitch = Math.atan2(0.553, shot.lens * 0.0691)
  const pairShift = placement === 1 ? 1 / 6 : -1 / 6
  return { cam: { ...shot.cam, pitch, pairShift }, lens }
}

// The sensor is always a centred 16:9 rectangle inside the viewport.
// Apply the same off-axis projection on a phone, the save buffer and a
// wide desktop. A third of the frame remains available for the location.
export function pairProjection(camera, shift) {
  if (!shift) {
    camera.updateProjectionMatrix()
    return
  }
  const a = camera.aspect
  camera.setViewOffset(a, 1, -shift * Math.min(a, 16 / 9), 0, a, 1)
}
