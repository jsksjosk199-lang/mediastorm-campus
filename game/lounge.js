import { buildShutter } from './roller-blinds.js'
import { barScreen as screen, pitch, service } from './shutter-path.js'
import { cordials } from './stillroom.js'
import { registerSurface } from './footing.js'
import { T, V, Batch, PI, TAU, txt, en, paint, texture, canvas, random } from './kit.js'
import {
  white,
  porcelain,
  plaster,
  black,
  graphite,
  bone,
  aluminium,
  concrete,
  steel,
  glowWhite,
  glowWarm,
  solid,
  glazing,
  surface,
  strip,
  floor,
  wallLights,
  studioType,
} from './materials.js'
import { cafeSeat, table, cabinet, cup, notebook } from './interior.js'
import { pot } from './foliage.js'
import { quiltedSeat, cornerSeat } from './upholstery.js'

const HALF = PI / 2,
  brass = 0xbc9654,
  wood = 0xd2b990
const cx = -19.545,
  cz = 39.267
function outline(shape, w, d, r) {
  const x = w * 0.5,
    z = d * 0.5
  shape.moveTo(-x + r, -z)
  shape.lineTo(x - r, -z)
  shape.quadraticCurveTo(x, -z, x, -z + r)
  shape.lineTo(x, z - r)
  shape.quadraticCurveTo(x, z, x - r, z)
  shape.lineTo(-x + r, z)
  shape.quadraticCurveTo(-x, z, -x, z - r)
  shape.lineTo(-x, -z + r)
  shape.quadraticCurveTo(-x, -z, -x + r, -z)
  return shape
}
function pit(b, S) {
  const w = 14.058,
    d = 8.937
  // The matrix maps local XY to the courtyard XZ plane with upward-facing normals.
  for (let i = 0; i < 4; i++) {
    const a = i ? 0.648 * (i - 1) : 0
    const outside = i
      ? outline(new T.Shape(), w - a, d - a, 0.41)
      : outline(new T.Shape(), 18.614, 16.429, 0.015)
    if (i < 3) outside.holes.push(outline(new T.Path(), w - i * 0.648, d - i * 0.648, 0.36))
    const geo = new T.ExtrudeGeometry(outside, { depth: 0.151, bevelEnabled: false, curveSegments: 6 })
    geo.rotateX(-HALF)
    geo.translate(cx, -0.151 - i * 0.13, cz)
    b.mesh(
      geo,
      solid(!i ? 0xe5e4de : i === 3 ? 0x356953 : 0x2e705a, {
        roughness: 0.265,
        metalness: 0.052,
        envMapIntensity: 0.698,
        userData: { surface: i === 3 ? 'resin' : 'stairs' },
      }),
    )
    if (i < 3) S.step(cx, cz, w - i * 0.648, d - i * 0.648, -0.13 * (i + 1))
  }
  // A green threshold wraps around the last step nearest the glass door.
  b.plane(
    -11.355,
    0.0036,
    39.262,
    2.319,
    8.916,
    0,
    -HALF,
    solid(0x428c70, {
      roughness: 0.369,
      metalness: 0.032,
      envMapIntensity: 0.709,
      userData: { surface: 'sill' },
    }),
  )
  // The white circulation path extends to the glazed threshold.
  floor(b, -19.57, 30.565, 18.725, 2.113, 'tile', 0.006, 4.352)
  b.box(-10.35, -0.11, 39.25, 0.323, 0.212, 12.657, plaster)
  for (let z of [44.818, 33.741]) {
    b.box(cx, 0.001, z, 18.463, 0.004, 0.011, concrete)
  }
}
function lowTable(b, x, z, r = 0.427, lamp = false, h = 0.478, book = false) {
  b.at(x, -0.379, z, 0, () => {
    b.shade(0, 0, r * 2.85, r * 2.62, 0.011)
    b.cyl(0, h, 0, r * 2, 0.021, r * 2, 0xc69160)
    for (let j = 0; j < 3; j++) {
      const a = (j * TAU) / 3 + (lamp ? 0.327 : 0.92)
      b.rod(
        Math.cos(a) * r * 0.939,
        0,
        Math.sin(a) * r * 0.939,
        Math.cos(a) * r * 0.877,
        h - 0.012,
        Math.sin(a) * r * 0.877,
        0.0168,
        0xc5925d,
      )
    }
    if (lamp) {
      b.cone(0, h + 0.115, 0, 0.096, 0.213, 0.096, white)
      b.cyl(0, h + 0.032, 0, 0.097, 0.033, 0.097, porcelain)
      b.cyl(0, h + 0.19, 0, 0.025, 0.082, 0.025, aluminium)
      b.cyl(0, h + 0.215, 0, 0.132, 0.018, 0.132, brass)
      b.put('ball', 0, h + 0.245, 0, 0.213, 0.065, 0.213, 0xfff4dc, 0, 0, 0, true)
    } else if (book) {
      b.at(0.013, h + 0.011, -0.023, 0.29, () => {
        b.round(0, 0.012, 0, 0.241, 0.022, 0.153, 0xb12722)
        b.box(0.034, 0.014, 0.076, 0.164, 0.017, 0.003, 0xeee1ce)
        b.box(0.024, 0.025, 0, 0.122, 0.002, 0.112, 0x495356)
      })
    } else notebook(b, 0, h + 0.012, 0, 0.341)
  })
}

