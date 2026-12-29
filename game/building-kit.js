import { walkingBlock } from './footing.js'
import { T, V, Batch, PI, lerp, txt, en } from './kit.js'
import { FLOOR } from './data.js'
import {
  roofDeck,
  white,
  concrete,
  aluminium,
  graphite,
  black,
  dark,
  oak,
  steel,
  glowWarm,
  glowWhite,
  glass,
  windowGlass,
  doorGlass,
  glazing,
  withGlass,
  windowWall,
  illuminated,
} from './materials.js'
const HALF = PI / 2
const vestibuleGlass = glazing(0xe3f4ef, 0.143, 0.502)
export function slidingDoor(W, x, z, w, h, rot, frameCol = aluminium, plain = false, band = false) {
  const children = []
  for (let leaf = 0; leaf < 2; leaf++) {
    const p = new Batch(W.scene, '自动移门')
    withGlass(p, 0, h / 2, 0, w / 2, h, 0, plain ? vestibuleGlass : doorGlass)
    p.box(0, h - 0.042, 0, w / 2, 0.079, 0.07, frameCol)
    p.box(0, 0.024, 0, w / 2, 0.048, 0.049, frameCol)
    for (let j of [-1, 1]) p.box(j * w * 0.25, h / 2, 0, 0.012, h, 0.024, 0x607879)
    if (band) {
      for (let j of [-1, 1]) {
        p.box(j * w * 0.25, h / 2, 0, 0.017, h, 0.028, aluminium)
        p.box(j * w * 0.25, h / 2, 0.015, 0.011, h, 0.003, white)
      }
      for (let y of [0.965, 1.003]) p.box(0, y, 0.004, w * 0.5, 0.005, 0.005, 0xe3e8df)
    }
    if (!plain) {
      const count = 8
      for (let j = 0; j < count; j++)
        p.box(-(j / count - 0.44) * w * 0.459, 1.27, 0, w * 0.022, 0.018, 0.012, white)
    }
    const mesh = p.finish()
    mesh.rotation.y = rot
    children.push(mesh)
  }
  let open = 0
  const c = Math.cos(rot),
    s = Math.sin(rot)
  const door = {
    x,
    z,
    w,
    h,
    rot,
    children,
    sync(px, pz, y, dt = 0.016, cut = false, position = null) {
      const rx = (px - x) * c - (pz - z) * s,
        rz = (px - x) * s + (pz - z) * c
      const to = y < 2.8 && Math.abs(rx) < w * 0.71 && Math.abs(rz) < 3.4 ? 1 : 0
      open = position ?? (cut ? to : lerp(open, to, 1 - Math.exp(-dt * (to ? 7 : 4))))
      for (let i = 0; i < 2; i++) {
        const dx = (i ? 1 : -1) * (w * 0.25 + w * 0.224 * open)
        children[i].position.set(x + c * dx, 0, z - s * dx)
      }
    },
  }
  door.sync(100, 100, 0, 1, true)
  W.doors.push(door)
}
function glassRamp(b, x, z, ux, uz, l, wide, h, y0 = 0) {
  const px = -uz,
    pz = ux
  for (let i of [-1, 1]) {
    const X = x + i * wide * 0.5 * px,
      Z = z + i * wide * 0.5 * pz
    const a = V(X, y0, Z),
      d = V(X + ux * l, y0 + h, Z + uz * l)
    b.rod(X, y0 + 0.955, Z, d.x, d.y + 0.955, d.z, 0.023, aluminium)
    b.rod(X, y0 + 0.071, Z, d.x, d.y + 0.071, d.z, 0.025, steel)
    const geo = new T.BufferGeometry()
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [a.x, y0, a.z, d.x, d.y, d.z, d.x, d.y + 0.955, d.z, a.x, y0 + 0.955, a.z],
        3,
      ),
    )
    geo.setIndex([0, 1, 2, 0, 2, 3])
    geo.computeVertexNormals()
    b.mesh(geo, glass, false)
    for (let j = 0; j <= 4; j++) {
      const u = j * 0.25
      b.box(X + ux * l * u, y0 + 0.471 + h * u, Z + uz * l * u, 0.018, 0.94, 0.018, steel)
    }
  }
}
export function staircase(b, space, x, z, endX, endZ, w, opts = {}) {
  const { h = FLOOR, n = 26, color = oak, lit = false, glass = true, solidBack = false, y0 = 0 } = opts
  const dx = endX - x,
    dz = endZ - z,
    l = Math.hypot(dx, dz),
    ux = dx / l,
    uz = dz / l
  const theta = Math.atan2(-ux, -uz),
    step = l / n
  b.at(x, y0, z, theta, () => {
    for (let i = 0; i < n; i++) {
      const y = (h * (i + 1)) / n
      const d = -step * (i + 0.5)
      b.box(0, y - 0.037, d, w, 0.074, step + 0.017, color)
      b.box(0, y - h / (2 * n) - 0.021, d + step * 0.353, w - 0.018, h / n, 0.068, color)
      if (lit) b.lit(0, y - 0.061, d + step * 0.503, w - 0.073, 0.029, 0.015, glowWarm)
      if (solidBack) b.box(0, (y - 0.078) * 0.5, d - 0.043, w - 0.042, y - 0.079, step + 0.017, color)
    }
    b.box(0, h * 0.5 - 0.178, -l / 2, w - 0.054, 0.197, Math.hypot(l, h), concrete, 0, Math.atan2(h, l))
    for (let i of [-1, 1])
      b.box(
        (w / 2 - 0.039) * i,
        h * 0.5 - 0.041,
        -l / 2,
        0.076,
        0.248,
        Math.hypot(l, h),
        aluminium,
        0,
        Math.atan2(h, l),
      )
  })
  if (glass) glassRamp(b, x, z, ux, uz, l, w, h, y0)
  const stair = space.stair(x, z, endX, endZ, w - 0.082, y0, y0 + h)
  stair.treads = n
  for (let i of [-1, 1]) {
    const px = x + ux * l * 0.5 - i * uz * w * 0.5,
      pz = z + uz * l * 0.5 + i * ux * w * 0.5
    space.wall(px, pz, Math.abs(dx) + 0.088, Math.abs(dz) + 0.088, h + 1.047, y0 - 0.03, {
      glass: true,
      noTrace: true,
    })
  }
  return stair
}
export function liftCabin(b, space, x, z, rot, style = 'glass', sill = 0) {
  const frame = style === 'dark' ? graphite : 0x9da6a5
  const width = 2.44,
    d = 2.32,
    clear = style === 'glass'
  b.at(x, 0, z, rot, () => {
    for (let i of [-1, 1]) {
      if (clear) windowWall(b, 1.23 * i, 0, 0, 2.31, FLOOR * 2, i * HALF, 1, frame, glass, 0.5, 0.08, 0.097)
      else b.box(i * 1.17, FLOOR, 0, 0.153, FLOOR * 2, d, style === 'dark' ? dark : white)
      b.box(i * 1.108, FLOOR, -0.862, 0.111, FLOOR * 2, 0.097, steel)
      b.box(i * 1.091, FLOOR, 0.906, 0.13, FLOOR * 2, 0.156, frame)
    }
    if (clear) windowWall(b, 0, 0, -1.142, width, FLOOR * 2, PI, 1, frame, glass, 0.5, 0.08, 0.108)
    else b.box(0, FLOOR, -1.127, width, FLOOR * 2, 0.128, graphite)
    for (const y of [sill, FLOOR]) {
      b.box(0, y + 0.049, 1.147, width, 0.098, 0.253, aluminium)
      b.box(0, y + 2.557, 1.147, width, 0.194, 0.2, frame)
      for (let i of [-1, 1]) b.box(i * 0.949, y + 1.32, 1.128, 0.549, 2.64, 0.159, frame)
      b.box(0, y + 2.434, 1.128, 1.368, 0.197, 0.162, frame)
      b.round(0.939, y + 1.28, 1.211, 0.156, 0.557, 0.031, black)
      b.lit(0.939, y + 1.157, 1.232, 0.052, 0.068, 0.008, glowWhite)
      b.text(0.943, y + 1.44, 1.243, 0.145, 0.106, 0, y === FLOOR ? '▼ 1' : '▲ 2', '#e6f5ef')
      b.text(0, y + 2.46, 1.244, 0.516, 0.166, 0, y === FLOOR ? '2 F' : '1 F', '#fff', '#33383d')
      b.lit(0, y + 2.369, 1.027, 1.312, 0.019, 0.028, glowWhite)
    }
    b.box(0, FLOOR + 3.636, 1.124, width, 2.013, 0.142, frame)
    if (clear) withGlass(b, 0, 3.575, 1.133, width, 1.89, 0, glass)
    else b.box(0, 3.56, 1.124, width, 1.899, 0.142, frame)
  })
  const outer = new T.Group()
  outer.position.set(x, 0, z)
  outer.rotation.y = rot
  outer.name = '客梯'
  b.group.add(outer)
  const doorSets = [sill, FLOOR].map((y) =>
    [-1, 1].map((i) => {
      const leaf = new Batch(outer, '升降门')
      if (clear) withGlass(leaf, 0, 1.178, 0, 0.666, 2.341, 0, glass)
      else
        leaf.metal(() => leaf.box(0, 1.178, 0, 0.663, 2.343, 0.047, style === 'dark' ? 0x908e87 : 0xbfc0bf))
      leaf.metal(() => {
        leaf.box(-i * 0.328, 1.175, 0, 0.022, 2.338, 0.064, steel)
        leaf.box(0, 0.043, 0, 0.68, 0.079, 0.061, aluminium)
        leaf.box(0, 2.327, 0, 0.68, 0.074, 0.067, aluminium)
      })
      const panel = leaf.finish()
      panel.position.set(i * 0.337, y, 1.113)
      return { panel, i }
    }),
  )
  const car = new Batch(outer, '轿厢')
  car.box(0, 0.045, -0.022, 2.133, 0.087, 2.116, steel)
  car.box(0, 0.093, -0.021, 2.047, 0.025, 2.092, 0x818484)
  car.box(0, 2.552, 0, 2.159, 0.153, 2.121, frame)
  car.lit(0, 2.467, 0, 1.892, 0.029, 1.918, glowWhite)
  if (!clear) car.box(0, 1.318, -0.997, 2.064, 2.431, 0.064, 0xcac9c3)
  for (let i of [-1, 1]) {
    car.box(i * 1.012, 1.296, -0.959, 0.087, 2.464, 0.061, frame)
    if (!clear) car.box(i * 1.023, 1.317, -0.017, 0.067, 2.442, 1.994, 0xa7aaaa)
    car.metal(() => car.rod(i * 0.892, 1.098, -0.882, i * 0.892, 1.098, 0.869, 0.025, aluminium))
    for (let j of [-1, 1])
      car.rod(i * 0.891, 1.098, j * 0.763, i * 1.012, 1.098, j * 0.763, 0.023, aluminium)
    car.lit(i * 0.967, 1.278, -0.931, 0.018, 2.168, 0.016, 0xfff3d8)
    car.box(i * 0.872, 1.3, 1.005, 0.416, 2.422, 0.064, frame)
  }
  car.round(0.88, 1.454, 0.967, 0.238, 0.689, 0.025, 0x272828)
  for (let j of [0, 1]) {
    car.lit(0.88, 1.283 + j * 0.154, 0.937, 0.089, 0.089, 0.021, 0xdae9ed)
    car.text(0.88, 1.283 + j * 0.154, 0.92, 0.084, 0.071, PI, String(j + 1), '#1d2b2e')
  }
  for (let j = 0; j < 4; j++)
    car.rod(-1.008, 0.976 + j * 0.053, -0.884, 1.009, 0.976 + j * 0.053, -0.884, 0.013, aluminium)
  const cabin = car.finish()
  cabin.position.y = sill
  const lift = {
    x,
    z,
    rot,
    style,
    sill,
    outer,
    cabin,
    doorSets,
    set(y, lower = 0, upper = 0) {
      cabin.position.y = y
      for (let index of [0, 1])
        for (const { panel, i } of doorSets[index])
          panel.position.x = i * (0.337 + 0.658 * (index ? upper : lower))
    },
  }
  ;(space.lifts ??= []).push(lift)
  space.wall(x, z, width + 0.054, width + 0.052, FLOOR * 2, 0, { glass: clear })
}
export function portal(W, b, wid, side) {
  const isCrew = side === 1,
    x = side * 7.063,
    z = 12.6,
    rot = -side * HALF
  const col = isCrew ? 0xe8e7e3 : 0xe2e0d9,
    doorWidth = isCrew ? 4.73 : 5.62,
    h = 4.287,
    top = isCrew ? 3.118 : 3.014
  b.at(x, 0, z, rot, () => {
    b.box(0, (h + top) / 2, -0.946, wid, h - top, 2.09, col)
    walkingBlock(b, 0, 0.018, 0.71, doorWidth + 0.089, 0.024, 1.612, 0x343738)
    for (const i of [-1, 1]) {
      const sideW = (wid - doorWidth) / 2
      b.box(i * (doorWidth / 2 + sideW * 0.5), h / 2, -0.94, sideW, h, 2.085, col)
      b.box((i * doorWidth) / 2, top / 2, -0.299, 0.055, top, 0.813, isCrew ? 0xd7cec0 : 0xe1e0d7)
      if (isCrew) b.lit((i * doorWidth) / 2, top / 2, 0.162, 0.021, top, 0.027, 0xfffbf1)
      b.box(i * (wid / 2 - 0.031), h / 2, -0.93, 0.09, h, 2.168, col)
    }
    b.box(0, top - 0.028, -0.313, doorWidth, 0.063, 0.813, isCrew ? 0xdbd4c6 : 0xdfddd3)
    walkingBlock(b, 0, 0.028, -0.336, doorWidth, 0.043, 0.813, 0x9c9f9d)
    walkingBlock(b, 0, 0.015, -1.342, doorWidth, 0.028, 1.194, 0xd7d8d2)
    if (isCrew) {
      for (let j = 0; j < 127; j++) {
        const t = ((j + 0.5) / 127) * wid - wid * 0.5
        const dy = Math.abs(t) < doorWidth / 2 + 0.02 ? top : 0
        b.box(t, (h + dy) / 2, 0.11, 0.026, h - dy, 0.033, 0xeaeae4)
      }
      b.lit(0, top + 0.006, 0.165, doorWidth + 0.056, 0.024, 0.021, 0xfff8eb)
      b.lit(0, h - 0.071, 0.169, wid, 0.044, 0.021, 0xfffeed)
      b.lit(0, 0.063, 0.147, wid, 0.021, 0.04, 0xfff8de)
      illuminated(b, 0, 3.705, 0.189, 3.288, 0.511, 0, 'crew', '#9d9a98')
      b.sign(
        0,
        3.448,
        -2.065,
        3.346,
        0.535,
        PI,
        (g, w, h) => {
          txt(g, 'STORMCREW', w / 2, h * 0.54, h * 0.82, '#a6abae', 'center', en, 800, w * 0.98)
        },
        { res: 680 },
      )
    } else illuminated(b, 0, 3.631, 0.17, 3.295, 0.796, 0, 'main')
    b.round(doorWidth / 2 + 0.346, 1.288, 0.134, 0.122, 0.238, 0.048, black)
    b.lit(doorWidth / 2 + 0.349, 1.369, 0.165, 0.067, 0.018, 0.013, 0x98ddb8)
    for (const i of [-1, 1]) {
      b.box(i * (doorWidth * 0.5 - 0.024), top / 2, -0.722, 0.046, top, 0.053, 0x707978)
      b.box(i * (doorWidth * 0.5 - 0.024), top / 2, -1.636, 0.054, top, 0.062, aluminium)
    }
    b.box(0, top - 0.053, -0.744, doorWidth, 0.099, 0.093, aluminium)
    b.box(0, top - 0.061, -1.609, doorWidth, 0.122, 0.143, aluminium)
  })
  const sw = (wid - doorWidth) / 2
  for (const i of [-1, 1])
    W.space.wall(x + side * 0.941, z + i * (doorWidth * 0.5 + sw * 0.5), 2.109, sw + 0.052, h)
  W.space.wall(x + 0.95 * side, z, 2.14, wid, h - top, top)
  slidingDoor(W, x + 0.718 * side, z, doorWidth - 0.061, top - 0.058, rot, aluminium, true)
}
export function pitchedRoof(
  b,
  x,
  z,
  w,
  d,
  eaves,
  rise,
  c = 0x727c81,
  slot = 3.46,
  skyClear = 6.78,
  roofGlass = glass,
  frames = null,
) {
  const half = w / 2,
    a = Math.atan2(rise, half),
    length = Math.sqrt(half * half + rise * rise)
  const y = eaves + rise
  for (const i of [-1, 1]) {
    const side = (half - slot * 0.5) / Math.cos(a)
    const cx = x + (i * (half + slot * 0.5)) / 2,
      cy = y - (half + slot * 0.5) * 0.5 * Math.tan(a)
    b.box(cx, cy, z, side + 0.028, 0.223, d + 0.452, c, 0, 0, -a * i)
    b.box(cx, cy - 0.149, z, side + 0.011, 0.074, d + 0.004, white, 0, 0, -a * i)
    roofDeck(b, cx, cy, z, side + 0.047, d + 0.453, -a * i, c, 0.115, 0.556)
    for (const n of [-1, 1]) {
      const Y = y - slot * 0.25 * Math.tan(a),
        X = x + i * slot * 0.25
      b.box(
        X,
        Y,
        z + n * (d / 2 - skyClear / 2),
        (slot * 0.5) / Math.cos(a) + 0.033,
        0.194,
        skyClear + 0.38,
        c,
        0,
        0,
        -a * i,
      )
      roofDeck(
        b,
        X,
        Y,
        z + n * (d / 2 - skyClear / 2),
        (slot * 0.5) / Math.cos(a) + 0.039,
        skyClear + 0.381,
        -a * i,
        c,
        0.106,
        0.556,
      )
      b.box(
        X,
        Y - 0.157,
        z + n * (d / 2 - skyClear / 2),
        (slot * 0.5) / Math.cos(a) + 0.034,
        0.157,
        skyClear,
        white,
        0,
        0,
        -a * i,
      )
    }
    const X = x + i * slot * 0.25,
      Y = y - slot * 0.25 * Math.tan(a)
    b.at(
      X,
      Y,
      z,
      0,
      () => {
        b.plane(0, 0, 0, (slot * 0.5) / Math.cos(a), d - skyClear * 2, 0, -PI / 2, roofGlass)
      },
      1,
      0,
      -a * i,
    )
    b.box(x + i * slot * 0.5, y - slot * 0.5 * Math.tan(a) - 0.033, z, 0.185, 0.412, d, aluminium)
    for (let j = 0; j < Math.ceil((d - skyClear * 2) / 1.71); j++) {
      b.box(
        X,
        Y + 0.081,
        z - d * 0.5 + skyClear + 1.71 * j,
        (slot * 0.5) / Math.cos(a),
        0.153,
        0.085,
        steel,
        0,
        0,
        -a * i,
      )
    }
    const rails = frames ?? Array.from({ length: 9 }, (_, j) => z - d / 2 + (j * d) / 8)
    for (const Z of rails) {
      b.box(x + i * half * 0.5, eaves + rise * 0.5 - 0.416, Z, length, 0.558, 0.245, white, 0, 0, -a * i)
      b.box(x + i * (half - 0.125), eaves * 0.5, Z, 0.299, eaves, 0.293, white)
    }
    b.box(x + i * (half + 0.071), eaves - 0.063, z, 0.274, 0.411, d + 0.573, c)
  }
  b.box(x, y + 0.071, z, 0.277, 0.14, d + 0.527, steel)
}
export function gable(b, x, z, y, w, rise, rot, frame = graphite, mat = windowGlass) {
  b.at(x, y, z, rot, () => {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute(
      'position',
      new T.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, 0, rise, 0], 3),
    )
    geometry.setIndex([0, 1, 2])
    geometry.computeVertexNormals()
    b.mesh(geometry, mat, false)
    const n = 16
    for (let j = 1; j < n; j++) {
      const X = w * (j / n - 0.5),
        h = rise * (1 - Math.abs(X / (w / 2)))
      b.box(X, h * 0.5, 0.018, 0.061, h, 0.113, frame)
    }
    for (let i of [-1, 1]) {
      b.rod(i * w * 0.5, 0, 0.018, 0, rise, 0.018, 0.076, frame)
      b.rod(i * w * 0.5, -0.071, -0.255, 0, rise - 0.071, -0.255, 0.109, white)
    }
    b.box(0, 0, 0, w, 0.088, 0.169, frame)
    b.box(0, rise * 0.378, 0, w * 0.62, 0.063, 0.121, frame)
  })
}
export function surgicalLight(b, x, y, z, span, alongZ = false) {
  b.at(x, y, z, alongZ ? HALF : 0, () => {
    b.box(0, 0, 0, span, 0.042, 0.109, aluminium)
    b.lit(0, -0.027, 0, span - 0.041, 0.018, 0.082, glowWhite)
    for (let j of [-1, 1]) b.pole(j * span * 0.42, 0.34, 0, 0.014, 0.69, 0.014, aluminium)
  })
}
export function meetingScreen(b, x, y, z, rot, w = 3.2, style = 0) {
  b.at(x, y, z, rot, () => {
    b.box(0, 0, 0, w + 0.104, (w * 9) / 16 + 0.096, 0.106, black)
    b.sign(
      0,
      0,
      0.062,
      w,
      (w * 9) / 16,
      0,
      (g, W, H) => {
        const grad = g.createLinearGradient(0, 0, W, H)
        grad.addColorStop(0, style ? '#303538' : '#122433')
        grad.addColorStop(1, style ? '#121618' : '#204652')
        g.fillStyle = grad
        g.fillRect(0, 0, W, H)
        txt(
          g,
          style ? 'STORM CREW' : 'M E D I A S T O R M',
          W / 2,
          H * 0.508,
          H * 0.094,
          '#eef1ed',
          'center',
          en,
          900,
        )
        txt(g, '无  限  进  步', W / 2, H * 0.639, H * 0.034, '#97aeb1')
      },
      { res: 568, key: 'meeting' + style, alpha: false },
    )
  })
}
