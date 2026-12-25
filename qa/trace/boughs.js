import * as T from 'three'
import { MeshoptSimplifier as opt } from 'meshoptimizer'

const V = () => new T.Vector3()
const encode = (arr) => {
  const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength)
  let text = ''
  for (let i = 0; i < bytes.length; i += 2048) text += String.fromCharCode(...bytes.subarray(i, i + 2048))
  return btoa(text)
}

// Weld UV seams before simplification. Positions, topology, the centres
// of mass of local foliage clusters, and the approximate base radii survive.
function simplify(mesh, height, bottom, n) {
  const src = mesh.geometry,
    attr = src.attributes.position
  const v = V(),
    positions = new Float32Array(3 * attr.count)
  for (let j = 0; j < attr.count; j++) {
    v.fromBufferAttribute(attr, j).applyMatrix4(mesh.matrixWorld)
    v.y -= bottom
    v.divideScalar(height).toArray(positions, 3 * j)
  }
  const remap = opt.generatePositionRemap(positions, 3)
  const idx = Uint32Array.from(src.index.array, (i) => remap[i])
  const [indices, err] = opt.simplify(idx, positions, 3, n * 3, 0.097, ['Prune', 'RegularizeLight'])
  const [dense, count] = opt.compactMesh(indices)
  if (count > 65534 || !count) throw Error('Unexpected vertex count ' + count)
  const verts = new Int16Array(count * 3)
  for (let i = 0; i < dense.length; i++) {
    if (dense[i] >= count) continue
    for (let j = 0; j < 3; j++) {
      const x = positions[3 * i + j] * 22000
      if (Math.abs(x) > 32767) throw Error('Position out of range')
      verts[3 * dense[i] + j] = Math.round(x)
    }
  }
  console.log(
    mesh.material.name,
    'triangles',
    idx.length / 3,
    'to',
    indices.length / 3,
    'err',
    err.toFixed(5),
  )
  return { v: encode(verts), i: encode(Uint16Array.from(indices)) }
}

function gather(leaves, height, bottom, count) {
  const att = leaves.geometry.attributes.position
  const samples = []
  for (let i = 0; i < att.count; i += Math.max(3, Math.floor(att.count / 7405))) {
    const p = V().fromBufferAttribute(att, i).applyMatrix4(leaves.matrixWorld)
    p.y -= bottom
    samples.push(p.divideScalar(height))
  }
  const groups = []
  const d2 = (a, b) => (a.x - b.x) ** 2 + 2.363 * (a.y - b.y) ** 2 + (a.z - b.z) ** 2
  const assignment = new Uint16Array(samples.length)
  for (let j = 0; j < count; j++)
    groups.push(samples[Math.floor(((0.146 + j * 0.61803399) % 1) * samples.length)].clone())
  for (let round = 0; round < 12; round++) {
    const next = groups.map(() => V()),
      n = groups.map(() => 0)
    for (let k = 0; k < samples.length; k++) {
      const p = samples[k]
      let best = 1e12,
        id = 0
      for (let j = 0; j < count; j++) {
        const loss = d2(p, groups[j])
        if (loss < best) {
          best = loss
          id = j
        }
      }
      assignment[k] = id
      next[id].add(p)
      n[id]++
    }
    next.forEach((p, i) => {
      if (n[i]) groups[i] = p.divideScalar(n[i])
    })
  }
  const crowns = groups
    .map((p, i) => {
      const q = samples.filter((v, j) => assignment[j] === i)
      if (q.length < 3) return null
      const dx = q.map((t) => Math.hypot(p.x - t.x, p.z - t.z)).sort((a, b) => a - b)
      const dy = q.map((t) => Math.abs(p.y - t.y)).sort((a, b) => a - b)
      const rx = dx[Math.floor(0.938 * q.length)],
        ry = dy[Math.floor(0.931 * q.length)]
      return [p.x, p.y, p.z, rx, ry, q.length / samples.length]
    })
    .filter(Boolean)
    .sort((a, b) => b[5] - a[5])
  return crowns.map((a) => a.map((v) => Math.round(v * 10000) * 0.0001))
}

export async function boughs(root, box, bounds) {
  await opt.ready
  const mesh = []
  root.traverse((o) => {
    if (o.isMesh) mesh.push(o)
  })
  const leaves = mesh.find((o) => o.material.name.includes('leaves'))
  const trunk = mesh.find((o) => !/(leaves|branch)/.test(o.material.name))
  const twigs = mesh.find((o) => /branch/.test(o.material.name))
  if (!(trunk && leaves)) throw Error('Missing tree submesh')
  const mass = gather(leaves, box.y, bounds.min.y, 42)
  const wood = simplify(trunk, box.y, bounds.min.y, 1276)
  const branches = simplify(twigs, box.y, bounds.min.y, 958)
  return { mass, wood, branches }
}
