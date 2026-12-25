import { T, V, clamp } from './kit.js'
import { frame, offset } from './traceway.js'
import { Flashes } from './fixtures.js'
import { fleetGeometry, fleetPaint, fleetPalette, dimensions } from './fleet.js'
import { trafficFlow } from './trafficflow.js'
import { parkedCars } from './gate.js'

// Fixed-capacity instance buffers. The same matrices drive road geometry,
// rear view, vehicle glints, both reflections and the position of the lights.
function glows(parent, uniforms, count) {
  const flashes = new Flashes()
  flashes.data = new Array(4 * count * 10).fill(0)
  const batch = flashes.mount(parent, uniforms, '迎面灯光 · 车流')
  const { geometry: b } = batch
  b.instanceCount = 0
  const stream = b.attributes.location.data.setUsage(T.DynamicDrawUsage)
  const a = stream.array
  const p = V()
  let n = 0
  function spot(x, y, z, m, hue, power, r, streak, h) {
    p.set(x, y, z).applyMatrix4(m)
    a[n++] = p.x
    a[n++] = p.y
    a[n++] = p.z
    a[n++] = hue[0] * power
    a[n++] = hue[1] * power
    a[n++] = hue[2] * power
    a[n++] = r
    a[n++] = streak
    a[n++] = h
    a[n++] = -1
  }
  const cool = [0.583, 0.769, 1],
    red = [1, 0.014, 0.003]
  const f = V(),
    eye = V()
  function emit(view, m, dim, brake, tunnel) {
    const hero = !dim
    const { l, nose, belt, w } = dim || { l: 2.271, nose: 0.585, belt: 0.811, w: 0.931 }
    eye.setFromMatrixPosition(m).sub(view).normalize()
    const facing = f.setFromMatrixColumn(m, 2).dot(eye)
    const back = facing < 0
    const t = back ? clamp(-facing * 1.33 - 0.18, 0, 1) : clamp(facing * 1.2 - 0.12, 0, 1)
    if (t < 0.01) return
    const power = t * t * (back ? (hero ? 0.108 : 0.167) + brake * 0.46 : 0.274 + 0.215 * t * t)
    const h = 0.08 + 0.92 * tunnel
    const x = back ? (hero ? 0.683 : w * 0.72) : hero ? 0.584 : w * 0.72
    const y = (back ? belt : nose) - 0.103
    const z = back ? (hero ? 2.372 : l + 0.086) : hero ? -2.149 : -l - 0.104
    for (let k = -1; k <= 1; k += 2)
      spot(
        x * k,
        y,
        z,
        m,
        back ? red : cool,
        power,
        back ? 0.773 + 0.314 * brake : 1.331,
        back ? 1.366 : 2.37,
        h,
      )
  }
  function finish() {
    b.instanceCount = n / 10
    stream.needsUpdate = true
    batch.visible = !!n
    n = 0
  }
  return { emit, finish }
}
export function roadcars(parent, U, route, street) {
  const flow = trafficFlow(route)
  const positions = parkedCars.map(([x, i, yaw], k) => ({
    matrix: new T.Matrix4().makeRotationY(yaw - Math.PI * 0.5).setPosition(x, -0.046, -51.941 + i * 3.274),
    id: k + 72,
    model: k === 8 ? 2 : k % 3 === 0 ? 1 : 0,
    colour: (k + 3) % 9,
  }))
  const total = flow.cars.length + positions.length
  const paint = fleetPaint(U),
    glare = glows(parent, U, total + 1)
  const models = [0, 1, 2].map((m) => {
    const geometry = fleetGeometry(m)
    const mesh = new T.InstancedMesh(geometry, paint, total)
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.setColorAt(0, fleetPalette[0])
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    mesh.count = 0
    mesh.name = ['街车 · 轿车', '街车 · 旅行车', '街车 · 厢式车'][m]
    parent.add(mesh)
    const drive = new T.InstancedBufferAttribute(new Float32Array(total * 4), 4).setUsage(
      T.DynamicDrawUsage,
    )
    geometry.setAttribute('drive', drive)
    return { mesh, drive, dim: dimensions(m) }
  })
  const draw = (m, colour, matrix, brake = 0, spin = 0, tunnel = 0, parked = 0) => {
    const { mesh, drive, dim } = models[m]
    const i = mesh.count++
    mesh.setMatrixAt(i, matrix)
    mesh.setColorAt(i, fleetPalette[colour])
    drive.setXYZW(i, brake, spin / dim.tyre, tunnel, parked)
  }
  const a = frame(),
    mat = new T.Matrix4()
  const x = V(),
    z = V(),
    p = V()
  const visible = []
  let lastTime = 0
  function update(g, inside = false) {
    const c = g.camera.position
    if (g.mode !== 'drive') {
      const dt = clamp(g.t - lastTime, 0, 0.15)
      if (dt > 0) flow.move(dt)
    }
    lastTime = g.t
    for (const q of models) q.mesh.count = 0
    visible.length = 0
    if (!inside) {
      if (Math.abs(c.x + 69) < 167 && c.z < 171) {
        for (const o of positions) draw(o.model, o.colour, o.matrix, 0, 0, 0, 1 + o.id * 0.001)
      }
      const maximum = g.quality === 0 ? 166 : 276
      for (let other of flow.cars) {
        route.sample(other.s, a)
        offset(a, other.side, -0.017, 0, p)
        const d = p.distanceToSquared(c)
        if (d > maximum * maximum) continue
        other.distanceSq = d
        visible.push(other)
        x.copy(a.r).multiplyScalar(other.dir)
        z.copy(a.f).multiplyScalar(-other.dir)
        mat.makeBasis(x, a.up, z).setPosition(p)
        const tunnel = route.tunnel(other.s)
        draw(other.model, other.colour, mat, other.brake, other.travel, tunnel, other.id * 0.001)
        glare.emit(c, mat, models[other.model].dim, other.brake, tunnel)
      }
    }
    if (g.mode === 'drive' && g.vehicle?.group.visible) {
      const s = street.cars[0].x
      glare.emit(c, g.vehicle.group.matrixWorld, null, g.chassis?.brake || 0, route.tunnel(s))
    } else street.cars[0].set(0, 0, 0, 0)
    visible.sort((a, b) => a.distanceSq - b.distanceSq)
    for (let i = 1; i < street.cars.length; i++) {
      const o = visible[i - 1]
      if (!o) {
        street.cars[i].w = 0
        continue
      }
      const light = 0.173 + 0.732 * Math.max(U.lampPower.value, route.tunnel(o.s))
      street.cars[i].set(o.s, o.side, o.dir, o.length)
      street.beams[i].set(0.61 * light, 0.748 * light, 0.977 * light, 0.297 + 0.877 * o.brake)
    }
    for (const { mesh, drive } of models) {
      mesh.visible = mesh.count > 0
      if (mesh.visible)
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = drive.needsUpdate = true
    }
    glare.finish()
  }
  return { flow, update, models, visible }
}
