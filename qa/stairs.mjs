// Walk each physical flight both ways at 20 samples per tread. Include
// weight transfer on the landings, abrupt stops, a turn and lateral motion.
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { castSource } from './trace/source.mjs'
import { soleProbe } from './soles.mjs'

const { campus, actors, createActor } = await castSource('bake/stairs', true)
const { space, footing } = campus(new Scene())
assert.equal(space.stairs.length, 3)
const all = process.argv.includes('--all')
const roster = all
  ? actors
  : actors.filter((d) => ['DIRECTOR', 'RUNNER', 'he', 'qiu'].includes(d.en || d.id))
assert.equal(roster.length, all ? 18 : 4)
const variants = ['turn', 'pause', 'slant', 'heel', 'jog', 'exit', 'entry', 'side']
function course(kind, r, j) {
  const depth = r.L / r.treads,
    t = j / 60 - 0.75
  let angle = 0,
    along = 11.5 * depth,
    side = 0,
    speed = 0
  switch (kind) {
    case 'turn': {
      const k = Math.min(1, Math.max(0, (j - 20) / 50))
      angle = Math.PI * k * k * (3 - 2 * k)
      break
    }
    case 'pause':
    case 'heel': {
      const k = Math.min(1, Math.max(0, (j - 26) / 15))
      speed = 0.92 * (1 - k)
      along =
        depth * (kind === 'heel' ? 12.507 : 12.101) -
        (0.92 * Math.max(0, 26 - j)) / 60 -
        ((0.92 * 15) / 120) * (1 - k) ** 2
      break
    }
    case 'slant':
      angle = 0.303
      speed = 1.026
      along += Math.cos(angle) * t * speed
      side = Math.sin(angle) * t * speed
      break
    case 'jog':
      speed = 4.56 * depth
      along += speed * t
      break
    case 'exit':
    case 'entry':
      speed = 1
      along = (kind === 'exit' ? r.L : 0) + t + 0.03
      break
    case 'side':
      angle = Math.PI / 2
      speed = 0.66
      side = t * speed
      break
  }
  return { angle, along, side, speed }
}
let straight = 0,
  transitions = 0,
  supports = 0
let lowest = Infinity,
  highest = -Infinity,
  slip = 0,
  hipChange = 0
for (const d of roster) {
  const actor = createActor(d)
  const { mesh, b, group } = actor
  const clearance = d.en ? 0.012 : 0.016
  const probe = soleProbe(mesh, footing)
  function pose(j, x, z, y, yaw, gait, speed, level = y) {
    group.position.set(x, y + clearance, z)
    group.rotation.set(0, yaw, 0)
    actor.pose(j / 60 + 0.381, gait, speed, 0, 0, { clearance, ground: footing })
    group.updateMatrixWorld(true)
    const gap = Math.min(probe(0, level), probe(1, level))
    lowest = Math.min(lowest, gap)
    highest = Math.max(highest, gap)
    assert(gap > -0.35 && gap < 6, [d.en || d.id, j, x, z, gap].join(' '))
    return b.root.matrixWorld.elements[13]
  }
  for (const r of space.stairs) {
    const yaw = Math.atan2(r.u, r.v)
    const count = r.treads * 20
    for (const up of [true, false]) {
      const planted = [null, null]
      for (let j = 0; j <= count; j++) {
        const n = up ? j : count - j
        const along = (n * r.L) / count
        const x = r.start.x + r.u * along,
          z = r.start.z + r.v * along
        const h = r.y0 + ((r.y1 - r.y0) * n) / count
        pose(j, x, z, h, up ? yaw : yaw + Math.PI, (4.738 * j * r.L) / count + 0.3, (r.L / r.treads) * 3.02)
        for (let foot = 0; foot < 2; foot++) {
          // Track the ankle in the ground plane through a whole stance.
          const ph = (n / 20 - 0.5 - foot) * Math.PI
          if (Math.cos(ph) < -1e-6) {
            planted[foot] = null
            continue
          }
          const p = b['ankle' + (foot ? 1 : -1)].matrixWorld.elements
          const home = (planted[foot] ??= [p[12], p[14]])
          slip = Math.max(slip, Math.hypot(p[12] - home[0], p[14] - home[1]) * 1000)
          supports++
        }
        straight++
      }
    }
    for (const name of variants) {
      let gait = 0,
        viewY,
        speed,
        previousHip
      for (let j = 0; j <= 92; j++) {
        const path = course(name, r, j)
        const x = r.start.x + r.u * path.along + r.v * path.side
        const z = r.start.z + r.v * path.along - r.u * path.side
        const level = space.height(x, z, path.along < r.L / 2 ? r.y0 : r.y1)
        // Reproduce the lag between the camera height and the geometry.
        viewY = j ? viewY + (level - viewY) * (1 - Math.exp(-20 / 60)) : level
        speed = j ? speed + (path.speed - speed) * (1 - Math.exp(-13 / 60)) : path.speed
        gait += (4.738 * path.speed) / 60
        const hip = pose(j, x, z, viewY, yaw + path.angle, gait, speed, level)
        if (j) hipChange = Math.max(hipChange, Math.abs(hip - previousHip) * 1000)
        previousHip = hip
        transitions++
      }
    }
  }
  actor.dispose()
}
assert.equal(straight, roster.length * 2886)
assert.equal(supports, roster.length * 3036)
assert.equal(transitions, roster.length * 2232)
assert(slip < 0.01, 'planted foot moved ' + slip + ' mm')
assert(hipChange < 39, 'sudden change in pelvis height ' + hipChange + ' mm')
console.log(JSON.stringify({ straight, transitions, supports, mm: { lowest, highest, slip, hipChange } }))
