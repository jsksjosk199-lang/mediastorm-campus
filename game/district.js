import { northQuay } from './quay.js'
import { panorama } from './panorama.js'
import { skyshow } from './skyshow.js'
import { shipping } from './shipping.js'
import { waterThrow } from './waterthrow.js'
import { rainfall } from './downpour.js'
import { roadcars } from './roadcars.js'
import { dayprint } from './dayprint.js'
import { T } from './kit.js'
import { construction, Flashes } from './fixtures.js'
import { streetmarks } from './streetmarks.js'
import { passage } from './passage.js'
import { bridges } from './bridges.js'
import { viaduct } from './viaduct.js'
import { traceway } from './traceway.js'
import { pavement } from './pavement.js'
import { river, swell } from './tide.js'
import { boulevard } from './boulevard.js'
import { banks } from './lands.js'
import { skyline } from './skyline.js'

export function district(g) {
  const { world: W, scene } = g
  const parent = new T.Group()
  parent.name = '外景 · 江岸追光'
  parent.userData.noBake = true
  scene.add(parent)
  const U = W.air.uniforms,
    route = traceway()
  const shade = dayprint(g)
  const reflectSet = new T.Group()
  parent.add(reflectSet)
  const ground = banks(reflectSet, U)
  const waves = swell()
  const water = river(g, parent, reflectSet, waves)
  const { plots, ...stats } = skyline(reflectSet, U, route)
  const street = pavement(g, parent, reflectSet, route, waves)
  const beams = construction(U),
    flashes = new Flashes()
  viaduct(reflectSet, beams, route, street, flashes)
  bridges(reflectSet, beams, route, flashes)
  passage(reflectSet, beams, route, flashes)
  streetmarks(reflectSet, beams, route, flashes, U)
  const sparks = flashes.mount(reflectSet, U, '灯晕 · 公路')
  const trees = boulevard(reflectSet, W, route)
  ground(plots, trees.sites)
  const wheel = panorama(reflectSet, U)
  const quay = northQuay(g, parent, reflectSet, route, waves)
  stats.quay = quay.stats
  shade.sync(reflectSet, trees, scene.children)
  const show = skyshow(reflectSet, U, beams)
  const ships = shipping(parent, reflectSet, U, waves)
  const traffic = roadcars(reflectSet, U, route, street)
  const rain = rainfall(parent, U, route, street)
  const spray = waterThrow(parent, U, route, traffic)
  stats.trees = trees.count
  W.reflectOmit.push(parent)
  return {
    route,
    parent,
    stats,
    water,
    waves,
    traffic,
    ships,
    wheel,
    quay,
    show,
    rain,
    spray,
    sparks,
    reflectSet,
    street,
    trees,
    shade,
    update(g, indoor = false) {
      const outside = !indoor || g.mode === 'drive'
      wheel.update(g)
      quay.update(g)
      shade.update(
        g,
        outside && (g.camera.position.z > 46 || g.mode === 'drive' || g.camera.position.y > 12),
      )
      show.update(g)
      trees.update(g)
      traffic.update(g, !outside)
      ships.update(g, outside && (g.camera.position.z > 105 || g.camera.position.y > 10))
      g.vehicle?.probe.refresh(g)
      g.vehicle?.driverRig.reverse.render()
      const near = route.nearest(g.camera.position.x, g.camera.position.z)
      rain.update(g, near)
      spray.update(g)
      street.update(g, near)
      quay.wet(g)
      water.update(g, outside && (g.camera.position.y > 13 || g.camera.position.z > 117))
    },
  }
}
