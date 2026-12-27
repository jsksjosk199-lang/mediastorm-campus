// Compare the live skinned vertices to the hard top and to the black handle.
import assert from 'node:assert/strict'
import { castSource } from './trace/source.mjs'
const {
  T,
  V,
  FLOOR,
  roles,
  createActor,
  onStool,
  stoolBend,
  stoolX,
  seatTop,
  fullZ,
  slotZ,
  gripZ,
  gripX,
  gripLevel,
  gripHand,
  placePalm,
  pullAt,
  pullLens,
  bodyCut,
} = await castSource('bake/stool-fit')
const mm = (x) => Math.round(x * 10000) / 10
const span = (a) => [mm(Math.min(...a)), mm(Math.max(...a))]
for (const r of roles) {
  const a = createActor(r),
    m = a.mesh,
    p = m.geometry.attributes.position,
    idx = m.geometry.attributes.skinIndex
  const shoe = [],
    cloth = []
  for (let i of new Set(m.geometry.index.array)) {
    const k = m.skeleton.bones[idx.getX(i)].name
    if (k.startsWith('ankle') && p.getY(i) < 0.06) shoe.push(i)
    if ((k.startsWith('hip') || k.startsWith('knee') || k === 'root') && p.getY(i) < 0.997) cloth.push(i)
  }
  const soles = [],
    load = [],
    end = [],
    heel = [],
    test = [],
    step = []
  const vtx = (i) => m.applyBoneTransform(i, V().fromBufferAttribute(p, i)).applyMatrix4(m.matrixWorld)
  assert.ok(shoe.length > 400 && cloth.length > 300)
  for (const up of [false, true]) {
    let prev = null
    const side = up ? -1 : 1
    for (let i = 0; i <= 60; i++) {
      const u = up ? 1 - i / 60 : i / 60
      const pose = stoolBend(u, a.look.tall, up)
      onStool(a, side, pose, 0.5 + u, 0, 0)
      a.group.updateMatrixWorld(true)
      let v = [a.b['ankle-1'], a.b.ankle1].map((x) => x.getWorldPosition(V()))
      if (!prev) prev = v
      heel.push(v[0].distanceTo(prev[0]), v[1].distanceTo(prev[1]))
      let low = 1,
        minZ = 9
      for (let j of shoe) {
        const q = vtx(j)
        low = Math.min(low, q.y - FLOOR)
        minZ = Math.min(minZ, q.z)
      }
      soles.push(low)
      step.push(minZ)
      if (u > 0.31) {
        let gap = 1
        for (let j of cloth) {
          const q = vtx(j)
          if (Math.abs(q.x - stoolX(side)) < 0.227 && Math.abs(q.z - fullZ) < 0.2305)
            gap = Math.min(gap, q.y - FLOOR - seatTop)
        }
        test.push(gap)
        if (u > 0.76) load.push(gap)
        if (u === 1) end.push(gap)
      }
    }
  }
  console.log(
    'role',
    r.style,
    JSON.stringify({
      heel: span(heel),
      sole: span(soles),
      contact: span(load),
      atRest: span(end),
      min: mm(Math.min(...test)),
      footZ: span(step),
    }),
  )
  assert.ok(soleSatisfies(soles) && Math.max(...heel) < 0.0001, 'foot moved during the sit')
  assert.ok(Math.min(...step) > 0.385, 'toes reached the fixed drawer')
  assert.ok(Math.min(...test) > -0.001, 'cloth through stool')
  assert.ok(load.length && Math.max(...load) < 0.003 && end.every((v) => v < 0.002), 'float above stool')
  a.dispose()
}
function soleSatisfies(values) {
  return values.length === 122 && values.every((v) => Math.abs(v - 0.012) < 0.0002)
}

