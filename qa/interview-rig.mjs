// The two original characters act out a location test, offline, in a separate renderer.
// This file is an input to qa/pack-interview.mjs only. It does not alter any saved user state.
import { V, T, Batch } from '../game/kit.js'
import { lapHands } from '../game/hands.js'
import { plantSoles } from '../game/seating.js'
import { setCrewTier, stowKit } from '../game/detail-level.js'
import { seatPath } from '../game/upholstery.js'
import { cafeSeat } from '../game/interior.js'

const degree = Math.PI / 180
const locations = {
  sofa: [-1, 1].map((s) => ({ ...seatPath(1.282 * s, 0.368), floor: -0.379, h: 0.494 })),
  bar: [-1, 1].map((s) => ({ x: -18.594 + s * 0.895, z: 36.61, yaw: -s * 0.67, floor: -0.39, h: 0.467 })),
}
const seats = (g) => {
  const m = new Batch(g.scene, '3号楼 · 访谈试摆')
  for (const [i, p] of locations.bar.entries()) {
    m.at(0, p.floor, 0, 0, () => cafeSeat(m, p.x, p.z, p.yaw, 0xad8452, i ? 0xb6a793 : 0x967248))
  }
  return m.finish()
}
const expect = (x, what) => {
  if (!x) throw Error(what)
}
const pose = (p, o, i, phase, tilt, chat) => {
  const actor = o.actor
  const { b, look, group } = actor
  const side = i ? -1 : 1
  const turn = 0.127 * side
  const scale = look.tall
  group.visible = true
  group.position.set(p.x, p.floor, p.z)
  group.rotation.set(0, p.yaw, 0)
  stowKit(actor, true)
  actor.pose(phase, 0, 0, 0, chat * 0.33, { handsFree: true })
  b.root.position.set(0, (p.h + 0.085) / scale, -0.013)
  b.root.rotation.set(0.01, 0, 0)
  b.spine.rotation.set(i ? 0.109 : 0.042, turn * (i ? 1.07 : 0.82), (i ? 0.021 : 0.013) * side)
  b.head.rotation.set(i ? -0.157 : -0.154, tilt * side, (i ? 0.091 : 0.033) * side)
  b.smile.position.y = i ? -0.006 : -0.0067
  plantSoles(b, scale, 0, actor.feet)
  lapHands(b, look, i ? 2 : 1, phase, chat, 0)
  actor.shadow.position.y = 0.018
  group.updateMatrixWorld(true)
  actor.mesh.skeleton?.update()
  const at = (a, x = 0, y = 0, z = 0) => a.localToWorld(V(x, y, z))
  const eye = at(b.head, 0, 0.056, 0.101)
  const sheet = {
    id: o.id,
    origin: group.position.toArray(),
    shoulders: b.spine.getWorldPosition(V()).toArray(),
    root: b.root.getWorldPosition(V()).toArray(),
    head: b.head.getWorldPosition(V()).toArray(),
    eye: eye.toArray(),
    face: at(b.head, 0, 0.056, 0.201).sub(eye).normalize().toArray(),
    ankles: [-1, 1].map((k) => at(b['ankle' + k]).toArray()),
    knees: [-1, 1].map((k) => at(b['knee' + k]).toArray()),
    floor: p.floor,
    seat: p.floor + p.h,
  }
  return sheet
}
window.createShotTest = async () => {
  const g = window.game
  if (g.sound.ready) await g.sound.ready
  expect(g.wander?.exact && !g.wander.cast && g.state.day === 0, 'wrong base')
  g.resolution = 1
  g.setQuality(2)
  g.resize()
  g.cameraPose(0, true)
  g.draw(0, true)
  g.draw(0)
  const actors = ['he', 'lin'].map((id) => g.staff.find((o) => o.id === id))
  expect(
    actors.every((o) => o?.actor?.group),
    'unknown actor',
  )
  const chairs = seats(g)
  const participant = actors.map((o) => o.actor.group)
  for (const obj of g.population.root.children) obj.visible = false
  g.disablePrune = true
  g.wander.cast = true
  g.population.display = () => {
    for (const obj of g.population.root.children) obj.visible = participant.includes(obj)
  }
  setCrewTier(0)
  const fixed = g.t
  const draw = ({
    room,
    index,
    aspect = 'wide',
    lens,
    dist,
    swing,
    height,
    yshift,
    aze = 0,
    look = 0.27,
    at = 2.925,
    ise = 0,
    shift = 0,
    talk = 0.92,
  }) => {
    expect(room in locations && [0, 1, 2, 3].includes(index), 'unknown arrangement')
    const bar = room === 'bar'
    chairs.visible = bar
    const data = actors.map((o, i) =>
      pose(locations[room][i], o, i, at + i * 0.243, look + (bar ? 0.06 : 0), i ? 0 : talk),
    )
    const [a, b] = data.map((o) => V(...o.eye))
    const lateral = V(b.x - a.x, 0, b.z - a.z).normalize()
    // All three camera positions stay on one side of the subjects' eye line.
    const normal = V(-lateral.z, 0, lateral.x)
    const center = a.clone().add(b).multiplyScalar(0.5)
    const sign = index === 1 ? 1 : index === 2 ? -1 : 0
    const yaw = aze * degree
    const off = sign * (swing ?? 1.26) + shift
    const place = center
      .clone()
      .addScaledVector(normal, dist ?? (sign ? 2.46 : 3.41))
      .addScaledVector(lateral, off)
    place.y = center.y + (height ?? (sign ? 0.044 : 0.07))
    const aim = (index === 1 ? a : index === 2 ? b : center).clone()
    const delta = V().subVectors(place, aim)
    const right = V(delta.z, 0, -delta.x).normalize()
    const range = place.distanceTo(aim)
    const mm = lens ?? (sign ? 72 : 35)
    const sensor = aspect === 'vertical' ? 20.25 : 36
    const lookSpace = (sign * (ise || (aspect === 'vertical' ? 0.073 : 0.126)) * range * sensor) / mm
    aim.addScaledVector(right, lookSpace)
    aim.y -= ((yshift ?? (sign ? 0.151 : 0.188)) * range * sensor) / mm / g.camera.aspect
    const camera = g.camera
    camera.clearViewOffset()
    camera.position.copy(place)
    camera.lookAt(aim)
    if (yaw) camera.rotateY(yaw)
    camera.fov = (2 * Math.atan(sensor / (2 * mm * camera.aspect))) / degree
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    g.draw(0, true)
    g.draw(0)
    g.draw(0)
    expect(g.t === fixed, 'time changed')
    expect(g.population.root.visible === true && participant.every((z) => z.visible), 'cast was culled')
    const subjects = g.population.root.children.filter((z) => z.visible)
    const check = data.map((role, j) => {
      const forward = j ? [1, 0, 0] : [0, 0, -1]
      const plane = j ? -23.78 : -41.186
      const depths = role.ankles
        .concat(role.knees)
        .map((t) => t[0] * forward[0] + t[2] * forward[2] - plane)
      return { depths, rise: role.root[1] - role.seat }
    })
    expect(subjects.length === 2, 'wrong cast ' + subjects.length)
    const proj = (pt) => {
      const p = pt.clone().project(camera)
      return [(1 + p.x) * 0.5, (1 - p.y) * 0.5, p.z]
    }
    const marks = data.map((o) => {
      const p = V(...o.eye)
      const start = V(...o.head)
      return {
        id: o.id,
        eye: proj(p),
        chin: proj(p.clone().add(V(0, -0.117, 0))),
        top: proj(start.clone().add(V(0, 0.222, 0))),
        nose: proj(p.clone().addScaledVector(V(...o.face), 0.14)),
        side: place.clone().sub(p).dot(normal),
        angle: V(...o.face).angleTo(place.clone().sub(p)) / degree,
      }
    })
    return {
      room,
      aspect,
      index,
      mm,
      fov: camera.fov,
      place: place.toArray(),
      normal: normal.toArray(),
      distance: place.clone().sub(center).dot(normal),
      aim: aim.toArray(),
      check,
      cast: data,
      marks,
      frame: [g.el.width, g.el.height],
      t: g.t,
      img: g.el.toDataURL('image/webp', 0.919),
    }
  }
  window.takeInterviewFrame = draw
  return {
    names: actors.map((o) => [o.id, o.name]),
    eye: g.camera.position.toArray(),
    size: [g.el.width, g.el.height],
  }
}
