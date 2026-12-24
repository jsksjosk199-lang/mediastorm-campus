import { castSource } from './trace/source.mjs'
import { Vector3 } from 'three'
import assert from 'node:assert/strict'
const { actors, createActor } = await castSource('bake/stride')
const point = new Vector3()
const bounds = []
let total = 0
const rows = process.argv.slice(2)
for (const desc of actors) {
  const id = desc.en || desc.id
  if (rows.length && !rows.includes(id)) continue
  const a = createActor(desc)
  const { mesh, b } = a
  const { position: p } = mesh.geometry.attributes
  const soles = [[], []]
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < 0.058) soles[+(p.getX(i) > 0)].push(i)
  }
  const clearance = desc.en ? 0.012 : 0.016
  a.group.position.y = clearance
  const result = []
  for (const speed of [0, 1.375, 2.54, 5.22]) {
    let low = Infinity,
      high = -Infinity,
      slip = 0
    const planted = [[], []]
    for (let j = 0; j <= 40; j++) {
      total++
      let minY = Infinity
      const gait = (2 * Math.PI * j) / 40
      const travel = speed > 0 ? gait / (speed > 3.82 ? 3.873 : 4.738) : 0
      a.group.position.z = travel
      a.pose(1.178 + j * 0.055, gait, speed, 0, 0, { clearance })
      a.group.updateMatrixWorld(true)
      for (let k = 0; k < 2; k++) {
        const foot = b['ankle' + (k ? 1 : -1)]
        let sole = Infinity
        for (const i of soles[k]) {
          mesh.applyBoneTransform(i, point.fromBufferAttribute(p, i))
          point.applyMatrix4(mesh.matrixWorld)
          sole = Math.min(sole, point.y * 1000)
        }
        minY = Math.min(minY, sole)
        if (!speed || (Math.abs(gait - Math.PI) < 0.49 && k === 0))
          planted[k].push(foot.matrixWorld.elements[14] * 1000)
        if (!speed) high = Math.max(high, sole)
      }
      low = Math.min(low, minY)
      if (speed < 3.82) high = Math.max(high, minY)
    }
    for (const track of planted)
      if (track.length) slip = Math.max(slip, Math.max(...track) - Math.min(...track))
    result.push([low, high === -Infinity ? 0 : high, slip])
  }
  bounds.push([
    id,
    Math.min(...result.map((v) => v[0])),
    Math.max(...result.map((v) => v[1])),
    Math.max(...result.map((v) => v[2])),
  ])
  if (rows.length) console.log(id, result.map((x) => x.map((v) => v.toFixed(2)).join('/')).join(' '))
  a.dispose()
}
console.log(
  'poses',
  total,
  'ground clearances min/max, steady support drift (mm)',
  [
    Math.min(...bounds.map((v) => v[1])),
    Math.max(...bounds.map((v) => v[2])),
    Math.max(...bounds.map((v) => v[3])),
  ].map((v) => v.toFixed(4)),
)
const errors = bounds.filter(([, low, high, drift]) => !(low > -0.6 && high < 3.5 && drift < 0.59))
if (errors.length) console.log(errors.slice(0, 3))
assert.equal(errors.length, 0)
