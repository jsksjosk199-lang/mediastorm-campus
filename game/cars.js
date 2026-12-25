import { T, V, Batch, PI, TAU, lerp } from './kit.js'
import { displayCast } from './display-cast.js'
import { pickup } from './exhibit.js'
import { solid, black, steel } from './materials.js'
const HALF = PI * 0.5
function hull(b, quads, mat, smooth = false) {
  const pts = [],
    indices = []
  for (const P of quads) {
    const k = pts.length / 3
    for (const p of P) pts.push(...p)
    for (let j = 1; j < P.length - 1; j++) indices.push(k, k + j, k + j + 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  b.mesh(geo, mat)
}
function tyre(b, x, z, R, truck = false) {
  const s = Math.sign(x),
    r = R - 0.009
  b.at(x, R + 0.004, z, s * HALF, () => {
    b.cyl(0, 0, 0, R * 1.976, 0.256, R * 1.976, 0x161818, 0, HALF)
    b.put('ring', 0, 0, 0.088, R * 2, R * 2, 0.735, 0x1f2020)
    b.cyl(0, 0, 0.13, R * 1.61, 0.034, R * 1.61, 0x232425, 0, HALF)
    for (let i = 0; i < 40; i++) {
      const a = (i * TAU) / 40
      b.box(
        Math.sin(a) * r,
        Math.cos(a) * r,
        0.021,
        truck ? 0.048 : 0.039,
        truck ? 0.033 : 0.016,
        0.214,
        0x202121,
        0,
        0,
        -a,
      )
    }
    if (truck) {
      b.cyl(0, 0, 0.147, R * 1.434, 0.043, R * 1.434, 0x131618, 0, HALF)
      b.put('pole', 0, 0, 0.177, R * 1.264, 0.054, R * 1.264, 0x25292a, 0, HALF)
      b.put('pole', 0, 0, 0.206, R * 0.675, 0.071, R * 0.675, 0x161919, 0, HALF)
      for (let j = 0; j < 7; j++) {
        const a = (j * TAU) / 7
        b.box(0.201 * Math.sin(a), 0.201 * Math.cos(a), 0.209, 0.115, 0.156, 0.022, 0x303234, 0, 0, -a)
        b.box(0.091 * Math.sin(a), 0.091 * Math.cos(a), 0.248, 0.057, 0.068, 0.016, 0x272929, 0, 0, -a)
      }
      b.put('pole', 0, 0, 0.243, R * 0.294, 0.039, R * 0.294, 0x343536, 0, HALF)
    } else {
      b.cyl(0, 0, 0.148, R * 1.49, 0.026, R * 1.49, 0x181a1b, 0, HALF)
      b.metal(() => {
        b.put('hoop', 0, 0, 0.164, R * 1.537, R * 1.537, 0.455, 0x818686)
        b.cyl(0, 0, 0.158, R * 0.958, 0.025, R * 0.958, 0x646766, 0, HALF)
        for (let j = 0; j < 10; j++) {
          const a = (j * TAU) / 10
          b.box(0.146 * Math.sin(a), 0.146 * Math.cos(a), 0.184, 0.028, 0.222, 0.028, 0x757878, 0, 0, -a)
        }
      })
      b.cyl(0, 0, 0.205, 0.129, 0.066, 0.129, black, 0, HALF)
      b.cyl(0, 0, 0.242, 0.075, 0.008, 0.075, 0xd8bb4c, 0, HALF)
    }
  })
}

/** Static local environment captures. Only refresh the visible hall when its
 * daylight changes. The car is excluded from its own reflection. */
export function displayVehicle(W, truck, x, z, angle) {
  const b = new Batch(W.scene, truck ? '5号楼 · 银色展车' : '6号楼 · 红色展车')
  if (truck) pickup(b, x, z, angle)
  else roadster(W, b, x, z, angle)
  const group = b.finish(),
    materials = []
  for (const o of group.children) {
    if (!o.isInstancedMesh && o.material?.isMeshStandardMaterial && o.material.metalness > 0.19)
      materials.push(o.material)
  }
  const center = V(x, truck ? 1.353 : 1.198, z),
    bounds = new T.Sphere(center, truck ? 3.236 : 2.474)
  if (truck) displayCast(W, group, center, bounds)
  const probeName = truck ? 'pickup' : 'red'
  let current = -1
  W.autos ??= []
  W.autos.push((G) => {
    const { renderer, light, camera, state, world, scene } = G
    const k = state.day,
      key = probeName + k
    if (current === k) return
    if (!world.env[key]) {
      if (
        G.quality === 0 ||
        camera.position.y > 10.63 ||
        !G.frustum.intersectsSphere(bounds) ||
        center.distanceToSquared(camera.position) > 478
      )
        return
      const omit = [
        group,
        world.pond,
        world.headlights,
        G.population.root,
        ...world.groves.filter((o) => !o.name.includes('展厅花园')),
      ]
      // Even the automatic doors get reflected, but omit animated characters.
      const remember = omit.map((o) => o.visible)
      const shadows = light.sun.shadow.needsUpdate
      let target
      const gen = new T.PMREMGenerator(renderer)
      try {
        light.sun.shadow.needsUpdate = false
        for (const o of omit) o.visible = false
        target = gen.fromScene(scene, 0.014, 0.084, 87, {
          position: center,
          size: G.quality === 2 || (__DEV__ && location.search.includes('bakeEnv')) ? 256 : 128,
        })
        world.env[key] = target
      } finally {
        gen.dispose()
        omit.forEach((o, i) => {
          o.visible = remember[i]
        })
        light.sun.shadow.needsUpdate = shadows
        light.dome.position.copy(camera.position)
      }
    }
    const target = world.env[key]
    if (!target) return
    current = k
    for (const m of materials) {
      m.envMap = target.texture
      m.envMapIntensity = (truck ? 1.966 : 1.052) * (m.transparent ? 0.878 : 1)
      m.needsUpdate = true
    }
  })
}

// Cross sections lofted along a local longitudinal axis. Smooth normals preserve fender reflections.
function loft(b, rows, mat, signed = true) {
  const p = [],
    idx = [],
    N = rows.length,
    M = rows[0].length
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < M; i++) {
      const v = rows[j][i]
      p.push(...v)
      if (i === M - 1 || j === N - 1) continue
      const k = j * M + i
      if (signed) idx.push(k, k + M, k + 1, k + 1, k + M, k + M + 1)
      else idx.push(k, k + 1, k + M, k + 1, k + M + 1, k + M)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  b.mesh(g, mat)
}
function roadster(W, b, x, z, yaw = 0.61) {
  const red = solid(0xbb1421, {
    roughness: 0.171,
    metalness: 0.34,
    envMapIntensity: 0.87,
    side: T.DoubleSide,
  })
  const glass = solid(0x142227, {
    roughness: 0.085,
    metalness: 0.75,
    envMapIntensity: 0.53,
    side: T.DoubleSide,
  })
  const paint = 0xc11824
  b.at(x, 0.016, z, yaw, () => {
    b.shade(0, 0, 3.651, 6.918, 0.008)
    b.shade(0, 0, 3.06, 5.821, 0.013)
    b.shade(0, 0, 2.875, 5.146, 0.017)
    b.box(0, 0.334, 0, 1.716, 0.327, 3.725, 0x202223)
    const profile = [
      [-2.173, 0.653, 0.636, 0.651],
      [-2.115, 0.935, 0.783, 0.789],
      [-1.709, 1.007, 0.883, 0.893],
      [-1.324, 1.04, 0.91, 0.903],
      [-0.949, 0.976, 0.864, 0.861],
      [-0.519, 0.931, 0.833, 0.846],
      [0.04, 0.916, 0.783, 0.783],
      [0.533, 0.967, 0.773, 0.761],
      [1.095, 1.025, 0.79, 0.751],
      [1.358, 1.018, 0.814, 0.675],
      [1.712, 0.983, 0.754, 0.583],
      [2.046, 0.906, 0.622, 0.537],
      [2.233, 0.711, 0.472, 0.478],
      [2.289, 0.432, 0.356, 0.451],
    ]
    const panels = []
    for (let [Z, w, H, c] of profile) {
      const distance = Math.min(Math.abs(Z + 1.367), Math.abs(Z - 1.377))
      const cut =
        distance < 0.53 ? 0.357 + Math.sqrt(Math.max(0, 0.43 ** 2 - distance ** 2)) * 0.849 : 0.173
      const points = [
        [0, c],
        [w * 0.381, c + 0.02],
        [w * 0.618, c + (H - c) * 0.52],
        [w * 0.782, H],
        [w * 0.931, H - 0.017],
        [w, H - 0.127],
        [w * 0.995, Math.min(cut + 0.126, H - 0.156)],
        [w * 0.941, cut],
        [w * 0.83, 0.176],
        [0.367, 0.137],
      ]
      panels.push(
        points
          .slice(1)
          .reverse()
          .map(([X, Y]) => [-X, Y, Z])
          .concat(points.map(([X, Y]) => [X, Y, Z])),
      )
    }
    loft(b, panels, red)
    const top = [
      [-1.512, 0.728, 0.877, 0.886],
      [-1.11, 0.751, 0.872, 1.1],
      [-0.737, 0.771, 0.841, 1.221],
      [-0.237, 0.78, 0.837, 1.253],
      [0.039, 0.803, 0.836, 1.227],
      [0.52, 0.823, 0.811, 0.968],
      [0.825, 0.839, 0.798, 0.812],
    ]
    const glazing = top.map(([Z, w, h, c]) => [
      [-w, h, Z],
      [-w * 0.89, lerp(h, c, 0.844), Z],
      [-w * 0.78, c - 0.026, Z],
      [0, c, Z + 0.051],
      [w * 0.78, c - 0.026, Z],
      [w * 0.89, lerp(h, c, 0.844), Z],
      [w, h, Z],
    ])
    loft(b, glazing, glass)
    loft(
      b,
      glazing.slice(2, 5).map((r) => r.slice(1, -1).map(([a, d, f]) => [a, d + 0.017, f])),
      red,
    )
    b.gloss(() => {
      b.round(0, 0.685, -2.133, 1.717, 0.23, 0.111, paint)
      b.round(0, 0.301, -2.125, 1.614, 0.174, 0.137, black)
      b.round(0, 0.303, 2.19, 1.612, 0.318, 0.16, paint)
      b.roll(0, 0.344, 2.271, 1.127, 0.266, 0.089, 0x121516, 0, 0.067)
      b.round(0, 0.164, 2.133, 1.823, 0.057, 0.388, black)
      b.round(0, 0.255, -2.08, 1.863, 0.126, 0.201, black)
      for (const i of [-1, 1]) {
        tyre(b, 0.943 * i, -1.351, 0.349)
        tyre(b, 0.94 * i, 1.363, 0.344)
        b.rod(i * 0.721, 1.193, 0.038, i * 0.849, 0.799, 0.805, 0.035, paint)
        b.rod(i * 0.715, 1.191, -0.726, i * 0.829, 0.856, -1.423, 0.05, paint)
        b.rod(i * 0.73, 1.191, -0.726, i * 0.748, 1.202, 0.013, 0.038, paint)
        b.rod(i * 0.709, 1.158, -0.66, i * 0.885, 0.826, -0.662, 0.035, 0x111c21)
        b.round(i * 0.953, 0.204, 0.013, 0.126, 0.111, 1.787, paint)
        b.round(i * 0.932, 0.711, -0.485, 0.043, 0.049, 0.198, 0x891c22)
        b.rod(i * 0.849, 0.814, 0.435, i * 1.043, 0.946, 0.448, 0.033, black)
        b.roll(i * 1.094, 0.967, 0.449, 0.281, 0.125, 0.171, paint, 0, 0, 0.104 * i)
        b.roll(i * 1.094, 0.969, 0.372, 0.248, 0.096, 0.071, 0x526066, 0, 0, 0.104 * i)
        b.roll(0.758 * i, 0.644, 1.95, 0.29, 0.077, 0.532, 0x1a2126, 0.23 * i, 0.319)
        b.roll(0.762 * i, 0.658, 1.954, 0.244, 0.037, 0.416, 0xa8bbbe, 0.225 * i, 0.319)
        b.roll(i * 0.658, 0.721, -2.192, 0.419, 0.124, 0.052, 0x551515)
        b.lit(i * 0.644, 0.72, -2.228, 0.332, 0.038, 0.017, 0xed301d)
        for (let j = 0; j < 3; j++) b.box(i * 0.668, 0.329 + j * 0.048, 2.27, 0.211, 0.025, 0.068, black)
        b.cyl(i * 0.66, 0.274, -2.217, 0.126, 0.223, 0.126, steel, 0, HALF)
        b.cyl(i * 0.66, 0.274, -2.341, 0.093, 0.027, 0.093, black, 0, HALF)
      }
    })
    b.text(0, 0.397, 2.329, 0.554, 0.134, 0, 'STORM BASE', '#f8f9ef', '#1e2528', { res: 195 })
    b.text(0, 0.563, -2.239, 0.561, 0.134, PI, 'STORM BASE', '#f8f9ef', '#1e2528', { res: 195 })
    const lamps = new Batch(W.scene, '展车灯', true)
    lamps.at(x, 0.016, z, yaw, () => {
      for (const i of [-1, 1])
        lamps.put('roll', i * 0.752, 0.681, 1.977, 0.089, 0.034, 0.381, 0xfff8db, i * 0.22, 0.318, 0, true)
    })
    W.headlights = lamps.finish()
    W.headlights.visible = false
  })
}
