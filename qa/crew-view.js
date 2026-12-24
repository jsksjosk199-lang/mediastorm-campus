import { detailLevels, setCrewTier } from '../game/detail-level.js'
import { setPortraitDetail } from '../game/portrait-light.js'
import { setComplexion, prepareSkin } from '../game/surface.js'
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
function view(ids, type, t = 1.23, angle = 0, detail = 1, pigment = 1, blink = -1, level = 0) {
  setCrewTier(level)
  setComplexion(pigment)
  setPortraitDetail(detail)
  for (const a of Object.values(actors)) a.group.visible = false
  const held = type === 'gear'
  const h =
    type === 'eyes'
      ? 0.124
      : type === 'lips'
        ? 0.164
        : held
          ? 0.556
          : type === 'portrait'
            ? 0.519
            : type === 'face'
              ? 0.349
              : type === 'medium'
                ? 1.05
                : 2.07
  let y =
    type === 'eyes'
      ? 1.626
      : type === 'lips'
        ? 1.54
        : held
          ? 1.109
          : type === 'portrait'
            ? 1.552
            : type === 'face'
              ? 1.62
              : type === 'medium'
                ? 1.38
                : 0.93
  for (const [i, k] of ids.entries()) {
    const a = actors[k] ?? (actors[k] = createActor(list[k]))
    if (!a.group.parent) {
      detailLevels(a)
      scene.add(a.group)
    }
    a.group.visible = true
    const x = ((i - (ids.length - 1) / 2) * h * camera.aspect) / ids.length
    let dy = held ? 1.11 * (1 - a.look.tall) : h < 1.1 ? 1.62 - a.eyes : 0
    a.group.position.set(x, dy, 0)
    a.group.rotation.y = angle + (type === 'walk' ? 0 : Math.atan2(-x, h * 2.578))
    a.pose(
      t,
      t * 5.07,
      type === 'walk' ? 2.34 : 0,
      0,
      type === 'talk' || (blink < -1 && blink > -6) ? 1 : 0,
      {
        cue:
          blink === -2
            ? { open: 1, wide: 0.3, round: 0.18 }
            : blink === -3
              ? { open: 0.38, round: 0.98 }
              : blink === -4
                ? { open: 0, press: 1 }
                : blink === -5
                  ? { open: 0.404, wide: 0.955 }
                  : undefined,
        portrait: blink === -9 ? { yaw: 0.02, tilt: 0 } : null,
        wave: type === 'wave' ? 1 : 0,
        sit: type === 'sit' ? 1 : 0,
      },
    )
    if (blink >= 0) {
      a.b.lid.position.y = 0.056 - 0.0124 * blink
      a.b.lid.position.z = 0.092 + 0.0024 * blink
      a.b.squint.position.y = 0.055 + 0.0016 * blink
    }
  }
  camera.position.set(0, y, h * 2.569)
  camera.lookAt(0, y, 0)
  renderer.render(scene, camera)
  return [renderer.info.render.calls, renderer.info.render.triangles]
}
window.view = async (...args) => {
  await prepareSkin()
  return view(...args)
}
window.crew = actors
