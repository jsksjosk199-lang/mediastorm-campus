import { T, V, lerp, TAU } from './kit.js'
import { up, right } from './stagecraft.js'
import {
  Coach,
  rubber,
  steel,
  alloy,
  metal,
  chrome,
  black,
  carbon,
  graphite,
  wheel,
  carbonDisk,
  light,
  seam,
  add,
  sign,
} from './coach.js'
import { tire } from './coachwork.js'

const satin = metal(0x74787e, 0.219)
const gunmetal = metal(0x353840, 0.278)
const anodised = metal(0xd9320b, 0.366)
const paint = metal(0xee5011, 0.38)
const point = (x, r, a) => V(x, Math.cos(a) * r, Math.sin(a) * r)

// A wheel spins around its local X axis. The caliper and tie rod stay fixed
// in the steering carrier; only the rotor, valve, rim and tyre roll.
export function runningGear(wide = false, detail = true) {
  const b = new Coach(),
    u = new Coach()
  const breadth = wide ? 0.151 : 0.138
  const ring = (profile, skin, n = detail ? 48 : 26, tex = false) => {
    const m = profile.length - 1
    b.patch(
      n,
      m,
      (s, t, i, j) => {
        const [x, r] = profile[j]
        return point(x * breadth, r, s * TAU)
      },
      skin,
      (p, s) => V(0, Math.cos(s * TAU), Math.sin(s * TAU)),
      true,
      false,
      tex ? (s, t) => [s, 1 - t] : null,
    )
  }
  ring(
    [
      [-0.989, 0.249],
      [-1, 0.282],
      [-0.996, 0.312],
      [-0.948, 0.334],
      [-0.901, 0.351],
      [-0.837, 0.361],
      [-0.702, 0.364],
      [-0.442, 0.365],
      [0, tire],
      [0.531, 0.365],
      [0.739, 0.365],
      [0.824, 0.362],
      [0.917, 0.352],
      [0.96, 0.334],
      [1, 0.312],
      [1.013, 0.274],
      [0.99, 0.249],
    ],
    wheel,
    detail ? 64 : 28,
    true,
  )
  ring(
    [
      [0.922, 0.226],
      [0.971, 0.248],
      [0.995, 0.269],
      [0.988, 0.273],
      [0.93, 0.277],
      [0.882, 0.281],
    ],
    graphite,
  )
  ring(
    [
      [-0.986, 0.244],
      [-0.974, 0.257],
      [0.929, 0.258],
      [0.945, 0.239],
    ],
    gunmetal,
  )
  ring(
    [
      [0.943, 0.219],
      [0.981, 0.232],
      [1.015, 0.245],
      [1.006, 0.259],
      [0.979, 0.266],
    ],
    satin,
  )
  ring(
    [
      [1.018, 0.243],
      [1.02, 0.249],
      [1.013, 0.253],
    ],
    chrome,
  )
  ring(
    [
      [1.013, 0.317],
      [1.02, 0.32],
      [1.01, 0.324],
    ],
    rubber,
  )
  const x = breadth
  const rotorX = x * 0.581
  b.disk(V(rotorX, 0, 0), right, 0.216, carbonDisk, detail ? 56 : 24, 0.075)
  b.rod(V(rotorX - 0.036, 0, 0), V(rotorX, 0, 0), 0.216, steel, detail ? 42 : 22)
  b.disk(V(x * 0.61, 0, 0), right, 0.094, alloy, 24)
  b.rod(V(x * 0.58, 0, 0), V(x * 0.866, 0, 0), 0.081, gunmetal, 18, 0.072)
  b.disk(V(x * 0.872, 0, 0), right, 0.072, gunmetal, 20)
  b.rod(V(x * 0.876, 0, 0), V(x * 0.928, 0, 0), 0.039, satin, 18)
  b.disk(V(x * 0.933, 0, 0), right, 0.038, black, 20)
  b.disk(V(x * 0.938, 0, 0), right, 0.026, chrome, 16, 0.022)
  b.block(x * 0.951, 0, 0, 0.002, 0.028, 0.014, paint, 63)
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5
    const root = point(x * 0.831, 0.044, a)
    const elbow = point(x * 0.937, 0.111, a - 0.113)
    b.beam(root, elbow, 0.047, 0.033, gunmetal, right)
    for (let k of [-1, 1]) {
      const split = point(x * 0.939, 0.117, a - 0.082 + 0.071 * k)
      const outer = point(x * 0.948, 0.243, a - 0.21 + 0.188 * k)
      b.beam(split, outer, 0.032, 0.034, gunmetal, right)
      b.beam(add(split, 0.019), add(outer, 0.019), 0.0141, 0.0058, satin, right)
      if (detail)
        b.beam(
          point(x * 1.001, 0.217, a - 0.21 + 0.188 * k),
          point(x * 0.917, 0.241, a - 0.213 + 0.18 * k),
          0.028,
          0.017,
          chrome,
          right,
        )
    }
    b.beam(add(root, 0.018), add(elbow, 0.016), 0.018, 0.0057, satin, right)
    const bolt = point(x * 0.882, 0.0511, a + 0.59)
    b.rod(bolt, add(bolt, 0.008), 0.0084, chrome, 6)
    b.disk(add(bolt, 0.008), right, 0.0082, satin, 6)
    if (detail) {
      for (let j = 0; j < 3; j++) {
        let rad = 0.128 + 0.028 * j
        const q = point(rotorX + 0.0015, rad, a + 0.622 + j * 0.088)
        b.disk(q, right, 0.0057, black, 7)
        b.disk(point(rotorX + 0.0015, rad, a + j * 0.088), right, 0.0047, black, 7)
      }
    }
  }
  // Fixed bracket fits entirely behind the sweep of the spokes.
  const sign = wide ? -1 : 1
  u.box(V(rotorX + 0.008, 0.004, 0.174 * sign), 0.032, 0.168, 0.073, anodised)
  u.squash(V(rotorX + 0.021, 0, 0.17 * sign), 0.0136, 0.113, 0.048, paint)
  for (let k of [-1, 1]) {
    u.box(V(rotorX + 0.031, 0.052 * k, 0.17 * sign), 0.008, 0.031, 0.088, anodised)
    u.box(V(rotorX + 0.031, 0, 0.17 * sign + 0.01 * k), 0.009, 0.053, 0.006, black)
  }
  u.rod(V(-0.293, 0, 0), V(rotorX - 0.047, 0, 0), 0.058, black, 9)
  u.rod(V(-0.163, 0, 0), V(-0.216, 0.307, 0), 0.041, satin, 8)
  return { rim: b.geometry(), carrier: u.geometry() }
}
