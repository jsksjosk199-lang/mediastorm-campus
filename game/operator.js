import { jacket, wrist, wheelGeometry, spindle } from './handwheel.js'
import { dashboard } from './cockpit.js'
import { rearview } from './roadoptics.js'
// A fictional, helmeted adult driver. Torso, wheel carrier and helmet are
// separate local transforms. Elbows follow a two-segment reach to each grip.
import { T, V, clamp } from './kit.js'
import {
  Coach,
  black,
  graphite,
  steel,
  carbon,
  chrome,
  leather,
  suede,
  add,
  ember,
  metal,
  sides,
} from './coach.js'
import { up, ink } from './stagecraft.js'
const suit = suede(0x383b42),
  cuff = leather(0x1d222c, 0.739),
  textile = suede(0x575e67)
const red = ink(0xe74a2e, 0, 0.64)
const shell = metal(0xd9ddde, 0.325),
  visor = metal(0x181e2c, 0.076)
const pivot = V(-0.391, 0.791, -0.446),
  axis = spindle
const helmetPos = V(-0.391, 1.083, 0.071)

function hat() {
  const b = new Coach()
  b.squash(V(0, 0.014, 0.015), 0.144, 0.148, 0.159, shell, 27, 17)
  b.squash(V(0, -0.052, -0.029), 0.141, 0.072, 0.157, shell, 21, 9)
  const surface = (s, t, r = 0.0) => {
    const a = (s - 0.5) * 2.85
    const w = Math.cos(t * 0.26 - 0.161)
    return V(
      (0.146 + r) * Math.sin(a) * w,
      -0.039 + t * 0.103 + 0.011 * Math.cos(a),
      0.012 - (0.179 + r) * Math.cos(a) * w,
    )
  }
  b.patch(
    22,
    6,
    (s, t) => surface(s, t),
    visor,
    (p) => p.clone().normalize(),
  )
  for (let k of sides) {
    b.hose(17, (s) => surface(s, k === 1 ? 1 : 0, 0.003), 0.0057, graphite)
    b.squash(V(k * 0.144, 0.012, -0.018), 0.011, 0.021, 0.021, black)
    b.squash(V(k * 0.155, 0.012, -0.018), 0.004, 0.009, 0.009, chrome)
    b.hose(
      17,
      (s) => {
        const a = s * 2.236 - 0.604
        return V(k * 0.069, 0.021 + 0.129 * Math.cos(a), 0.014 + 0.147 * Math.sin(a))
      },
      0.0091,
      red,
    )
    b.rod(V(0.089 * k, -0.064, -0.137), V(0.121 * k, -0.062, -0.111), 0.0081, graphite, 5)
  }
  b.squash(V(0, -0.066, -0.187), 0.058, 0.021, 0.006, carbon)
  b.squash(V(0, -0.112, 0.014), 0.116, 0.032, 0.121, cuff)
  b.hose(21, (s) => surface(s, 0.923, 0.003), 0.0034, ember)
  b.block(0, -0.081, -0.192, 0.047, 0.008, 0.013, black, 63)
  return b.geometry()
}
function torso() {
  const b = new Coach()
  b.squash(V(-0.391, 0.692, 0.093), 0.214, 0.291, 0.143, suit)
  b.squash(V(-0.391, 0.552, 0.039), 0.214, 0.143, 0.161, cuff)
  b.squash(V(-0.391, 0.887, 0.101), 0.105, 0.131, 0.084, cuff)
  for (let k of sides) {
    const root = V(-0.391 + k * 0.146, 0.843, 0.1)
    b.squash(root, 0.116, 0.091, 0.104, textile)
    const belt = (s) =>
      V(-0.391 + k * (0.043 + 0.081 * s), 0.572 + 0.329 * s, -0.056 + 0.024 * s + 0.09 * s ** 5)
    b.band(
      18,
      (s) => add(belt(s), -0.029),
      (s) => add(belt(s), 0.029),
      red,
      V(0, 0, -1),
    )
    b.beam(V(-0.391 + k * 0.121, 0.878, 0.034), V(-0.391 + k * 0.113, 0.809, 0.344), 0.06, 0.017, red)
    b.block(-0.391 + k * 0.11, 0.811, -0.042, 0.057, 0.041, 0.018, black)
    b.rod(V(-0.391 + k * 0.124, 0.51, 0.029), V(-0.391 + k * 0.146, 0.587, -0.411), 0.093, suit, 11)
    b.rod(V(-0.391 + k * 0.146, 0.587, -0.411), V(-0.391 + k * 0.133, 0.303, -0.714), 0.071, suit, 11)
  }
  b.block(-0.391, 0.564, -0.103, 0.091, 0.074, 0.036, steel)
  b.rod(V(-0.391, 0.721, -0.628), pivot, 0.047, cuff, 13)
  return b.geometry()
}

export function operator(parent, mat, g, environment, street, group) {
  const mount = (geo, name) => {
    const piece = new T.Mesh(geo, mat)
    piece.name = name
    piece.renderOrder = -8
    parent.add(piece)
    return piece
  }
  const body = mount(torso(), '六点式安全带')
  const helmet = mount(hat(), '封闭头盔')
  const wheel = mount(wheelGeometry(), '方向盘和双手')
  wheel.position.copy(pivot)
  helmet.position.copy(helmetPos)
  const sleeve = (upper) => mount(jacket(upper), '车手 · 袖')
  const arms = sides.map((k) => ({
    k,
    high: sleeve(true),
    low: sleeve(false),
    shoulder: V(-0.391 + k * 0.192, 0.852, 0.071),
  }))
  const to = V(),
    d = V(),
    elbow = V(),
    bend = V()
  function pose(part, a, b) {
    part.position.copy(a)
    d.subVectors(b, a)
    part.scale.y = d.length()
    part.quaternion.setFromUnitVectors(up, d.normalize())
  }
  const display = dashboard(parent, g)
  const reverse = rearview(parent, g, environment, street, group)
  function update(steer, pitch, roll, inside, speed, gear) {
    wheel.quaternion.setFromAxisAngle(axis, clamp(-steer * 6.4, -1.18, 1.18))
    for (const { k, high, low, shoulder } of arms) {
      to.copy(wrist(k)).applyQuaternion(wheel.quaternion).add(pivot)
      d.subVectors(to, shoulder)
      const len = d.length()
      d.normalize()
      bend.set(0.338 * k, -1, 0.073)
      bend.addScaledVector(d, -d.dot(bend)).normalize()
      elbow
        .copy(shoulder)
        .lerp(to, 0.49)
        .addScaledVector(bend, Math.sqrt(Math.max(0.005, 0.284 ** 2 - 0.25 * len * len)))
      pose(high, shoulder, elbow)
      pose(low, elbow, to)
    }
    helmet.visible = !inside
    reverse.active = inside
    helmet.rotation.set(-pitch * 0.79, clamp(-steer * 1.44, -0.48, 0.48), -0.43 * roll)
    display(speed, gear, inside)
  }
  return { update, wheel, helmet, body, reverse }
}
