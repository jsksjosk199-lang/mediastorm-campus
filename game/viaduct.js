import { V } from './kit.js'
import { Faces, ink } from './stagecraft.js'
import { steel, lumen, enamel } from './fixtures.js'
import { offset, walks } from './traceway.js'

const zinc = steel(0x8c9294),
  aluminum = steel(0xa3aeb1, 0.48),
  iron = steel(0x444c52, 0.25)
const cast = 0x92928b,
  cap = 0xa0a19c,
  base = 0x4c5053,
  edge = 0xbbbbb3
const red = enamel(0xf13318, 2.1),
  porcelain = enamel(0xfff4d9, 1.16)
const marking = ink(0xeea312, 6)
const isBridge = (s, m) => (s > m.eastStart && s < m.eastEnd) || (s > m.westStart && s < m.westEnd)
const isBlue = (s, m) => isBridge(s, m) || (s > m.ferry && s < m.tunnelIn)
function stanchion(b, flashes, a, k, blue, city) {
  const point = (d, h, z = 0) => offset(a, d * k, h, z)
  const color = blue ? 0xb8e8ff : city ? 0xffa364 : 0xffd299
  const bulb = lumen(color, 6.128, 0.94)
  const p = point(9.951, 0),
    footing = point(9.951, 0.932),
    top = point(9.951, 7.779)
  const joint = point(9.621, 8.164)
  b.rod(p, footing, 0.148, iron, 7)
  b.rod(footing, top, 0.083, zinc, 7, 0.062)
  b.rod(top, joint, 0.067, zinc, 6)
  b.rod(joint, point(8.035, 8.34), 0.059, zinc, 6, 0.041)
  b.box(point(7.887, 8.312), 1.106, 0.162, 0.411, iron, a.r, a.up, a.f)
  b.box(point(7.824, 8.227), 0.858, 0.047, 0.343, bulb, a.r, a.up, a.f, 47)
  flashes.add(point(7.807, 8.164), color, 2.713, blue ? 0.63 : 0.84, 1.216)
  b.box(point(9.955, 0.21), 0.381, 0.43, 0.377, iron, a.r, a.up, a.f)
  if (city) {
    b.box(point(9.964, 1.24), 0.176, 0.252, 0.193, porcelain, a.r, a.up, a.f)
    b.box(point(9.962, 1.496), 0.176, 0.257, 0.191, red, a.r, a.up, a.f)
  }
}
function post(b, a, side, lit, glow) {
  const pt = (x, y, d) => offset(a, x * side, y, d)
  b.box(pt(9.402, 0.641), 0.104, 0.917, 0.109, zinc, a.r, a.up, a.f, 15)
  if (lit) {
    b.box(pt(9.345, 0.816), 0.183, 0.246, 0.104, iron, a.r, a.up, a.f)
    b.box(pt(9.313, 0.852), 0.11, 0.136, 0.115, glow, a.r, a.up, a.f)
  }
}
// A single continuous profile, with the facings generated in arc length.
// The player, reflector, kerb survey and exposure on the lamps share a datum.
export function viaduct(parent, material, route, street, flashes) {
  const m = route.marks
  const chunks = 34,
    each = 28
  const matAt = (s) => (Math.abs(route.signed(s)) < 143 ? 1 : route.tunnel(s, 0.1) > 0.6 ? 2 : 0)
  const beams = [lumen(0xffac4c, 1.388), lumen(0x64c9ff, 1.286), lumen(0xff6832, 1.425)]
  const interval = route.length / (chunks * each)
  for (let chunk = 0; chunk < chunks; chunk++) {
    const b = new Faces()
    for (let i = 0; i < each; i++) {
      const id = chunk * each + i,
        s = id * interval,
        mid = s + interval * 0.5
      const a = route.sample(s),
        c = route.sample(s + interval),
        special = matAt(mid)
      const raised = a.p.y > 2.63
      const light = beams[isBlue(mid, m) ? 1 : mid > m.tunnelOut && mid < m.bay ? 2 : 0]
      const bridge = isBridge(mid, m)
      for (let k of [-1, 1]) {
        const p = (x, y, b = a) => offset(b, k * x, y)
        function strip(x1, y1, x2, y2, skin) {
          const d = p(x1, y1),
            e = p(x2, y2),
            f = p(x2, y2, c),
            g = p(x1, y1, c)
          if (k === 1) b.face(d, e, f, g, skin)
          else b.face(g, f, e, d, skin)
        }
        if (k === 1 && mid > 116.08 && mid < 141.53) continue
        strip(9.147, -0.227, 9.16, 0.139, edge)
        strip(9.16, 0.139, 9.513, 0.139, cap)
        if (special === 1) {
          strip(9.513, 0.139, 9.513, -0.348, cast)
          strip(9.513, -0.056, 11.19, -0.061, cast)
          strip(11.19, -0.061, 11.19, -0.891, base)
          if (walks.some(({ centre, mouth }) => Math.abs(route.signed(mid, centre)) < mouth))
            strip(9.143, 0.144, 9.52, 0.144, marking)
          continue
        }
        if (special === 2) continue
        strip(9.151, 0.134, 9.308, 0.476, cast)
        strip(9.308, 0.476, 9.308, 0.601, base)
        strip(9.308, 0.601, 9.746, 0.607, cap)
        strip(9.746, 0.607, 9.751, 0.144, cast)
        strip(9.749, 0.14, 10.446, 0.14, cast)
        strip(10.446, 0.14, 10.446, -0.714, cap)
        strip(10.446, -0.714, 8.426, -0.914, base)
        strip(8.426, -0.914, 8.126, -1.52, base)
        strip(8.126, -1.52, 0, -1.557, base)
        if (bridge) {
          strip(9.26, 0.622, 9.26, 0.678, light)
          strip(10.464, -0.34, 10.464, -0.109, light)
        }
        if (id % 2 === 0) post(b, a, k, id % 4 === 0, k > 0 ? porcelain : red)
        strip(9.361, 0.921, 9.361, 1.04, zinc)
        strip(9.361, 1.04, 9.469, 1.04, aluminum)
        strip(9.469, 1.04, 9.469, 0.921, zinc)
        if (raised) strip(9.283, 0.697, 9.284, 0.761, zinc)
      }
      if (id % 11 === 0 && raised && (!bridge || mid > m.westStart)) {
        b.box(offset(a, 0, -1.821), 16.21, 0.816, 2.426, cast, a.r, a.up, a.f)
        for (let k of [-1, 1]) {
          const span = offset(a, 5.11 * k, -1.95)
          b.rod(span, V(span.x, -5.13, span.z), 1.21, 0x747675, 9, 1.055)
          b.box(offset(a, k * 5.11, -2.645), 3.196, 1.88, 2.761, cast, a.r, a.up, a.f)
        }
      }
    }
    b.mount(parent, material, '连续梁 ' + chunk, 6)
  }
  for (let j = 0; j < street.postCount; j += 8) {
    const b = new Faces()
    for (let i = j; i < Math.min(j + 8, street.postCount); i++) {
      const s = i * street.postStep
      if (route.tunnel(s, 0.1) > 0) continue
      const a = route.sample(s)
      for (let k of [-1, 1]) stanchion(b, flashes, a, k, isBlue(s, m), Math.abs(route.signed(s)) > 141)
    }
    b.mount(parent, material, '沿江灯杆 ' + j, 7)
  }
}
