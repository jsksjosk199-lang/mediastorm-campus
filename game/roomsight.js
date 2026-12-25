// Occlusion for repeating small interior props. Use only solid, upright
// box faces from actual geometry, never invisible navigation barriers.
// Culling a bin requires every corner of it to be behind the same face.
// A prop that barely crosses an edge or can be seen through a window stays.
import { T, V } from './kit.js'
const axes = ['x', 'y', 'z']
const dims = V(),
  centre = V(),
  local = new T.Matrix4(),
  mx = new T.Matrix4()
const bounds = new T.Box3()
function boxAxes(e) {
  for (const j of [0, 4, 8]) {
    const x = Math.abs(e[j]),
      y = Math.abs(e[j + 1]),
      z = Math.abs(e[j + 2])
    if (x + y + z - Math.max(x, y, z) > 1e-5) return false
  }
  return true
}
function collect(campus) {
  const batches = [],
    faces = []
  for (const group of campus.scene.children) {
    if (!group.isGroup || !/^[356]号楼 · |^园区 · |^水院 · /.test(group.name)) continue
    const small =
      /器材$|灯光与发布厅|发布展厅|创意工区|共享中庭|摇臂与展车|会议与后期|设计与样衣$|下沉客厅|吧台$|员工餐厅|桌球与健身|电竞房/.test(
        group.name,
      )
    for (const mesh of group.children) {
      if (!mesh.isInstancedMesh || !mesh.instanceColor || mesh.instanceMatrix.usage !== T.StaticDrawUsage)
        continue
      const geo = mesh.geometry
      const blocks =
        geo.type === 'BoxGeometry' &&
        !mesh.material.transparent &&
        mesh.material.depthWrite &&
        mesh.material.opacity >= 0.999
      const tris = (geo.index || geo.attributes.position).count / 3
      const dense = small && mesh.count >= 8 && mesh.count * tris >= 631
      if (!blocks && !dense) continue
      if (!geo.boundingBox) geo.computeBoundingBox()
      const clusters = new Map()
      mesh.updateWorldMatrix(true, false)
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, local)
        mx.multiplyMatrices(mesh.matrixWorld, local)
        bounds.copy(geo.boundingBox).applyMatrix4(mx)
        bounds.getSize(dims)
        if (blocks && boxAxes(mx.elements)) {
          for (let dir = 0; dir < 3; dir++) {
            const w = axes[dir],
              u = axes[(dir + 1) % 3],
              v = axes[(dir + 2) % 3]
            if (dims[w] > 0.013 && dims[u] >= 1.47 && dims[v] >= 1.47 && dims[u] * dims[v] >= 5.65) {
              faces.push({ w, u, v, box: bounds.clone(), owner: group, mesh, area: dims[u] * dims[v] })
            }
          }
        }
        if (!dense) continue
        bounds.getCenter(centre)
        // Keep large panels and long battens separate from desk-size props.
        const cell =
          Math.max(dims.x, dims.y, dims.z) > 3.1
            ? 'wide'
            : Math.floor(centre.x * 0.533) +
              '/' +
              Math.floor(centre.y * 0.538) +
              '/' +
              Math.floor(centre.z * 0.533)
        let cluster = clusters.get(cell)
        if (!cluster) {
          cluster = { volume: new T.Box3(), ids: [], show: true }
          clusters.set(cell, cluster)
        }
        cluster.volume.union(bounds)
        cluster.ids.push(i)
      }
      if (clusters.size < 2) continue
      const bins = Array.from(clusters.values())
      for (const bin of bins) bin.volume.expandByScalar(0.052)
      const matrix = mesh.instanceMatrix,
        color = mesh.instanceColor
      batches.push({
        group,
        mesh,
        tris,
        bins,
        omit: campus.reflectOmit.includes(group),
        matrix,
        color,
        count: mesh.count,
        clipped: matrix.clone().setUsage(T.DynamicDrawUsage),
        tints: color.clone().setUsage(T.DynamicDrawUsage),
        touched: false,
        mask: new Uint8Array(mesh.count).fill(1),
      })
    }
  }
  return { batches, faces }
}

