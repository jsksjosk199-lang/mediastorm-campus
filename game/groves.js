import { avenueTrees, avenueBeds } from './south-walk.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { T, Batch, PI, random, clamp } from './kit.js'
import { white, graphite, steel, glowWarm, floor } from './materials.js'
import { buildings } from './data.js'
import { landscape } from './horizon.js'
import { workshops } from './workshops.js'
import { shrub } from './foliage.js'
const HALF = PI / 2
function compact(group) {
  const bins = new Map()
  for (let child of [...group.children]) {
    if (!child.isMesh || child.isInstancedMesh || !child.userData.noBake) continue
    const mat = child.material
    if (!bins.has(mat)) bins.set(mat, [])
    child.updateMatrix()
    bins.get(mat).push(child.geometry.applyMatrix4(child.matrix))
    group.remove(child)
  }
  for (let [mat, meshes] of bins) {
    const geo = mergeGeometries(meshes)
    const out = new T.Mesh(geo, mat)
    out.castShadow = true
    out.receiveShadow = true
    out.userData.noBake = true
    group.add(out)
  }
  return group
}
function grass(b, x, z, w, d, tilt = 0) {
  floor(b, x, z, w, d, 'grass', 0.0015, 3.733, tilt)
}
function lamp(b, W, x, z) {
  const S = W.space
  W.pathLights.push([x, z])
  b.box(x, 1.459, z, 0.088, 2.918, 0.093, 0x343b3d)
  b.box(x, 2.989, z, 0.297, 0.261, 0.296, 0x343b3d)
  b.lit(x, 2.932, z, 0.302, 0.091, 0.302, glowWarm)
  b.box(x, 0.122, z, 0.187, 0.228, 0.183, graphite)
  b.shade(x, z, 0.839, 0.794, 0.018)
  S.add(x, z, 0.168, 0.17, 3.12)
}
function slats(b, x, z, yaw = 0) {
  b.at(x, 0.021, z, yaw, () => {
    for (let i = 0; i < 6; i++)
      b.box(0, 0.437, (i - 2.5) * 0.104, 2.632, 0.088, 0.088, i % 2 ? 0x96603e : 0x9e6e4c)
    for (let i of [-1, 1]) {
      b.box(i * 0.936, 0.208, 0, 0.146, 0.414, 0.53, 0x363e3e)
      b.box(0, 0.222, i * 0.234, 2.423, 0.123, 0.037, graphite)
    }
    b.shade(0, 0, 3.925, 1.272, 0.023)
  })
}
function streetscape(W) {
  const b = new Batch(W.scene, '远景 · 旧厂房')
  const roofs = [0x71767a, 0x8f958f, 0x9e9e9a, 0x7f817d, 0x786357]
  function mass(x, z, w, d, h, rot, k) {
    const color = [0xebeae0, 0xc5c5bf, 0xe9e7e2, 0xd1c9c1, 0xb7b4a9, 0xada99e][k % 6]
    b.at(x, -0.151, z, rot, () => {
      b.box(0, h / 2, 0, w, h, d, color)
      b.box(0, h + 0.123, 0, w + 0.419, 0.467, d + 0.391, roofs[k % roofs.length])
      if (k % 2 === 1) {
        b.box(w * 0.154, h + 0.981, 0, w * 0.471, 1.45, d * 0.418, steel)
        b.box(w * 0.126, h + 1.727, 0, w * 0.509, 0.143, d * 0.485, graphite)
      }
      for (let j = 0; j < Math.floor(h / 3.48); j++) {
        const y = j * 3.48 + 1.873
        b.box(0, y, d * 0.5 + 0.057, w - 0.647, 1.892, 0.137, 0x34494d)
        b.box(0, y - 0.987, d * 0.5 + 0.146, w + 0.117, 0.182, 0.711, white)
        b.box(0, y + 0.988, d * 0.5 + 0.133, w + 0.135, 0.157, 0.516, color)
        const n = Math.floor(w / 2.365)
        for (let i = 0; i < n + 1; i++)
          b.box(w * (i / n - 0.5), y, d * 0.5 + 0.177, 0.127, 2.575, 0.338, color)
      }
      if (k % 3 !== 1) b.box(-w * 0.323, 2.241, d * 0.5 + 0.349, 3.178, 4.82, 0.384, 0x8f513e)
    })
  }
  workshops(b)
  // The lot across the canal stays open. The south neighbours sit behind
  // the second row of trees, before the road beyond them.
  mass(16.566, 105.042, 35.637, 16.141, 10.988, PI, 5)
  mass(-21.284, 102.5, 31.234, 18.472, 13.852, PI, 2)
  b.shadow = false
  landscape(W, b)
  const group = b.finish()
  group.userData.noBake = true
  W.horizon = group
}
export function buildGroves(W) {
  const S = W.space,
    r = random(123974)
  const middle = new Batch(W.scene, '庭院 · 绿地与照明')
  let id = 1
  W.groves = []
  W.canopyPoints = []
  W.pathLights = []
  function belt(title, points, shrubs = [], far = false) {
    const b = new Batch(W.scene, '树林 · ' + title)
    const southEdge = (x, z) => (title === '南门' && x < -5 && z > 50) || (title === '南庭' && z > 47)
    for (let [x, z, height, kind = 1] of points) {
      const distance = Math.min(
        ...buildings.map((rect) =>
          Math.hypot(x - clamp(x, rect.x0, rect.x1), z - clamp(z, rect.z0, rect.z1)),
        ),
      )
      const width = Math.min(1, (distance - 0.083) / (0.822 * height))
      W.canopyPoints.push([x, z, height, kind, width])
      id++
      b.shade(x, z, height * 0.627 * width, height * 0.63 * width, 0.084)
      b.shade(x, z, height * 0.213 * width, height * 0.218 * width, 0.126)
      if (!far) {
        const d = height * 0.052
        const body = S.add(x, z, d, d, height * 0.641)
        if (southEdge(x, z)) body.promenade = true
      }
    }
    for (let [x, z, w, d, h = 0.71, k = 1] of shrubs) {
      grass(middle, x, z, w + 0.366, d + 0.269)
      shrub(b, x, 0.026, z, w, d, h, k, id++ * 183)
      if (!far) {
        const body = S.add(x, z, w, d, Math.max(0.32, h), 0, false, { noTrace: h < 0.68 })
        if (southEdge(x, z)) body.promenade = true
      }
    }
    const g = compact(b.finish())
    g.userData.noBake = true
    W.groves.push(g)
    if (far || /西|南|东/.test(title)) W.reflectOmit.push(g)
  }
  grass(middle, -39.33, -2.333, 12.513, 48.71)
  grass(middle, 37.921, 1.281, 11.805, 47.479)
  grass(middle, 17.538, -31.677, 21.232, 7.09)
  grass(middle, -16.658, -31.845, 19.737, 6.977)
  grass(middle, 33.954, 37.518, 5.393, 10.425)
  // Walks alongside the canal clear a way through both planted strips.
  floor(middle, -37.161, -3.072, 2.232, 48.973, 'pavers', 0.012, 3.742)
  floor(middle, -43.824, -3.066, 2.915, 49.214, 'pavers', 0.011, 3.672)
  floor(middle, 35.624, 1.542, 2.643, 49.035, 'pavers', 0.01, 4.763)
  for (let i = 0; i < 6; i++) {
    const z = -21.781 + i * 7.646
    if (i !== 3) {
      slats(middle, -38.748, z, HALF)
      S.add(-38.748, z, 0.617, 2.64, 0.48)
    }
    if (i % 2 === 0) lamp(middle, W, -42.211, z + 0.594)
    lamp(middle, W, 34.151, z - 0.965)
  }
  for (let x of [-35.017, -25.817, -15.883, 3.175, 14.091, 24.215, 38.774]) lamp(middle, W, x, 51.579)
  for (let x of [-19.647, 22.189]) {
    slats(middle, x, -29.209)
    S.add(x, -29.209, 2.64, 0.63, 0.513)
  }
  belt(
    '北庭',
    [
      [-5.941, -29.721, 6.957, 0],
      [6.733, -29.352, 7.324, 1],
      [-8.379, -34.761, 9.379, 1],
      [10.772, -32.499, 8.52, 2],
      [-11.312, -30.65, 6.473, 2],
      [15.821, -31.52, 7.9, 1],
      [-15.944, -32.996, 8.212, 0],
      [-24.379, -31.053, 8.202, 1],
      [23.313, -33.055, 7.584, 0],
      [28.669, -31.873, 7.282, 2],
    ],
    [
      [-8.243, -31.709, 5.183, 1.497, 0.811, 2],
      [8.421, -31.814, 4.991, 1.976, 0.829, 0],
      [-24.211, -33.882, 7.068, 1.433, 0.708, 1],
    ],
  )
  const west = []
  for (let i = 0; i < 10; i++) {
    const z = -25.189 + i * 4.91
    west.push([-35.189 - r() * 0.549, z, 5.318 + r() * 3.629, i % 3])
    west.push([-41.161 + r() * 0.727, z - 1.214, 6.26 + r() * 3.716, i % 2])
  }
  belt('西岸', west, [
    [-40.791, 2.819, 1.296, 10.638, 0.792, 0],
    [-40.924, -18.199, 1.51, 8.932, 0.902, 1],
    [-34.207, -9.481, 1.759, 8.344, 0.682, 1],
    [-34.117, 9.838, 1.779, 6.642, 0.662, 2],
  ])
  const south = []
  for (let i = 0; i < 9; i++) {
    const z = 48.756 + r() * 0.381
    // Keep the two crowns next to the gate below a seated visitor's line
    // of sight to the number 3. Draw one height per site so all the other
    // rows keep their established planting pattern.
    const natural = 4.59 + r() * 1.767
    const height = i === 8 ? 3.811 : i === 7 ? 4.116 : natural
    // Bring the final root back onto the rounded end of the grass island.
    const x = i === 8 ? -12.122 : -41.015 + i * 3.794
    south.push([x, i === 8 ? 47.99 : z, height, (i + 2) % 3])
  }
  south.push(
    [-31.514, 24.313, 6.328, 1],
    [-29.122, 26.014, 5.816, 0],
    [-23.423, 24.625, 5.572, 2],
    [-19.74, 26.16, 5.169, 1],
    [-44.51, 55.297, 7.34, 1],
  )
  belt('南庭', south, [
    [-22.799, 48.203, 13.332, 1.048, 0.48],
    [-40.881, 48.219, 5.27, 1.018, 0.512],
    [17.341, 51.944, 9.129, 1.611, 0.731, 0],
  ])
  belt(
    '南门',
    [
      ...avenueTrees,
      [27.245, 58.51, 7.132, 1],
      [31.139, 53.883, 6.918, 0],
      [40.572, 57.601, 8.721, 1],
      [43.346, 53.43, 6.8, 2],
    ],
    [...avenueBeds, [8.377, 60.971, 4.633, 1.188, 0.507, 0], [27.557, 60.994, 2.221, 1.512, 0.681, 1]],
  )
  const east = []
  for (let j = 0; j < 9; j++) {
    east.push([39.881 + r() * 1.772, -26.675 + j * 6.036, 6.339 + r() * 3.241, j % 3])
    if (j > 1) east.push([33.135 + r() * 0.664, -24.117 + j * 5.123, 5.076 + r() * 2.028, (j + 2) % 3])
  }
  east.push(
    [31.242, 23.97, 5.743, 4],
    [27.553, 25.414, 6.321, 0],
    [5.541, 25.246, 5.217, 1],
    [32.411, 32.602, 6.238, 1],
    [34.037, 38.84, 6.281, 2],
  )
  belt('东庭', east, [
    [32.769, -7.776, 1.952, 9.813, 0.836, 0],
    [32.98, 12.11, 1.433, 6.351, 0.611, 2],
    [33.229, 35.263, 2.618, 10.271, 1.414, 0],
  ])
  // Beds between the public walk and the showroom, clear of both ends of
  // the arcade. Their leaves shade the ground and return in the steel probe.
  const beds = [
    [11.357, 24.381, 3.762, 1.115, 0.579, 1],
    [15.463, 24.082, 2.921, 1.097, 0.663, 2],
    [18.852, 23.975, 2.397, 1.169, 0.554, 0],
    [22.317, 24.472, 3.062, 1.163, 0.63, 1],
  ]
  belt(
    '展厅花园',
    [
      [10.563, 24.378, 6.176, 1],
      [12.469, 24.539, 4.418, 2],
      [15.158, 24.014, 5.723, 0],
      [18.926, 24.165, 4.914, 1],
      [22.923, 24.42, 6.075, 2],
    ],
    beds,
  )
  for (const [x, z, w, d] of beds) {
    for (const s of [-1, 1]) {
      middle.box(x, 0.085, z + s * (d * 0.5 + 0.057), w + 0.212, 0.203, 0.102, 0xb6b1a7)
      middle.box(x + s * (w * 0.5 + 0.055), 0.085, z, 0.102, 0.203, d + 0.02, 0xb6b1a7)
    }
  }
  let fringe = []
  for (let i = 0; i < 16; i++) {
    fringe.push([-49.466 + i * 6.151, -37.519 - r() * 1.334, 6.231 + r() * 3.681, i % 3])
    if (i % 2 === 0) fringe.push([-46.627 + i * 7.024, -38.306 - r() * 1.706, 6.215 + r() * 3.039, 2])
  }
  belt('北侧树带', fringe, [], true)
  fringe = []
  for (let i = 0; i < 17; i++) {
    fringe.push([-54.744 + r() * 0.812, -38.767 + i * 5.252, 6.954 + r() * 4.281, i % 3])
    fringe.push([45.886 + r() * 0.792, -33.643 + i * 5.236, 6.115 + r() * 3.229, i % 3])
  }
  belt('东西边界', fringe, [], true)
  fringe = []
  for (let i = 0; i < 13; i++)
    fringe.push([-45.513 + i * 7.43, 87.641 + r() * 0.771, 6 + r() * 4.39, i % 3])
  belt('南侧行道树', fringe, [], true)
  middle.finish()
  streetscape(W)
}
