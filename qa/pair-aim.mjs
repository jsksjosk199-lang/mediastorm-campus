// Check the actual animated bones, including the second solve performed
// by the gallery. The iris texture is a translation, so this gaze direction
// is an explicit 12 mm proxy rather than a pixel measurement.
import { castSource } from './trace/source.mjs'
import { PortraitMotion } from '../game/portrait-motion.js'
import { meetEyes } from '../game/sight-line.js'
import { Vector3 } from 'three'
import assert from 'node:assert/strict'
const { actors, createActor, roles } = await castSource('bake/paired-gesture')
const cast = actors.slice(0, roles.length).map(createActor)
const radians = Math.PI
const before = [],
  after = []
let minWrist = Infinity,
  maxMotion = 0,
  slip = 0
const point = (o) => o.b.iris.getWorldPosition(new Vector3())
function look(o) {
  const { head, iris } = o.b
  head.updateWorldMatrix(true, false)
  return new Vector3(iris.position.x, iris.position.y - 0.057, 0.012).transformDirection(head.matrixWorld)
}
function score(p, q, out) {
  const line = point(q).sub(point(p)).normalize()
  out.push((look(p).angleTo(line) * 180) / radians, (look(q).angleTo(line.negate()) * 180) / radians)
}

function place(o, sign, base, guest) {
  o.group.position.set(-0.3715 * sign, guest ? 0.016 : 0.012, 0)
  o.group.rotation.set(0, sign * base * 0.32, 0, 'YXZ')
}

function pose(o, m, t, direction, base, pitch, guest) {
  const portrait = m.resolve(t, guest, direction, base, pitch)
  o.pose(t, 0, 0, 0, 0, { portrait, wave: portrait.wave })
}

function wave(a, guest, direction, m, base) {
  const hand = new Vector3(),
    prev = new Vector3()
  for (let n = 0; n < 60; n++) {
    pose(a, m, n / 60, direction, base, 0, guest)
    const side = a.look.style === 2 || a.look.style === 4 ? -1 : guest ? direction : -direction
    a.b['hand' + side].getWorldPosition(hand)
    minWrist = Math.min(minWrist, hand.distanceTo(point(a)))
    if (n) maxMotion = Math.max(maxMotion, prev.distanceTo(hand))
    prev.copy(hand)
  }
}

// An open question uses the inner hand. Check its palm in world space
// using both metacarpal bases and the wrist; gripping actors keep their kit.
let palmUp = Infinity,
  gestures = 0,
  handGap = Infinity
function checkPalm(p, q, direction) {
  if (q.look.style === 2 || q.look.style === 4) return
  const side = -direction
  const base = pointOf(q.b['hand' + side])
  const index = pointOf(q.b['digit' + side + '_1_0']).sub(base)
  const little = pointOf(q.b['digit' + side + '_4_0']).sub(base)
  const normal = index.cross(little).normalize().multiplyScalar(-side)
  const otherHand = pointOf(p.b['hand' + direction])
  const tip = pointOf(q.b['digit' + side + '_2_2'])
  palmUp = Math.min(palmUp, normal.y)
  handGap = Math.min(handGap, otherHand.distanceTo(base), otherHand.distanceTo(tip))
  gestures++
}
const pointOf = (joint) => joint.getWorldPosition(new Vector3())
for (const desc of actors.slice(roles.length)) {
  const q = createActor(desc)
  for (const p of cast)
    for (const direction of [1, -1])
      for (const focal of [14, 18, 24, 28, 35]) {
        const base = Math.atan2(0.3715, focal * 0.0691)
        const pitch = Math.max(-0.236, Math.min(0.236, Math.atan2(p.eyes - q.eyes, 0.743)))
        const m = new PortraitMotion()
        place(p, direction, base, false)
        place(q, -direction, base, true)
        m.choose(1, 0)
        if (focal === 28) {
          if (desc === actors[roles.length]) wave(p, false, direction, m, base)
          if (p === cast[0]) wave(q, true, direction, m, base)
        }
        m.choose(2, 1)
        for (const t of [2.1, 3.59, 5.7]) {
          pose(p, m, t, direction, base, pitch, false)
          pose(q, m, t, direction, base, -pitch, true)
          score(p, q, before)
          meetEyes(p, q)
          score(p, q, after)
          checkPalm(p, q, direction)
          const ep = point(p),
            eq = point(q)
          meetEyes(p, q)
          slip = Math.max(slip, ep.distanceTo(point(p)), eq.distanceTo(point(q)))
        }
      }
  q.dispose()
}
cast.forEach((p) => p.dispose())
function summary(a) {
  a.sort((x, y) => x - y)
  return { median: a[Math.floor(a.length / 2)], p95: a[Math.floor(a.length * 0.95)], worst: a.at(-1) }
}
const result = {
  n: after.length,
  before: summary(before),
  after: summary(after),
  minWrist,
  maxMotion,
  slip,
  palmUp,
  gestures,
  handGap,
}
console.log('Paired portrait audit', JSON.stringify(result))
assert.equal(result.n, 4320)
assert.ok(gestures >= 1200 && palmUp > 0.7 && handGap > 0.14)
assert.ok(result.after.p95 < 1.5 && result.after.worst < 3.5)
assert.ok(minWrist > 0.18 && maxMotion < 0.12 && slip < 1e-8)
