import { T, V } from './kit.js'
import { reflector } from './bounce.js'
import { surveyQuay } from './quay-plan.js'
import { quaySurface } from './quay-surface.js'
import { Flashes } from './fixtures.js'
import { makePlates } from './quay-plates.js'
import { falloff } from './quay-maps.js'
import { WALK } from './quay-layout.js'

export function northQuay(g, parent, reflectSet, route, waves) {
  const plan = surveyQuay(route)
  const { atlas, walls, sites } = plan
  const spill = falloff(plan)
  const mirror = reflector(g, reflectSet, '潮生 · 路面积水')
  const U = g.world.air.uniforms
  const uniforms = {
    ...U,
    ...mirror.uniforms,
    ...makePlates(plan.signs),
    quayLights: { value: spill },
    quayReady: { value: U.quayTag.value === atlas.tag ? 1 : 0 },
    waves: { value: waves },
  }
  const surfaces = {}
  for (let kind of ['wall', 'glass', 'path']) surfaces[kind] = quaySurface(uniforms, kind)
  const root = new T.Group()
  root.name = '北岸 · 潮生里'
  reflectSet.add(root)
  const paths = new T.Group()
  paths.name = '北岸 · 石板路'
  parent.add(paths)
  const blocks = [],
    street = []
  let tris = 0
  for (const b of plan.blocks) {
    if (!b.size) continue
    const path = b.kind === 'path'
    const mesh = b.mesh(path ? paths : root, surfaces[b.kind], path ? -1 : b.kind === 'glass' ? 96 : 32)
    const sphere = mesh.geometry.boundingSphere
    const slot = { mesh, sphere, limit: b.limit + sphere.radius }
    tris += mesh.geometry.index.count / 3
    blocks.push(slot)
    if (path) street.push(slot)
  }
  const flashes = new Flashes()
  for (const lamp of plan.glow) flashes.add(...lamp)
  const halos = flashes.mount(root, uniforms, '灯晕 · 店招')
  const hub = V(157.9, 6, 154.8)
  const at = V(0, WALK, 0)
  const stats = {
    w: atlas.width,
    h: atlas.height,
    tag: atlas.tag,
    charts: atlas.list.length,
    pixels: atlas.area,
    signs: plan.signs.length,
    lamps: plan.lights.length,
    parts: blocks.length,
    triangles: tris,
  }
  // After upload, the GPU mesh and collision geometry are sufficient.
  // Release chart tables and intermediate vertex buffers.
  plan.blocks.length = 0
  atlas.list.length = 0
  return {
    root,
    paths,
    stats,
    uniforms,
    spill,
    mirror,
    walls,
    sites,
    update(g) {
      const c = g.camera.position
      const d = c.distanceTo(hub)
      root.visible = paths.visible = d < 658 && !g.clearSet
      if (!root.visible) return
      if (halos) halos.visible = d < 169
      for (let { mesh, sphere, limit } of blocks)
        mesh.visible = c.distanceToSquared(sphere.center) < limit * limit
    },
    wet(g) {
      const camera = g.camera,
        p = camera.position
      const dx = Math.max(0, Math.abs(p.x - 157.92) - 46.81)
      const dz = Math.max(0, Math.abs(p.z - 154.49) - 69.53)
      const near = dx * dx + dz * dz
      if (
        !paths.visible ||
        g.quality === 0 ||
        p.y > 18 ||
        near > 16 ** 2 ||
        (g.state.day === 0 && near > 3.5 ** 2) ||
        !street.some((o) => o.mesh.visible && g.frustum.intersectsSphere(o.sphere))
      ) {
        uniforms.bounceReady.value = 0
        return
      }
      at.x = p.x
      at.z = p.z
      mirror.draw(camera, at, undefined, g.quality === 2 ? 0.499 : 0.274)
    },
  }
}
