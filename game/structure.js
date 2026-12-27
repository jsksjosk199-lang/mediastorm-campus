import { PI } from './kit.js'
import { FLOOR } from './data.js'
import {
  roofDeck,
  white,
  plaster,
  graphite,
  black,
  dark,
  steel,
  windowGlass,
  smoke,
  windowWall,
  blockFloor,
} from './materials.js'
const HALF = PI / 2
// Orthogonal cutouts keep the floor model identical to the collision slabs.
export function upperDeck(b, S, rect, holes = [], mat = plaster, thickness = 0.252) {
  const [x0, x1, z0, z1] = rect
  const cuts = [...new Set([z0, z1, ...holes.flatMap((h) => h.slice(2, 4))])]
    .filter((z) => z >= z0 && z <= z1)
    .sort((a, b) => a - b)
  for (let j = 1; j < cuts.length; j++) {
    const a = cuts[j - 1],
      e = cuts[j],
      z = (a + e) * 0.5
    const row = holes.filter((h) => z >= h[2] && z < h[3]).sort((a, b) => a[0] - b[0])
    let left = x0
    for (const slot of row.concat([[x1, x1]])) {
      const right = Math.min(slot[0], x1)
      if (right > left + 0.0001)
        blockFloor(b, S, (right + left) * 0.5, z, right - left, e - a, FLOOR, thickness, mat)
      left = Math.max(left, slot[1])
    }
  }
}
export function shellWindows(
  b,
  x,
  z,
  w,
  rot,
  n = 8,
  base = 0,
  yTop = 8.209,
  ext = graphite,
  inner = plaster,
  door = false,
) {
  b.at(x, base, z, rot, () => {
    const dx = w / n
    b.box(0, 0.181, 0, w, 0.362, 0.276, ext)
    b.box(0, 0.192, -0.146, w, 0.378, 0.169, inner)
    b.box(0, 4.323, 0, w, 0.881, 0.281, ext)
    b.box(0, 4.248, -0.141, w, 0.526, 0.174, inner)
    b.box(0, yTop - 0.386, 0, w, 0.772, 0.276, ext)
    b.box(0, yTop - 0.402, -0.141, w, 0.811, 0.171, inner)
    for (let j = 0; j < n; j++) {
      const X = (j + 0.5) * dx - w / 2
      for (const y of [0, FLOOR]) {
        const height = y ? yTop - FLOOR - 1.091 : 3.554
        windowWall(
          b,
          X,
          y + 0.338,
          -0.076,
          dx - 0.499,
          height,
          0,
          4,
          0x22282b,
          windowGlass,
          0.684,
          0.058,
          0.103,
        )
        b.box(X, y + 0.327, -0.227, dx - 0.477, 0.049, 0.269, plaster)
        b.box(X, y + 0.308, 0.077, dx - 0.477, 0.067, 0.169, ext)
        for (let i of [-1, 1]) {
          b.box(X + dx * 0.38 * i, y + height * 0.434, -0.1, 0.122, 0.036, 0.141, black)
          if (j % 2 === 0)
            b.box(
              X + i * (dx - 0.488) * 0.378,
              y + height * 0.482,
              -0.092,
              (dx - 0.492) * 0.232,
              0.044,
              0.125,
              dark,
            )
        }
        b.box(X, y + height + 0.358, 0.042, dx - 0.384, 0.104, 0.277, ext)
      }
    }
    for (let j = 0; j <= n; j++) {
      const X = -w / 2 + j * dx
      b.box(X, yTop / 2, 0.077, 0.496, yTop, 0.431, ext)
      b.box(X, yTop * 0.5, -0.214, 0.459, yTop, 0.231, inner)
      b.box(X - 0.193, yTop / 2, 0.286, 0.039, yTop, 0.044, 0x313639)
      b.box(X + 0.193, yTop / 2, 0.286, 0.039, yTop, 0.044, 0x313639)
    }
  })
}
// A raised roof monitor admits daylight along the full length of the atrium.
export function monitorRoof(
  b,
  x,
  z,
  w,
  d,
  edge,
  rise,
  slot,
  spine,
  clerestory = 1.192,
  rot = 0,
  roof = 0x888987,
  profile = null,
) {
  b.at(x, 0, z, rot, () => {
    const lining = profile?.soffit ?? white,
      cap = profile?.ridge ?? white,
      edgePaint = profile?.trim ?? white
    const a = Math.atan2(rise, w / 2),
      highest = edge + rise,
      low = highest - slot * 0.5 * Math.tan(a)
    for (const i of [-1, 1]) {
      const sw = (w - slot) / 2,
        l = sw / Math.cos(a)
      const r = (w + slot) * 0.25,
        X = i * r,
        Y = (low + edge) * 0.5
      b.box(X, Y, 0, l + 0.092, 0.211, d + 0.381, roof, 0, 0, -a * i)
      b.box(X, Y - 0.168, 0, l + 0.041, 0.122, d - 0.012, lining, 0, 0, -a * i)
      for (const j of [-1, 1]) {
        b.box(X, Y, j * (d * 0.5 + 0.153), l + 0.067, 0.412, 0.121, roof, 0, 0, -a * i)
        b.box(
          i * slot * 0.25,
          highest - slot * 0.25 * Math.tan(a),
          j * (spine + d) * 0.25,
          (slot * 0.5) / Math.cos(a) + 0.021,
          0.215,
          (d - spine) * 0.5 + 0.351,
          roof,
          0,
          0,
          -a * i,
        )
        b.box(
          i * slot * 0.25,
          highest - 0.174 - slot * 0.25 * Math.tan(a),
          j * (spine + d) * 0.25,
          (slot * 0.5) / Math.cos(a) + 0.024,
          0.12,
          (d - spine) * 0.5 + 0.015,
          lining,
          0,
          0,
          -a * i,
        )
      }
      roofDeck(b, X, Y, 0, l + 0.098, d + 0.364, -a * i, roof, 0.106, 0.473)
      for (let j of [-1, 1]) {
        roofDeck(
          b,
          i * slot * 0.25,
          highest - slot * 0.25 * Math.tan(a),
          j * (spine + d) * 0.25,
          (slot * 0.5) / Math.cos(a) + 0.024,
          (d - spine) * 0.5 + 0.337,
          -a * i,
          roof,
          0.109,
          0.473,
        )
      }
      b.box(i * w * 0.5, edge - 0.108, 0, 0.259, 0.446, d + 0.512, roof)
      b.box(i * (w * 0.5 - 0.119), edge - 0.368, 0, 0.323, 0.159, d, white)
      if (profile) b.box(i * slot * 0.5, low - 0.135, 0, 0.235, 0.287, spine, edgePaint)
      else b.box(i * slot * 0.5, low - 0.385, 0, 0.265, 0.756, spine, edgePaint)
      b.box(i * slot * 0.5, low + 0.165, 0, 0.208, 0.309, spine, profile ? edgePaint : roof)
      if (profile) profile.windows(b, i, slot, low + 0.239, clerestory, spine, windowGlass)
      else
        windowWall(
          b,
          i * slot * 0.5,
          low + 0.239,
          0,
          spine,
          clerestory,
          i * HALF,
          Math.round(spine / 1.386),
          0x3f494f,
          rot ? smoke : windowGlass,
          0,
          0.065,
          0.114,
        )
      const Y2 = low + 0.205 + clerestory + slot * 0.25 * Math.tan(a)
      b.box(
        i * slot * 0.25,
        Y2,
        0,
        (slot * 0.5) / Math.cos(a) + (profile ? 0.106 : 0.26),
        0.221,
        spine + 0.529,
        roof,
        0,
        0,
        -a * i,
      )
      b.box(
        i * slot * 0.25,
        Y2 - 0.139,
        0,
        (slot * 0.5) / Math.cos(a) + 0.02,
        0.065,
        spine,
        cap,
        0,
        0,
        -a * i,
      )
      if (profile) b.box(i * slot * 0.5, low + 0.193 + clerestory, 0, 0.107, 0.141, spine + 0.364, roof)
      else b.box(i * slot * 0.5, low + 0.181 + clerestory, 0, 0.22, 0.241, spine + 0.364, roof)
      roofDeck(
        b,
        i * slot * 0.25,
        Y2,
        0,
        (slot * 0.5) / Math.cos(a) + (profile ? 0.114 : 0.268),
        spine + 0.537,
        -a * i,
        roof,
        0.112,
        0.473,
      )
      for (let j = 0; j <= 6; j++) {
        const Z = (j / 6 - 0.5) * spine
        b.box(X, Y - 0.312, Z, l, 0.227, 0.17, edgePaint, 0, 0, -a * i)
        if (profile && j > 0 && j < 6) continue
        if (profile) {
          // Finish the slanted edge where the lower roof meets the end cap.
          b.box(
            i * slot * 0.25,
            highest + 0.057 - slot * 0.25 * Math.tan(a),
            Z,
            (slot * 0.5) / Math.cos(a) + 0.014,
            0.329,
            0.212,
            edgePaint,
            0,
            0,
            -a * i,
          )
        }
        b.box(i * slot * 0.5, low + clerestory * 0.5, Z, 0.199, clerestory + 0.529, 0.185, plaster)
        b.box(
          i * slot * 0.25,
          Y2 - 0.292,
          Z,
          (slot * 0.5) / Math.cos(a),
          0.342,
          0.171,
          edgePaint,
          0,
          0,
          -a * i,
        )
      }
    }
    for (const i of [-1, 1]) {
      b.box(0, highest + 0.163 + clerestory * 0.5, i * spine * 0.5, slot, clerestory, 0.173, roof)
      for (let j = 1; j < 17; j++) {
        const X = slot * (j / 17 - 0.5),
          dh = Math.abs(X) * Math.tan(a)
        b.box(
          X,
          highest + 0.152 + clerestory * 0.5 - dh,
          i * spine * 0.5,
          slot / 17 + 0.061,
          clerestory,
          0.198,
          roof,
        )
      }
    }
    b.box(0, highest + 0.33 + clerestory, 0, 0.231, 0.084, spine + 0.546, 0xb7bdbe)
  })
}
export function cladGable(b, x, z, w, height, rise, ry, c = 0x989c9f) {
  b.at(x, 0, z, ry, () => {
    const n = Math.ceil(w / 0.41),
      step = w / n
    for (let i = 0; i < n; i++) {
      const X = (i + 0.5) * step - w * 0.5,
        Y = rise * (1 - (2 * Math.abs(X)) / w)
      b.box(X, height + Y * 0.5, 0, step + 0.001, Y + 0.033, 0.176, c)
      b.box(X, height + Y * 0.5, -0.109, step + 0.001, Y + 0.032, 0.07, plaster)
      b.box(X, height + Y * 0.5, 0.101, 0.022, Y + 0.029, 0.067, 0x85898b)
    }
  })
}
export function ribbed(b, x, z, w, h, ry, c = steel, base = 0, step = 0.299) {
  b.at(x, base, z, ry, () => {
    b.box(0, h * 0.5, 0, w, h, 0.197, c)
    b.box(0, h * 0.5, -0.137, w, h, 0.113, plaster)
    const n = Math.floor(w / step)
    for (let j = 0; j < n; j++) b.box(w * ((j + 0.5) / n - 0.5), h * 0.5, 0.119, 0.033, h, 0.041, c)
  })
}
export function exposeSteel(b, x, y, z, w, d, alongZ = true, c = steel) {
  b.at(x, y, z, alongZ ? 0 : HALF, () => {
    b.box(0, 0, 0, w * 0.099, w, d, c)
    for (const i of [-1, 1]) b.box(0, i * w * 0.471, 0, w * 0.751, w * 0.094, d, c)
  })
}
