import { T } from './kit.js'
import { topY, seatDepth, rails, edgeGuards } from './south-walk.js'

// Cross-sections on the bisector meet at the bend without a pair of
// overlapping boxes or bright triangles sticking out of the corner.
function miter(a, b = a) {
  const k = 1 / (1 + a.c * b.c + a.s * b.s)
  return [-(a.s + b.s) * k, (a.c + b.c) * k]
}
export function timberSeat(b, space) {
  const position = [],
    color = []
  const finish = new T.Color()
  function face(a, b, c) {
    position.push(...a, ...b, ...c)
    for (let i = 0; i < 3; i++) color.push(finish.r, finish.g, finish.b)
  }
  const edge = seatDepth / 2
  function plank(start, end, left, right) {
    const base = topY - 0.148
    const cross = [
      [left + 0.013, topY],
      [right - 0.013, topY],
      [right, topY - 0.013],
      [right, base + 0.009],
      [right - 0.009, base],
      [left + 0.009, base],
      [left, base + 0.009],
      [left, topY - 0.013],
    ]
    const a = cross.map(start),
      z = cross.map(end)
    for (let j = 0; j < cross.length; j++) {
      const k = (j + 1) % cross.length
      face(a[j], a[k], z[k])
      face(a[j], z[k], z[j])
    }
    for (let j = 2; j < cross.length; j++) {
      face(a[0], a[j], a[j - 1])
      face(z[0], z[j - 1], z[j])
    }
  }
  rails.forEach((r, i) => {
    const { x, z, span, c, s, yaw } = r
    const n = Math.ceil(span / 1.48)
    const section = (d, off, neighbour) => {
      const [nx, nz] = miter(r, neighbour)
      return ([l, h]) => [x + (d + off) * c + nx * l, h, z + (d + off) * s + nz * l]
    }
    for (let j = 0; j < n; j++) {
      const a = section((span * j) / n, 0.006, j === 0 ? rails[i - 1] : r)
      const b = section((span * (j + 1)) / n, -0.006, j + 1 === n ? rails[i + 1] : r)
      finish.set((j + i) % 2 ? 0xe6732d : 0xe87831)
      plank(a, b, -edge, -0.005)
      plank(a, b, 0.005, edge)
    }
    b.at(x, 0, z, yaw, () => {
      b.box(span * 0.5, 0.235, 0, span - 0.021, 0.08, 0.246, 0x46382e)
      const legs = Math.ceil(span / 1.435)
      for (let j = 0; j < legs; j++) {
        const u = ((j + 0.5) * span) / legs
        b.box(u, 0.103, 0, 0.107, 0.208, 0.308, 0x534e47)
        b.box(u, 0.019, 0, 0.208, 0.059, 0.327, 0x343636)
        b.shade(u, 0, 0.666, 0.729, 0.018)
      }
    })
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.computeVertexNormals()
  const paint = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.462,
    metalness: 0.024,
    envMapIntensity: 0.24,
  })
  b.mesh(geo, paint).name = '三号楼 · 橙色长凳'
  edgeGuards(space)
}
