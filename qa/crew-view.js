import { T } from '../game/kit.js'
import { roles, people } from '../game/data.js'
import { createActor } from '../game/actors.js'
const cv = document.querySelector('canvas')
const renderer = new T.WebGLRenderer({ antialias: true, canvas: cv })
renderer.setSize(cv.width, cv.height, false)
renderer.toneMapping = T.NeutralToneMapping
const camera = new T.PerspectiveCamera(22, cv.width / cv.height, 0.03, 45)
const scene = new T.Scene()
scene.background = new T.Color(0xbcc1c6)
const hemi = new T.HemisphereLight(0xf9faff, 0xffeee1, 1.78)
const key = new T.DirectionalLight(0xffeee1, 2.361)
key.position.set(-3, 5, 4)
const kick = new T.DirectionalLight(0xddeeff, 2.71)
kick.position.set(2, 3, -3)
scene.add(hemi, key, kick)
const floor = new T.Mesh(new T.PlaneGeometry(20, 20), new T.MeshStandardMaterial({ color: 0xb4b9c0 }))
floor.rotation.x = -Math.PI / 2
scene.add(floor)
const list = [...roles, ...people.map((p, i) => ({ ...p, seed: i, f: p.f || false }))]
const actors = {}
function view(ids, type, t = 1.23, angle = 0) {
  for (const a of Object.values(actors)) a.group.visible = false
  const h = type === 'portrait' ? 0.519 : type === 'face' ? 0.349 : type === 'medium' ? 1.05 : 2.07
  let y = type === 'portrait' ? 1.552 : type === 'face' ? 1.62 : type === 'medium' ? 1.38 : 0.93
  for (const [i, k] of ids.entries()) {
    const a = actors[k] ?? (actors[k] = createActor(list[k]))
    if (!a.group.parent) scene.add(a.group)
    a.group.visible = true
    const x = ((i - (ids.length - 1) / 2) * h * camera.aspect) / ids.length
    let dy = h < 1.1 ? 1.62 - a.eyes : 0
    a.group.position.set(x, dy, 0)
    a.group.rotation.y = angle + (type === 'walk' ? 0 : Math.atan2(-x, h * 2.578))
    a.pose(t, t * 5.07, type === 'walk' ? 2.34 : 0, 0, type === 'talk' ? 1 : 0, {
      wave: type === 'wave' ? 1 : 0,
      sit: type === 'sit' ? 1 : 0,
    })
  }
  camera.position.set(0, y, h * 2.569)
  camera.lookAt(0, y, 0)
  renderer.render(scene, camera)
  return [renderer.info.render.calls, renderer.info.render.triangles]
}
window.view = view
window.crew = actors
