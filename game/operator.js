// A fictional, helmeted adult driver. Torso, wheel carrier and helmet are
// separate local transforms. Elbows follow a two-segment reach to each grip.
import { T, V, clamp, canvas, texture, txt, en, cn, TAU } from './kit.js'
import {
  Coach,
  black,
  graphite,
  steel,
  carbon,
  alloy,
  chrome,
  light,
  stitch,
  add,
  ember,
  metal,
  sides,
} from './coach.js'
import { up, ink } from './stagecraft.js'
const suit = ink(0x232830, 0, 0.86),
  cuff = ink(0x10131b, 1, 0.934),
  textile = ink(0x434753, 0, 0.739)
const red = ink(0xe74a2e, 0, 0.64)
const shell = metal(0xd9ddde, 0.325),
  visor = metal(0x181e2c, 0.076)
const pivot = V(-0.391, 0.791, -0.446),
  axis = V(0, 0.226, 1).normalize()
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

const handle = (k) => V(0.167 * k, 0.024, -0.005)
function controls() {
  const wheel = new Coach()
  const point = (t) => V(0.164 * Math.cos(t * TAU), 0.157 * Math.sin(t * TAU), -0.035 * Math.sin(t * TAU))
  wheel.hose(38, point, 0.0163, graphite, 8, axis, true)
  wheel.squash(V(), 0.067, 0.059, 0.044, black, 13, 11)
  for (let k of sides) {
    wheel.beam(V(0.012 * k, 0, 0), V(0.166 * k, -0.024, 0), 0.041, 0.029, alloy)
    wheel.beam(V(0.048 * k, -0.018, 0.014), V(0.129 * k, -0.031, 0.015), 0.009, 0.006, chrome)
    for (let j = 0; j < 3; j++)
      wheel.squash(V((0.076 + 0.017 * j) * k, -0.009, 0.022), 0.006, 0.006, 0.006, black, 7, 4)
    wheel.squash(add(handle(k), 0, 0.004, 0.026), 0.041, 0.061, 0.038, cuff)
    wheel.squash(add(handle(k), 0, 0.004, 0.051), 0.027, 0.044, 0.017, textile)
    for (let i = 0; i < 4; i++) {
      const p = add(handle(k), 0, 0.039 - 0.024 * i)
      wheel.hosePath(
        [
          add(p, k * 0.03, 0, 0.028),
          add(p, k * 0.028, 0, -0.005),
          add(p, 0.004 * k, -0.004, -0.021),
          add(p, -0.014 * k, -0.007, -0.009),
        ],
        i === 3 ? 0.0093 : 0.0113,
        cuff,
        6,
      )
      wheel.beam(add(p, 0.037 * k, 0, 0.019), add(p, 0.037 * k, 0, 0.002), 0.009, 0.0035, red)
    }
    wheel.squash(add(handle(k), k * -0.026, 0.017, 0.019), 0.018, 0.031, 0.017, cuff)
  }
  wheel.beam(V(), V(0, -0.146, 0.031), 0.034, 0.031, alloy)
  wheel.hose(4, (t) => point(0.243 + t * 0.014), 0.0177, red, 7)
  wheel.block(0, 0.005, 0.047, 0.015, 0.036, 0.004, metal(0xffb666))
  return wheel.geometry()
}

