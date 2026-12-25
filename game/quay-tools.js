// Construction and lighting share the same local frames. Materials are
// [linear r,g,b, style, roughness, metre repeat or power, misc].
import { T, V } from './spatial.js'
import { Faces, ink, up } from './stagecraft.js'
import { frame2, rect } from './quay-layout.js'

export const paint = (c, k = 0.646, g = 0.037) => ink(c, 0, k, g)
export const brick = (c = 0xf2e2cf, size = 2.903) => ink(c, 1, 0.682, size)
export const paving = (c = 0xdeddda, size = 3.03) => ink(c, 2, 0.679, size)
export const oxide = (c = 0xd0926b, size = 2.745) => ink(c, 3, 0.514, size)
export const cement = (c = 0xcfc9be, size = 3.77) => ink(c, 4, 0.718, size)
export const neon = (c = 0xffb058, power = 3, day = 0.132) => ink(c, 5, power, day)
export const legend = (id, power = 0, tint = 0xffffff) => ink(tint, 6, id, power)
export const glazing = (c = 0x324044, privacy = 0.65, seed = 0, lit = 0.05) => ink(c, 7, privacy, seed, lit)
export const clad = (c = 0x828587, period = 0.184) => ink(c, 8, 0.58, period)
export const timber = (tone = 0x8a5730, k = 0.069) => ink(tone, 9, 0.561, k)
export const shingle = (tone = 0x454645, spacing = 0.237) => ink(tone, 10, 0.614, spacing)
export const clear = (tone = 0x3a514c, intensity = 0.227) => ink(tone, 11, intensity)
export const paintLine = (c = 0xffedd0) => ink(c, 12, 0.037)
export const steel = paint(0x514d48, 0.332, 0.64),
  ivory = paint(0xe5dcbb, 0.524)
export const dull = paint(0x867d71, 0.426, 0.631),
  ash = paint(0x31383a),
  coal = paint(0x15191c)
export const aged = paint(0x694034, 0.638, 0.21),
  al = paint(0xbdb9ae, 0.357, 0.734)
export const lit = neon(0xffdb9b, 3.72, 0.263)

class Survey extends Faces {
  constructor(name, type, range, density) {
    super()
    this.name = name
    this.kind = type
    this.limit = range
    this.density = density
    this.charts = []
  }
  face(a, b, c, d, skin, w, h, normal, u, v) {
    const start = this.size
    super.face(a, b, c, d, skin, w, h, normal, u, v)
    // Keep thin balustrades, small extrusions and light sources on the
    // ambient probe. Bake surfaces large enough to carry a shadow.
    if (!this.density || this.kind === 'glass') return
    const id = skin?.[3] || 0
    if (id === 5 || id === 11 || id === 12) return
    const width = w ?? a.distanceTo(b),
      height = h ?? b.distanceTo(c)
    const area = width * height
    if (
      Math.min(width, height) < 0.096 ||
      area < 0.097 ||
      (this.vertices[start * 15 + 4] < -0.91 && a.y <= 0.15)
    )
      return
    this.charts.push({ start, width, height })
  }
  // High precision atlas coordinates are only needed for two axes per vertex.
  mesh(parent, material, order) {
    const o = super.mount(parent, material, this.name, order)
    if (o) {
      const coords = this.coords || new Uint16Array(this.size * 2)
      o.geometry.setAttribute('quayUV', new T.BufferAttribute(coords, 2, true))
      o.userData.limit = this.limit
      this.bounds = o.geometry.boundingSphere
    }
    return o
  }
}

