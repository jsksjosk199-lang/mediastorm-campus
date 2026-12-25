import { T, PI, V, clamp, lerp } from './kit.js'
import { aluminium, steel, solid, graphite } from './materials.js'

// The fast chute starts at the north edge of a projecting platform.
// The slower chute starts from the side and turns under a steel hood.
const lines = [
  [
    [-18.326, 4.581, 3.829],
    [-18.326, 4.548, 3.53],
    [-18.326, 4.38, 3.23],
    [-18.317, 3.945, 2.785],
    [-18.269, 0.617, 0.271],
    [-18.264, 0.341, 0.053],
    [-18.262, 0.211, -0.192],
    [-18.262, 0.178, -0.426],
    [-18.262, 0.173, -0.654],
  ],
  [
    [-25.015, 4.536, -11.415],
    [-24.688, 4.523, -11.415],
    [-24.261, 4.482, -11.343],
    [-23.872, 4.429, -11.174],
    [-23.512, 4.349, -10.876],
    [-23.269, 4.237, -10.511],
    [-23.139, 4.091, -10.029],
    [-23.089, 3.907, -9.399],
    [-23.094, 3.685, -8.746],
    [-23.278, 0.764, -3.469],
    [-23.308, 0.402, -2.739],
    [-23.332, 0.266, -2.244],
    [-23.352, 0.194, -1.713],
    [-23.364, 0.186, -1.174],
  ],
]
const up = V(0, 1, 0)
export function slide(b, W, k) {
  const curve = new T.CatmullRomCurve3(
    lines[k].map((p) => V(...p)),
    false,
    'centripetal',
  )
  curve.arcLengthDivisions = 480
  const len = curve.getLength()
  const metal = solid(k ? 0xe0dfdc : 0xd1d1cf, {
    roughness: k ? 0.176 : 0.197,
    metalness: k ? 0.878 : 0.832,
    envMapIntensity: k ? 1.29 : 1.309,
    side: T.DoubleSide,
  })
  const S = W.space,
    steps = k ? 144 : 92,
    count = k ? 44 : 28
  const positions = [],
    normals = [],
    index = [],
    lips = [[], []]
  const collars = k ? [0, 14, 27, 39, 47, 69, 100, steps] : [0, steps]
  const bendAt = 0.183
  const round = (a, b, v) => {
    const s = clamp((v - a) / (b - a), 0, 1)
    return s * s * (3 - 2 * s)
  }
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      p = curve.getPointAt(t),
      forward = curve.getTangentAt(t),
      right = forward.clone().cross(up).normalize()
    const normal = right.clone().cross(forward)
    const r = k ? 0.562 - 0.117 * round(0.201, 0.526, t) : 0.474
    const fall = round(0.837, 1, t)
    const edge = 1.555 - (k ? 0.27 : 0.303) * fall
    const angle = k ? lerp(PI, edge, round(bendAt, 0.262, t)) : edge
    const rib = []
    for (let j = 0; j <= count; j++) {
      const a = ((j / count) * 2 - 1) * angle
      // The short chute has a nearly flat seat, the long tube a round section.
      const nx = Math.sin(a),
        ny = Math.cos(a)
      const q = k
        ? right.clone().multiplyScalar(-nx).addScaledVector(normal, ny)
        : right
            .clone()
            .multiplyScalar(-nx * Math.abs(nx) ** 0.746)
            .addScaledVector(normal, ny * Math.abs(ny) ** 0.746)
            .normalize()
      const x = k ? nx : Math.sign(nx) * Math.abs(nx) ** 0.445
      const height = k ? 1 - ny : (1 - Math.max(0, ny) ** 0.445) * 0.734
      const v = p
        .clone()
        .addScaledVector(normal, r * height)
        .addScaledVector(right, r * x)
      positions.push(v.x, v.y, v.z)
      normals.push(q.x, q.y, q.z)
      if ((!j || j === count) && (!k || i / steps >= bendAt - 0.012)) lips[j ? 1 : 0].push(v)
      if (collars.includes(i)) rib.push(v.clone().addScaledVector(q, -0.013))
      if (i > 0 && j > 0) {
        const h = i * (count + 1) + j
        index.push(h - count - 2, h, h - 1, h - count - 2, h - count - 1, h)
      }
    }
    if (rib.length) {
      const path = new T.CatmullRomCurve3(rib)
      b.mesh(new T.TubeGeometry(path, 48, !i || i === steps ? 0.02 : 0.012, 6, false), metal)
    }
    if (i % 4 === 0 && t > 0.079) {
      // Bound only the physical channel. Visitors can walk beneath its high end.
      const elevated = p.y > 2.21
      const width = r * 1.97
      S.add(p.x, p.z, width, k ? 0.534 : 0.437, k && t < 0.36 ? 1.223 : 0.693, p.y - 0.118, false, {
        noTrace: elevated && t < 0.21,
      })
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geo.setIndex(index)
  b.mesh(geo, metal)
  for (const path of lips)
    b.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path), 100, 0.021, 8, false), metal)
  const first = curve.getPointAt(0),
    last = curve.getPointAt(1)
  const orientation = k ? 0 : PI
  // Flanges at the landing and rolled return handholds at the entrance.
  b.metal(() => {
    b.at(first.x, first.y, first.z, k ? PI / 2 : PI, () => {
      for (let i of [-1, 1]) {
        b.box(i * 0.571, 0.502, 0.035, k ? 0.083 : 0.066, 1.066, 0.116, aluminium)
        b.box(i * 0.565, 0.042, 0.086, 0.079, 0.093, 0.511, steel)
        for (let y of [0.115, 0.956]) b.cyl(i * 0.567, y, -0.033, 0.034, 0.015, 0.034, graphite, 0, PI / 2)
        if (!k) {
          b.rod(i * 0.518, 0.342, -0.275, i * 0.518, 0.913, -0.275, 0.03, steel)
          b.rod(i * 0.518, 0.966, -0.238, i * 0.518, 0.966, 0.016, 0.03, steel)
          for (let j = 0; j < 6; j++) {
            const a = (j * PI) / 12,
              c = a + PI / 12
            b.rod(
              i * 0.518,
              0.916 + 0.05 * Math.sin(a),
              -0.225 - 0.05 * Math.cos(a),
              i * 0.518,
              0.916 + 0.05 * Math.sin(c),
              -0.225 - 0.05 * Math.cos(c),
              0.03,
              steel,
            )
          }
          b.box(i * 0.516, 0.198, -0.074, 0.028, 0.435, 0.446, aluminium)
        }
      }
      if (k) b.box(0, 1.125, 0.033, 1.224, 0.067, 0.127, steel)
    })
    if (k)
      b.at(last.x, 0, last.z, orientation, () => {
        for (let i of [-1, 1]) {
          b.pole(i * 0.336, (last.y + 0.109) / 2, -0.211, 0.031, last.y + 0.109, 0.031, 0xe2e2dd)
          b.pole(i * 0.336, 0.016, -0.211, 0.074, 0.023, 0.074, 0xe1e3e0)
        }
      })
  })
  for (let t of k ? [0.392, 0.825] : []) {
    const q = curve.getPointAt(t),
      f = curve.getTangentAt(t)
    const y = q.y - 0.038
    b.metal(() => {
      b.pole(q.x, y / 2, q.z, 0.077, y, 0.077, 0xdeddd7)
      b.pole(q.x, 0.026, q.z, 0.141, 0.033, 0.141, 0xbabebd)
      b.box(q.x, y, q.z, 0.271, 0.064, 0.342, steel, orientation, Math.asin(-f.y))
    })
    S.add(q.x, q.z, 0.15, 0.15, y)
    b.shade(q.x, q.z, 0.65, 0.66, 0.029)
  }
  b.at(last.x, 0, last.z, orientation, () => {
    b.shade(0, -0.36, 1.473, 1.63, 0.027)
    for (const sign of [-1, 1]) {
      b.shade(sign * (k ? 0.336 : 0.423), k ? -0.21 : -0.133, k ? 0.299 : 0.351, k ? 0.367 : 0.494, 0.023)
    }
  })
  if (!k) {
    // Fold a sheet around the bed. Four independent strips preserve hard
    // creases along its length, including the short return at the floor.
    const strip = [[], [], [], [], [], [], []],
      faces = []
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        p = curve.getPointAt(t),
        forward = curve.getTangentAt(t),
        right = forward.clone().cross(up).normalize()
      const normal = right.clone().cross(forward),
        lip = lips[1][i].clone().sub(p).dot(normal)
      const bottom = -0.086 - 0.069 * round(0.9, 1, t)
      const profile = [
        [-0.474, lip],
        [-0.495, lip - 0.019],
        [-0.484, bottom + 0.036],
        [-0.446, bottom],
        [0.446, bottom],
        [0.484, bottom + 0.036],
        [0.495, lip - 0.019],
        [0.474, lip],
      ]
      for (let j = 0; j < strip.length; j++)
        for (let a of [j, j + 1]) {
          const [u, v] = profile[a],
            vert = p.clone().addScaledVector(normal, v).addScaledVector(right, u)
          strip[j].push(vert.x, vert.y, vert.z)
        }
      if (i) {
        const h = i * 2
        faces.push(h - 2, h, h - 1, h, h + 1, h - 1)
      }
    }
    const pts = [],
      idx = []
    for (const row of strip) {
      const v = pts.length / 3
      pts.push(...row)
      idx.push(...faces.map((i) => v + i))
    }
    const lower = new T.BufferGeometry()
    lower.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    lower.setIndex(idx)
    lower.computeVertexNormals()
    const brushed = solid(0xa39a91, {
      roughness: 0.283,
      metalness: 0.832,
      envMapIntensity: 0.981,
      side: T.DoubleSide,
    })
    b.mesh(lower, brushed)
    b.at(last.x, 0, last.z, orientation, () => {
      b.box(0, 0.087, -0.033, 0.93, 0.152, 0.058, 0x999997)
      for (let j of [-1, 1]) {
        b.box(j * 0.47, 0.178, -0.026, 0.048, 0.339, 0.062, aluminium)
        b.box(j * 0.472, 0.022, -0.175, 0.051, 0.044, 0.381, 0x4a4542)
        b.cyl(j * 0.473, 0.084, 0.009, 0.026, 0.014, 0.026, 0x7c807e, 0, PI / 2)
      }
    })
  }
  const exit = { x: last.x, z: last.z + (k ? 0.726 : -0.726), y: 0, yaw: k ? PI : 0 }
  W.slides.push({ curve, len, first, last, exit, covered: !!k })
}
