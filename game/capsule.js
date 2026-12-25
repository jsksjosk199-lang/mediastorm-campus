import { T, V } from './kit.js'
import { Faces } from './stagecraft.js'
import { powder, stripLED, capsule } from './rim-light.js'
import { WHEEL, carrier } from './landing-wheel.js'

const ivory = powder(0xece2d2, 0.531, 0.918, 1),
  ruby = powder(0xb62b23, 0.418, 0.697, 1)
const graphite = powder(0x1a2227, 0.73, 0.886, 0.53),
  chrome = powder(0x908f86, 0.835, 0.897, 0.379)
const ebony = powder(0x313a3a, 0.313, 0.573, 1),
  upholstery = powder(0x7c4435, 0.161, 0.907, 1)
const window = capsule(0x395058)
const cove = stripLED(0xffc482, 1.96),
  edge = stripLED(0xff7951, 3.94)
const floor = -WHEEL.floor
const ring = [
  [-0.526, -1.311],
  [0.526, -1.311],
  [1.006, -1.159],
  [1.268, -0.782],
  [1.268, 0.782],
  [1.006, 1.159],
  [0.714, 1.311],
  [-0.714, 1.311],
  [-1.006, 1.159],
  [-1.268, 0.782],
  [-1.268, -0.782],
  [-1.006, -1.159],
]
function perimeter(b, a, r, h, q, metal, complete = false) {
  const p = (i, y, s) => V(ring[i][0] * s, y, ring[i][1] * s)
  for (let i = 0; i < ring.length; i++) {
    let k = (i + 1) % ring.length
    if (i || complete) b.face(p(k, a, r), p(i, a, r), p(i, h, q), p(k, h, q), metal)
  }
}
function lid(b, h, q, m, down = false) {
  const v = ring.map(([x, z]) => V(x * q, h, z * q))
  if (!down) v.reverse()
  for (let i = 1; i < v.length - 1; i++) b.tri(v[0], v[i], v[i + 1], m)
}
function door(b, g, s) {
  const a = s < 0 ? -0.52 : 0.001
  const A = (x, h) => V(a + x, h, -1.313)
  g.face(A(0.513, floor + 0.307), A(0.011, floor + 0.307), A(0.011, -0.588), A(0.513, -0.588), window)
  b.block(a + 0.262, floor + 0.152, -1.31, 0.519, 0.296, 0.034, ruby, 63)
  for (const x of [0.014, 0.51]) b.block(a + x, -1.546, -1.312, 0.033, 1.94, 0.038, graphite, 63)
  b.block(a + 0.259, -1.466, -1.312, 0.516, 0.032, 0.04, chrome, 63)
  b.block(a + 0.26, -0.569, -1.312, 0.513, 0.035, 0.042, graphite, 63)
}
function body(hull, glass, detailed = false) {
  const p = (i, y) => V(ring[i][0], y, ring[i][1])
  // The carriage hangs below a common transverse axle. Curved corners
  // leave enough space for adjacent cars to pass under the wheel at speed.
  const z = V(0, 0, 1),
    span = (d, x = 0, y = 0) => V(x, y, d)
  hull.rod(span(-1.76), span(1.76), 0.083, graphite, 7)
  for (const s of [-1, 1]) {
    hull.beam(span(s * 1.041, 0, -0.059), span(s * 0.751, -0.711, -0.459), 0.115, 0.122, chrome, z)
    hull.beam(span(s * 1.041, 0, -0.059), span(s * 0.751, 0.711, -0.459), 0.115, 0.122, chrome, z)
  }
  perimeter(hull, -0.294, 0.661, -0.393, 1.006, ivory, true)
  lid(hull, -0.294, 0.661, chrome)
  perimeter(hull, -0.393, 1.006, -0.468, 1.014, ivory, true)
  perimeter(hull, -0.468, 1.014, -0.511, 1.012, cove, true)
  perimeter(hull, -0.511, 1.012, -0.566, 1, graphite, true)
  lid(hull, -0.552, 0.996, ivory, true)
  perimeter(hull, -2.556, 0.926, floor, 1, graphite, true)
  perimeter(hull, floor, 1, -2.24, 1.008, ruby, !detailed)
  perimeter(hull, -2.24, 1.008, -2.176, 1.006, edge, !detailed)
  perimeter(hull, -2.176, 1.006, -2.113, 1, ivory, !detailed)
  lid(hull, floor, 1, ebony)
  lid(hull, -2.556, 0.923, ruby, true)
  perimeter(glass, -2.113, 1, -0.565, 1, window, !detailed)
  for (let i = 0; i < ring.length; i++) {
    if (!detailed && (i === 2 || i === 5 || i === 8 || i === 11)) continue
    const a = p(i, -2.161),
      b = p(i, -0.524)
    hull.beam(a, b, 0.059, 0.063, graphite)
  }
  if (!detailed) return
  for (const s of [-1, 1]) {
    // Enamel lip and the two suspension brackets above the roof.
    hull.block(0, -0.281, s * 0.789, 1.333, 0.074, 0.151, ivory, 63)
    hull.block(0, -0.167, s * 1.019, 0.163, 0.244, 0.112, chrome, 63)
    hull.rod(V(0, 0, s * 0.894), V(0, 0, s * 1.173), 0.115, chrome, 10)
    // Hinged join covers and the rubber step.
    for (const y of [-0.487, -2.228]) {
      hull.block(0, y, s * 1.337, 0.177, 0.108, 0.132, graphite, 63)
      hull.block(0, y, s * 1.405, 0.077, 0.061, 0.009, chrome, 63)
    }
  }
  hull.block(0, -2.519, -1.349, 1.068, 0.082, 0.133, graphite, 63)
  for (let i = 1; i < ring.length; i++) {
    const j = (i + 1) % ring.length
    const a = p(i, -2.376),
      b = p(j, -2.376)
    for (let u of [-0.061, 0.062]) {
      const offset = V(1.015, 1, 1.015)
      hull.beam(
        a
          .clone()
          .multiply(offset)
          .add(V(0, u, 0)),
        b
          .clone()
          .multiply(offset)
          .add(V(0, u, 0)),
        0.024,
        0.016,
        chrome,
      )
    }
  }
  // Handrails, two timber-trimmed seats, anti-slip floor ribs and a small
  // illuminated ceiling. Omit the bottom of the arm rests where hidden.
  for (let i = 1; i < ring.length; i++) {
    const k = (i + 1) % ring.length
    hull.rod(
      p(i, -1.51).multiply(V(0.938, 1, 0.946)),
      p(k, -1.51).multiply(V(0.938, 1, 0.946)),
      0.019,
      chrome,
      8,
    )
    hull.beam(p(i, -2.124), p(k, -2.124), 0.057, 0.054, graphite)
    hull.beam(p(i, -0.579), p(k, -0.579), 0.071, 0.041, ebony)
  }
  for (const s of [-1, 1]) {
    hull.block(s * 1.007, -2.306, 0, 0.412, 0.402, 1.738, ebony, 63)
    hull.block(s * 0.98, -2.061, 0, 0.529, 0.119, 1.696, upholstery, 63)
    hull.block(s * 0.958, -2.122, 0, 0.55, 0.052, 1.687, chrome, 63)
    for (let k = -3; k <= 3; k++)
      hull.block(s * 0.979, -1.992, k * 0.23, 0.497, 0.042, 0.219, upholstery, 63)
    hull.beam(V(s * 1.142, -2.061, 0), V(s * 1.198, -1.726, 0), 1.71, 0.087, upholstery)
    hull.block(s * 0.693, -0.574, 0, 0.093, 0.022, 1.637, cove, 63)
    hull.block(s * 0.698, -0.555, 0, 0.136, 0.022, 1.711, chrome, 63)
    for (let i = 0; i < 11; i++)
      hull.block(s * (0.034 + i * 0.058), floor + 0.004, 0, 0.022, 0.008, 2.344, graphite)
  }
  hull.block(0, -0.558, 0, 0.697, 0.009, 0.894, ivory, 63)
  hull.block(0.867, -1.397, -1.174, 0.088, 0.092, 0.142, graphite, 63)
  hull.block(0.867, -1.391, -1.098, 0.054, 0.047, 0.016, stripLED(0x46e7bb, 0.52), 63)
}

