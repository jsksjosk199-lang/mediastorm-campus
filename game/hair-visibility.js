import { Vector3, Vector4 } from 'three'
const point = new Vector3(),
  view = new Vector4()
export const minimumHairPixels = 48
// Reject a zero-strand pass before Three builds its transparent render list.
// On some Intel OpenGL paths even a zero-index overlay affected the next
// transparent batch. The front and reflected cameras can see different
// levels, so restore the parent's choice on return from a nested reflection.
export function gateHair(scene, actors) {
  const cache = new WeakMap(),
    levels = []
  const attached = new WeakSet()
  let depth = 0
  // A floor probe renders a short list in a separate scene. A car
  // uses another scene for its two velocity-independent portraits.
  // Share the stack so each nested camera starts from the actor's
  // actual visibility, even when the previous camera was farther away.
  function attach(scene) {
    if (attached.has(scene)) return
    attached.add(scene)
    const before = scene.onBeforeRender,
      after = scene.onAfterRender
    scene.onBeforeRender = function (renderer, world, camera) {
      before.apply(this, arguments)
      const parent = levels[depth - 1]
      if (parent) for (const layer of parent) layer.visible = true
      const hidden = levels[depth] ?? (levels[depth] = [])
      depth++
      renderer.getCurrentViewport(view)
      for (const a of actors) {
        const mesh = a?.mesh
        if ((!a?.group?.visible && !a?.silhouette) || !mesh?.visible) continue
        let layer = cache.get(mesh)
        if (!layer?.parent) {
          layer = mesh.getObjectByName('Silk')
          if (!layer) continue
          cache.set(mesh, layer)
        }
        if (!layer.visible || screenHeight(layer, camera, view.w) > minimumHairPixels) continue
        layer.visible = false
        hidden.push(layer)
      }
    }
    scene.onAfterRender = function () {
      const hidden = levels[--depth]
      for (const layer of hidden) layer.visible = true
      hidden.length = 0
      const parent = levels[depth - 1]
      if (parent) for (const layer of parent) layer.visible = false
      after.apply(this, arguments)
    }
  }
  attach(scene)
  return attach
}
export function screenHeight(layer, camera, height) {
  point.setFromMatrixPosition(layer.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
  return (
    (camera.projectionMatrix.elements[5] * height * 0.115) /
    (camera.isOrthographicCamera ? 1 : Math.max(0.04, -point.z))
  )
}
