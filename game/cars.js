import { T, V, Batch } from './kit.js'
import { updateDetail } from './display-level.js'
import { displayCast } from './display-cast.js'
import { pickup } from './exhibit.js'
import { roadster } from './roadster.js'

/** Static local environment captures. Only refresh the visible hall when its
 * daylight changes. The car is excluded from its own reflection. */
export function displayVehicle(W, truck, x, z, angle) {
  const b = new Batch(W.scene, truck ? '5号楼 · 银色展车' : '6号楼 · 红色展车')
  if (truck) pickup(b, x, z, angle)
  else roadster(W, b, x, z, angle)
  const group = b.finish(),
    materials = []
  for (const o of group.children) {
    if (!o.isInstancedMesh && o.material?.isMeshStandardMaterial && o.material.metalness > 0.19)
      materials.push(o.material)
  }
  const center = V(x, truck ? 1.353 : 1.198, z),
    bounds = new T.Sphere(center, truck ? 3.236 : 2.474)
  displayCast(W, group, center, bounds)
  const probeName = truck ? 'pickup' : 'red'
  let current = -1
  W.autos ??= []
  W.autos.push((G) => {
    const { renderer, light, camera, state, world, scene } = G
    const k = state.day,
      key = probeName + k
    updateDetail(group, center, G)
    if (current === k) return
    if (!world.env[key]) {
      if (
        G.quality === 0 ||
        camera.position.y > 10.63 ||
        !G.frustum.intersectsSphere(bounds) ||
        center.distanceToSquared(camera.position) > 478
      )
        return
      const omit = [
        group,
        world.pond,
        world.headlights,
        G.population.root,
        ...world.groves.filter((o) => !o.name.includes('展厅花园')),
      ]
      // Even the automatic doors get reflected, but omit animated characters.
      const remember = omit.map((o) => o.visible)
      const shadows = light.sun.shadow.needsUpdate
      let target
      const gen = new T.PMREMGenerator(renderer)
      try {
        light.sun.shadow.needsUpdate = false
        for (const o of omit) o.visible = false
        target = gen.fromScene(scene, 0.014, 0.084, 87, {
          position: center,
          size: G.quality === 2 || (__DEV__ && location.search.includes('bakeEnv')) ? 256 : 128,
        })
        world.env[key] = target
      } finally {
        gen.dispose()
        omit.forEach((o, i) => {
          o.visible = remember[i]
        })
        light.sun.shadow.needsUpdate = shadows
        light.dome.position.copy(camera.position)
      }
    }
    const target = world.env[key]
    if (!target) return
    current = k
    for (const m of materials) {
      if (m.userData.hallDaylight) {
        const sky = m.userData.hallDaylight.value
        if (k === 0) sky.set(1.05, 1.14, 1.24)
        else if (k === 1) sky.set(0.968, 0.563, 0.347)
        else sky.set(0.017, 0.027, 0.056)
      }
      m.envMap = target.texture
      m.envMapIntensity = (truck ? 1.966 : 1.153) * (m.transparent ? 0.878 : 1)
      m.needsUpdate = true
    }
  })
}
