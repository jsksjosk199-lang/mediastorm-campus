import { T, V, clamp } from './kit.js'
import { beadfield } from './beadfield.js'
import { operator } from './operator.js'
import {
  Coach,
  sides,
  black,
  graphite,
  steel,
  metal,
  carbon,
  alloy,
  chrome,
  light,
  stitch,
  add,
  ember,
} from './coach.js'
import { monocoque, greenhouse, axle, tire } from './coachwork.js'
import { taillights, nose } from './fascia.js'
import { runningGear } from './runninggear.js'
import { coachProbe } from './coachprobe.js'
import { finishcoat } from './finishcoat.js'
import { offset } from './traceway.js'

function seats(b) {
  for (let k of sides) {
    const x = k * 0.391
    b.squash(V(x, 0.375, 0.022), 0.264, 0.091, 0.279, black)
    b.squash(V(x, 0.681, 0.294), 0.251, 0.312, 0.103, black)
    b.squash(V(x, 0.97, 0.323), 0.183, 0.148, 0.084, graphite)
    b.squash(V(x, 0.968, 0.283), 0.145, 0.131, 0.073, stitch)
    for (let side of sides) {
      b.squash(V(x + side * 0.211, 0.691, 0.214), 0.073, 0.242, 0.119, carbon)
      b.squash(V(x + side * 0.199, 0.415, 0.071), 0.067, 0.092, 0.264, graphite)
      b.hosePath(
        [
          V(x + 0.224 * side, 0.523, 0.117),
          V(x + 0.224 * side, 0.758, 0.103),
          V(x + 0.197 * side, 0.841, 0.156),
        ],
        0.0043,
        ember,
      )
      b.rod(V(x + side * 0.098, 0.86, 0.296), V(x + side * 0.098, 0.976, 0.296), 0.0088, steel)
    }
  }
  // Sculpted instrument cowl and wheel, visible through the windscreen.
  b.squash(V(0, 0.681, -0.784), 0.801, 0.119, 0.253, black)
  b.block(0, 0.591, -0.687, 1.44, 0.283, 0.22, graphite)
  b.squash(V(-0.379, 0.794, -0.728), 0.237, 0.077, 0.196, black)
  b.block(0, 0.779, -0.563, 0.353, 0.172, 0.038, graphite, 63)
  b.block(0, 0.777, -0.54, 0.349, 0.163, 0.023, black, 63)
  b.squash(V(-0.385, 0.838, -0.664), 0.226, 0.041, 0.133, carbon)
  for (let k of sides) {
    // Padded door cap, speaker grille and the return under the glass.
    const side = V(k, 0, 0)
    b.squash(V(k * 0.713, 0.677, 0.011), 0.102, 0.116, 0.877, black)
    b.block(k * 0.657, 0.59, 0.015, 0.065, 0.194, 1.677, graphite, 63)
    b.hosePath(
      [V(k * 0.628, 0.709, -0.839), V(k * 0.595, 0.706, -0.39), V(k * 0.617, 0.699, 0.493)],
      0.007,
      metal(0x969090),
    )
    b.hosePath(
      [V(k * 0.623, 0.687, -0.821), V(k * 0.598, 0.682, -0.367), V(k * 0.614, 0.676, 0.476)],
      0.003,
      light(0x70a9fc, 0.531),
    )
    b.squash(V(k * 0.655, 0.762, -0.654), 0.085, 0.061, 0.161, graphite)
    b.block(k * 0.603, 0.751, -0.546, 0.106, 0.059, 0.047, black, 63)
    for (let j = -2; j <= 2; j++)
      b.block(k * 0.603, 0.75 + 0.009 * j, -0.519, 0.083, 0.002, 0.013, alloy, 63)
  }
  for (let n = 0; n < 12; n++) b.block(0.169 + 0.032 * n, 0.713, -0.563, 0.008, 0.063, 0.02, alloy, 63)
  for (let side of sides) b.hose(8, (s) => V(side * 0.706, 0.619, -0.543 + s * 1.384), 0.017, alloy)
}
export function vehicleGeometry(detail = true) {
  const b = new Coach(),
    windows = new Coach()
  monocoque(b, detail)
  greenhouse(b, windows, detail)
  if (detail) seats(b)
  taillights(b, detail)
  nose(b, detail)
  return {
    body: b.geometry(),
    glass: windows.geometry(),
    wheels: [runningGear(false, detail), runningGear(true, detail)],
  }
}

export function trackingCar(g, parent, route, street, waves, geo = vehicleGeometry(true)) {
  const paint = finishcoat(g.world.air.uniforms, waves)
  const group = new T.Group(),
    suspension = new T.Group(),
    wheels = []
  group.name = '运镜车 · LUMEN 07'
  group.add(suspension)
  parent.add(group)
  const driverRig = operator(suspension, paint.body, g, parent, street, group)
  const body = new T.Mesh(geo.body, paint.body),
    glass = new T.Mesh(geo.glass, paint.windows)
  body.name = '车身与座舱'
  glass.name = '曲面玻璃'
  body.renderOrder = -8
  glass.renderOrder = 53
  suspension.add(body, glass)
  for (let i of [0, 1]) {
    for (let k of sides) {
      const holder = new T.Group(),
        part = geo.wheels[i]
      const wheel = new T.Mesh(part.rim, paint.body),
        fixed = new T.Mesh(part.carrier, paint.body)
      holder.position.set(k * (i ? 0.865 : 0.852), tire, axle[i])
      holder.name = (i ? '后' : '前') + (k < 0 ? '左' : '右')
      holder.scale.x = k
      holder.add(wheel, fixed)
      group.add(holder)
      wheel.renderOrder = fixed.renderOrder = -7
      wheels.push({ i, k, wheel, fixed, holder })
    }
  }
  const matrix = new T.Matrix4()
  function place({
    s,
    side = 2.364,
    yaw = 0,
    roll = 0,
    pitch = 0,
    heave = 0,
    steer = 0,
    distance = s,
    brake = 0,
    blink = 0,
    driver = false,
    speed = 0,
    gear = 0,
  }) {
    const a = route.sample(s)
    group.position.copy(offset(a, side, -0.017))
    group.quaternion.setFromRotationMatrix(matrix.makeBasis(a.r, a.up, a.f.clone().negate()))
    group.rotateY(-yaw)
    suspension.position.y = heave
    suspension.rotation.set(pitch, 0, roll, 'ZXY')
    for (let { i, k, holder, wheel } of wheels) {
      holder.rotation.y = i ? 0 : -steer
      wheel.rotation.x = -distance / tire
    }
    driverRig.update(steer, pitch, roll, driver, speed, gear)
    paint.update(s, route, street, brake, blink, driver)
    street.cars[0].set(route.wrap(s), side, 1, 2.326)
    street.beams[0].set(0.71, 0.83, 1.05, 0.53 + brake * 1.421)
    group.updateMatrixWorld(true)
  }
  const wetGlass = beadfield(suspension, paint.body, g)
  const probe = coachProbe(g, parent, street, group, paint.uniforms)
  return { group, suspension, wheels, paint, body, glass, place, geo, probe, driverRig, wetGlass }
}
