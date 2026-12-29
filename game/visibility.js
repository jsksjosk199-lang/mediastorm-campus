import { T, V, dist } from './kit.js'

// Only visibility and reflection membership are decided here. Each
// character already owns a shared near/middle/far index buffer, and can
// appear at different scales in the viewfinder and the water in one frame.
const v = V()
function visibleTo(g, person, eye) {
  const { x, y, z } = person,
    S = g.space
  const free = (x, y, z) => S.trace(eye, v.set(x, y, z), true, 0.012, -1, true) > 0.989
  if (free(x, y + person.actor.eyes, z) || free(x, y + 0.669, z)) return true
  const a = Math.atan2(x - eye.x, z - eye.z),
    dx = Math.cos(a) * 0.31,
    dz = Math.sin(a) * 0.31
  return free(x + dx, y + 1.219, z - dz) || free(x - dx, y + 1.219, z + dz)
}
export function castVisibility(g) {
  const people = [...g.staff, ...g.population.seated]
  const updates = []
  const eye = g.camera.position
  for (const person of people) {
    const { group } = person.actor
    const model = group.children[0]
    const d = dist(eye, person)
    // Guest positions differ from their normal free-roam route during a screening.
    const house = g.unit?.house
    const active =
      g.mode === 'meeting' ||
      g.mode === 'council' ||
      (g.focus?.stroke && person.id === 'gao') ||
      g.stretch?.members.includes(person) ||
      g.stretch?.guests.includes(person) ||
      g.stroll?.guest === person ||
      g.breakShot?.players.includes(person) ||
      g.tableMatch?.guest === person ||
      person.id === g.chatId ||
      g.buddy === person ||
      (house?.active && house.actors.includes(person))
    if (!group.visible) continue
    if (!active && d > 7.854 && !visibleTo(g, person, eye)) {
      group.visible = false
      continue
    }
    if (!model?.isSkinnedMesh) continue
    if (Math.abs(person.x) > 8.9 || person.z > 20.7 || person.z < -27) updates.push(group)
  }
  g.world.reflectCast = updates
}

// Reuse a reflection only with a stationary camera. Surface ripples and the
// reflection projection in motion continue to run every frame.
export function pondSync(g, first) {
  const W = g.world
  if (!W.pond.visible) {
    W.reflectOff = false
    g.mirrorPose = null
    return
  }
  const c = g.camera,
    eye = c.position,
    q = c.quaternion
  const previous = g.mirrorPose
  const age = g.t - (g.lastMirror ?? -5)
  const changed =
    !previous ||
    previous.p.distanceToSquared(eye) > 0.000002 ||
    1 - Math.abs(previous.q.dot(q)) > 0.00000005 ||
    Math.abs(previous.f - c.fov) > 0.001 ||
    previous.day !== g.state.day
  W.reflectOff = !!previous && !first && age < (g.quality === 0 ? 0.065 : !changed ? 0.089 : 0)
  if (!W.reflectOff) {
    const pose = previous || { p: V(), q: new T.Quaternion() }
    pose.p.copy(eye)
    pose.q.copy(q)
    pose.f = c.fov
    pose.day = g.state.day
    g.mirrorPose = pose
    g.lastMirror = g.t
  }
}