function part(b, m, name, order = 51) {
  const o = new T.Mesh(b.geometry(), m)
  o.name = name
  o.renderOrder = order
  return o
}
export function cabinSet(root, metal, glass) {
  const simple = new Faces(),
    solid = new Faces(),
    pane = new Faces()
  body(simple, simple)
  body(solid, pane, true)
  const fleet = new T.InstancedMesh(simple.geometry(), metal, WHEEL.cars - 1)
  fleet.instanceMatrix.setUsage(T.DynamicDrawUsage)
  fleet.boundingSphere = new T.Sphere(V(), WHEEL.r + 3.41)
  fleet.name = '观景舱 · 轮周'
  fleet.renderOrder = 51
  const close = new T.Group()
  close.name = '观景舱 · 内部'
  close.add(part(solid, metal, '乘客厢'), part(pane, glass, '连续舷窗', 205))
  const doors = []
  for (let s of [-1, 1]) {
    const a = new Faces(),
      b = new Faces()
    door(a, b, s)
    const d = new T.Group()
    d.add(part(a, metal, '移门'), part(b, glass, '舱门玻璃', 205))
    doors.push(d)
    close.add(d)
  }
  // Close cabins share one instanced interior including seats. The
  // active cabin alone carries movable doors for boarding.
  const closed = new Faces(),
    tint = new Faces()
  body(closed, tint, true)
  for (const s of [-1, 1]) door(closed, tint, s)
  const dense = (b, m, name, order) => {
    const o = new T.InstancedMesh(b.geometry(), m, WHEEL.cars - 1)
    o.boundingSphere = fleet.boundingSphere
    o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    o.name = name
    o.renderOrder = order
    root.add(o)
    return o
  }
  const carsNear = dense(closed, metal, '临近舱体', 51)
  const paneNear = dense(tint, glass, '临近舷窗', 206)
  const cars = Array.from({ length: WHEEL.cars }, () => ({}))
  const m = new T.Matrix4()
  root.add(fleet, close)
  function update(rim, view) {
    let low = Infinity,
      pick = rim.board
    for (let i = 0; i < cars.length; i++) {
      const p = carrier(i, rim.turn, rim.speed, rim.acceleration, cars[i])
      if (rim.mode !== 'free') continue
      const d = (view.x - WHEEL.x - p.x) ** 2 + (view.y - WHEEL.y - p.y + 1.427) ** 2
      if (d < low) {
        pick = i
        low = d
      }
    }
    let j = 0,
      k = 0
    for (let i = 0; i < cars.length; i++) {
      const { roll, x, y } = cars[i]
      if (i === pick) {
        close.position.set(x, y, 0)
        close.rotation.z = roll
      } else {
        m.makeRotationZ(roll).setPosition(x, y, 0)
        const d = (view.x - WHEEL.x - x) ** 2 + (view.y - WHEEL.y - y + 1.45) ** 2 + (view.z - WHEEL.z) ** 2
        if (d < 23 * 23) {
          carsNear.setMatrixAt(k, m)
          paneNear.setMatrixAt(k++, m)
        } else fleet.setMatrixAt(j++, m)
      }
    }
    doors[0].position.x = -rim.gap * 0.489
    doors[1].position.x = rim.gap * 0.489
    fleet.count = j
    carsNear.count = paneNear.count = k
    carsNear.visible = paneNear.visible = !!k
    if (k) carsNear.instanceMatrix.needsUpdate = paneNear.instanceMatrix.needsUpdate = true
    fleet.instanceMatrix.needsUpdate = true
  }
  return { fleet, carsNear, paneNear, close, doors, update }
}
