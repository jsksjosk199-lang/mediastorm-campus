import { T } from './kit.js'
// Two render lists share the actual outdoor meshes. Long shots to the north
// still see the campus. The stage interiors and the crew simulation are
// suspended while the camera unit is on location.
export function waterfront(g) {
  const far = new T.Scene(),
    near = new T.Scene()
  const exterior =
    /主体结构|侧高窗|自动移门|玻璃厂房|廊顶天窗|金属立面|天窗|^水院 · 门廊|^园区 · |^街道与河面|^庭院 · |^树林 · |^远景 · /
  const base = g.scene
  far.userData.distant = true
  far.children.push(g.light.dome, g.district.parent)
  // All primary passes share fog and the campus light layout. Crossing
  // back into view of the gate then needs no new car or road programs.
  for (const o of base.children) {
    if (o.isLight || o.type === 'Object3D') far.children.push(o)
    if (o.isLight || o.type === 'Object3D' || far.children.includes(o) || exterior.test(o.name))
      near.children.push(o)
  }
  far.environment = near.environment = base.environment
  far.fog = near.fog = base.fog
  return (eye) => {
    far.environmentIntensity = near.environmentIntensity = base.environmentIntensity
    return eye.z < 236 && Math.abs(eye.x) < 352 ? near : far
  }
}

export function renderExterior(g, scene) {
  const c = g.camera
  g.frustum.setFromProjectionMatrix(
    g.cameraMatrix.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse),
  )
  g.world.moveStreet?.(g.t, c.position, false)
  g.light.update(g.t, c)
  g.district.update(g, false)
  // Keep the cached campus map out of sight, never overwrite it with the
  // empty list of casters in the distant-only scene.
  const sun = g.light.sun.shadow,
    update = sun.needsUpdate
  if (sun.map && scene.userData.distant) sun.needsUpdate = false
  g.filmScene = scene
  try {
    return g.composite()
  } finally {
    g.filmScene = null
    if (scene.userData.distant && update) sun.needsUpdate = true
  }
}
