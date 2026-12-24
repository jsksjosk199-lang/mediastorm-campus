// Use skinned vertices in world coordinates. A test on the ankle pivot
// alone would pass when the heel or toe is already inside the next tread.
import { Vector3 } from 'three'
export function soleProbe(mesh, footing) {
  const p = new Vector3()
  const positions = mesh.geometry.attributes.position
  const soles = [[], []]
  for (let i = 0; i < positions.count; i++)
    if (positions.getY(i) < 0.061) soles[Number(positions.getX(i) > 0)].push(i)
  return (foot, level) => {
    let min = Infinity
    for (const i of soles[foot]) {
      mesh.applyBoneTransform(i, p.fromBufferAttribute(positions, i))
      p.applyMatrix4(mesh.matrixWorld)
      min = Math.min(min, (p.y - footing.top(p.x, p.z, level)) * 1000)
    }
    if (!Number.isFinite(min)) throw Error('No valid shoe landmarks')
    return min
  }
}
