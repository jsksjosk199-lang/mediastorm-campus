import { T, PI, TAU } from './kit.js'
import { cloth, holes } from './billiards.js'
import { poolSpot } from './pool-model.js'
import { steel, graphite } from './materials.js'

const half = PI * 0.5
const X = cloth.x + 0.011,
  Z = cloth.z + 0.011
const corner = 0.094,
  side = 0.082
// A single continuous apron. The profile is also used for the pocket liners,
// so a low travelling camera sees through the jaws down to the black cup.
function apron() {
  const w = 1.547,
    d = 0.878,
    r = 0.077
  const rim = new T.Shape()
  rim.moveTo(-w + r, -d)
  rim.lineTo(w - r, -d)
  rim.absarc(w - r, -d + r, r, -half, 0, false)
  rim.lineTo(w, d - r)
  rim.absarc(w - r, d - r, r, 0, half, false)
  rim.lineTo(-w + r, d)
  rim.absarc(-w + r, d - r, r, half, PI, false)
  rim.lineTo(-w, -d + r)
  rim.absarc(-w + r, -d + r, r, PI, 3 * half, false)
  rim.closePath()
  const cut = new T.Path()
  cut.moveTo(-X + corner, -Z)
  cut.lineTo(-side, -Z)
  cut.absarc(0, -Z, side, PI, TAU, false)
  cut.lineTo(X - corner, -Z)
  cut.absarc(X, -Z, corner, PI, 5 * half, false)
  cut.lineTo(X, Z - corner)
  cut.absarc(X, Z, corner, -half, PI, false)
  cut.lineTo(side, Z)
  cut.absarc(0, Z, side, 0, PI, false)
  cut.lineTo(-X + corner, Z)
  cut.absarc(-X, Z, corner, 0, 3 * half, false)
  cut.lineTo(-X, -Z + corner)
  cut.absarc(-X, -Z, corner, half, TAU, false)
  cut.closePath()
  rim.holes.push(cut)
  return new T.ExtrudeGeometry(rim, {
    depth: 0.181,
    steps: 1,
    curveSegments: 9,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 3,
  })
    .rotateX(-half)
    .translate(0, 0.709, 0)
}

// Four splayed ash legs cut to a rounded rectangle. The grain follows the taper.
function legs() {
  const position = [],
    color = [],
    index = []
  const origin = new T.Color(0xad7352)
  const count = 48
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      const start = position.length / 3
      for (let i = 0; i <= 9; i++) {
        const t = i / 9,
          y = 0.046 + 0.669 * t
        for (let j = 0; j < count; j++) {
          const a = (TAU * j) / count
          const skew = 0.031 * t
          const f = Math.pow(1 / (Math.cos(a) ** 4 + Math.sin(a) ** 4), 0.25)
          const x = (0.034 + 0.064 * t) * Math.cos(a) * f
          const z = (0.035 + 0.043 * t) * Math.sin(a) * f
          const grain =
            1 +
            0.081 * Math.sin(13 * a + skew) +
            0.043 * Math.sin(19 * a + 0.583 * t) +
            0.065 * Math.sin(3 * a - 2 * t)
          position.push(s * (1.308 - 0.241 * t) + x, y, k * (0.67 - 0.111 * t) + z)
          color.push(origin.r * grain, origin.g * grain, origin.b * grain)
          if (i === 9) continue
          const p = start + i * count + j,
            q = start + i * count + ((j + 1) % count)
          index.push(p, p + count, q, q, p + count, q + count)
        }
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

export function snooker(b, x, z) {
  b.at(x, 0, z, poolSpot.yaw, () => {
    b.shade(0, 0, 4.28, 2.709)
    b.mesh(apron(), new T.MeshStandardMaterial({ color: 0xe9edec, roughness: 0.328 }))
    b.box(0, 0.748, 0, 2.952, 0.138, 1.621, 0x777a7c)
    b.box(0, 0.678, 0, 2.746, 0.062, 1.401, 0xd7d9d9)
    b.mesh(legs(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.537 }))
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        b.shade(s * 1.308, k * 0.67, 0.277, 0.264)
        b.cyl(s * 1.308, 0.034, k * 0.67, 0.091, 0.047, 0.091, steel)
        b.cyl(s * 1.308, 0.017, k * 0.67, 0.086, 0.017, 0.086, graphite)
        b.box(s * 1.091, 0.651, k * 0.571, 0.232, 0.034, 0.188, 0x855943)
        b.box(0.694 * k, 0.845, s * 0.75, 1.209, 0.065, 0.031, 0x4d5253)
        b.box(0.694 * k, 0.881, s * 0.753, 1.212, 0.014, 0.038, 0x656867)
      }
      b.box(X * s, 0.845, 0, 0.029, 0.065, 1.29, 0x4d5253)
      b.box(X * s, 0.881, 0, 0.038, 0.014, 1.29, 0x656867)
      for (let j of [-3, -2, -1, 1, 2, 3]) b.cyl(j * 0.352, 0.897, s * 0.826, 0.017, 0.002, 0.017, steel)
      for (let j of [-1, 0, 1]) b.cyl(s * 1.481, 0.897, 0.356 * j, 0.017, 0.002, 0.017, steel)
    }
    const ferrule = new T.MeshStandardMaterial({ color: 0x313536, roughness: 0.439 })
    const blackCup = new T.MeshStandardMaterial({ color: 0x090b0b, roughness: 0.937 })
    const lining = new T.MeshStandardMaterial({ color: 0x252a2b, roughness: 0.713, side: T.DoubleSide })
    for (const [px, pz] of holes) {
      const x = Math.sign(px) * X,
        z = Math.sign(pz) * Z,
        r = px ? corner : side
      const arc = px ? 3 * half : PI
      // Local zero of a three.js cylinder is its positive Z axis.
      const angle = px ? (px > 0 ? (pz > 0 ? -half : 0) : pz > 0 ? -PI : half) : pz < 0 ? half : -half
      const cup = new T.CylinderGeometry(r - 0.011, r - 0.014, 0.079, 24, 1, true, angle, arc)
      const lip = new T.TorusGeometry(r - 0.001, 0.014, 8, 36, arc)
      lip
        .rotateZ(half - angle - arc)
        .rotateX(half)
        .scale(1, 0.64, 1)
        .translate(x, 0.897, z)
      b.mesh(lip, ferrule)
      b.mesh(cup.translate(x, 0.858, z), lining)
      b.mesh(new T.CircleGeometry(r - 0.004, 32).rotateX(-half).translate(x, 0.819, z), blackCup)
    }
  })
}
