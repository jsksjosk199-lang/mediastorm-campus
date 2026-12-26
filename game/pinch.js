// Close-up camera assistant. Same MakeHuman hand, 15 articulated joints and
// nail coordinates as the full-body crew. Units in the grip fits are mm.
// Each basis places the midpoint between two pads at the object origin.
// Film label, loose card and protective sleeve each have a different fit.
import { T, V } from './kit.js'
import { Rig } from './rig.js'
import { hand } from './hands.js'

export const grips = [
  {
    width: 0.38,
    bends: [
      -0.1040692, -0.9547151, 0.3955293, -0.4540812, -0.9669825, 0.2785716, -0.1812561, -0.5423716,
      -0.2310688, -0.4798649, 0.0984462, -0.2908356, -0.1867748, 0.0037565, -0.9295864, -0.0823708,
      -0.0277616, -0.3016814,
    ],
    pivot: [-36.1412, -106.25319, 49.44001],
    basis: [
      0.37533859, -0.48928147, -0.78722588, -0.62463082, -0.76101853, 0.17517744, -0.68480456, 0.4259747,
      -0.59125991,
    ],
  },
  {
    width: 5.24,
    bends: [
      -0.129556, -0.9329407, 0.270217, -0.4092889, -0.98, 0.2986407, -0.0971444, -0.639198, -0.2192648,
      -0.48, 0.1035748, -0.254902, -0.1548264, 0.0100376, -0.9386076, -0.0738225, -0.0208053, -0.4162119,
    ],
    pivot: [-36.60946, -107.22335, 46.81049],
    basis: [
      0.39468001, -0.48294194, -0.78166155, -0.60674105, -0.77584746, 0.17299138, -0.68999492, 0.40598991,
      -0.59923218,
    ],
  },
  {
    width: 10.24,
    bends: [
      -0.1288812, -0.9459023, 0.2824366, -0.467922, -0.9695727, 0.2886328, -0.1482203, -0.5856194,
      -0.2330569, -0.4745559, 0.121056, -0.216393, -0.1591898, 0.0138083, -0.911723, -0.0822252, -0.0189945,
      -0.389912,
    ],
    pivot: [-37.14096, -106.12305, 48.9634],
    basis: [
      0.35043552, -0.48690231, -0.80007567, -0.64966877, -0.74168978, 0.16681354, -0.67462985, 0.46132679,
      -0.57623967,
    ],
  },
  {
    width: 8.784,
    bends: [
      -0.1248895, -0.9468011, 0.300307, -0.4658675, -0.9684698, 0.2868281, -0.1557987, -0.5787979,
      -0.2327305, -0.4738326, 0.1181897, -0.226852, -0.1625981, 0.0124702, -0.9146335, -0.083143,
      -0.0203875, -0.376286,
    ],
    pivot: [-37.00159, -106.20001, 49.07904],
    basis: [
      0.35310791, -0.48725912, -0.79868226, -0.64705055, -0.74377724, 0.16769318, -0.67575172, 0.45757401,
      -0.57791491,
    ],
  },
]
const bends = [
  [-0.415, 0.058, -0.56, -0.09, 0.04, -1.16, -0.03, 0, -0.612],
  [-0.364, 0.052, -0.815, -0.08, 0.05, -1.35, -0.01, 0, -0.697],
  [-0.345, 0.093, -1.011, 0, 0.061, -1.44, 0, 0, -0.767],
]
function palm(m, s) {
  const setup = { f: false, skin: 0xd5a184 }
  const arm = 'elbow' + s
  m.bone(arm, null, 0, 0, 0)
  m.bone('hand' + s, arm, 0, 0, 0)
  hand(m, setup, s, 0, 0, 0)
  m.use(arm)
  // Join a bare forearm to the original 22-point wrist loop. The operator
  // wears a short-sleeved shirt in the wide angle, so a separate sleeve
  // would jump into view at the cut. Keep the actual hand as the first ring.
  const edges = new Map()
  for (let k = 0; k < m.i.length; k += 3) {
    for (let j = 0; j < 3; j++) {
      const a = m.i[k + j],
        b = m.i[k + ((j + 1) % 3)]
      if (!edges.delete(b * 65536 + a)) edges.set(a * 65536 + b, [a, b])
    }
  }
  const rim = new Map(edges.values())
  if (rim.size < 12) throw Error('wrist topology')
  const ring = []
  let at = rim.keys().next().value
  for (let j = 0; j < rim.size; j++) {
    ring.push(at)
    at = rim.get(at)
  }
  // Restore the skin margin tucked under a normal costume cuff.
  for (let i = 0; i < m.n; i++) {
    const k = i * 3
    const y = (m.v[k + 1] * 1000) / 0.898
    const flare = Math.min(1, Math.max(0, (y + 11) / 43))
    if (!flare) continue
    m.v[k] = m.v[k] / (1 - 0.317 * flare) - 0.010776 * flare * s
    m.v[k + 2] /= 1 - 0.317 * flare
    const fade = 1 - 0.174 * Math.min(1, Math.max(0, (y - 7) / 36))
    for (let j = 0; j < 3; j++) m.c[k + j] /= fade
  }
  const outline = ring.map((i) => Math.atan2(m.v[3 * i + 2] / 0.026, (m.v[3 * i] * s + 0.011) / 0.024))
  const skin = new T.Color(setup.skin)
  const tint = new T.Color()
  let previous = ring
  for (const [y, rx, rz, cx, cz] of [
    [53, 25.4, 28.5, -11.1, 0.4],
    [63, 26.1, 29.2, -11, 0.3],
    [80, 28.4, 31, -11.3, 0.4],
    [102, 30.7, 33.9, -11.8, 0.7],
    [132, 34.1, 37.1, -12.6, 0.8],
    [162, 37.8, 40.5, -13, 1],
    [201, 40.2, 43.2, -12.6, 1.1],
    [236, 41.2, 44.1, -12.7, 1.2],
    [273, 39.2, 42.9, -13, 1.6],
    [297, 38.7, 41.1, -13, 1.5],
    [360, 39.2, 40.8, -14, 1.8],
    [422, 45, 45, -15, 1.5],
  ]) {
    const level = []
    for (let j = 0; j < ring.length; j++) {
      const a = outline[j] - (0.115 * (y - 43)) / 230
      const form =
        1 +
        0.048 * Math.cos(2.13 * a - y * 0.004) +
        0.031 * Math.sin(3 * a + y * 0.017) +
        0.015 * Math.cos(6 * a + y * 0.021)
      const tendon = 0.74 * Math.cos(7 * a) * Math.max(0, 1 - y / 160)
      const x = cx + (rx * form + tendon) * Math.cos(a)
      const z = cz + rz * form * Math.sin(a)
      level.push(m.n)
      tint.copy(skin).multiplyScalar(0.987 + 0.052 * Math.cos(a) + 0.017 * Math.sin(4 * a + 0.02 * y))
      m.vert(x * s, y, z, tint)
    }
    for (let j = 0; j < level.length; j++) {
      const k = (j + 1) % level.length
      m.i.push(previous[k], previous[j], level[j], level[j], level[k], previous[k])
    }
    previous = level
  }
  for (let j = 1; j < previous.length - 1; j++) m.i.push(previous[0], previous[j], previous[j + 1])
}
export function gripHand(surface, s = 1) {
  const m = new Rig()
  palm(m, s)
  const mesh = m.finish()
  mesh.name = '跟机 · 手部'
  mesh.frustumCulled = false
  // Only the dynamic hand surface is needed. Don't reserve a face atlas tile.
  const textile = new Uint16Array(m.n * 4)
  // A triangle spanning two material IDs samples all intermediate shaders.
  // Give the bare forearm the same ID as the hand. The default zero xyz
  // puts these vertices beyond the fingertip detail area.
  for (let j = 3; j < textile.length; j += 4) textile[j] = 65535
  for (const { start, marks } of m.hands)
    for (let i = 0, j = start * 4; i < marks.length; i += 3, j += 4) {
      textile[j] = marks[i]
      textile[j + 1] = marks[i + 1]
      textile[j + 2] = marks[i + 2]
    }
  mesh.geometry.setAttribute('textile', new T.Uint16BufferAttribute(textile, 4, true))
  mesh.geometry.setAttribute('occlusion', new T.Uint8BufferAttribute(new Uint8Array(m.n * 2), 2, true))
  mesh.geometry.setAttribute('follicle', new T.Uint16BufferAttribute(new Uint16Array(m.n * 4), 4, true))
  if (surface) mesh.material = surface
  const mount = new T.Group()
  mount.add(mesh)
  const q = new T.Matrix4()
  const group = m.b,
    fingers = Array.from(
      { length: 15 },
      (_, i) => group['digit' + s + '_' + Math.floor(i / 3) + '_' + (i % 3)],
    )
  const offset = V()
  let last = -1
  function pinch(slot, open = 0) {
    const p = grips[slot]
    if (last !== slot) {
      const r = p.basis
      // Reflect both spaces together so the wrist rotation stays proper.
      q.set(r[0], s * r[1], s * r[2], 0, s * r[3], r[4], r[5], 0, s * r[6], r[7], r[8], 0, 0, 0, 0, 1)
      mesh.quaternion.setFromRotationMatrix(q)
      const v = p.pivot
      offset.set(-s * v[0] * 0.001, -v[1] * 0.001, -v[2] * 0.001)
      mesh.position.copy(offset).applyQuaternion(mesh.quaternion)
      last = slot
    }
    for (let i = 0; i < 15; i++) {
      const k = i < 6 ? i * 3 : (i % 3) * 3
      const a = i < 6 ? p.bends : bends[Math.floor(i / 3) - 2]
      const flex = i === 0 ? -0.131 : i === 3 ? 0.211 : i % 3 === 1 ? 0.094 : 0
      fingers[i].rotation.set(
        a[k] + (i === 0 ? 0.098 * open : 0),
        s * a[k + 1],
        s * (a[k + 2] + open * flex),
      )
    }
  }
  // When a hand wraps all the way round a prop, pinning two pads gives
  // the wrong wrist direction. These poses keep the four fingers behind
  // the prop while the thumb travels independently on the front.
  const a = new T.Quaternion()
  const b = new T.Quaternion()
  function follow(root, from, to = from, u = 0, tip0, tip1, amount = 0) {
    if (mount.parent !== root) root.add(mount)
    mount.visible = true
    mount.position.set(0, 0, 0)
    mount.quaternion.identity()
    last = -1
    const mix = (i) => (from[i] + u * (to[i] - from[i])) * 0.00001
    mesh.position.set(s * mix(0), mix(1), mix(2))
    function read(q, r) {
      return q.set(r[3], s * r[4], s * r[5], r[6]).normalize()
    }
    mesh.quaternion.slerpQuaternions(read(a, from), read(b, to), u)
    const joint = (k) =>
      k < 3 * 3 && tip0 ? (tip0[k] + (tip1[k] - tip0[k]) * amount) * 0.00001 : mix(k + 7)
    for (let i = 0; i < 15; i++) {
      const k = i * 3
      fingers[i].rotation.set(joint(k), s * joint(k + 1), s * joint(k + 2))
    }
  }
  pinch(1)
  return {
    follow,
    mount,
    mesh,
    pinch,
    release() {
      mesh.geometry.dispose()
      mesh.skeleton.dispose()
      mount.removeFromParent()
    },
  }
}
