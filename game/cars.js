import { T, V, Batch, PI, TAU, lerp } from './kit.js'
import { solid, black, graphite, aluminium, steel } from './materials.js'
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
      const omit = [group, world.pond, world.headlights, G.population.root, ...world.groves]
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
      m.envMapIntensity = (truck ? 1.187 : 1.052) * (m.transparent ? 0.878 : 1)
      m.needsUpdate = true
    }
  })
}

function pickup(b, x, z, yaw = 2.84) {
  const steel = solid(0xb3b4b1, {
    side: T.DoubleSide,
    roughness: 0.157,
    metalness: 0.838,
    envMapIntensity: 0.832,
  })
  const glass = solid(0x687978, {
    side: T.DoubleSide,
    roughness: 0.084,
    metalness: 0.672,
    envMapIntensity: 0.51,
    transparent: true,
    opacity: 0.557,
    depthWrite: false,
  })
  glass.forceSinglePass = true
  b.at(x, 0.012, z, yaw, () => {
    b.shade(0, 0.02, 3.942, 8.102, 0.014)
    b.shade(0, 0, 3.386, 6.275, 0.017)
    b.shade(0, 0, 2.85, 6.32, 0.021)
    b.box(0, 0.598, 0, 1.784, 0.644, 5.383, black)
    b.box(0, 0.611, -0.161, 2.01, 0.524, 2.314, graphite)
    b.box(0, 0.935, -0.211, 2.033, 0.427, 4.875, aluminium)
    // Recessed cab, two seat rows, dash, and a small steering yoke.
    b.box(0, 1.089, 0.105, 1.713, 0.143, 2.775, 0x283130)
    b.box(0, 1.208, 1.294, 1.776, 0.153, 0.622, 0x2c3333, 0, 0.058)
    b.round(0, 1.358, 1.131, 0.453, 0.242, 0.036, 0x0c1215, 0, -0.214)
    b.box(0, 1.368, 1.102, 0.407, 0.201, 0.025, 0x344047, 0, -0.214)
    for (let i of [-1, 1]) {
      for (let j of [0, -1]) {
        const p = j * 0.891 + 0.055
        b.roll(0.411 * i, 1.227, p, 0.577, 0.547, 0.185, 0x353635, 0, -0.157)
        b.roll(0.41 * i, 1.474 + j * 0.071, p - 0.083, 0.324, 0.187, 0.16, 0x3b4242, 0, -0.163)
      }
    }
    b.put('ring', 0.481, 1.224, 1.041, 0.364, 0.291, 0.276, 0x171b1d, 0, 0.478)
    b.box(0.48, 1.225, 1.039, 0.321, 0.077, 0.095, 0x2e3533, 0, 0.478)
    b.box(0, 1.621, 0.366, 0.25, 0.069, 0.046, 0x213031)
    const surface = [],
      windows = []
    for (const i of [-1, 1]) {
      const A = [i * 0.902, 1.026, 2.791],
        B = [i * 1, 1.201, 1.695],
        C = [i * 0.786, 1.801, -0.249],
        D = [i * 0.966, 1.308, -2.773]
      surface.push([[0, 1.013, 2.994], A, B, [0, 1.209, 1.858]])
      surface.push([[i * 0.768, 1.766, -0.273], D, [i * 0.996, 1.29, -1.419]])
      surface.push([[i * 0.966, 1.308, -2.773], [0, 1.29, -2.773], [0, 1.809, -0.25], C])
      surface.push([
        [i * 0.85, 0.53, 2.789],
        [0, 0.57, 2.994],
        [0, 0.966, 2.995],
        [i * 0.903, 0.978, 2.791],
      ])
      windows.push([[0, 1.225, 1.854], B, C, [0, 1.817, -0.25]])
      windows.push([
        [i * 0.995, 1.174, 1.776],
        [i * 0.801, 1.754, -0.24],
        [i * 0.893, 1.471, -1.535],
        [i * 1.021, 1.195, -1.5],
      ])
      b.rod(i * 0.993, 1.194, 1.772, i * 0.791, 1.819, -0.249, 0.036, aluminium)
      b.rod(i * 0.812, 1.755, -0.295, i * 0.962, 1.315, -2.769, 0.043, aluminium)
      b.rod(i * 0.807, 1.716, -0.396, i * 1.016, 1.18, -0.383, 0.035, black)
      b.rod(i * 0.901, 0.994, 2.807, 0, 0.983, 3.001, 0.029, 0xe9efef, 'pole', true)
      b.rod(i * 0.903, 0.955, 2.812, 0, 0.947, 3.005, 0.017, black)
      b.rod(i * 0.894, 0.485, 2.794, 0, 0.477, 2.99, 0.083, black)
      const arch = [
        [-2.831, 0.54],
        [-2.387, 0.364],
        [-2.146, 0.924],
        [-1.282, 0.939],
        [-1.02, 0.325],
        [0.996, 0.326],
        [1.252, 0.939],
        [2.198, 0.924],
        [2.48, 0.372],
        [2.786, 0.49],
      ]
      for (let j = 0; j < arch.length - 1; j++) {
        const [a, h] = arch[j],
          [d, y] = arch[j + 1]
        const width = (k) => 1.024 - 0.176 * Math.max(0, Math.abs(k) - 2.197)
        const height = (k) => (k > 1.737 ? 1.18 - 0.149 * (k - 1.737) : 1.249 - 0.038 * k)
        surface.push([
          [i * width(a), h, a],
          [i * width(d), y, d],
          [i * width(d), height(d), d],
          [i * width(a), height(a), a],
        ])
      }
      for (const j of [-1, 1]) {
        const Z = j * 1.721
        tyre(b, 0.951 * i, Z, 0.451, true)
        b.box(i * 0.86, 0.727, Z, 0.063, 0.466, 1.04, 0x161819)
        b.box(i * 0.861, 0.587, Z, 0.071, 0.343, 1.292, 0x19191a)
        const A = [
          [-0.735, 0.276],
          [-0.456, 0.997],
          [0.456, 0.997],
          [0.711, 0.338],
        ]
        for (let k = 0; k < 3; k++) {
          const [d, t] = A[k],
            [e, u] = A[k + 1]
          const ang = Math.atan2(t - u, e - d)
          b.box(
            i * 1.058,
            (t + u) / 2,
            Z + (d + e) / 2,
            0.174,
            0.109,
            Math.hypot(d - e, t - u) + 0.07,
            0x252829,
            0,
            ang,
          )
        }
      }
      b.box(i * 1.031, 0.324, -0.04, 0.169, 0.127, 2.151, 0x191c1f)
      for (const j of [-1, 1])
        b.box(i * 1.027, 0.798, j === 1 ? 0.938 : -0.962, 0.007, 0.86, 0.012, 0x3c4345)
      b.box(i * 1.03, 0.788, -0.217, 0.009, 0.904, 0.012, 0x3b4141)
      b.rod(i * 0.992, 1.203, 0.604, i * 1.207, 1.29, 0.632, 0.033, black)
      b.round(i * 1.222, 1.302, 0.634, 0.308, 0.163, 0.188, 0x253034, 0, 0, i * 0.173)
      b.box(i * 1.225, 1.302, 0.529, 0.248, 0.128, 0.018, 0x617275, 0, 0, i * 0.173)
      b.rod(i * 0.958, 0.523, -2.811, i * 0.963, 0.978, -2.803, 0.045, black)
      b.box(i * 0.618, 0.78, -2.782, 0.606, 0.349, 0.034, 0x9a9e9a)
    }
    hull(b, surface, steel)
    hull(b, windows, glass)
    b.rod(-0.915, 1.232, 1.633, -0.789, 1.734, 0.007, 0.029, black)
    b.rod(-0.471, 1.116, -2.845, 0.471, 1.116, -2.845, 0.043, 0xc91e12, 'pole', true)
    b.box(0, 0.377, 2.731, 1.976, 0.197, 0.392, black)
    b.round(0, 0.372, 2.949, 0.656, 0.176, 0.052, 0x141b1d)
    b.box(0, 0.461, 2.914, 1.591, 0.027, 0.023, graphite)
    b.box(0, 0.486, -2.752, 2.056, 0.334, 0.206, black)
    b.text(0, 0.375, 2.988, 0.593, 0.124, 0, 'STORMCREW', '#fcfcf6', '#22282a', { res: 193 })
    b.text(0, 0.557, -2.872, 0.614, 0.169, PI, 'STORMCREW', '#fcfcf6', '#22282a', { res: 193 })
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