const viewports = [320 / 768, 9 / 16, 4 / 5, 1, 1.6, 16 / 9, 844 / 390, 21 / 9, 32 / 9]
const clips = viewports.map((a) => new T.PerspectiveCamera(40, a, 0.012, 50))
for (let side of [-1, 1]) {
  const hand = gripHand(undefined, -side),
    m = hand.mesh,
    p = m.geometry.attributes.position,
    idx = m.geometry.attributes.skinIndex
  let wall = [],
    bar = [],
    stems = [],
    top = [],
    pinch = [[], []]
  const distBox = (x, y, z, dx, dy, dz) => Math.max(Math.abs(x) - dx, Math.abs(y) - dy, Math.abs(z) - dz)
  const seam = Array.from({ length: p.count }, (_, i) => i).filter((i) => p.getY(i) > 0.416)
  assert.ok(seam.length >= 12)
  let minExtent = Infinity
  for (let i = 0; i / 60 < bodyCut; i++) {
    const s = i / 60
    const state = pullAt(s)
    placePalm(hand, side, state)
    hand.mount.updateMatrixWorld(true)
    for (const camera of clips) {
      const [x, y, z, tx, ty, tz, fov] = pullLens(s, camera.aspect)
      camera.fov = fov
      camera.position.set(stoolX(side) + side * x, FLOOR + y, state.z + z)
      camera.lookAt(stoolX(side) + side * tx, FLOOR + ty, state.z + tz)
      camera.updateMatrixWorld(true)
      camera.updateProjectionMatrix()
      for (const j of seam) {
        const q = m
          .applyBoneTransform(j, V().fromBufferAttribute(p, j))
          .applyMatrix4(m.matrixWorld)
          .project(camera)
        if (q.z < -1 || q.z > 1) continue
        minExtent = Math.min(minExtent, Math.max(Math.abs(q.x), Math.abs(q.y)))
      }
      const pin = V(stoolX(side) + side * gripX, FLOOR + gripLevel, state.z + gripZ).project(camera)
      assert.ok(pin.z <= 1 && Math.abs(pin.x) < 0.82 && Math.abs(pin.y) < 0.82)
    }
    let depth = 10,
      stem = 10,
      rail = 10,
      cap = 10,
      mark = [10, 10]
    for (let j = 0; j < p.count; j++) {
      const q = m.applyBoneTransform(j, V().fromBufferAttribute(p, j)).applyMatrix4(m.matrixWorld)
      const x = (q.x - stoolX(side)) * side,
        y = q.y - FLOOR,
        z = q.z - state.z
      const name = m.skeleton.bones[idx.getX(j)].name
      const d = distBox(x, y - gripLevel, z - gripZ, 0.082, 0.01024 / 2, 0.007)
      depth = Math.min(depth, distBox(x, y - 0.258, z - 0.209, 0.1945, 0.158, 0.0095))
      cap = Math.min(cap, distBox(x, y - 0.431, z, 0.227, 0.014, 0.23))
      rail = Math.min(rail, d)
      stem = Math.min(stem, distBox(Math.abs(x) - 0.078, y - gripLevel, z - 0.239, 0.004, 0.005, 0.0225))
      if (name.includes('_0_')) mark[0] = Math.min(mark[0], d)
      if (name.includes('_1_')) mark[1] = Math.min(mark[1], d)
    }
    wall.push(depth)
    bar.push(rail)
    stems.push(stem)
    top.push(cap)
    if (state.grip === 1) for (let i = 0; i < 2; i++) pinch[i].push(mark[i])
  }
  console.log(
    'pull',
    side,
    JSON.stringify({
      wall: span(wall),
      bar: span(bar),
      stem: span(stems),
      top: span(top),
      grip: pinch.map(span),
    }),
  )
  console.log('Arm end, normalized device coordinates', minExtent)
  assert.ok(minExtent > 1.045, 'join visible in the frame')
  assert.ok(Math.min(...wall, ...stems, ...top) > 0)
  assert.ok(Math.min(...bar) > -0.00025)
  assert.ok(pinch.every((rows) => rows.length > 40 && rows.every((d) => Math.abs(d) < 0.0001)))
  hand.release()
}