export function plan() {
  const blocks = [],
    lights = [],
    signs = [],
    walls = [],
    glow = [],
    sites = []
  const book = { blocks, lights, signs, walls, glow, sites }
  book.part = (name, kind = 'wall', range = 160, density = 1, q = frame2()) => {
    const b = new Survey(name, kind, range, density)
    blocks.push(b)
    return pencil(book, b, q)
  }
  return book
}
export function pencil(book, b, q) {
  const { c, s } = q
  const X = V(c, 0, -s),
    Z = V(s, 0, c),
    F = Z.clone().negate()
  const at = (x = 0, y = 0, z = 0) => V(q.x + c * x + s * z, q.y + y, q.z - s * x + c * z)
  const as = (p) => (p.isVector3 ? p : at(...p))
  const kit = {
    b,
    q,
    at,
    X,
    Z,
    local(x, y, z, angle = 0) {
      const p = at(x, y, z)
      return pencil(book, b, frame2(p.x, p.z, q.yaw + angle, p.y))
    },
    box(x, y, z, w, h, d, m = ash, caps = 63) {
      b.box(at(x, y, z), w, h, d, m, X, up, F, caps)
    },
    rect(x, y, z, w, h, m = ash, u = 0, v = 0) {
      b.face(
        at(x - w * 0.5, y - h * 0.5, z),
        at(x + w * 0.5, y - h * 0.5, z),
        at(x + w * 0.5, y + h * 0.5, z),
        at(x - w * 0.5, y + h * 0.5, z),
        m,
        w,
        h,
        Z,
        u,
        v,
      )
    },
    quad(a, c, d, e, m) {
      b.face(as(a), as(c), as(d), as(e), m)
    },
    tri(a, c, d, m) {
      b.tri(as(a), as(c), as(d), m)
    },
    pole(x, z, a, h, r, m = steel, n = 8, t = r) {
      b.rod(at(x, a, z), at(x, a + h, z), r, m, n, t)
    },
    line(a, c, r, m = steel, n = 6, t = r) {
      b.rod(as(a), as(c), r, m, n, t)
    },
    bar(a, c, w, h, m = steel, axis = up) {
      b.beam(as(a), as(c), w, h, m, axis)
    },
    curve(count, point, r, m = steel, n = 6) {
      let old = as(point(0))
      for (let i = 1; i <= count; i++) {
        const p = as(point(i / count))
        b.rod(old, p, r, m, n)
        old = p
      }
    },
    // A positive rectangle is a blocker. The same list is used for
    // human motion, dolly clearance and line-of-sight tests.
    wall(x, z, w, d, h = 3, tag = '') {
      book.walls.push(rect(q, x, z, w, d, h, tag))
    },
    sign(label, x, y, z, w, h, power = 0.11, tint = 0xffffff) {
      let index = book.signs.indexOf(label)
      if (index < 0) {
        index = book.signs.length
        book.signs.push(label)
      }
      b.face(
        at(x - w / 2, y - h / 2, z),
        at(x + w / 2, y - h / 2, z),
        at(x + w / 2, y + h / 2, z),
        at(x - w / 2, y + h / 2, z),
        legend(index, power, tint),
        1,
        1,
        Z,
      )
    },
    // Directional rectangle lights, with a zero normal for isotropic
    // sources. U and V give the total length of the two emitter axes.
    light(x, y, z, color, watts, reach = 7, w = 0.21, h = 0.16, direction = [0, 0, 0]) {
      const rgb = new T.Color(color).multiplyScalar(watts)
      const nh = V(...direction)
        .applyAxisAngle(up, q.yaw)
        .normalize()
      const right = X.clone().multiplyScalar(w)
      const high = (Math.abs(nh.y) > 0.7 ? Z : up).clone().multiplyScalar(h)
      book.lights.push({ pos: at(x, y, z), rgb, reach, nh, right, high })
    },
    aura(x, y, z, col, span = 1, power = 0.3, streak = 0.62, base = 0.042) {
      book.glow.push([at(x, y, z), col, span, power, streak, base])
    },
    mark(id, x, y, z, angle = 0) {
      book.sites.push({ id, p: at(x, y, z), yaw: q.yaw + angle })
    },
  }
  return kit
}