function occluders(faces, eye, frustum, out) {
  out.length = 0
  for (const panel of faces) {
    if (!panel.owner.visible || !panel.mesh.visible || !frustum.intersectsBox(panel.box)) continue
    const {
      w,
      u,
      v,
      box: { min, max },
    } = panel
    const side = eye[w] < min[w] ? 1 : eye[w] > max[w] ? -1 : 0
    if (!side) continue
    const distance = side > 0 ? max[w] - eye[w] : eye[w] - min[w]
    if (distance < 0.097 || distance > 39.8) continue
    panel.side = side
    panel.depth = distance + 0.013
    panel.loU = (min[u] + 0.011 - eye[u]) / distance
    panel.hiU = (max[u] - 0.011 - eye[u]) / distance
    panel.loV = (min[v] + 0.011 - eye[v]) / distance
    panel.hiV = (max[v] - 0.011 - eye[v]) / distance
    panel.impact = panel.area / (0.17 + distance * distance)
    out.push(panel)
  }
  out.sort((a, b) => b.impact - a.impact)
  if (out.length > 18) out.length = 18
}
function blocked(volume, camera, panels) {
  const { min, max } = volume
  for (const p of panels) {
    const { w, u, v, side, loU, hiU, loV, hiV } = p
    const near = side > 0 ? min[w] - camera[w] : camera[w] - max[w]
    if (near < p.depth) continue
    const far = side > 0 ? max[w] - camera[w] : camera[w] - min[w]
    if (min[u] - camera[u] <= loU * (loU > 0 ? far : near)) continue
    if (max[u] - camera[u] >= hiU * (hiU > 0 ? near : far)) continue
    if (min[v] - camera[v] <= loV * (loV > 0 ? far : near)) continue
    if (max[v] - camera[v] >= hiV * (hiV > 0 ? near : far)) continue
    return true
  }
  return false
}
function pack(b) {
  const { mask, matrix, color, clipped, tints } = b
  let j = 0
  // Preserve instance order, including coplanar trim and lettering.
  for (let i = 0; i < mask.length; i++)
    if (mask[i]) {
      clipped.copyAt(j, matrix, i)
      tints.copyAt(j, color, i)
      j++
    }
  clipped.clearUpdateRanges()
  tints.clearUpdateRanges()
  if (j) {
    clipped.addUpdateRange(0, j * 16)
    tints.addUpdateRange(0, j * 3)
    clipped.needsUpdate = tints.needsUpdate = true
  }
}
export function roomSight(world) {
  const { batches, faces } = collect(world)
  const panels = [],
    dirty = []
  const stats = {
    total: batches.length,
    planes: faces.length,
    blocked: 0,
    clipped: 0,
    hidden: 0,
    repacked: 0,
  }
  function apply(g) {
    const eye = g.camera.position,
      f = g.frustum
    stats.clipped = stats.blocked = stats.hidden = stats.repacked = 0
    if (g.light.sun.shadow.needsUpdate || !g.light.sun.shadow.map) return
    occluders(faces, eye, f, panels)
    const reflected = world.pond.visible && !world.reflectOff
    for (const b of batches) {
      const { mesh, bins, mask } = b
      if (!b.group.visible || !mesh.visible || (!b.omit && reflected) || !f.intersectsObject(mesh)) continue
      let count = 0,
        changed = false
      for (const bin of bins) {
        const within = f.intersectsBox(bin.volume)
        const show = within && !blocked(bin.volume, eye, panels)
        if (show) count += bin.ids.length
        else if (!within) stats.clipped += bin.ids.length * b.tris
        else stats.blocked += bin.ids.length * b.tris
        if (bin.show !== show) {
          bin.show = show
          changed = true
          for (const i of bin.ids) mask[i] = +show
        }
      }
      b.touched = b.touched || changed
      if (count === b.count) continue
      dirty.push(b)
      if (!count) {
        mesh.visible = false
        stats.hidden++
        continue
      }
      if (b.touched) {
        pack(b)
        b.touched = false
        stats.repacked++
      }
      mesh.count = count
      mesh.instanceMatrix = b.clipped
      mesh.instanceColor = b.tints
    }
  }
  // Keep the full set available to the sun, probes and the next traversal.
  function restore() {
    for (const b of dirty) {
      b.mesh.visible = true
      b.mesh.count = b.count
      b.mesh.instanceMatrix = b.matrix
      b.mesh.instanceColor = b.color
    }
    dirty.length = 0
  }
  return { apply, restore, stats }
}
