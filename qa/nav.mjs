import { build } from 'esbuild'
import { writeFile, mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
import { performance } from 'node:perf_hooks'
const noop = () => {},
  grad = () => ({ addColorStop: noop })
function element() {
  const ctx = new Proxy(
    {
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      getImageData: () => ({ data: [] }),
      createRadialGradient: grad,
      createLinearGradient: grad,
      createConicGradient: grad,
      measureText: () => ({ width: 0 }),
      createPattern: grad,
    },
    { get: (x, k) => x[k] ?? noop },
  )
  return { width: 0, height: 0, getContext: () => ctx, addEventListener: noop }
}
globalThis.document = { createElement: element, createElementNS: element }
globalThis.window = { innerWidth: 1024, innerHeight: 576, devicePixelRatio: 1 }
globalThis.Path2D = class {}
const out = path.resolve('qa/visits/campus.mjs')
await mkdir(path.dirname(out), { recursive: true })
await build({
  stdin: {
    contents:
      "export {campus} from './game/campus.js'; export {T,dist} from './game/kit.js'; export * as data from './game/data.js';",
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  define: { __DEV__: 'false' },
  outfile: out,
})
const { T, campus, dist, data } = await import(pathToFileURL(out))
const scene = new T.Scene(),
  world = campus(scene),
  S = world.space
verifyRiderGap(world, scene, T)
function verifyRiderGap(world, scene, T) {
  const track = world.slides[1]
  const room = scene.children.find((x) => x.name.includes('共享中庭'))
  if (!room) throw Error('Missing atrium')
  scene.updateMatrixWorld(true)
  const cast = new T.Raycaster()
  const up = new T.Vector3(0, 1, 0)
  let count = 0,
    shortest = Infinity,
    place
  for (let j = 0; j <= 768; j++) {
    const p = track.curve.getPointAt(j / 768)
    if (p.z < -5.924 || p.z > -3.66) continue
    for (const x of [-0.149, 0, 0.149]) {
      const base = p.clone()
      base.x += x
      cast.set(base, up)
      cast.near = 0.485
      cast.far = 4
      const hit = cast.intersectObjects(room.children, false).find((o) => o.point.y >= 2.96)
      if (!hit) continue
      count++
      if (hit.distance < shortest) {
        shortest = hit.distance
        place = [base.x, base.y, base.z, hit.point.y]
      }
    }
  }
  console.log('Bridge samples', count, 'minimum vertical clearance', shortest, place)
  if (count < 48 || shortest < 1.144) throw Error('Insufficient clearance for slide')
  for (const tr of world.slides)
    if (!world.space.canStand(tr.exit.x, tr.exit.z, tr.exit.y))
      throw Error('Slide exit no longer accessible')
}

const { places, spots, reels, people, briefs } = data
const cases = places
  .map((p) => ({ ...p, kind: 'place' }))
  .concat(
    spots.map((p) => ({ ...p, kind: 'event' })),
    people.map((p) => ({ ...p, kind: 'actor' })),
    reels.map((p, i) => ({ ...p, name: 'reel ' + i, kind: 'film' })),
    briefs.flatMap((b, k) =>
      b.targets.map((t, i) => ({ ...t.view, name: 'shot ' + k + '-' + i, kind: 'frame' })),
    ),
  )
const coords = (p) => [p.x, p.y || 0, p.z].map((v) => +v.toFixed(3))
const blockers = (p) =>
  S.items
    .filter(
      (o) =>
        !o.onlyCamera &&
        p.y + 0.102 < o.y1 &&
        p.y + 1.8 > o.y0 &&
        p.x > o.x0 - 0.299 &&
        p.x < o.x1 + 0.299 &&
        p.z > o.z0 - 0.299 &&
        p.z < o.z1 + 0.299,
    )
    .map((o) => [o.x0, o.x1, o.y0, o.y1, o.z0, o.z1].map((x) => +x.toFixed(2)))
const fails = []
const start = performance.now()
const fmt = (p) => p.name + ' ' + JSON.stringify(coords(p))
const routes = process.argv.includes('--all') ? places : [places[0]]
for (let target of cases) {
  const y = S.height(target.x, target.z, target.y || 0)
  const p = { ...target, y }
  if (!S.clear(p.x, p.z, p.y, 0.31) || Math.abs(y - (target.y || 0)) > 0.23) {
    fails.push(['placement', fmt(target), y, blockers(p)])
  }
}
for (let src of routes) {
  for (let target of cases) {
    const p = { x: src.x, z: src.z, y: src.y || 0 }
    const points = S.route(p, target)
    if (!points.length && dist(p, target) > 0.15) {
      fails.push(['no path', src.id, fmt(target)])
      continue
    }
    let reason = ''
    walk: for (let k = 0; k < points.length; k++) {
      const t = points[k]
      for (let j = 0; j < 3000; j++) {
        const d = dist(p, t)
        if (d < 0.024) continue walk
        const len = Math.min(0.082, d)
        S.move(p, ((t.x - p.x) * len) / d, ((t.z - p.z) * len) / d)
        if (dist(p, t) > d - 0.0005) {
          reason = ['stuck', src.id, fmt(target), coords(p), coords(t), blockers(p)]
          break walk
        }
      }
    }
    if (reason) fails.push(reason)
    else if (
      dist(p, target) > (target.kind === 'event' ? 0.97 : 0.48) ||
      Math.abs(p.y - (target.y || 0)) > 0.34
    )
      fails.push(['missed', src.id, fmt(target), coords(p)])
  }
}
// Low frame rates can jump over a missing strip of floor at a landing.
// Walk both ways across each join at several frame rates and offsets.
let crossings = 0
for (const [id, r] of S.stairs.entries()) {
  for (const sign of [1, -1])
    for (const offset of [-0.28, 0, 0.28])
      for (const fps of [24, 30, 50, 60, 90, 120, 144])
        for (const speed of [1.32, 2.782, 4.177, 5.434]) {
          const initial = sign > 0 ? -0.135 : r.L + 0.135
          const p = {
            x: r.start.x + r.u * initial + r.v * offset,
            z: r.start.z + r.v * initial - r.u * offset,
            y: sign > 0 ? r.y0 : r.y1,
          }
          p.y = S.height(p.x, p.z, p.y)
          const goal = sign > 0 ? r.L + 0.135 : -0.135
          let done = false
          for (let i = 0; i < fps * 18; i++) {
            const pos = (p.x - r.start.x) * r.u + (p.z - r.start.z) * r.v
            if (sign * (goal - pos) < 1e-6) {
              done = true
              break
            }
            const k = sign * Math.min(Math.abs(goal - pos), world.footing.pace(p, speed) / fps)
            S.move(p, r.u * k, r.v * k)
            const next = (p.x - r.start.x) * r.u + (p.z - r.start.z) * r.v
            if (Math.abs(next - pos) < 1e-7) break
          }
          if (!done || Math.abs(p.y - (sign > 0 ? r.y1 : r.y0)) > 0.012)
            fails.push(['stair', id, sign, fps, speed, offset, coords(p)])
          crossings++
        }
}
console.log('stair and landing traversals', crossings)
const report = {
  crossings,
  ms: Math.round(performance.now() - start),
  boxes: S.items.length,
  slabs: S.slabs.length,
  locations: cases.length,
  routes: cases.length * routes.length,
  fails,
}
console.log(
  'navigation',
  report.routes,
  'traversals',
  report.ms,
  'ms',
  report.boxes,
  'obstacles',
  fails.length,
  'issues',
)
for (const f of fails.slice(0, 38)) console.log(JSON.stringify(f))
await writeFile('qa/visits/paths.json', JSON.stringify(report, null, 2))
for (let side of world.slides) {
  const p = side.exit
  if (!S.clear(p.x, p.z, p.y)) console.log('slide exit', coords(p), blockers(p))
}
for (let person of people.filter((p) => p.path)) {
  for (let i = 0; i < person.path.length; i++) {
    const point = (j) => ({ x: person.path[j][0], z: person.path[j][1], y: person.y || 0 })
    if (!S.line(point(i), point((i + 1) % person.path.length))) console.log('npc path', person.id, i)
  }
}
if (fails.length) process.exitCode = 1
