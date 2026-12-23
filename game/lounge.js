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
import { cafeSeat, table, cabinet, bottle, cup, notebook } from './interior.js'
import { pot } from './foliage.js'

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
      solid(!i ? 0xe5e4de : i === 3 ? 0x30735b : 0x278063, {
        roughness: 0.302,
        metalness: 0.052,
        envMapIntensity: 0.486,
      }),
    )
    if (i < 3) S.step(cx, cz, w - i * 0.648, d - i * 0.648, -0.13 * (i + 1))
  }
  // A green threshold wraps around the last step nearest the glass door.
  b.box(-11.355, 0.0015, 39.262, 2.319, 0.004, 8.916, 0x338d6a)
  // The white circulation path extends to the glazed threshold.
  floor(b, -19.57, 30.565, 18.725, 2.113, 'tile', 0.006, 4.352)
  b.box(-10.35, -0.11, 39.25, 0.323, 0.212, 12.657, plaster)
  for (let z of [44.818, 33.741]) {
    b.box(cx, 0.001, z, 18.463, 0.004, 0.011, concrete)
  }
}
function cloudSeat(b, x, z, rot, n = 3, arm = 1) {
  b.at(x, -0.39, z, rot, () => {
    const w = 0.926 * n
    b.shade(0, 0, w * 1.434, 1.911, 0.02)
    b.round(0, 0.104, 0, w - 0.279, 0.155, 0.793, 0x96846d)
    b.roll(0, 0.291, 0.024, w + 0.133, 0.494, 0.999, 0xf2f0e8)
    for (let i = 0; i < n; i++) {
      const X = (i - (n - 1) * 0.5) * 0.926
      b.roll(X, 0.343, 0.092, 0.986, 0.269, 0.947, 0xf2f0eb, 0, 0.061)
      b.roll(X, 0.546, -0.331, 1.017, 0.838, 0.474, 0xf3f1ec, 0, -0.114)
      b.roll(X, 0.726, -0.268, 0.972, 0.435, 0.396, 0xf0eeea, 0, -0.163)
    }
    for (let k of [-1, 1]) {
      b.roll(k * w * 0.5, 0.442, 0.013, 0.382, 0.583, 0.947, k === arm ? 0xb18548 : 0xf0ede8)
      if (n > 1)
        b.roll(
          k * (w * 0.5 - 0.321),
          0.591,
          -0.039,
          0.454,
          0.41,
          0.188,
          k === arm ? 0xe8ddcf : 0xded8ce,
          k * 0.288,
          -0.279,
          k * 0.341,
        )
    }
  })
}
function lowTable(b, x, z, r = 0.427, lamp = false, h = 0.478) {
  b.at(x, -0.379, z, 0, () => {
    b.shade(0, 0, r * 2.85, r * 2.62, 0.011)
    b.cyl(0, h, 0, r * 2, 0.054, r * 2, wood)
    for (let j = 0; j < 3; j++) {
      const a = (j * TAU) / 3
      b.rod(
        Math.cos(a) * r * 0.811,
        0,
        Math.sin(a) * r * 0.811,
        Math.cos(a) * r * 0.668,
        h,
        Math.sin(a) * r * 0.668,
        0.019,
        wood,
      )
    }
    if (lamp) {
      b.cone(0, h + 0.158, 0, 0.119, 0.242, 0.119, white)
      b.put('cyl', 0, h + 0.271, 0, 0.241, 0.045, 0.241, 0xffe5a8, 0, 0, 0, true)
    } else notebook(b, 0, h + 0.027, 0, 0.341)
  })
}
function loungeGroup(b, S, i) {
  const x = i ? -22.574 : -16.532,
    z = i ? 40.658 : 38.533,
    dir = i ? 1 : -1
  b.plane(x, -0.379, z, 4.51, 4.105, 0, -HALF, surface('woven', 1, 1, i ? 0xeee8db : 0xede8de))
  for (let j of [-1, 1]) b.box(x + j * 2.128, -0.375, z, 0.031, 0.004, 4.063, 0xc99971)
  cloudSeat(b, x - dir * 1.53, z, dir * HALF, 3, dir)
  S.add(x - dir * 1.529, z, 0.991, 3.021, 1.021, -0.39)
  cloudSeat(b, x - 0.067, z - dir * 1.495, dir > 0 ? 0 : PI, 2, 0)
  S.add(x - 0.068, z - dir * 1.496, 2.073, 0.974, 1.013, -0.39)
  lowTable(b, x + 0.419 * dir, z + 0.214 * dir, 0.441, false, 0.468)
  lowTable(b, x - 0.074 * dir, z - 0.337 * dir, 0.301, true, 0.357)
  S.add(x + 0.212 * dir, z, 1.091, 1.192, 0.428, -0.39)
}
function suspended(b, x, z) {
  const rail = 0x898480
  b.at(x, 0, z, 0, () => {
    const top = 3.972
    const p = V(0, 1.012, 0),
      r = V(0, top, 0)
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2,
        c = V(Math.sin(a) * 0.603, 2.739, Math.cos(a) * 0.603)
      b.rod(...p.toArray(), ...c.toArray(), 0.019, rail)
      b.rod(...c.toArray(), ...r.toArray(), 0.02, rail)
      const D = V(Math.sin(a + HALF) * 0.603, 2.739, Math.cos(a + HALF) * 0.603)
      b.rod(...c.toArray(), ...D.toArray(), 0.019, rail)
      const g = new T.BufferGeometry()
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute([...c.toArray(), ...p.toArray(), ...D.toArray(), ...r.toArray()], 3),
      )
      g.setIndex([0, 1, 2, 0, 2, 3])
      g.computeVertexNormals()
      b.mesh(g, sail, false)
    }
    b.pole(0, 0.54, 0, 0.049, 1.063, 0.049, steel)
    b.cyl(0, 0.03, 0, 0.573, 0.027, 0.573, 0x989997)
  })
}
const sail = glazing(0xe0ded4, 0.394, 0.171)
function screenWall(W, b) {
  const S = W.space
  strip(b, S, -28.684, 0, 39.211, 0.33, 9.044, 4.29, 0xb99568)
  strip(b, S, -28.748, 0, 32.349, 0.229, 5.786, 4.246, white)
  b.at(-28.465, 0, 39.242, HALF, () => {
    b.box(0, 1.988, -0.054, 4.866, 3.821, 0.157, 0xd2b58f)
    b.box(0, 2.028, 0.091, 4.497, 2.588, 0.145, 0xefe7db)
    b.box(0, 2.028, 0.192, 4.228, 2.404, 0.131, black)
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
    b.plane(0, 2.023, 0.261, 4.141, 2.331, 0, 0, mat)
    W.screen = { mat, home: mat.map }
    for (let i of [-1, 1]) {
      const x = i * 3.329
      b.box(x, 1.962, -0.053, 1.844, 3.834, 0.179, 0xd2b08a)
      cabinet(b, x, 0, 1.825, 0.621, 0, 0xd2b893, 0.37, 3)
      for (let j = 0; j < 4; j++) {
        const y = 0.645 + j * 0.764
        b.box(x, y, 0.076, 1.908, 0.052, 0.417, wood)
        b.lit(x, y - 0.048, 0.229, 1.74, 0.032, 0.018, 0xffedbe)
        for (let k = 0; k < 3; k++)
          b.box(
            x + i * (0.21 + k * 0.083),
            y + 0.179,
            0.081,
            0.062,
            0.295,
            0.161,
            [0x8d493b, 0x52604f, 0xf2dfbc][(k + j) % 3],
            0,
            0,
            k === 2 ? 0.19 : 0,
          )
        if (j !== 3) pot(b, x - i * 0.427, y + 0.034, 0.095, 0.644, plaster, 173 + j)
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
    b.box(x, 3.911, cz, 0.153, 0.324, 9.626, white)
    b.lit(x + 0.103, 3.93, cz, 0.091, 0.026, 9.436, glowWhite)
    b.lit(x - 0.107, 3.917, cz, 0.082, 0.023, 9.447, glowWhite)
    if (j % 3 === 0) b.box(x, 3.691, cz + 2.191, 0.235, 0.197, 0.183, concrete)
  }
  for (let i of [-1, 1]) {
    const z = 39.257 + i * 4.791
    b.box(-19.47, 3.911, z, 18.397, 0.571, 0.519, white)
    b.lit(-19.464, 3.903, z - i * 0.333, 18.373, 0.082, 0.124, glowWhite)
    suspended(b, -25.129, 39.196 + i * 4.747)
    S.add(-25.129, 39.196 + i * 4.747, 0.794, 0.782, 3.83)
  }
  for (const i of [-1, 1]) {
    const x = -21.436 + i * 0.092,
      z = 39.425 + i * 0.775,
      h = 3.256 + i * 0.032,
      d = 0.735 + i * 0.017
    b.cyl(x, 3.99, z, 0.149, 0.078, 0.148, white)
    b.pole(x, (4 + h) * 0.5, z, 0.012, 4 - h, 0.012, aluminium)
    b.put('ball', x, h, z, d, d, d, 0xffb200, 0, 0, 0, true)
    b.lit(x, h + 0.379, z, 0.038, 0.067, 0.034, 0xffefb5)
    b.box(-24.899, 3.602, cz + i * 4.84, 0.343, 0.154, 0.117, white)
    b.lit(-24.9, 3.587, cz + i * 4.9, 0.239, 0.094, 0.019, 0xb5f2bf)
  }
  for (let j = 0; j < 8; j++) {
    const x = -26.787 + 2.041 * j
    b.cyl(x, 3.61, 34.63, 0.092, 0.027, 0.092, 0x665e54)
    b.put('cyl', x, 3.59, 34.63, 0.066, 0.011, 0.066, 0xffefcf, 0, 0, 0, true)
  }
  wallLights(b, -19.41, 4.19, 44.718, 17.831, 10)
  pot(b, -27.288, 0.008, 42.776, 1.673, bone, 25)
  pot(b, -27.282, 0.006, 35.796, 1.544, white, 11)
  W.reflectOmit.push(b.finish())
}
function letters(W, S) {
  const b = new Batch(W.scene, '吧台 · 卷帘'),
    span = 12.681 / 9
  for (let j = 0; j < 9; j++) {
    const glyph = 'STORMBASE'[j]
    const x = -18.439 + (j - 4) * span
    b.box(x, -1.156, 0, span - 0.052, 2.317, 0.066, 0xa5a7a4)
    b.sign(
      x,
      -1.158,
      0.041,
      span - 0.071,
      2.319,
      0,
      (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, w, h)
        grad.addColorStop(0, '#cbcecc')
        grad.addColorStop(0.51, '#9a9e9a')
        grad.addColorStop(1, '#b2b6b4')
        g.fillStyle = grad
        g.fillRect(0, 0, w, h)
        txt(
          g,
          glyph,
          w * 0.5,
          h * 0.509,
          h * 0.494,
          '#161a1b',
          'center',
          '"Arial Black",Arial',
          900,
          w * 0.703,
        )
        for (let k = 0; k < 113; k++) {
          g.fillStyle = '#15151969'
          g.fillRect(0, (k * h) / 113, w, h / 362)
          g.fillStyle = '#eaf1eb74'
          g.fillRect(0, (k * h) / 113 + h / 346, w, h / 343)
        }
      },
      { res: 182, basic: false, alpha: false },
    )
    b.box(x, -2.328, 0, span - 0.042, 0.032, 0.079, concrete)
  }
  const mesh = b.finish()
  mesh.position.set(0, 3.827, 30.28)
  mesh.userData.noBake = true
  W.shutters = mesh
  W.reflectOmit.push(mesh)
}
export function serviceBar(W) {
  const b = new Batch(W.scene, '3号楼 · 吧台'),
    S = W.space
  const jade = 0x153f31
  const bottleColors = [0x683821, 0x294343, 0x25378c, 0x9a5b28, 0x6e1a25, 0x9f8345, 0xd8e1dc]
  const gin = solid(0xb8c5bf, { metalness: 0.476, roughness: 0.112, envMapIntensity: 0.809 })
  b.box(-18.438, 2.128, 29.757, 13.124, 4.246, 0.248, jade)
  S.wall(-18.438, 29.757, 13.124, 0.248, 4.246)
  b.box(-18.438, 3.948, 30.279, 13.065, 0.228, 0.736, 0x889992)
  for (let j = 0; j < 10; j++) {
    const x = -24.801 + j * 1.416
    b.box(x, 2.635, 30.302, 0.061, 2.439, 0.138, aluminium)
    b.lit(x, 3.819, 30.401, 0.067, 0.031, 0.056, glowWhite)
  }
  b.lit(-18.438, 3.857, 30.413, 12.779, 0.041, 0.039, glowWhite)
  b.lit(-18.438, 1.488, 30.411, 12.781, 0.039, 0.041, glowWhite)
  for (let j = 0; j < 4; j++) {
    const y = 1.057 + j * 0.677
    b.box(-18.438, y, 30.019, 12.92, 0.059, 0.431, 0x325746)
    b.lit(-18.438, y - 0.049, 30.16, 12.879, 0.026, 0.024, glowWarm)
    for (let i = 0; i < 28; i++) {
      if ((i + j) % 5 === 3) continue
      const x = -24.381 + i * 0.437
      bottle(
        b,
        x,
        y + 0.036,
        30.049,
        bottleColors[(i + 3 * j) % 7],
        false,
        0.279 + 0.069 * Math.cos(i * 6.85),
      )
    }
  }
  cabinet(b, -18.441, 30.174, 12.919, 0.877, 0, jade, 0.797, 16)
  S.add(-18.441, 30.17, 12.92, 0.857, 1.066)
  // Counter cladding is green, with a backlit translucent lower front.
  for (let [x, len] of [
    [-21.757, 6.47],
    [-14.938, 6.368],
  ]) {
    b.box(x, 0.558, 33.015, len, 1.116, 0.929, jade)
    b.box(x, 1.112, 33.017, len, 0.071, 0.977, brass)
    b.box(x, 1.159, 33.012, len, 0.032, 1.014, 0x2b634b)
    b.box(x, 0.129, 33.481, len, 0.258, 0.128, steel)
    b.lit(x, 0.616, 33.503, len - 0.032, 0.748, 0.037, 0xe5fcf9)
    b.box(x, 1.018, 33.518, len, 0.091, 0.066, 0x214f3d)
    for (let j = 0; j < 95; j++)
      b.box(x + (j / 95 - 0.5) * len, 0.132, 33.547, 0.014, 0.203, 0.021, 0x626965)
    S.add(x, 33.017, len, 1.016, 1.178)
  }
  strip(b, S, -18.286, 0, 33.068, 0.421, 1.141, 4.167, concrete)
  for (let x of [-25.192, -11.579]) strip(b, S, x, 0, 33.049, 0.384, 1.103, 4.216, jade)
  for (let i = 0; i < 14; i++) {
    const x = -23.226 + i * 0.159
    bottle(
      b,
      x,
      1.182,
      32.919 + 0.127 * Math.sin(i * 7),
      bottleColors[(i + 3) % 7],
      false,
      0.292 + 0.152 * Math.sin(i * 8.823),
    )
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 7; i++) {
      const x = -20.573 + 0.124 * i,
        z = 32.754 + 0.173 * j
      b.finishAs(gin, () => {
        b.pole(x, 1.189, z, 0.094, 0.008, 0.094, white)
        b.pole(x, 1.238, z, 0.012, 0.102, 0.012, aluminium)
        b.cone(x, 1.322, z, 0.115, 0.094, 0.115, bone, 0, PI)
      })
    }
  for (let x of [-17.491, -16.838]) {
    b.cyl(x, 1.433, 32.96, 0.407, 0.493, 0.407, 0xb8b6a2)
    b.cyl(x, 1.689, 32.96, 0.413, 0.036, 0.413, steel)
    b.pole(x, 1.726, 32.96, 0.074, 0.042, 0.074, black)
    b.pole(x, 1.318, 33.217, 0.021, 0.159, 0.021, black)
  }
  b.round(-13.243, 1.436, 32.97, 0.723, 0.535, 0.638, graphite)
  for (let j = 0; j < 3; j++) cup(b, -13.434 + j * 0.223, 1.729, 32.901, porcelain)
  pot(b, -12.269, 1.18, 33.04, 0.781, white, 245)
  for (let i = 0; i < 6; i++) {
    const x = -23.581 + i * 2.118
    b.rod(x, 4.21, 31.352, x, 3.84, 31.352, 0.013, steel)
    b.box(x, 3.801, 31.318, 2.091, 0.12, 2.36, white)
    b.lit(x, 3.729, 31.308, 2.064, 0.029, 2.317, glowWhite)
  }
  cabinet(b, -26.811, 30.695, 2.623, 0.887, 0, wood)
  S.add(-26.811, 30.691, 2.621, 0.571, 0.894)
  W.reflectOmit.push(b.finish())
  letters(W, S)
}