function lcd(parent) {
  const art = canvas(640, 232),
    p = art.getContext('2d')
  const tex = texture(art)
  tex.generateMipmaps = false
  tex.minFilter = T.LinearFilter
  const face = new T.Mesh(
    new T.PlaneGeometry(0.316, 0.142),
    new T.MeshBasicMaterial({ map: tex, toneMapped: false }),
  )
  parent.add(face)
  face.position.set(0, 0.78, -0.517)
  face.rotation.x = -0.082
  let prior = ''
  return (v = 0, gear = 0, night = 0) => {
    const speed = Math.round(Math.abs(v) * 3.6),
      k = speed + '-' + gear + '-' + night
    if (k === prior) return
    prior = k
    p.fillStyle = '#080c13'
    p.fillRect(0, 0, 640, 232)
    p.fillStyle = '#334251'
    p.fillRect(22, 21, 596, 13)
    p.fillStyle = '#fb6929'
    p.fillRect(22, 21, Math.min(596, 596 * (0.17 + speed / 243)), 13)
    txt(p, '' + speed, 307, 125, 151, '#fff', 'center', en, 700)
    txt(p, 'km/h', 434, 161, 24, '#a4b8c5', 'left', en, 500)
    txt(p, gear < 0 ? 'R' : gear === 0 ? 'N' : 'D' + gear, 92, 117, 58, '#f59043', 'center', en, 700)
    txt(p, 'CAM  01', 543, 105, 28, '#9aeade', 'center', en, 700)
    txt(p, 'L U M E N', 310, 207, 16, '#becbd3', 'center', en, 660)
    tex.needsUpdate = true
  }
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
  const wheel = mount(controls(), '方向盘和双手')
  wheel.position.copy(pivot)
  helmet.position.copy(helmetPos)
  function sleeve(upper) {
    const b = new Coach(),
      radius = upper ? 0.074 : 0.058
    b.rod(V(), V(0, 1, 0), radius, suit, 12, radius * 0.81)
    b.rod(V(0, 0.716, 0), V(0, 0.827, 0), radius * 0.903, upper ? red : textile, 12)
    b.squash(V(0, 0.02, 0), radius, 0.225, radius, suit, 11, 6)
    if (!upper) b.rod(V(0, 0.871, 0), V(0, 1, 0), radius * 0.846, cuff, 12, 0.043)
    return mount(b.geometry(), '车手 · 袖')
  }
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
  const display = lcd(parent)
  const reverse = rearview(parent, g, environment, street, group)
  function update(steer, pitch, roll, inside, speed, gear) {
    wheel.quaternion.setFromAxisAngle(axis, clamp(-steer * 6.4, -1.18, 1.18))
    for (const { k, high, low, shoulder } of arms) {
      to.copy(handle(k))
        .add(V(0, 0.0, 0.048))
        .applyQuaternion(wheel.quaternion)
        .add(pivot)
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
    display(speed, gear, inside ? 1 : 0)
  }
  return { update, wheel, helmet, body, reverse }
}

function rearview(parent, g, root, street, vehicle) {
  const holder = new T.Group(),
    base = new T.MeshBasicMaterial({ color: 0x111318 })
  holder.position.set(-0.083, 1.228, -0.254)
  holder.rotation.y = -0.493
  holder.rotation.x = 0.052
  parent.add(holder)
  const w = 0.236,
    h = 0.062
  const frame = new T.Mesh(new T.BoxGeometry(w + 0.012, h + 0.012, 0.026), base)
  const stem = new T.Mesh(new T.BoxGeometry(0.023, 0.068, 0.028), base)
  stem.position.set(0, 0.057, -0.015)
  const lens = new T.PlaneGeometry(w, h)
  const uv = lens.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i))
  const target = new T.WebGLRenderTarget(392, 104, {
    type: g.renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
  })
  const screen = new T.Mesh(lens, new T.MeshBasicMaterial({ map: target.texture, color: 0xeaf2ff }))
  screen.position.z = 0.0137
  holder.add(frame, stem, screen)
  const scene = new T.Scene()
  const sky = g.world.air.dome.clone()
  scene.add(sky)
  scene.children.push(root, ...street.pieces)
  const camera = new T.PerspectiveCamera(27, w / h, 0.13, 506)
  const p = V(),
    at = V(),
    r = g.renderer,
    ready = street.uniforms.bounceReady
  let time = -1
  return {
    active: false,
    render() {
      if (!this.active || !vehicle.visible || (Math.abs(g.t - time) < 0.036 && time >= 0)) return
      time = g.t
      const old = r.getRenderTarget(),
        save = r.shadowMap.enabled,
        mask = street.pieces.map((q) => q.visible),
        bounce = ready.value
      try {
        r.shadowMap.enabled = false
        p.set(0, 1.21, 2.384).applyMatrix4(vehicle.matrixWorld)
        at.set(0, 0.942, 17.913).applyMatrix4(vehicle.matrixWorld)
        sky.position.copy(p)
        camera.position.copy(p)
        camera.up.set(0, 1, 0).applyQuaternion(vehicle.quaternion)
        camera.lookAt(at)
        camera.updateMatrixWorld()
        vehicle.visible = false
        ready.value = 0
        for (const q of street.pieces) q.visible = true
        r.setRenderTarget(target)
        r.render(scene, camera)
      } finally {
        r.setRenderTarget(old)
        r.shadowMap.enabled = save
        street.pieces.forEach((q, i) => (q.visible = mask[i]))
        ready.value = bounce
        vehicle.visible = true
      }
    },
  }
}
