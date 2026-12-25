// Test the actual outlines at every lens, including the moment that
// the arms sweep the widest arc. A head-centre test misses elbows.
import assert from 'node:assert/strict'
import { castSource } from './trace/source.mjs'
const {
  T,
  V,
  FLOOR,
  createActor,
  roles,
  actors,
  stretchPose,
  beatAt,
  bar,
  delay,
  stowKit,
  gymKit,
  marks,
  soles,
  shots,
  gymFrame,
} = await castSource('bake/stretch-frame')
const crew = [...roles, ...['li', 'yan', 'lin'].map((name) => actors.find((a) => a.id === name))]
const aspects = [9 / 21, 390 / 844, 3 / 4, 1, 4 / 3, 16 / 9, 21 / 9]
const lenses = shots.flatMap((name, shot) =>
  aspects.map((aspect) => ({
    shot,
    aspect,
    pv: new T.Matrix4(),
    high: -10,
    right: -10,
    left: -10,
    low: -10,
    at: {},
  })),
)
const cam = new T.PerspectiveCamera(60, 1, 0.032, 450)
function compose(f, up) {
  const v = gymFrame(f.shot, f.aspect, up)
  cam.fov = v.fov
  cam.aspect = f.aspect
  cam.updateProjectionMatrix()
  cam.position.set(v.x, v.y, v.z)
  cam.rotation.set(-v.pitch, v.yaw, 0, 'YXZ')
  cam.updateMatrixWorld()
  f.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
}
const pos = V(),
  v = V()
let samples = 0
for (const [id, desc] of crew.entries()) {
  const actor = createActor(desc)
  const { group, mesh: m } = actor
  const slot = [0, 2, 3][id - roles.length] ?? 1
  stowKit(actor, true)
  const restore = gymKit(actor, slot)
  const mark = marks[slot]
  group.position.set(mark.x, FLOOR + soles, mark.z)
  group.rotation.y = -Math.PI / 2
  const active = lenses.filter(({ shot }) => (shot !== 1 || slot < 2) && (shot !== 3 || slot >= 2))
  const g = m.geometry,
    { position } = g.attributes
  const vertices = new Set(g.index.array.subarray(g.drawRange.start, g.drawRange.start + g.drawRange.count))
  for (const side of [0, 1, 2]) {
    for (const u of side === 2
      ? [
          0.221, 0.484, 0.657, 0.806, 0.927, 1.078, 1.173, 1.295, 1.393, 1.529, 1.658, 1.713, 1.89, 2.32,
          2.77, 3.165, 3.286, 3.435, 3.525, 3.6, 3.7, 3.816, 4.002,
        ]
      : [0.1, 0.51, 0.65, 0.765, 0.88, 1.094, 1.328, 1.51, 2.66, 3.012]) {
      const t = bar * side + u
      const realTime = t - delay[slot]
      for (const f of active) compose(f, beatAt(realTime).up)
      stretchPose(actor, 14.7 + realTime, beatAt(t))
      group.updateMatrixWorld(true)
      for (const k of vertices) {
        m.applyBoneTransform(k, pos.fromBufferAttribute(position, k)).applyMatrix4(m.matrixWorld)
        for (const f of active) {
          v.copy(pos).applyMatrix4(f.pv)
          if (v.x > f.right) {
            f.right = v.x
            f.at.right = [id, t, k]
          }
          if (-v.x > f.left) {
            f.left = -v.x
            f.at.left = [id, t, k]
          }
          if (v.y > f.high) {
            f.high = v.y
            f.at.high = [id, t, k]
          }
          if (-v.y > f.low) {
            f.low = -v.y
            f.at.low = [id, t, k]
          }
        }
      }
      samples += active.length
    }
  }
  restore()
  actor.dispose()
}
const fmt = (n) => Number(n.toFixed(3))
for (const [shot, label] of shots.entries()) {
  const views = lenses.filter((f) => f.shot === shot)
  const result = ['left', 'right', 'high', 'low'].map((k) => {
    const f = views.reduce((a, b) => (a[k] > b[k] ? a : b))
    return k + ' ' + fmt(f[k]) + ' ' + fmt(f.aspect) + ' ' + f.at[k].slice(0, 2).map(fmt).join('/')
  })
  console.log(label, result.join(' | '))
  if (process.env.VERBOSE)
    console.log(views.map((o) => [o.aspect, o.left, o.right, o.high, o.low].map(fmt).join(',')).join(' '))
}
console.log('Tests', samples)
for (const f of lenses) {
  const limits = [f.left, f.right, f.high]
  if (f.shot === 0 || f.shot === 4) limits.push(f.low)
  assert(Math.max(...limits) < 0.989, shots[f.shot] + ' ' + f.aspect + ' ' + limits.map(fmt).join(','))
}
