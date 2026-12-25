// All three distances use the very same positions, UVs, skin weights and
// skeleton. Only the range of the shared index buffer changes.
import { T, V } from './kit.js'
import levels from './art/levels.json'

let force = -1
export const setCrewTier = (tier) => {
  force = tier
}
const center = V(),
  viewport = new T.Vector4()
function unpack(data, array, j, count) {
  const packed = atob(data)
  let previous = 0,
    offset = 0
  const end = j + count
  for (; j < end; j++) {
    let code = 0,
      shift = 0,
      c
    do {
      c = packed.charCodeAt(offset++)
      code |= (c & 127) << shift
      shift += 7
    } while (c & 128)
    previous += (code >>> 1) ^ -(code & 1)
    array[j] = previous
  }
  if (__DEV__ && offset !== packed.length) throw Error('Malformed level buffer')
}
function selectTriangles(renderer, scene, camera, g) {
  let tier = 0
  if (camera.isPerspectiveCamera) {
    center.set(0, 0.954, 0).applyMatrix4(this.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
    // Estimate the projected height, not the walking distance. Long lenses,
    // different resolutions, mirrors and overhead drone views all count.
    const height = renderer.getCurrentViewport(viewport).w
    const scale = Math.hypot(
      this.matrixWorld.elements[4],
      this.matrixWorld.elements[5],
      this.matrixWorld.elements[6],
    )
    const pixels =
      (0.891 * height * scale * camera.projectionMatrix.elements[5]) / Math.max(0.106, -center.z)
    const was = this.userData.tier
    tier = pixels > (was === 0 ? 313 : 355) ? 0 : pixels > (was === 2 ? 121 : 106) ? 1 : 2
    if (__DEV__ && force >= 0) tier = force
  }
  applyTier(g, this.userData, tier)
}
function applyTier(g, data, tier) {
  data.tier = tier
  const { stowed, packedCounts, ranges } = data
  const [near, middle] = ranges
  const count = data.court?.[tier] ?? (stowed && packedCounts ? packedCounts[tier] : ranges[tier])
  g.setDrawRange(tier === 0 ? 0 : tier === 1 ? near : near + middle, count)
}
// A participant can be off camera or hidden in first person when lunch ends.
// Restore the active range immediately, even before the next render pass.
export function stowKit(actor, value) {
  const { mesh, gripLight } = actor
  const data = mesh.userData
  if (!data.packedCounts || data.stowed === value) return
  data.stowed = value
  applyTier(mesh.geometry, data, data.tier ?? 0)
  if (!value) gripLight?.update(0, false)
}
export function shareLevels(mesh, source) {
  const ranges = source.userData.ranges
  if (ranges) {
    mesh.userData.ranges = ranges
    mesh.onBeforeRender = selectTriangles
    mesh.geometry.setDrawRange(0, ranges[0])
  }
}
export function detailLevels(actor) {
  const { mesh, desc } = actor
  const g = mesh.geometry
  const entry = levels[desc.id || desc.en]
  if (!entry || g.attributes.position.count !== entry[0] || g.index.count !== entry[1]) return
  const [n, near, middle, far, first, last] = entry
  const indices = n < 65535 ? new Uint16Array(near + middle + far) : new Uint32Array(near + middle + far)
  indices.set(g.index.array)
  unpack(first, indices, near, middle)
  unpack(last, indices, near + middle, far)
  mesh.userData.ranges = [near, middle, far]
  // Pack the hanging kit last in each level. At lunch it is put away.
  // Changing the visible prefix keeps the same skin, materials and shadows.
  if (actor.look.equipment) {
    const { loop, end } = actor.look.equipment
    let first = 0
    mesh.userData.packedCounts = mesh.userData.ranges.map((count) => {
      const stop = first + count
      const held = []
      let write = first
      for (let i = first; i < stop; i += 3) {
        if (indices[i] >= loop && indices[i] < end) held.push(indices[i], indices[i + 1], indices[i + 2])
        else {
          indices[write++] = indices[i]
          indices[write++] = indices[i + 1]
          indices[write++] = indices[i + 2]
        }
      }
      indices.set(held, write)
      first = stop
      return count - held.length
    })
  }
  g.setIndex(new T.BufferAttribute(indices, 1))
  shareLevels(mesh, mesh)
}
