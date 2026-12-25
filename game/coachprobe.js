// Local HDR environment for a moving clear coat. Visit the whole cube when
// the set or hour changes; while rolling distribute its faces over frames.
// The wet road has its own mirror, so an unlit proxy prevents feedback.
import { T, V } from './kit.js'
export function coachProbe(g, root, street, vehicle, uniforms) {
  const r = g.renderer
  const target = new T.WebGLCubeRenderTarget(192, {
    type: r.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    minFilter: T.LinearMipmapLinearFilter,
    magFilter: T.LinearFilter,
    generateMipmaps: true,
  })
  target.texture.name = '车漆 · 局部环境'
  const cube = new T.CubeCamera(0.207, 755, target)
  cube.coordinateSystem = r.coordinateSystem
  cube.updateCoordinateSystem()
  const scene = new T.Scene()
  const sky = g.world.air.dome.clone()
  const tar = new T.MeshBasicMaterial({ color: 0x302d2d, side: T.DoubleSide })
  for (const p of street.pieces) scene.add(new T.Mesh(p.geometry, tar))
  scene.add(sky)
  scene.children.push(root)
  let previous = -1,
    cursor = 0,
    since = -1
  const prior = V(9e5, 0, 0),
    p = V()
  uniforms.coatEnv.value = target.texture
  const order = [0, 1, 4, 5, 2, 3]
  function refresh(g, force = false) {
    if (!vehicle.visible || g.quality === 0) {
      uniforms.probeWeight.value = 0
      prior.set(9e5, 0, 0)
      return
    }
    p.copy(vehicle.position)
    p.y += 0.984
    const day = g.state.day,
      d = prior.distanceTo(p)
    if (!force && day === previous && d < 0.32 && Math.abs(g.t - since) < 0.4) return
    const count = force || d > 12 || day !== previous ? 6 : g.quality === 2 ? 2 : 1
    const old = r.getRenderTarget(),
      level = r.getActiveMipmapLevel(),
      face = r.getActiveCubeFace(),
      shadow = r.shadowMap.enabled
    try {
      prior.copy(p)
      since = g.t
      previous = day
      cube.position.copy(p)
      uniforms.coatOrigin.value.copy(p)
      cube.updateMatrixWorld()
      sky.position.copy(p)
      tar.color.set([0x4b5054, 0x3e3436, 0x171e27][day])
      r.shadowMap.enabled = false
      vehicle.visible = false
      for (let i = 0; i < count; i++) {
        const j = order[cursor]
        cursor = (cursor + 1) % 6
        target.texture.generateMipmaps = i === count - 1
        r.setRenderTarget(target, j)
        r.render(scene, cube.children[j])
      }
      uniforms.probeWeight.value = 1
    } finally {
      r.setRenderTarget(old, face, level)
      target.texture.generateMipmaps = true
      r.shadowMap.enabled = shadow
      vehicle.visible = true
    }
  }
  return { refresh, target, cube, scene }
}
