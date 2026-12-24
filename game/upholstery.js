import { T, V, TAU } from './kit.js'

// A continuous seat and wraparound shell, pressed in at the upholstery
// seams. The underside is compact, with the dark plinth set back from it.
const cloth = new T.MeshStandardMaterial({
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
function sofa(n) {
  if (modules.has(n)) return modules.get(n)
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
      position.push(x, y, z)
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
  modules.set(n, geometry)
  return geometry
}
export function quiltedSeat(b, x, z, yaw, n, arm, walnut) {
  b.at(x, -0.39, z, yaw, () => {
    const w = n * 0.926
    b.shade(0, 0, w * 1.296, 1.626, 0.023)
    b.shade(0, 0.033, w * 1.12, 1.303, 0.028)
    b.round(0, 0.05, -0.017, w - 0.056, 0.099, 0.758, 0x4c4640)
    b.mesh(sofa(n), cloth)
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
