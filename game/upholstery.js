import { T, V, TAU } from './kit.js'

// A continuous seat and wraparound shell, pressed in at the upholstery
// seams. The underside is compact, with the dark plinth set back from it.
export const cloth = new T.MeshStandardMaterial({
  color: 0xe2ddd9,
  roughness: 0.843,
  metalness: 0,
  vertexColors: true,
  envMapIntensity: 0.23,
})
cloth.onBeforeCompile = (s) => {
  s.vertexShader =
    'varying vec3 padding;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n padding=position;')
  s.fragmentShader =
    'varying vec3 padding;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    vec3 pattern=padding*vec3(1021.,981.,1024.);
    float area=length(fwidth(pattern));
    float fibre=sin(pattern.x+pattern.z)*sin(pattern.y+pattern.z*.4);
    float loop=sin(pattern.y+pattern.x*1.03+pattern.z*.74);
    diffuseColor.rgb*=1.+(.107*fibre+.051*loop)*(1.-smoothstep(1.,4.,area));
  `,
    )
}
const modules = new Map()
// A single upholstered corner, swept horizontally along two straight
// sections joined by a quarter circle. Positive local depth faces the rug.
export const wrapSeat = Object.freeze({
  x: -22.866,
  z: 40.272,
  radius: 0.914,
  modules: 5,
  pitch: 0.926,
})
const extent = (wrapSeat.pitch * wrapSeat.modules) / 2
export function seatPath(s, d = 0) {
  const r = wrapSeat.radius
  const corner = (Math.PI * r) / 4
  const bend = Math.max(0, Math.min(Math.PI / 2, (s + corner) / r))
  const sn = Math.sin(bend),
    cs = Math.cos(bend)
  const x = wrapSeat.x - (r - d) * sn + Math.max(0, -s - corner)
  const z = wrapSeat.z + (r - d) * cs - Math.max(0, s - corner)
  return { x, z, yaw: Math.PI - bend }
}
function sofa(n, wrap = false, tall = false) {
  const id = wrap ? 'corner' : tall ? 'recline-' + n : n
  if (modules.has(id)) return modules.get(id)
  const half = n * 0.463
  const anchors = [
    [-0.412, 0.06],
    [-0.034, 0.052],
    [0.328, 0.071],
    [0.49, 0.112],
    [0.55, 0.247],
    [0.539, 0.398],
    [0.489, 0.465],
    [0.412, 0.499],
    [0.26, 0.493],
    [0.078, 0.482],
    [-0.098, 0.473],
    [-0.179, 0.444],
    [-0.216, 0.468],
    [-0.24, 0.568],
    [-0.266, 0.719],
    [-0.308, 0.836],
    [-0.37, 0.898],
    [-0.449, 0.917],
    [-0.51, 0.904],
    [-0.564, 0.863],
    [-0.588, 0.775],
    [-0.59, 0.58],
    [-0.58, 0.338],
    [-0.562, 0.211],
    [-0.51, 0.109],
  ]
  const curve = new T.CatmullRomCurve3(
    anchors.map(([z, y]) => V(0, y, z)),
    true,
  )
  const contour = curve.getSpacedPoints(54).slice(0, -1)
  const count = contour.length
  const xList = []
  for (let i = 0; i <= n; i++) {
    const centre = -half + i * 0.926
    if (i !== 0) xList.push(centre - 0.072, centre - 0.024, centre - 0.008)
    xList.push(centre)
    if (i !== n)
      xList.push(
        centre + 0.008,
        centre + 0.024,
        centre + 0.072,
        centre + 0.149,
        centre + 0.265,
        centre + 0.446,
        centre + 0.613,
        centre + 0.768,
      )
  }
  // Additional sections keep the inner and outer welts smooth across the bend.
  if (wrap) {
    for (let i = 0; i < n; i++) {
      const start = -half + i * 0.926
      for (const x of [0.112, 0.206, 0.312, 0.379, 0.506, 0.568, 0.666, 0.713, 0.814]) xList.push(start + x)
    }
    xList.sort((x, y) => x - y)
  }
  const position = [],
    index = [],
    color = []
  const edges = Array.from({ length: 6 }, (_, i) => [
    Math.sin((i * Math.PI) / 10),
    Math.cos((i * Math.PI) / 10),
  ])
  const rings = edges
    .slice(1)
    .reverse()
    .map(([u, r]) => [-half - 0.132 * u, r])
    .concat(
      xList.map((x) => [x, 1]),
      edges.slice(1).map(([u, r]) => [half + 0.132 * u, r]),
    )
  for (let i = 0; i < rings.length; i++) {
    const [x, rad] = rings[i]
    const cut = Math.min(n - 1, Math.max(1, Math.round((x + half) / 0.926)))
    const sep = Math.abs(x + half - 0.926 * cut)
    const pinch = Math.exp(-Math.pow(sep / 0.014, 2))
    const broad = Math.exp(-Math.pow(sep / 0.081, 2))
    const cushion = Math.max(0, Math.cos(TAU * ((x + half) / 0.926 - 0.5)))
    for (let k = 0; k < count; k++) {
      let { y, z } = contour[k]
      const seat = Math.max(0, 1 - Math.abs(0.474 - y) * 19) * Math.max(0, 1 - Math.abs(0.124 - z) * 2.86)
      const fold = Math.cos(36.1 * x + 14.1 * y + z) * Math.sin(15.42 * x - 18.7 * y + 6 * z)
      const gather = 0.008 * pinch + 0.009 * broad + fold * (0.0018 + broad * 0.004)
      const round = 1 - rad
      y += (0.451 - y) * (0.296 * round + gather * 2.21)
      z -= (z + 0.014) * (0.244 * round + gather * 1.34)
      y -= seat * 0.023 * cushion
      if (z < -0.36) z += 0.006 * Math.sin(5.4 * x + 2.333 * y)
      if (wrap) {
        const p = seatPath(x, z)
        position.push(p.x, y, p.z)
      } else {
        const lift = tall ? Math.max(y - 0.47, 0) * 0.435 : 0
        position.push(x, y + lift, z - 0.13 * lift)
      }
      const tint = 0.992 - 0.152 * pinch - 0.04 * broad - 0.07 * seat - 0.43 * Math.max(0, 1 - y * 4.4)
      color.push(tint, tint, tint)
      const a = i * count + k,
        b = i * count + ((k + 1) % count)
      if (i > 0) index.push(a - count, a, b - count, b - count, a, b)
    }
  }
  const end = (rings.length - 1) * count
  const cap = T.ShapeUtils.triangulateShape(
    contour.map((p) => new T.Vector2(p.z, p.y)),
    [],
  )
  for (const [a, b, c] of cap) index.push(a, b, c, end + a, end + c, end + b)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  modules.set(id, geometry)
  return geometry
}
export function quiltedSeat(b, x, z, yaw, n, arm, walnut, tall = false) {
  b.at(x, -0.39, z, yaw, () => {
    const w = n * 0.926
    b.shade(0, 0, w * 1.296, 1.626, 0.023)
    b.shade(0, 0.033, w * 1.12, 1.303, 0.028)
    b.round(0, 0.05, -0.017, w - 0.056, 0.099, 0.758, 0x4c4640)
    b.mesh(sofa(n, false, tall), cloth)
    // The two arms nearest the inside corner are open. The leather
    // bolsters on the rear unit are lower than its loose cushions.
    if (arm) {
      const u = arm * (w * 0.5 - 0.068)
      if (walnut) {
        b.roll(u, 0.329, 0.059, 0.351, 0.555, 0.905, 0x996539, 0, -0.07, 0)
        b.roll(u - arm * 0.129, 0.487, 0.065, 0.322, 0.193, 0.833, 0xc59256, 0, -0.042, -arm * 0.34)
        b.roll(
          u - arm * 0.407,
          0.62,
          -0.061,
          0.481,
          0.357,
          0.211,
          0xded7ca,
          arm * 0.253,
          -0.347,
          arm * 0.193,
        )
      } else {
        b.roll(u, 0.419, 0.042, 0.418, 0.72, 1.006, 0xe2ddd9, 0, -0.075, 0)
        b.roll(u - arm * 0.057, 0.632, 0.031, 0.346, 0.241, 0.926, 0xe3deda, 0, -0.087, arm * 0.187)
      }
    }
  })
}
// Walk into the hollow of the elbow, not into the upholstered arms.
// Each slab encloses both the back piping and the front of the seat.
// The caramel end cap sweeps around the end of a seat. Form one curved
// leather surface instead of several nested cuboids that cut into each other.
const hide = new T.MeshStandardMaterial({
  color: 0x945b2a,
  roughness: 0.56,
  metalness: 0.018,
  vertexColors: true,
  envMapIntensity: 0.33,
})
const loose = new T.MeshStandardMaterial({
  color: 0xc4b8ab,
  roughness: 0.886,
  metalness: 0.003,
  vertexColors: true,
  envMapIntensity: 0.223,
})
function finishShape(name, position, color, index) {
  const geometry = new T.BufferGeometry()
  geometry.name = name
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}
function restCap(sign) {
  const position = [],
    index = [],
    color = []
  const path = [
    [0.012, 0.063],
    [0.117, 0.067],
    [0.175, 0.112],
    [0.195, 0.281],
    [0.184, 0.406],
    [0.162, 0.493],
    [0.116, 0.562],
    [0.052, 0.601],
    [-0.023, 0.609],
    [-0.108, 0.594],
    [-0.192, 0.554],
    [-0.229, 0.502],
    [-0.199, 0.456],
    [-0.122, 0.362],
    [-0.054, 0.248],
    [-0.014, 0.156],
  ]
  const ring = new T.CatmullRomCurve3(
    path.map(([x, y]) => V(x, y, 0)),
    true,
  )
    .getSpacedPoints(48)
    .slice(0, -1)
  const steps = [
    [-0.337, 0.07],
    [-0.333, 0.34],
    [-0.307, 0.77],
    [-0.275, 0.94],
    [-0.226, 1],
    [-0.104, 1],
    [0.062, 1],
    [0.227, 1],
    [0.342, 1],
    [0.403, 0.988],
    [0.449, 0.953],
    [0.481, 0.869],
    [0.512, 0.696],
    [0.528, 0.47],
    [0.534, 0.22],
    [0.536, 0.08],
  ]
  for (let j = 0; j < steps.length; j++) {
    const [z, k] = steps[j]
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i]
      const d = Math.max(0, Math.min(1, (z + 0.25) * 1.23))
      const crease = 0.002 * Math.sin(17 * p.x + 10 * z + sign) * Math.sin(7 * p.y + 5 * z)
      const x = sign * (0.071 + (p.x - 0.071) * k + crease)
      const y = 0.315 + (p.y - 0.315) * k - 0.032 * d * d + 0.002 * Math.cos(18 * z + 7 * p.y)
      position.push(x, y, z + 0.009 * (0.43 - p.y))
      const shade = 0.98 - 0.36 * Math.max(0, 0.84 - 2 * y) + 0.027 * Math.sin(27 * z + p.x * 24)
      color.push(shade, shade, shade)
      if (j > 0) {
        const a = j * ring.length + i,
          b = j * ring.length + ((i + 1) % ring.length)
        index.push(a - ring.length, b - ring.length, a, b - ring.length, b, a)
      }
    }
  }
  const end = (steps.length - 1) * ring.length
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(
    ring.map((p) => new T.Vector2(p.x, p.y)),
    [],
  )) {
    index.push(c, b, a, end + a, end + b, end + c)
  }
  if (sign < 0)
    for (let j = 0; j < index.length; j += 3) {
      const n = index[j]
      index[j] = index[j + 2]
      index[j + 2] = n
    }
  return finishShape('皮革扶手', position, color, index)
}
// Two softly inflated faces meet along a pinched perimeter. The underside
// is depressed where the cushion contacts the seat. Edge gathers are local.
function throwPillow(sign) {
  const position = [],
    index = [],
    color = []
  const steps = 28,
    stride = steps + 1
  for (let side of [1, -1]) {
    const base = position.length / 3
    for (let j = 0; j <= steps; j++) {
      for (let i = 0; i <= steps; i++) {
        const u = (2 * i) / steps - 1,
          v = (2 * j) / steps - 1
        const dx = 0.297 * u * (0.9 + 0.1 * v * v),
          dz = 0.224 * v * (0.915 + 0.085 * u * u)
        const s = sign * 0.185,
          sin = Math.sin(s),
          cos = Math.cos(s)
        const z = 0.066 + dz * cos - dx * sin,
          x = -0.53 * sign + dx * cos + dz * sin
        const d = Math.pow(Math.max(0, (1 - u * u) * (1 - v * v)), 0.51)
        const p = 0.006 * Math.sin(21 * u + 4 * v) * Math.cos(16 * v - 2 * u) * Math.pow(1 - d, 1.68)
        const rim = 0.539 + 0.013 * u - 0.018 * v + 0.024 * u * u * v * v
        const bulge = side > 0 ? 0.116 : -0.095
        const y = rim + bulge * d + p
        position.push(x, y, z)
        const shade = 0.83 + d * 0.14 + p * 4.5
        color.push(shade, shade, shade)
        if (i > 0 && j > 0) {
          const a = base + j * stride + i
          if (side > 0) index.push(a - stride - 1, a - 1, a, a - stride - 1, a, a - stride)
          else index.push(a - stride - 1, a, a - 1, a - stride - 1, a - stride, a)
        }
      }
    }
  }
  return finishShape('米灰靠枕', position, color, index)
}
export function cornerSeat(b, S) {
  const pad = sofa(wrapSeat.modules, true)
  b.at(0, -0.39, 0, 0, () => b.mesh(pad, cloth))
  const base = -0.39
  const boxes = 21
  for (let i = 0; i < boxes; i++) {
    const left = extent * ((i * 2) / boxes - 1)
    const right = extent * (((i + 1) * 2) / boxes - 1)
    const edges = []
    for (const s of [left, (left + right) * 0.5, right]) {
      edges.push(seatPath(s, -0.588), seatPath(s, 0.54))
    }
    const x = edges.map((t) => t.x),
      z = edges.map((t) => t.z)
    const xmin = Math.min(...x) - 0.004
    const xmax = Math.max(...x) + (i === 0 ? 0.193 : 0.004)
    const zmin = Math.min(...z) - (i === boxes - 1 ? 0.193 : 0.004)
    const zmax = Math.max(...z) + 0.006
    S.add((xmin + xmax) / 2, (zmin + zmax) / 2, xmax - xmin, zmax - zmin, 0.948, base)
    const p = seatPath((left + right) * 0.5)
    b.at(p.x, base, p.z, p.yaw, () => {
      b.box(0, 0.049, -0.034, 0.316, 0.074, 0.674, 0x605649)
      if (i % 2 === 0) b.shade(0, -0.026, 0.958, 1.476, 0.025)
    })
  }
  // The camel-coloured ends are upholstered arm rests, not separate stools.
  for (const a of [-1, 1]) {
    const p = seatPath(a * (extent - 0.006))
    b.at(p.x, base, p.z, p.yaw, () => {
      b.mesh(restCap(a), hide)
      b.mesh(throwPillow(a), loose)
    })
  }
}
