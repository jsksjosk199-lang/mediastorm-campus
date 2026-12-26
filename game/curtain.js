import { T } from './kit.js'
import { FLOOR } from './data.js'
import { opening, hoist } from './entrance.js'
import { hemOffset, shoulderLift } from './pleats.js'
import { solid } from './materials.js'
import {
  fittingRails,
  curtainZ,
  topY,
  steps,
  folds,
  nx,
  ny,
  hem,
  pleat,
  start,
  fixWidth,
  CurtainPull,
  insideBay,
} from './pleats.js'

// The header tape, the hem and the sides are knitted into one skin. Eight
// pleats fit on nine movable runners, with the first runner pinned.
function drape(scene, x, id) {
  const pull = new CurtainPull()
  const cloth = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(3 * (nx + 1) * (ny + 1)), 3)
  const colors = new T.BufferAttribute(new Float32Array(positions.count * 3), 3)
  const faces = []
  const rings = new T.InstancedMesh(
    new T.TorusGeometry(0.031, 0.0045, 5, 12),
    solid(0x928c81, { metalness: 0.54, roughness: 0.37 }),
    folds + 1,
  )
  const ringPose = new T.Matrix4().makeRotationY(Math.PI * 0.5)
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i
      if (i && j) {
        const above = k - nx - 1
        faces.push(above - 1, k - 1, above, above, k - 1, k)
      }
      const trough = (1 - Math.cos((2 * Math.PI * i) / steps)) * 0.5
      const fold = 1 - 0.057 * trough - 0.021 * trough ** 3
      const welt = j === ny || j === 1 || i === 0 || i === nx ? 0.905 : 1
      const falloff = 0.938 - 0.268 * Math.exp(-0.684 * j) - 0.131 * Math.exp(-0.514 * (ny - j))
      const r = fold * welt * falloff
      colors.setXYZ(k, r, r * 0.975, r * 0.95)
    }
  positions.setUsage(T.DynamicDrawUsage)
  cloth.setAttribute('position', positions)
  cloth.setAttribute('color', colors)
  cloth.setIndex(faces)
  const linen = solid(0xd7c9bf, {
    emissive: 0x998777,
    emissiveIntensity: 0.372,
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.932,
    metalness: 0,
    envMapIntensity: 0.18,
  })
  const mesh = new T.Mesh(cloth, linen)
  mesh.name = '试衣间 · ' + (id + 1)
  mesh.position.set(x, FLOOR, curtainZ)
  mesh.castShadow = false
  mesh.receiveShadow = true
  mesh.userData.noBake = true
  rings.position.copy(mesh.position)
  rings.userData.noBake = true
  const bounds = new T.Sphere(new T.Vector3(0, 1.26, 0), 1.55)
  cloth.boundingSphere = bounds
  rings.boundingSphere = bounds
  const v = [0, 0, 0]
  function sync(lift = 0) {
    for (let j = 0; j <= ny; j++) {
      const shape = pleat(pull.rows[j])
      if (j === 0)
        for (let i = 0; i <= folds; i++) {
          ringPose.setPosition(start + (i * shape.span) / folds, topY + 0.021, 0)
          rings.setMatrixAt(i, ringPose)
        }
      for (let i = 0; i <= nx; i++) {
        hem(shape, i, j, id, v)
        if (lift) {
          const [dy, dz] = hemOffset(j, lift * shoulderLift(i), i)
          v[1] += dy
          v[2] += dz
        }
        positions.setXYZ(j * (nx + 1) + i, v[0], v[1], v[2])
      }
      fixWidth(positions.array, j)
    }
    positions.needsUpdate = true
    rings.instanceMatrix.needsUpdate = true
    cloth.computeVertexNormals()
    // Each crease contains thousands of fibres. The light-facing normals
    // average over the weave instead of reading as hard metal louvers.
    const a = cloth.attributes.normal.array
    for (let k = 0; k < a.length; k += 3) {
      const weave = (k / 3) % (nx + 1)
      const r = a[k] * 0.161,
        d = a[k + 1] * 0.236,
        b = Math.max(0.264, a[k + 2]) + 0.192 + 0.016 * Math.sin(weave * 0.43)
      const n = Math.hypot(r, d, b) || 1
      a[k] = r / n
      a[k + 1] = d / n
      a[k + 2] = b / n
    }
    cloth.attributes.normal.needsUpdate = true
  }
  sync()
  scene.add(mesh, rings)
  return { pull, mesh, rings, x, sync }
}

export function curtainRail(scene) {
  const cloth = fittingRails.map((x, i) => drape(scene, x, i))
  return {
    cloth,
    update(g, dt, snap = false) {
      const preview = g.mode === 'board' ? g.fit : null
      const a = g.state
      // Everywhere else the curtain clears for a walking player. In the
      // preview it follows the central fitting booth for a change of colour.
      for (const [i, d] of cloth.entries()) {
        const take = preview?.take
        if (take) {
          if (d.frame === take.frame) continue
          d.frame = take.frame
          const time = d.frame / 60
          for (let j = 0; j <= ny; j++) d.pull.rows[j] = opening(i, time, j / ny)
          d.pull.open = d.pull.rows[0]
          d.sync(i === 0 ? hoist(time) : 0)
          continue
        }
        const cut = d.frame !== undefined
        d.frame = undefined
        const clear = !preview && insideBay(a, d.x, FLOOR)
        const near = clear && Math.abs(a.z - curtainZ) < 0.627
        const show = preview && i === 2 && preview.pullTo > g.t
        const goal = clear ? 1 : show ? 0.794 : 0
        if (d.pull.update(goal, dt, cut || snap || near || g.p.settings.reduce) || cut) d.sync()
      }
    },
  }
}
