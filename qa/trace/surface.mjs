// Project onto the highest triangle beneath a patch. The grid only culls
// distant triangles. Depth is determined by an actual triangle intersection.
import { Vector3, Ray } from 'three'
const point = () => new Vector3()
const up = new Ray(point(), new Vector3(0, 1, 0)),
  hit = point()
const cell = (v) => Math.floor(v * 64)
const bin = (x, z) => x * 1024 + z
export function topSurface(mesh, vertices, at, minZ = -Infinity) {
  const grid = new Map(),
    index = mesh.geometry.index.array
  const pts = vertices.map((i) => at(i))
  for (let i = 0; i < index.length; i += 3) {
    const a = pts[index[i]],
      b = pts[index[i + 1]],
      c = pts[index[i + 2]]
    if (!a || !b || !c || Math.max(a.z, b.z, c.z) < minZ) continue
    const tri = [a, b, c]
    for (let x = cell(Math.min(a.x, b.x, c.x)); x <= cell(Math.max(a.x, b.x, c.x)); x++)
      for (let z = cell(Math.min(a.z, b.z, c.z)); z <= cell(Math.max(a.z, b.z, c.z)); z++) {
        const key = bin(x, z)
        if (!grid.has(key)) grid.set(key, [])
        grid.get(key).push(tri)
      }
  }
  return (p) => {
    up.origin.set(p.x, -1, p.z)
    let h = -Infinity
    for (const [a, b, c] of grid.get(bin(cell(p.x), cell(p.z))) || [])
      if (up.intersectTriangle(a, b, c, false, hit)) h = Math.max(h, hit.y)
    return h
  }
}