function loungeGroup(b, S, far) {
  const x = far ? -22.732 : -16.147,
    z = far ? 39.44 : 37.753
  const rx = x + (far ? 0.043 : 0.149),
    w = far ? 3.893 : 3.824,
    d = far ? 5.435 : 4.194
  registerSurface(b, rx, -0.379, z, w, d)
  b.plane(rx, -0.379, z, w, d, 0, -HALF, surface('woven', 1, 1, far ? 0xded7ce : 0xe1dcd5))
  for (const j of [-1, 1]) {
    b.box(rx + j * (w * 0.5 - 0.085), -0.375, z, 0.046, 0.004, d - 0.02, 0xbc9c7e)
    b.box(rx + j * (w * 0.5 - 0.152), -0.375, z, 0.019, 0.004, d - 0.02, 0xaf8669)
    b.box(rx + j * (w * 0.5 - 0.021), -0.375, z, 0.01, 0.004, d - 0.02, 0x835636)
  }
  if (far) {
    // The short end visible through the entrance belongs to the same sofa.
    // The pale upholstery turns continuously under the brown arm caps.
    cornerSeat(b, S)
    quiltedSeat(b, -22.614, 36.826, -0.401, 1, 0, false, true)
    S.add(-22.614, 36.826, 1.334, 1.393, 1.136, -0.39)
    lowTable(b, -22.017, 39.47, 0.333, false, 0.536, true)
    lowTable(b, -22.07, 38.9, 0.276, true, 0.456)
    S.add(-22.02, 39.217, 0.719, 1.202, 0.56, -0.39)
  } else {
    const longX = x + 1.53,
      back = x - 0.006
    quiltedSeat(b, longX, z, -HALF, 3, 1, false)
    S.add(longX, z, 1.112, 3.021, 0.972, -0.39)
    quiltedSeat(b, back, z - 1.399, 0, 2, -1, false)
    S.add(back, z - 1.399, 2.183, 1.105, 0.941, -0.39)
    lowTable(b, x - 0.012, z + 0.187, 0.401, false, 0.401)
    lowTable(b, x - 0.568, z - 0.125, 0.303, false, 0.371)
    S.add(x - 0.212, z, 1.159, 1.192, 0.529, -0.39)
  }
}
// Two asymmetric tensile shades at the screening end of the room. A
// curved ridge leans towards the screen and holds four fabric gores.
function suspended(b, x, z, side) {
  b.at(x, 0, z, -side * 0.815, () => {
    const rail = 0x87827d,
      vertices = [],
      index = []
    const point = (i, t) => {
      const a = i * HALF
      const bend = Math.max(t - 0.51, 0) / 0.49
      const w = t < 0.51 ? t / 0.51 : Math.cos(bend * HALF)
      return V(
        Math.sin(a) * 0.752 * w + 0.017 * bend,
        0.891 + 3.069 * t + 0.082 * w + 0.018 * Math.cos(a) * w,
        Math.cos(a) * 0.462 * w - side * (0.079 * w + 0.53 * bend * bend),
      )
    }
    const push = (p) => {
      vertices.push(p.x, p.y, p.z)
    }
    const stations = [0, 0.17, 0.34, 0.51, 0.581, 0.652, 0.719, 0.789, 0.858, 0.926, 1]
    for (let i = 0; i < 4; i++) {
      const seam = point(i, 0.51)
      b.rod(...seam.toArray(), ...point(i + 1, 0.51).toArray(), 0.012, rail)
      b.ball(seam.x, seam.y, seam.z, 0.052, 0.052, 0.052, steel)
      for (let j = 0; j < stations.length; j++) {
        const t = stations[j],
          p = point(i, t),
          q = point(i + 1, t)
        if (j) b.rod(...point(i, stations[j - 1]).toArray(), ...p.toArray(), 0.013, rail)
        // A slightly recessed span between the two ribs.
        for (let k = 0; k < 5; k++) {
          const u = k * 0.25
          const m = p.clone().lerp(q, u)
          const a = Math.sin(PI * u) * Math.sin(PI * t) * 0.048
          m.x *= 1 - a
          m.z *= 1 - a
          const id = vertices.length / 3
          if (j && k) index.push(id - 6, id - 1, id, id - 6, id, id - 5)
          push(m)
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    b.mesh(g, sail, false)
    for (const s of [-1, 1]) b.pole(s * 0.027, 0.275, 0, 0.021, 1.245, 0.021, steel)
    b.pole(0, 0.855, 0, 0.071, 0.127, 0.071, aluminium)
    b.cyl(0, -0.374, 0, 0.384, 0.032, 0.384, 0x999995)
    b.cyl(0, -0.354, 0, 0.295, 0.009, 0.295, steel)
  })
}
const sail = glazing(0xe7e7e4, 0.593, 0.074)
function screenWall(W, b) {
  const S = W.space
  strip(b, S, -28.684, 0, 39.211, 0.33, 9.044, 4.29, 0xc9bf9c)
  strip(b, S, -28.748, 0, 32.349, 0.229, 5.786, 4.246, white)
  b.at(-28.465, 0, 39.242, HALF, () => {
    b.box(0, 1.988, -0.054, 4.866, 3.821, 0.157, 0xd2cba9)
    b.box(0, 1.591, 0.091, 3.677, 2.122, 0.145, 0xefe7db)
    b.box(0, 1.591, 0.192, 3.465, 1.956, 0.131, black)
    const cv = canvas(1024, 576, (g, w, h) => {
      paint('#10151b')(g, w, h)
      const rnd = random(75)
      g.save()
      g.translate(w * 0.5, h * 0.5)
      for (let i = 0; i < 7; i++) {
        g.rotate(0.36)
        g.strokeStyle = ['#456060', '#23434c', '#394176', '#705755'][i % 4]
        g.lineWidth = 9 + rnd() * 43
        g.strokeRect(-w * 0.331, -h * 0.421, w * 0.662, h * 0.842)
        txt(
          g,
          'STORM BASE    STORM BASE    STORM BASE',
          0,
          -h * 0.377,
          h * 0.05,
          '#ced8dc86',
          'center',
          en,
          700,
          w * 0.61,
        )
      }
      g.restore()
      g.save()
      g.translate(w * 0.422, h * 0.438)
      studioType(g, w * 0.148, h * 0.143, 'base', '#fafbf7')
      g.restore()
    })
    const mat = new T.MeshBasicMaterial({ map: texture(cv), toneMapped: false })
    b.plane(0, 1.591, 0.261, 3.397, 1.911, 0, 0, mat)
    W.screen = { mat, home: mat.map }
    for (let i of [-1, 1]) {
      const x = i * 3.329
      b.box(x, 1.962, -0.053, 1.844, 3.834, 0.179, 0xd8cba8)
      cabinet(b, x, 0, 1.825, 0.621, 0, 0xded4b6, 0.37, 3)
      for (let j = 0; j < 4; j++) {
        const y = 0.645 + j * 0.764
        b.box(x, y, 0.076, 1.908, 0.052, 0.417, wood)
        b.lit(x, y - 0.048, 0.229, 1.74, 0.032, 0.018, 0xffedbe)
        const index = j * 2 + (i > 0 ? 1 : 0)
        if (index !== 5)
          for (let k = 0; k < 2 + (index % 5); k++) {
            const bx = x + i * (0.425 - k * 0.084)
            const h = 0.246 + 0.051 * Math.sin(index + k * 3.387) + 0.037 * (index % 3)
            const c = [0x93483b, 0x525f5a, 0xeae1cf, 0xb78c5c, 0x51514f, 0x7e7565][
              (k + j * 3 + (i > 0 ? 1 : 0)) % 6
            ]
            b.box(bx, y + 0.028 + h / 2, 0.099, 0.076, h, 0.197, c)
            b.box(bx, y + 0.028 + h * 0.718, 0.199, 0.038, 0.009, 0.003, 0xe3d0aa)
            if (k % 3) b.box(bx, y + 0.028 + h * 0.228, 0.199, 0.067, 0.012, 0.003, 0xa9a194)
          }
        if (index === 5 || index === 2 || index === 6 || index === 1) {
          pot(
            b,
            x - i * (index === 5 ? 0.152 : 0.425),
            y + 0.029,
            0.108,
            0.466 + 0.103 * (index % 3),
            index === 2 ? 0x9f7157 : plaster,
            173 + index,
          )
        } else if (index === 0 || index === 3) {
          for (let k = 0; k < 4; k++)
            b.box(
              x - i * 0.313,
              y + 0.059 + 0.056 * k,
              0.121,
              0.423,
              0.054,
              0.262,
              [0xd1ccbe, 0x524444, 0xaa9659, 0x8a8e82][k],
              0.045 * Math.sin(2 * k + index),
            )
        } else {
          b.round(x - i * 0.269, y + 0.173, 0.127, 0.315, 0.284, 0.171, 0x54514e)
          b.cyl(x - i * 0.269, y + 0.168, 0.235, 0.142, 0.082, 0.142, 0xbeb7ac, 0, HALF)
          b.cyl(x - i * 0.269, y + 0.168, 0.283, 0.105, 0.041, 0.105, black, 0, HALF)
        }
      }
      b.box(x + i * 0.916, 1.907, 0.041, 0.048, 3.841, 0.457, wood)
    }
  })
  tableAtScreen(b, S)
}
function tableAtScreen(b, S) {
  table(b, -27.411, 39.241, 4.476, 1.052, 0.737, HALF, wood, aluminium)
  S.add(-27.449, 39.267, 2.063, 4.447, 0.974)
  for (let j = 0; j < 5; j++) cafeSeat(b, -26.528, 37.698 + j * 0.762, -HALF, wood, wood)
  b.round(-27.249, 0.794, 39.763, 0.342, 0.107, 0.48, 0x87382e, 0.347)
  b.round(-27.41, 0.793, 38.074, 0.563, 0.108, 0.323, 0x385565, -0.287)
  b.cyl(-27.153, 0.82, 40.797, 0.213, 0.176, 0.214, 0x35363b)
  b.cyl(-27.154, 0.915, 40.796, 0.213, 0.017, 0.213, steel)
}
export function lounge(W) {
  const b = new Batch(W.scene, '3号楼 · 下沉客厅'),
    S = W.space
  pit(b, S)
  loungeGroup(b, S, 0)
  loungeGroup(b, S, 1)
  screenWall(W, b)
  b.box(cx, 4.132, cz, 18.609, 0.158, 9.864, white)
  for (let j = 0; j < 10; j++) {
    const x = -27.96 + j * 1.89
    b.box(x, 3.944, cz, 0.15, 0.221, 9.626, white)
    for (let i = -3; i <= 3; i++) b.box(x + 0.948, 4.051, cz + i * 1.273, 1.763, 0.016, 0.009, 0xd0d1ce)
    b.lit(x, 3.844, cz, 0.143, 0.009, 9.615, 0xd7d8d6)
    for (const a of [-1, 1]) {
      b.lit(x + a * 0.086, 3.998, cz, 0.052, 0.106, 9.53, 0xfffbf7)
      b.lit(x + a * 0.132, 4.055, cz, 0.074, 0.017, 9.522, 0xf9f5f1)
    }
    b.lit(x + 0.081, 3.953, cz, 0.046, 0.017, 9.436, 0xfffbf5)
    b.lit(x - 0.087, 3.956, cz, 0.046, 0.017, 9.447, 0xfffbf5)
    if (j % 3 === 0) b.box(x, 3.691, cz + 2.191, 0.235, 0.197, 0.183, concrete)
  }
  for (let i of [-1, 1]) {
    const z = 39.257 + i * 4.791
    for (let j = 0; j < 13; j++) {
      const x = -27.981 + j * 1.419
      b.cyl(x, 3.622, z, 0.066, 0.012, 0.066, 0x757777)
      b.lit(x, 3.609, z, 0.033, 0.01, 0.031, 0xfffbf4)
    }
    b.box(-19.47, 3.911, z, 18.397, 0.571, 0.519, white)
    b.lit(-19.464, 3.912, z - i * 0.333, 18.373, 0.071, 0.157, glowWhite)
    // The two floor shades stand beside the corner sofa. From the
    // doorway they nearly collapse to a line, not from the lower camera.
    const shadeX = i > 0 ? -25.14 : -25.291
    const shadeZ = i > 0 ? 42.518 : 36.218
    suspended(b, shadeX, shadeZ, i)
    S.add(shadeX, shadeZ, 0.455, 0.458, 4.353, -0.39)
  }
  for (const i of [-1, 1]) {
    const x = -22.171 + i * 0.217,
      z = 40.061 + i * 0.644,
      h = 3.366 + i * 0.014,
      d = 0.648 + i * 0.059
    b.cyl(x, 3.99, z, 0.149, 0.078, 0.148, white)
    b.pole(x, (4 + h) * 0.5, z, 0.012, 4 - h, 0.012, aluminium)
    b.put('ball', x, h, z, d, d, d, 0xffbf04, 0, 0, 0, true)
    b.lit(x, h + d * 0.421, z, 0.038, 0.067, 0.034, 0xffefb5)
    b.box(-24.899, 3.602, cz + i * 4.84, 0.343, 0.154, 0.117, white)
    b.lit(-24.9, 3.587, cz + i * 4.9, 0.239, 0.094, 0.019, 0xb5f2bf)
  }
  for (let j = 0; j < 8; j++) {
    const x = -26.787 + 2.041 * j
    b.put('cyl', x, 3.617, 43.78, 0.058, 0.011, 0.058, 0x282827)
    b.put('cyl', x, 3.609, 43.78, 0.036, 0.011, 0.036, 0xfff1d4, 0, 0, 0, true)
    b.cyl(x, 3.61, 34.63, 0.092, 0.027, 0.092, 0x665e54)
    b.put('cyl', x, 3.59, 34.63, 0.066, 0.011, 0.066, 0xffefcf, 0, 0, 0, true)
  }
  // Two small concrete surrounds and a dark lintel frame the whole bar.
  const span = service.right - service.left
  const barX = (service.left + service.right) / 2
  const opening = span + 2 * service.returnWidth
  b.box(barX, 3.774, 33.018, opening + 1.02, 0.824, 0.631, porcelain)
  b.box(barX, 3.512, 33.128, opening, 0.315, 0.467, 0x92938e)
  b.metal(() => {
    b.box(barX, 3.658, 33.364, opening, 0.026, 0.037, aluminium)
    b.box(barX, 3.361, 33.359, opening, 0.032, 0.033, graphite)
  })
  // Position the small light box between overhead beams.
  b.box(-16.421, 3.847, 33.341, 0.355, 0.135, 0.024, 0x456958)
  b.lit(-16.421, 3.851, 33.355, 0.256, 0.044, 0.008, 0xc1f1ca)
  for (const x of [service.left - 1.69, service.right + 1.53]) {
    b.box(x, 3.783, 33.052, 2.183, 0.778, 0.567, white)
    b.box(x, 3.405, 33.131, 2.182, 0.055, 0.447, aluminium)
    for (const i of [-1, 1]) b.lit(x + i * 0.499, 3.378, 33.164, 0.044, 0.009, 0.044, glowWhite)
  }
  wallLights(b, -19.41, 4.19, 44.718, 17.831, 10)
  pot(b, -27.715, 0.008, 43.173, 1.673, bone, 25)
  pot(b, -27.715, 0.006, 35.361, 1.544, white, 11)
  W.reflectOmit.push(b.finish())
}
export function serviceBar(W) {
  const b = new Batch(W.scene, '3号楼 · 吧台'),
    S = W.space
  const jade = 0x153f31

  b.box(-18.438, 2.128, 29.757, 13.124, 4.246, 0.248, jade)
  b.box(-12.643, 2.391, 30.297, 1.556, 3.727, 0.131, 0x24473c)
  S.wall(-18.438, 29.757, 13.124, 0.248, 4.246)
  b.box(-18.438, 3.948, 30.279, 13.065, 0.228, 0.736, 0x889992)
  // Room for the coil above the service screen. A pale roll cover and the
  // thin return below it keep the wound section out of sight from the pit.
  const { centre, face, width, head, drop, pier, breadth, thickness } = screen
  const bottom = head - drop
  b.box(centre, head + 0.139, face - 0.148, width + 0.076, 0.296, 0.413, 0x85918e)
  b.box(centre, head + 0.05, face + 0.036, width + 0.046, 0.118, 0.043, 0x687371)
  b.box(centre, head + 0.018, face - 0.189, width + 0.04, 0.026, 0.343, graphite)
  b.lit(centre, head - 0.009, face + 0.021, width, 0.009, 0.013, 0xf1f6ef)
  b.box(centre, bottom - 0.052, face - 0.165, width + 0.06, 0.062, 0.365, 0x597069)
  for (let j = 0; j < 10; j++) {
    const x = centre + (j - 4.5) * pitch
    b.box(x, head - 0.5 * drop, face - 0.022, 0.034, drop + 0.049, 0.108, aluminium)
    b.box(x, head - 0.5 * drop, face + 0.037, 0.017, drop + 0.02, 0.017, 0x737a7a)
    if (j === 0 || j === 9) b.box(x, head - 0.5 * drop, face - 0.303, 0.054, drop + 0.012, 0.527, jade)
  }
  // The sill and its tracks project past the rear cabinet into the aisle.
  S.wall(centre, face - 0.15, width + 0.083, 0.405, head + 0.284)

  // Recessed black tracks run front to back across the pale ceiling.
  // The two long pendants are below the tracks and in front of the hood.
  for (let k = 0; k < 10; k++) {
    const x = centre + (k - 4.5) * 1.109
    b.box(x, 3.701, 31.463, 0.051, 0.031, 2.341, graphite)
    b.box(x + 0.062, 3.699, 31.463, 0.013, 0.026, 2.342, aluminium)
  }
  for (const sign of [-1, 1]) {
    const x = centre + sign * 2.878
    for (const s of [-1, 1]) b.pole(x + s * 1.146, 3.524, 31.721, 0.012, 0.548, 0.012, steel)
    b.box(x, 3.216, 31.721, 2.926, 0.102, 0.113, porcelain)
    b.lit(x, 3.161, 31.721, 2.908, 0.014, 0.091, 0xe7e1d5)
  }
  for (let i = 0; i < 9; i++) {
    const x = centre + (i - 4) * pitch
    b.pole(x, 3.682, 31.326, 0.013, 0.232, 0.013, graphite)
    b.cyl(x, 3.529, 31.326, 0.043, 0.086, 0.043, steel)
    b.lit(x, 3.483, 31.326, 0.038, 0.013, 0.04, 0xfff9ea)
  }
  b.lit(-18.438, 3.857, 30.413, 12.779, 0.041, 0.039, glowWhite)
  b.lit(-18.438, 1.488, 30.411, 12.781, 0.039, 0.041, glowWhite)
  for (let j = 0; j < 4; j++) {
    const y = 1.057 + j * 0.677
    b.box(-18.438, y, 30.019, 12.92, 0.059, 0.431, 0x325746)
    b.lit(-18.438, y - 0.049, 30.16, 12.879, 0.026, 0.024, glowWarm)
  }
  cabinet(b, -18.441, 30.174, 12.919, 0.877, 0, jade, 0.797, 16)
  S.add(-18.441, 30.17, 12.92, 0.857, 1.066)
  // A milk-glass diffuser with the slight falloff at the top and bottom
  // of the LED box. The moving shutter panels have independent geometry.
  const diffuser = new T.MeshBasicMaterial({
    toneMapped: false,
    color: new T.Color(1.17, 1.23, 1.245),
    map: texture(
      canvas(32, 128, (ctx, w, h) => {
        const a = ctx.createLinearGradient(0, 0, 0, h)
        for (const [t, v] of [
          [0, '#b0bbb9'],
          [0.033, '#dde9e5'],
          [0.28, '#eef8f8'],
          [0.71, '#f7fbfb'],
          [0.95, '#ecf0f0'],
          [1, '#d5dddf'],
        ])
          a.addColorStop(t, v)
        ctx.fillStyle = a
        ctx.fillRect(0, 0, w, h)
      }),
    ),
  })
  // Counter cladding is green, with a backlit translucent lower front.
  const nose = service.customerZ
  const depth = nose - service.aisleZ
  const mid = (nose + service.aisleZ) * 0.5
  for (const [start, end] of [
    [service.left, pier - breadth * 0.5],
    [pier + breadth * 0.5, service.right],
  ]) {
    const x = (start + end) * 0.5
    const len = end - start
    b.box(x, 0.55, mid, len, 1.1, depth - 0.071, 0x214b39)
    b.box(x, 1.126, mid, len, 0.043, depth - 0.022, 0xb9a67a)
    b.box(x, 1.159, mid, len, 0.032, depth, 0x235337)
    b.box(x, 0.131, nose - 0.044, len, 0.262, 0.072, 0xc7caca)
    b.box(x, 0.642, nose - 0.035, len - 0.027, 0.741, 0.028, 0xbfcac8)
    b.plane(x, 0.639, nose - 0.017, len - 0.038, 0.738, 0, 0, diffuser)
    b.box(x, 0.274, nose - 0.023, len, 0.024, 0.046, 0xc4cdc9)
    b.box(x, 1.066, nose - 0.026, len, 0.108, 0.054, 0x234a35)
    b.box(x, 1.008, nose - 0.01, len, 0.011, 0.017, aluminium)
    b.box(x, 1.146, nose + 0.0002, len, 0.012, 0.012, brass)
    const ribs = Math.ceil(len / 0.041)
    for (let j = 0; j < ribs; j++)
      b.box(x + ((j + 0.5) / ribs - 0.5) * len, 0.132, nose - 0.001, 0.012, 0.252, 0.013, 0xa8acab)
    S.add(x, mid, len, depth, service.topY)
  }
  // The pier is square above the worktop. Its foot extends to the face
  // of the counter. Modelling both as one deep wall also hid the R.
  const postZ = screen.z,
    front = nose + 0.012,
    rear = postZ - thickness * 0.5
  const stone = surface('cement', 1.006, 3.283, 0xb9b9b6)
  strip(b, S, pier, 0, postZ, breadth, thickness, 4.167, concrete)
  b.box(pier, 0.588, (front + rear) * 0.5, breadth, 1.176, front - rear, concrete)
  S.wall(pier, (front + rear) * 0.5, breadth, front - rear, 1.178)
  b.plane(pier, 2.666, postZ + thickness * 0.5 + 0.001, breadth, 2.98, 0, 0, stone)
  b.plane(pier, 0.591, front + 0.001, breadth, 1.168, 0, 0, stone)
  for (const s of [-1, 1])
    b.plane(pier + s * (breadth * 0.5 + 0.001), 2.087, postZ, thickness, 4.152, s * HALF, 0, stone)
  b.box(
    pier,
    1.176,
    (postZ + thickness * 0.5 + front) * 0.5,
    breadth,
    0.008,
    front - postZ - thickness * 0.5,
    0xadb3af,
  )
  // Opaque returns stop daylight showing between the back wall and the
  // left edge of the blind. Keep both ends of the bar accessible from behind.
  for (const [edge, sign] of [
    [service.left, -1],
    [service.right, 1],
  ]) {
    const width = service.returnWidth
    const panel = edge + sign * width * 0.5
    const column = edge + sign * (width + service.jamb * 0.5)
    const insetZ = nose - 0.307
    strip(b, S, panel, 0, insetZ, width, 0.614, 3.662, 0x102c21)
    strip(b, S, column, 0, insetZ, service.jamb, 0.624, 4.164, concrete)
    b.plane(column, 1.849, nose + 0.0065, service.jamb - 0.005, 3.696, 0, 0, stone)
    b.box(column + sign * (service.jamb * 0.5 - 0.011), 1.82, nose + 0.009, 0.011, 3.632, 0.006, 0x737b78)
    b.box(panel, 1.718, nose + 0.002, width - 0.035, 3.388, 0.006, 0x0e211c)
    for (const y of [0.092, 1.42, 2.787]) {
      b.metal(() => b.box(panel, y, nose + 0.009, width - 0.021, 0.012, 0.012, aluminium))
    }
    b.box(edge + sign * 0.009, 1.761, nose - 0.009, 0.015, 3.444, 0.029, 0x868e89)
    b.box(panel, 0.059, nose + 0.008, width, 0.044, 0.015, graphite)
  }
  const shelfLeft = centre - width / 2
  const shelfRight = centre + width / 2
  // The shutter is very slightly wider than the counter. Fill the reveals
  // at shutter depth, leaving the continuous service aisle unobstructed.
  for (const [edge, side] of [
    [shelfLeft, -1],
    [shelfRight, 1],
  ]) {
    b.box(edge + side * 0.203, 1.967, face - 0.139, 0.365, 3.906, 0.296, 0x192e26)
    b.box(edge + side * 0.049, 1.979, face + 0.011, 0.068, 3.934, 0.041, 0x545b56)
    S.wall(edge + side * 0.186, face - 0.139, 0.382, 0.324, 3.914)
  }
  cordials(b)
  b.at(-0.247, 0, -0.22, 0, () => {
    for (let x of [-16.748]) {
      b.cyl(x, 1.433, 32.96, 0.407, 0.493, 0.407, 0xb8b6a2)
      b.cyl(x, 1.689, 32.96, 0.413, 0.036, 0.413, steel)
      b.pole(x, 1.726, 32.96, 0.074, 0.042, 0.074, black)
      b.pole(x, 1.318, 33.217, 0.021, 0.159, 0.021, black)
      b.rod(x, 1.379, 33.129, x, 1.379, 33.22, 0.018, aluminium)
      b.cyl(x, 1.434, 32.96, 0.421, 0.396, 0.421, 0x404745)
      b.box(x, 1.481, 33.172, 0.136, 0.162, 0.012, 0xbcce9c)
      b.box(x, 1.493, 33.181, 0.099, 0.093, 0.006, 0x626b52)
      b.cyl(x, 1.19, 33.214, 0.221, 0.014, 0.221, steel)
    }
  })
  b.at(-0.395, 0, -0.215, 0, () => {
    // Espresso machines, a steaming wand, warming tray and the order screen.
    for (const offset of [0, 0.768]) {
      const x = -15.727 + offset
      b.at(x, 1.178, 33.037, 0, () => {
        b.round(0, 0.023, 0, 0.615, 0.038, 0.502, graphite)
        b.round(0, 0.249, -0.087, 0.612, 0.431, 0.313, 0x525556)
        b.box(0, 0.37, 0.055, 0.611, 0.209, 0.295, black)
        b.box(0, 0.37, 0.208, 0.57, 0.169, 0.018, 0xc8c7c2)
        b.box(0, 0.452, 0.006, 0.633, 0.078, 0.463, steel)
        b.box(0, 0.399, 0.222, 0.168, 0.066, 0.016, black)
        b.lit(0, 0.399, 0.231, 0.129, 0.048, 0.008, 0x97c5bd)
        b.box(0, 0.055, 0.148, 0.561, 0.021, 0.179, aluminium)
        for (let j = 0; j < 10; j++) b.box(-0.24 + j * 0.052, 0.068, 0.151, 0.011, 0.003, 0.138, graphite)
        for (const s of [-1, 1]) {
          b.cyl(s * 0.127, 0.25, 0.112, 0.115, 0.048, 0.115, steel)
          b.pole(s * 0.127, 0.211, 0.112, 0.022, 0.042, 0.022, black)
          b.rod(s * 0.127, 0.245, 0.124, s * 0.217, 0.232, 0.316, 0.024, graphite)
          b.box(s * 0.181, 0.34, 0.224, 0.104, 0.055, 0.021, graphite)
          b.put('cyl', s * 0.181, 0.342, 0.234, 0.029, 0.014, 0.029, 0xffae46, 0, HALF, 0, true)
          cup(b, s * 0.128, 0.498, -0.039, porcelain)
        }
        b.rod(-0.256, 0.257, 0.152, -0.287, 0.119, 0.276, 0.015, steel)
      })
    }
    b.round(-14.113, 1.436, 32.97, 0.723, 0.535, 0.638, graphite)
    for (let j = 0; j < 3; j++) cup(b, -14.304 + j * 0.223, 1.729, 32.901, porcelain)
    b.at(-14.113, 1.438, 33.288, 0, () => {
      b.box(0, 0, 0, 0.611, 0.39, 0.018, 0x151e20)
      b.lit(0, 0, 0.012, 0.542, 0.342, 0.006, 0x819985)
      for (let i = 0; i < 7; i++) {
        b.box(-0.061, 0.133 - i * 0.044, 0.019, 0.331, 0.012, 0.005, 0x4a5e47)
        b.box(0.189, 0.133 - i * 0.044, 0.019, 0.064, 0.011, 0.005, 0x365545)
      }
    })
  })
  pot(b, -22.916, 1.177, 32.804, 0.279, 0x884735, 541)
  pot(b, -18.152, 1.176, 32.982, 0.271, 0x764232, 245)
  for (let i = 0; i < 6; i++) {
    const x = -23.581 + i * 2.118
    b.rod(x, 4.21, 31.352, x, 3.84, 31.352, 0.013, steel)
    b.box(x, 3.801, 31.318, 2.091, 0.12, 2.36, white)
    b.box(x, 3.729, 31.308, 2.064, 0.029, 2.317, 0xcaccc9)
  }
  cabinet(b, -26.811, 30.695, 2.623, 0.887, 0, wood)
  S.add(-26.811, 30.691, 2.621, 0.571, 0.894)
  W.reflectOmit.push(b.finish())
  buildShutter(W)
}
