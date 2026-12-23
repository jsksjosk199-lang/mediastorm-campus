import { T, V, dist } from './kit.js'

// The near mesh is shared with portraits and cut scenes. The coarse index
// stream collapses sub-pixel details without replacing the animated skin.
const indexCache = new WeakMap()
function distantIndex(geo) {
  const key = geo.index
  if (indexCache.has(key)) return indexCache.get(key)
  const p = geo.getAttribute('position').array,
    b = geo.getAttribute('skinIndex').array
  const cells = new Map(),
    loc = new Uint32Array(p.length / 3),
    indices = key.array
  for (let i = 0; i < loc.length; i++) {
    const v = i * 3
    const code =
      Math.round(p[v] * 61) +
      Math.round(p[v + 1] * 61) * 193 +
      Math.round(p[v + 2] * 61) * 37121 +
      b[4 * i] * 7573319
    let n = cells.get(code)
    if (n === undefined) {
      cells.set(code, i)
      n = i
    }
    loc[i] = n
  }
  const next = new indices.constructor(indices.length)
  let end = 0
  for (let i = 0; i < indices.length; i += 3) {
    const x = loc[indices[i]],
      y = loc[indices[i + 1]],
      z = loc[indices[i + 2]]
    if (x === y || y === z || z === x) continue
    next[end++] = x
    next[end++] = y
    next[end++] = z
  }
  const reduced = new T.BufferAttribute(next.slice(0, end), 1)
  indexCache.set(key, reduced)
  return reduced
}
function simplify(m, far) {
  const lod = m.userData
  if (!lod.hi) lod.hi = m.geometry
  if (!far) {
    m.geometry = lod.hi
    return
  }
  if (!lod.lo) {
    const low = new T.BufferGeometry()
    for (const [k, v] of Object.entries(lod.hi.attributes)) low.setAttribute(k, v)
    low.setIndex(distantIndex(lod.hi))
    lod.lo = low
  }
  m.geometry = lod.lo
}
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
  const view = g.camera
  const farther = 1.0 / view.projectionMatrix.elements[5]
  const screenHeight = g.el.height || 720
  for (const person of people) {
    const { group } = person.actor
    const model = group.children[0]
    const d = dist(eye, person)
    const active = g.mode === 'meeting' || person.id === g.chatId || g.buddy === person
    if (!group.visible) continue
    if (!active && d > 7.854 && !visibleTo(g, person, eye)) {
      group.visible = false
      continue
    }
    if (!model?.isSkinnedMesh) continue
    const pixelWidth = (2 * d * farther) / screenHeight
    const far = pixelWidth > (model.geometry === model.userData.lo ? 0.0178 : 0.0197)
    simplify(model, !active && d > 7.99 && far && g.quality !== 2)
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
