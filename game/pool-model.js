import { T, V, Batch, PI, TAU, clamp, random, texture, canvas, txt, en, blob } from './kit.js'
import { trickSurface } from './trick-ball.js'
import { cloth, holes, guide, rack } from './billiards.js'
import { FLOOR } from './data.js'
import { porcelain, steel } from './materials.js'
const { r: R } = cloth
const deck = 0.817
export const poolSpot = { x: -16.211, z: 40.179, y: FLOOR + deck, yaw: PI / 2 + 0.149 }
function worsted(parent) {
  const rand = random(487529)
  const map = texture(
    canvas(1024, 512, (g, w, h) => {
      const pixels = g.createImageData(w, h)
      for (let z = 0; z < h; z++)
        for (let x = 0; x < w; x++) {
          const edge = Math.min(x, z, w - x, h - z)
          const edgeShadow = 1 - 0.363 * Math.exp(-edge / 17)
          const light = 1.045 - 0.063 * ((z / h - 0.56) ** 2 + (x / w - 0.38) ** 2)
          const fiber = (rand() + rand() - 1) * 20 + Math.sin((x + z) * 2.963) * 3.318
          const k = (x + z * w) * 4
          const v = 117 * edgeShadow * light + fiber
          pixels.data[k] = v - 2
          pixels.data[k + 1] = v + 5
          pixels.data[k + 2] = v + 6
          pixels.data[k + 3] = 255
        }
      g.putImageData(pixels, 0, 0)
      g.fillStyle = '#d3d3cb58'
      for (const x of [261, 768]) {
        g.beginPath()
        g.arc(x, 256, 3.2, 0, TAU)
        g.fill()
      }
      g.fillStyle = '#cfd1c330'
      g.fillRect(767, 0, 1, 512)
    }),
  )
  const skin = new T.Mesh(
    new T.PlaneGeometry(cloth.x * 2, cloth.z * 2),
    new T.MeshStandardMaterial({ map, roughness: 0.985, metalness: 0 }),
  )
  skin.rotation.x = -PI / 2
  skin.position.y = 0.0008
  skin.receiveShadow = true
  parent.add(skin)
  const shade = texture(
    canvas(512, 32, (g, w, h) => {
      const shine = g.createLinearGradient(0, 0, 0, h)
      for (let [n, a] of [
        [0, 0],
        [0.27, 0.105],
        [0.49, 0.367],
        [0.547, 0.36],
        [0.771, 0.084],
        [1, 0],
      ])
        shine.addColorStop(n, 'rgba(24,17,15,' + a + ')')
      g.fillStyle = shine
      g.fillRect(0, 0, w, h)
      g.globalCompositeOperation = 'destination-in'
      const span = g.createLinearGradient(0, 0, w, 0)
      span.addColorStop(0, '#0000')
      span.addColorStop(0.08, '#0007')
      span.addColorStop(0.98, '#000')
      span.addColorStop(1, '#0000')
      g.fillStyle = span
      g.fillRect(0, 0, w, h)
    }),
  )
  const cast = new T.Mesh(
    new T.PlaneGeometry(1, 0.126),
    new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }),
  )
  cast.rotation.order = 'YXZ'
  cast.rotation.x = -PI / 2
  parent.add(cast)
  return cast
}
function enamel() {
  const colors = [
    '#fcf7e6',
    '#ffc02e',
    '#215cc6',
    '#c63734',
    '#80419a',
    '#e9751f',
    '#166444',
    '#933531',
    '#171818',
  ]
  const map = texture(
    canvas(1024, 512, (g, w, h) => {
      g.fillStyle = colors[0]
      g.fillRect(0, 0, w, h)
      for (let i = 1; i < 16; i++) {
        const x = (i % 4) * 256,
          y = (i >> 2) * 128,
          k = ((i - 1) % 8) + 1
        g.fillStyle = colors[k]
        g.fillRect(x, y + (i > 8 ? 38 : 0), 256, i > 8 ? 52 : 128)
        for (let m of [64, 192]) {
          g.beginPath()
          g.arc(x + m, y + 64, 23, 0, TAU)
          g.fillStyle = '#fff6e0'
          g.fill()
          txt(g, String(i), x + m, y + 66, 30, '#181913', 'center', en, 800, 35)
        }
      }
    }),
  )
  map.anisotropy = 2
  const mat = new T.MeshStandardMaterial({ map, roughness: 0.193, metalness: 0.059, envMapIntensity: 0.68 })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 billiardTile;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\n vMapUv = billiardTile + (.02 + vMapUv * .96) * .25;',
      )
  }
  return mat
}
function cueModel(parent) {
  const p = new Batch(parent, '台球杆', true)
  p.rod(-1.491, 0, 0, -1.043, 0, 0, 0.017, 0x382c23)
  p.rod(-1.052, 0, 0, -0.741, 0, 0, 0.014, 0xaf7143)
  p.rod(-0.749, 0, 0, -0.33, 0, 0, 0.011, 0xdbac6e)
  p.rod(-0.821, 0, 0, -0.679, 0, 0, 0.0166, 0x4c392d)
  p.rod(-0.335, 0, 0, -0.021, 0, 0, 0.008, 0xf7d69c)
  p.rod(-0.027, 0, 0, -0.004, 0, 0, 0.008, porcelain)
  p.rod(-0.006, 0, 0, 0, 0, 0, 0.0087, 0x366d83)
  for (let u of [1.478, 1.468, 1.111, 1.083, 0.812]) p.rod(-u, 0, 0, -u - 0.006, 0, 0, 0.0177, steel)
  return p.finish()
}
function trickProps(parent) {
  const ping = new T.Mesh(
    new T.SphereGeometry(0.02, 24, 16),
    new T.MeshStandardMaterial({ color: 0xffba30, roughness: 0.424 }),
  )
  const shadow = blob(0.11, 0.093)
  shadow.rotation.x = -PI / 2
  const cradle = new Batch(parent, '桌球 · 收球框', true)
  // Park the spare balls between the bridge hand and the near pocket.
  cradle.box(0.997, 0.028, -0.306, 0.016, 0.053, 0.341, 0x1f292b)
  for (const s of [-1, 1]) {
    cradle.rod(0.997, 0.012, -0.306 + 0.173 * s, 1.314, 0.012, -0.306, 0.008, 0x1f292b)
    cradle.rod(0.997, 0.043, -0.306 + 0.173 * s, 1.314, 0.043, -0.306, 0.008, 0x1f292b)
  }
  const frame = cradle.finish()
  const extras = rack(true).slice(1)
  for (const b of extras) {
    b.x += 1.75
    b.z -= 0.306
  }
  parent.add(ping, shadow)
  function show(yellow) {
    ping.visible = shadow.visible = frame.visible = !!yellow
    if (yellow) {
      const { x, z, h } = yellow
      ping.position.set(x, h, z)
      const height = trickSurface(x, z)
      // Keep the dark patch on the actual support. In particular don't
      // drag the shadow through the open pocket or off the end of the rail.
      const margin = height > 0 ? Math.min(1, Math.max(0, (1.553 + x) / 0.048)) : 1
      const fade = 1 - clamp((h - height - 0.02) / (height < 0 ? 0.31 : 0.15), 0, 1)
      const scale = fade * margin
      shadow.scale.set(0.11 * scale, 0.093 * scale, 1)
      shadow.position.set(x, height + (height < 0 ? 0.008 : 0.003), z)
      shadow.visible = scale > 0.01 && (height <= 0 || x < -1.435)
    }
  }
  show(null)
  return { show, extras }
}
export function installPool(W) {
  const { x, y, z, yaw } = poolSpot
  const stage = new T.Group()
  stage.position.set(x, y, z)
  stage.rotation.y = yaw
  stage.name = '3号楼 · 桌球与球杆'
  stage.userData.noBake = true
  W.scene.add(stage)
  W.reflectOmit.push(stage)
  const spare = trickProps(stage)
  const cue = cueModel(stage),
    cast = worsted(stage)
  const ballGeometry = new T.SphereGeometry(R, 32, 20)
  const tiles = new T.InstancedBufferAttribute(new Float32Array(16 * 2), 2)
  ballGeometry.setAttribute('billiardTile', tiles)
  const spheres = new T.InstancedMesh(ballGeometry, enamel(), 16)
  spheres.castShadow = false
  spheres.receiveShadow = true
  spheres.frustumCulled = false
  spheres.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const blob1 = blob(1, 1)
  const shadows = new T.InstancedMesh(blob1.geometry, blob1.material, 16)
  shadows.frustumCulled = false
  stage.add(spheres, shadows)
  const ghost = new T.Mesh(
    new T.RingGeometry(0.028, 0.033, 32, 1),
    new T.MeshBasicMaterial({ color: 0xffecbc, depthWrite: false }),
  )
  ghost.rotation.x = -PI / 2
  stage.add(ghost)
  const guides = new T.InstancedMesh(
    new T.CircleGeometry(0.007, 10),
    new T.MeshBasicMaterial({ color: 0xffffff, depthWrite: false, transparent: true, opacity: 0.84 }),
    196,
  )
  guides.frustumCulled = false
  stage.add(guides)
  const m = new T.Object3D(),
    q = new T.Quaternion(),
    delta = V()
  const color = new T.Color()
  function spot(s, lift) {
    const pos = s.balls[0],
      dx = Math.cos(s.angle),
      dz = Math.sin(s.angle)
    cast.visible = cue.visible = !s.rolling && !s.finished
    if (cue.visible) {
      cue.rotation.set(0, -s.angle, -0.081, 'YXZ')
      const retreat = R + 0.022 + lift
      cue.position.set(pos.x - dx * retreat, R + 0.002 + lift * 0.081, pos.z - dz * retreat)
      const dX = (pos.x + Math.sign(dx) * cloth.x) / (dx || 0.000001)
      const dZ = (pos.z + Math.sign(dz) * cloth.z) / (dz || 0.000001)
      const len = Math.max(0, Math.min(dX, dZ, 1.492) - retreat)
      cast.rotation.y = -s.angle
      cast.scale.x = len
      cast.position.set(
        pos.x - dx * (retreat + 0.5 * len),
        0.003,
        pos.z - dz * (retreat + 0.5 * len) + 0.014,
      )
    }
    guides.visible = ghost.visible = cue.visible && lift < 0.0001
    if (!guides.visible) return
    const { b, p, next, deflect } = guide(s, s.angle)
    ghost.position.set(p.x, R + 0.004, p.z)
    let count = 0
    function row(a, b, c, spacing = 0.029, length = 4, s = 0.9) {
      const dx = b.x - a.x,
        dz = b.z - a.z,
        L = Math.hypot(dx, dz)
      color.set(c)
      m.rotation.set(-PI / 2, 0, 0)
      m.scale.setScalar(s)
      for (let d = 0.051; d < Math.min(L - 0.021, length) && count < 196; d += spacing) {
        m.position.set(a.x + (dx * d) / L, R + 0.003, a.z + (dz * d) / L)
        m.updateMatrix()
        guides.setMatrixAt(count, m.matrix)
        guides.setColorAt(count++, color)
      }
    }
    row(pos, p, 0xfff8e0)
    if (b) {
      row(b, next, 0x7cffe3, 0.026, 1.18, 1.128)
      row(p, { x: p.x + 0.549 * deflect[0], z: p.z + 0.549 * deflect[1] }, 0xffb45f, 0.03, 0.423)
    }
    guides.count = count
    guides.instanceMatrix.needsUpdate = true
    if (guides.instanceColor) guides.instanceColor.needsUpdate = true
  }
  function balls(list) {
    let i = 0
    for (let a of list) {
      if (a.sunk && a.age > 0.203) continue
      if (!a.orient) a.orient = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -PI / 2)
      if (a.last) {
        const dx = a.x - a.last.x,
          dz = a.z - a.last.z,
          arc = Math.hypot(dx, dz)
        if (arc > 0.00001 && arc < 0.36) {
          q.setFromAxisAngle(delta.set(dz, 0, -dx).normalize(), arc / R)
          a.orient.premultiply(q).normalize()
        }
      } else a.last = { x: 0, z: 0 }
      a.last.x = a.x
      a.last.z = a.z
      let x = a.x,
        z = a.z,
        h = R,
        r = 1
      if (a.sunk) {
        const k = clamp(a.age / 0.196, 0, 1)
        x += (holes[a.hole][0] - x) * k
        z += (holes[a.hole][1] - z) * k
        h = R + 0.046 * Math.sin(PI * k) - 0.039 * k * k
        r = 1 - k * k
      }
      m.position.set(x, h, z)
      m.quaternion.copy(a.orient)
      m.scale.setScalar(r)
      m.updateMatrix()
      spheres.setMatrixAt(i, m.matrix)
      tiles.setXY(i, (a.id % 4) * 0.25, (3 - (a.id >> 2)) * 0.25)
      m.position.y = 0.002
      m.rotation.set(-PI / 2, 0, 0)
      m.scale.setScalar(0.134 * r)
      m.updateMatrix()
      shadows.setMatrixAt(i, m.matrix)
      i++
    }
    spheres.count = shadows.count = i
    spheres.instanceMatrix.needsUpdate = shadows.instanceMatrix.needsUpdate = true
    tiles.needsUpdate = true
  }
  function reset() {
    spare.show(null)
    balls(rack(true))
    guides.visible = ghost.visible = false
    cast.visible = false
    cue.visible = true
    cue.rotation.set(0, 0.013, 0)
    cue.position.set(0.72, 0.097, 0.812)
  }
  reset()
  W.billiards = { stage, cue, balls, spot, reset, spare }
}
