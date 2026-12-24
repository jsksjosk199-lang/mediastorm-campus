// Check the skinned vertices, not just the origin of the ankle. Include
// contacts that straddle the stone sill, rubber mat and timber walkway.
import assert from 'node:assert/strict'
import { soleProbe } from './soles.mjs'
import { Scene } from 'three'
import { castSource } from './trace/source.mjs'
const { campus, actors, createActor } = await castSource('bake/footing', true)
const world = campus(new Scene())
const { footing, space } = world
const sample = (x, z, y, expected) =>
  assert.ok(
    Math.abs(footing.top(x, z, y) - expected) < 1e-5,
    JSON.stringify([x, z, y, expected, footing.top(x, z, y)]),
  )
for (const side of [-1, 1]) {
  sample(side * 4.52, 12.871, 0, 0.019)
  sample(side * 6.81, 16.59, 0, 0.019)
  sample(side * 6.81, 13.8, 0, 0.03)
  sample(side * 7.38, 12.6, 0, 0.0495)
  sample(side * 8.185, 12.6, 0, 0.029)
  sample(side * 7.39, -1.32, 0, 0.026)
}
sample(-20.117, 2, 0, 0.011)
sample(-2.8, 24.472, 0, -0.007)
sample(-20.944, -5.056, 4.5, 4.5)
for (const step of space.stairs) {
  assert(step.treads > 0)
  for (let i = 0; i < step.treads; i++) {
    const t = (i + 0.5) / step.treads
    sample(
      step.start.x + step.L * step.u * t,
      step.start.z + step.L * step.v * t,
      step.y0 + (step.y1 - step.y0) * t,
      step.y0 + ((step.y1 - step.y0) * (i + 1)) / step.treads,
    )
  }
}
const steps = process.argv.includes('--all') ? 282 : 82
const filters = process.argv.slice(2).filter((v) => v !== '--all')
const records = [],
  extreme = {}
function append(id, key, value, row) {
  if (!extreme[key] || value < extreme[key].value) extreme[key] = { id, key, value, ...row }
}
let total = 0
for (const d of actors) {
  const id = d.en || d.id
  if (filters.length && !filters.includes(id)) continue
  const a = createActor(d)
  const { mesh, group, b } = a
  const probe = soleProbe(mesh, footing)
  const clearance = d.en ? 0.012 : 0.016
  const runs = [
    ['main deck', -6.81, 16.59, Math.PI, 0, 3.5],
    ['main gate', -4.65, 12.9, -Math.PI / 2, 0, 5.39],
    ['5 gate', 4.65, 12, Math.PI / 2, 0, 5.38],
    ['5 deck', 6.79, 15.36, Math.PI, 0, 6.2],
    ['5 return', 9.7, 12.77, Math.PI * 1.5 - 0.075, 0, 4.8],
    ['5 stride', 4.65, 12.48, Math.PI * 0.5 - 0.12, 0, 5.6],
    ['main turn', -8.2, 13.14, 1.34, 0, 4.3],
    ['street', -10, 22.84, 1.64, 0, 21.2],
    ['court', -2.752, 15.2, 0, 0, 6],
    ['follow', -18.868, -3.2, 0.741, 0, 2.47],
    ['upstairs', -20.63, -5.7, 1.591, 4.5, 2.67],
  ]
  let worst = Infinity,
    high = -Infinity,
    slip = 0
  for (const [way, x, z, yaw, ground, travel] of runs) {
    const planted = [null, null]
    for (let j = 0; j <= steps; j++) {
      const m = (travel * j) / steps
      const gx = x + Math.sin(yaw) * m,
        gz = z + Math.cos(yaw) * m
      const h = space.height(gx, gz, ground)
      if (Math.abs(h - ground) > 0.01) continue
      const gait = m * 4.738 + 0.3
      group.position.set(gx, h + clearance, gz)
      group.rotation.set(0, yaw, 0)
      a.pose(j / 30 + 0.381, gait, 1.873, 0, 0, { clearance, ground: footing })
      group.updateMatrixWorld(true)
      let main = Infinity
      for (let foot = 0; foot < 2; foot++) {
        const min = probe(foot, h)
        const ph = gait + (foot - 1) * Math.PI
        const phase = Math.atan2(Math.sin(ph), Math.cos(ph))
        if (Math.abs(phase) < 0.62) {
          const m = b['ankle' + (foot ? 1 : -1)].matrixWorld.elements
          const v = (planted[foot] ??= [m[12], m[14]])
          slip = Math.max(slip, Math.hypot(m[12] - v[0], m[14] - v[1]) * 1000)
        } else planted[foot] = null
        worst = Math.min(worst, min)
        main = Math.min(main, min)
        append(id, 'min', min, { way, j, foot })
      }
      append(id, 'high', -main, { way, j, gx, gz })
      high = Math.max(high, main)
      total++
    }
  }
  records.push({ id, low: worst, high, slip })
  a.dispose()
}
console.log(JSON.stringify({ total, extreme, slip: Math.max(...records.map((r) => r.slip)) }))
assert(records.length > 0)
assert(records.every((t) => t.low > 0 && t.high < 2 && t.slip < 0.01))
