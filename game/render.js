import { recoverWalk } from './south-walk.js'
import { observe } from './work-sight.js'
import { blockedHint } from './approaches.js'
import { moveSurvey } from './survey.js'
import { photoFov } from './finder-spec.js'
import { showCase } from './shelf-guide.js'
import { pairProjection } from './group-frame.js'
import { meetEyes } from './sight-line.js'
import { prepareFoliage } from './botany.js'
import { trackingCar } from './coupe.js'
import { districtSteps } from './district.js'
import { atmosphere } from './atmosphere.js'
import { radiansPerMetre } from './stride.js'
import { T, PI, V, clamp, wrap, lerp, dist } from './kit.js'
import { floorLight } from './floorlight.js'
import { roomSight } from './roomsight.js'
import { castVisibility, pondSync } from './visibility.js'
import { optics } from './aperture.js'
import { diffusion } from './filmstock.js'
import { Space, inside } from './space.js'
import { campus } from './campus.js'
import { fitYardLamps } from './evening.js'
import { lightsFor, makeRenderer, compactGPU, shadowSize } from './lighting.js'
import { exposeWindows } from './materials.js'
import { prepareSkin, sizeSkin } from './surface.js'
import { castDynamic } from './body-shadow.js'
import { prepareLighting } from './indirect.js'
import { roomLight, captureRooms } from './room-light.js'
import { readProbes } from './radiance.js'
import { entrancePose } from './entrance-pose.js'
import { populate, prepareBadges } from './population.js'
import { portraitSet, readPortraits } from './lobby-portraits.js'
import { partnerPins } from './call.js'
import { places, roles, reels, spots, buildings } from './data.js'
import { unique, visit } from './story.js'
import { rideSlide, rideLift, smooth, aim } from './travel.js'

const u = V(),
  v = V()
const V1 = (p, y = 0) => V(p.x, (p.y || 0) + y, p.z)
const eyeVector = (pitch, yaw) =>
  V(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))
const validNumber = (x) => typeof x === 'number' && Number.isFinite(x)
const math = (start, end, dt, k = 6) => lerp(start, end, 1 - Math.exp(-dt * k))
function initialState(last, space) {
  let a = {
    x: places[0].x,
    z: places[0].z,
    y: 0,
    yaw: places[0].yaw,
    pitch: places[0].pitch,
    day: 0,
    mode: 1,
    role: 0,
  }
  if (
    last &&
    ['x', 'z', 'y', 'yaw', 'pitch'].every((k) => validNumber(last[k])) &&
    space.canStand(last.x, last.z, last.y, 0.286, 0.22)
  ) {
    a = { ...a, ...last }
    a.y = space.height(a.x, a.z, a.y)
    a.role = clamp(a.role | 0, 0, roles.length - 1)
    a.mode = clamp(a.mode | 0, 0, 2)
    a.day = clamp(a.day | 0, 0, 2)
    a.pitch = clamp(a.pitch, -1.34, 1.34)
    a.yaw = wrap(a.yaw)
  }
  return a
}
export class Stage {
  constructor(el, store) {
    this.el = el
    this.p = store.p
    this.store = store
    this.scene = new T.Scene()
    this.space = new Space()
    this.camera = new T.PerspectiveCamera(59, innerWidth / innerHeight, 0.036, 1820)
    this.renderer = makeRenderer(el, this.p.settings.quality)
    this.speed = 0
    this.gait = 0
    this.jump = 0
    this.liftSpeed = 0
    this.t = 0
    this.viewY = 0
    this.walking = false
    this.catLove = 0
    this.boost = 0
    this.quality = this.p.settings.quality
    this.resolution = 1
    this.slow = 0
    this.resize()
    this.drawCount = 0
    this.fps = 0
    this.fpsWindow = 0
    this.fx = 0
    this.pondBox = new T.Box3(V(-4.751, -0.21, -22.985), V(4.751, 0.163, 6.539))
    this.frustum = new T.Frustum()
    this.cameraMatrix = new T.Matrix4()
    this.mode = 'play'
  }
  // Prime the reflective courtyard, then the skyline, while the user
  // composes the photo. Neither step needs an exterior texture upload.
  primeExit(exterior) {
    const r = this.renderer
    if (!r.extensions.has('KHR_parallel_shader_compile')) return
    const frame = new T.Group()
    const linear = this.linearDisplay || this.quality === 2
    if (exterior) frame.children.push(exterior)
    else {
      for (const item of this.scene.children)
        if (
          /^(?:6号楼 · |水院)/.test(item.name) ||
          item === this.world.pond ||
          (!linear && /^(?:3号楼 · 桌球与球杆|全景天光|树林 · 西岸|远景 · 旧厂房)/.test(item.name))
        )
          frame.children.push(item)
      if (!linear) {
        // Compact GPUs leave the linear portrait buffer on exit. Compile the
        // sRGB skin, eyes and hair on an already dressed member of the cast.
        const editor = this.population.seated[12]?.actor?.group
        if (editor) frame.children.push(editor)
        const roll = this.population.tokens[0]
        if (roll) frame.children.push(roll)
      }
    }
    const saved = r.getRenderTarget()
    this.pendingExit = (this.pendingExit || 0) + 1
    // Warming is optional. A driver that never reports parallel completion
    // must still let us walk out and compile the first real view as usual.
    let done = false,
      guard
    const finish = () => {
      if (!done) {
        done = true
        clearTimeout(guard)
        this.pendingExit--
      }
    }
    try {
      if (linear) r.setRenderTarget(this.world.pond.getRenderTarget())
      const request = r.compileAsync(frame, this.camera, this.scene)
      guard = setTimeout(finish, 9000)
      request.then(finish, finish)
      if (linear && !exterior) this.fxPass?.warm?.(this.scene, this.camera)
    } catch (err) {
      finish()
      if (__DEV__) console.warn('Using ordinary shader compilation', err.message)
    } finally {
      r.setRenderTarget(saved)
    }
  }
  prepareNextGroup() {
    if (this.editShot && !this.preparedExterior) {
      if (!this.primedWalk) {
        this.primeExit()
        this.primedWalk = true
      } else if (this.exteriorTask) {
        if (this.advanceExterior()) {
          this.preparedExterior = true
          this.primeExit(this.world.district.parent)
        }
      } else this.preparedExterior = true
      return
    }
    if (this.dressing) {
      const group = this.dressing[0]()
      if (!group) return
      this.dressing.shift()
      this.world.lighting?.connect(group)
      if (!this.dressing.length) this.dressing = null
    } else this.advanceExterior()
  }
  advanceExterior() {
    if (!this.exteriorTask) return true
    const step = this.exteriorTask.next()
    if (step.done) {
      this.world.district = step.value
      step.value.parent.visible = !this.editShot
      this.exteriorTask = null
    }
    return step.done
  }
  get district() {
    // Movement, a drive or a direct link to the river may need the
    // entire route in the same frame, including all collision data.
    while (this.exteriorTask) this.advanceExterior()
    return this.world.district
  }
  async prepare(report, fromBay = false, firstShot = null, driveIn = false) {
    const weather = atmosphere(),
      green = prepareFoliage()
    const light = prepareLighting(),
      skin = prepareSkin(),
      badges = prepareBadges(),
      prints = readPortraits(),
      env = readProbes()
    await report('搭建三座厂房', 0.18)
    const W = (this.world = campus(this.scene, this.space))
    this.state = initialState(recoverWalk(this.p.last, this.space), this.space)
    if (!this.p.last) this.state.yaw = this.entryYaw()
    const a = this.state
    this.viewY = a.y
    this.angle = a.yaw + PI
    await report('打开天窗和室内灯', 0.42)
    portraitSet(W, await prints)
    W.air = await weather
    W.green = await green
    W.lighting = await light
    this.actorShadows = castDynamic(this.renderer, W.lighting)
    W.env = await env
    roomLight(W)
    this.floorLight = floorLight(this)
    if (__DEV__) W.captureRooms = captureRooms
    W.lighting?.connect(this.scene)
    W.evening = fitYardLamps(W)
    this.light = lightsFor(this.scene, this.renderer, W, this.quality)
    this.exteriorTask = districtSteps(this)
    if (!fromBay) while (this.exteriorTask) this.advanceExterior()
    this.light.daylight(a.day)
    this.light.setLight(this.p.temp, this.p.power)
    this.world.headlights.visible = !!this.p.lightOn
    this.world.patternTable.rotation.x = this.p.tableFolded ? 1.563 : 0
    W.shutters.reset(this.p.barOpen)
    this.rooms = roomSight(W)
    this.groups = this.scene.children.filter((o) => /^[356]号楼 · |^树林 · /.test(o.name))
    // Only the active character and nearby members need bone matrices.
    for (const door of W.doors) door.sync(a.x, a.z, a.y, 1, true)
    for (const lift of this.space.lifts) lift.set(lift.sill)
    if (!fromBay && W.env.red0 && W.env.pickup0) for (const probe of W.autos) probe(this)
    // Share the linear render path for standard play and the cinema
    // preset. Keep only one set of scene permutations hot. Direct display
    // is still available on devices without a floating-point framebuffer.
    const renderer = this.renderer
    const pending = []
    this.fxPass = diffusion(renderer) || false
    this.linearDisplay = !!this.fxPass && !compactGPU(renderer)
    // Only a direct drive has to load the car, cabin mirrors and rain
    // shaders before the visitor can move. Drive.start builds them on demand.
    if (driveIn && renderer.extensions.has('KHR_parallel_shader_compile')) {
      const d = this.district
      this.vehicle = trackingCar(this, d.reflectSet, d.route, d.street, d.waves)
      this.vehicle.group.visible = false
    }
    const localView = !driveIn && !fromBay && (firstShot || !this.linearDisplay)
    const submit = (group) => {
      if (fromBay || !renderer.extensions.has('KHR_parallel_shader_compile')) return
      // Start with the format actually used by the walking camera. The
      // linear reflection pass is out of sight on most indoor phone links.
      if (!this.linearDisplay) pending.push(renderer.compileAsync(group, this.camera, this.scene))
      if (localView && !this.linearDisplay && this.quality !== 2) return
      const saved = renderer.getRenderTarget()
      try {
        renderer.setRenderTarget(W.pond.getRenderTarget())
        pending.push(renderer.compileAsync(group, this.camera, this.scene))
      } finally {
        renderer.setRenderTarget(saved)
      }
    }
    if (localView) {
      // The river is in a separate render group. Preparing its traffic,
      // spray and car paint is wasted work for an interior shot.
      const campus = new T.Group()
      for (const piece of this.scene.children)
        if (piece !== W.district?.parent && !piece.isLight) campus.children.push(piece)
      submit(campus)
    } else submit(this.scene)
    if (this.vehicle) {
      const saved = renderer.getRenderTarget()
      const shadow = renderer.shadowMap.enabled
      // Only compile. No sampling, uploading of scenery textures or
      // allocation of a full-size HDR frame is needed for the warm-up.
      try {
        renderer.setRenderTarget(W.pond.getRenderTarget())
        renderer.compile(this.district.parent, this.camera, this.scene)
        renderer.shadowMap.enabled = false
        const probe = this.vehicle.probe.scene
        renderer.compile(probe, this.camera)
        renderer.compile(this.district.parent, this.camera, new T.Scene())
      } finally {
        renderer.shadowMap.enabled = shadow
        renderer.setRenderTarget(saved)
      }
      this.fxPass?.warm?.(this.scene, this.camera)
      this.vehicle.wetGlass.warm()
    }
    await report('准备剧组和器材', 0.56)
    await skin
    sizeSkin(this.quality, compactGPU(renderer))
    const pictures = await badges
    const saved =
      this.p.headshots?.length || this.p.buddy || Object.values(this.p.outfits || {}).some(Boolean)
    // Restoring a custom badge actually renders the actor. That path
    // and live badge baking both need the complete cast up front.
    this.dressing = fromBay && pictures && !saved ? [] : null
    this.population = populate(this.scene, this.renderer, pictures, W.footing, this.dressing)
    W.lightGlasses?.(this.population.seated.find((o) => o.keys.editing)?.actor.mesh)
    const { staff, portraits, faces } = this.population
    this.staff = staff
    this.portraits = portraits
    this.faces = faces
    this.pins = spots.concat(
      partnerPins,
      reels.map((r, i) => ({
        ...r,
        id: 'r' + i,
        name: '捡起胶卷',
        index: i,
        action: 'roll',
        icon: 'film',
      })),
      staff,
      this.population.seated,
    )
    W.reflectOmit.push(...this.population.player.map((p) => p.group))
    W.lighting?.connect(this.population.root)
    submit(this.population.root)
    await report('准备玻璃和金属材质', 0.74)
    // A shared shot uses its own pose and lighting, not the saved walking camera.
    if (fromBay) return
    await Promise.all(pending)
    if (firstShot) return
    this.cameraPose(0, true)
    await report('绘制日光和阴影', 0.87)
    this.draw(0, true)
    await report('校准镜面反射', 0.96)
    this.draw(0)
  }
  setQuality(value) {
    if (this.quality === value) return
    const directAgain = this.quality === 2 && value < 2 && this.fxPass && !this.linearDisplay
    if (value !== 2 && this.fxPass) this.fxPass.release()
    this.quality = this.p.settings.quality = value
    this.resolution = 1
    this.slow = 0
    const shadow = this.light.sun.shadow
    sizeSkin(value, compactGPU(this.renderer))
    shadow.mapSize.setScalar(shadowSize(this.renderer, value))
    shadow.map?.dispose()
    shadow.map = null
    shadow.needsUpdate = true
    this.resize()
    // On compact renderers the high preset writes to a float target but
    // lower settings draw straight to the resized canvas. Prime the new
    // target once, including the new shadow map, before the next camera
    // cut. This pass never advances the clock or simulates another tick.
    if (directAgain && this.population && !this.drive) this.draw(0, true)
  }
  resize() {
    const q = this.quality
    const budget = [708000, 1638000, 4250000][q]
    const box = this.wander?.finder?.layout()
    if (box) {
      const { width, height, unit } = box
      const density = Math.min(
        Math.max(devicePixelRatio || 1, 1),
        [1, 1.65, 2][q],
        Math.sqrt(budget / (width * height)),
      )
      // Keep both sides of the buffer on the same integer ratio, also at fractional DPR.
      const pixels = Math.max(1, Math.floor(unit * density * this.resolution))
      this.renderScale = (pixels + 1e-6) / unit
      this.renderer.setPixelRatio(this.renderScale)
      this.renderer.setSize(width, height, false)
      this.camera.aspect = width / height
      this.camera.updateProjectionMatrix()
      return
    }
    const ratio =
      Math.min(devicePixelRatio || 1, [1, 1.43, 2][q], Math.sqrt(budget / (innerWidth * innerHeight))) *
      this.resolution
    this.renderScale = ratio
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(innerWidth, innerHeight, false)
    this.camera.aspect = innerWidth / innerHeight
    this.camera.updateProjectionMatrix()
  }
  measure(rawDt) {
    if (rawDt <= 0.00005 || rawDt > 0.75) return
    this.fpsWindow += rawDt
    this.drawCount++
    if (this.fpsWindow > 2.58) {
      this.fps = this.drawCount / this.fpsWindow
      this.drawCount = 0
      this.fpsWindow = 0
      if ((this.mode === 'play' || this.mode === 'drive') && !this.manual && this.quality < 2) {
        if (this.fps < 26) this.slow++
        else this.slow = 0
        if (this.slow >= 2 && this.resolution > 0.695) {
          this.resolution = Math.max(0.69, this.resolution - 0.109)
          this.slow = 0
          this.resize()
        } else if (this.fps > 53 && this.resolution < 0.999) {
          this.resolution = Math.min(1, this.resolution + 0.052)
          this.resize()
        }
      }
    }
  }
  get free() {
    return this.mode === 'play' || this.mode === 'photo'
  }
  get subject() {
    return this.flight || this.state
  }
  entryYaw() {
    return places[0].yaw + clamp((1.095 - this.camera.aspect) * 0.399, 0, 0.245)
  }
  eyeHeight() {
    return this.population.player[this.state.role].eyes
  }
  warp(place) {
    const a = this.state
    const { x, z, y = 0, yaw = a.yaw, pitch = 0.06 } = place
    if (!this.space.canStand(x, z, y, 0.293, 0.31)) return false
    this.path = null
    this.trip = null
    this.jump = 0
    this.liftSpeed = 0
    this.speed = 0
    Object.assign(a, { x, z, y: this.space.height(x, z, y), yaw, pitch })
    this.angle = yaw + PI
    this.viewY = a.y
    this.regroup?.()
    for (let o of this.staff) if (o.path) o.wait = Math.max(o.wait, 0.95)
    this.world.curtains?.update(this, 0, true)
    for (let door of this.world.doors) door.sync(x, z, y, 0.1, true)
    if (!this.wander) visit(a, this.p)
    this.cameraPose(0, true)
    return true
  }
  pointAt(at, y = 1.24) {
    const a = this.subject,
      d = dist(at, a)
    a.yaw = Math.atan2(a.x - at.x, a.z - at.z)
    a.pitch = clamp(
      Math.atan2((a.y || 0) + (this.flight ? 0 : this.eyeHeight()) - ((at.y || 0) + y), d),
      -1.29,
      1.29,
    )
  }
  routeTo(point, done) {
    const a = this.state
    const route = this.space.route(a, point)
    if (!route.length) return false
    this.path = { list: route, target: point, done, blocked: 0, next: 0, wait: 0 }
    return true
  }
  ride(o) {
    this.path = null
    this.jump = 0
    this.liftSpeed = 0
    this.speed = 0
    const f = o.action === 'lift' ? rideLift : rideSlide
    this.trip = { ...f(this, o), time: 0 }
    this.trip.view = this.trip.sample(0)
  }
  travel(dt, skip = false) {
    const tr = this.trip
    tr.time = skip ? tr.duration : Math.min(tr.duration, tr.time + dt)
    tr.view = tr.sample(tr.time)
    if (tr.time >= tr.duration) {
      tr.finish()
      this.trip = null
      this.warp(tr.dest)
      this.onArrival?.(tr)
    }
  }
  switchRole(i) {
    const a = this.state
    a.role = i
    unique(this.p.actors, i)
  }
  changeDay(i) {
    this.state.day = i
    this.light.daylight(i)
  }
  toggleDrone() {
    if (this.flight) {
      this.flight = null
      return false
    }
    this.path = null
    this.speed = 0
    this.flight = { x: -42.112, z: 69.777, y: 48.44, yaw: -0.559, pitch: 0.593 }
    return true
  }
  flyPreset(kind) {
    const a = this.flight
    if (!a) return
    a.edgeUntil = 0
    if (kind === 'orbit' && a.orbit) {
      a.orbit = null
      return
    }
    const angle = Math.atan2(a.x + 4, a.z - 9)
    if (kind === 'orbit') {
      a.start = null
      const radius = clamp(Math.hypot(a.x + 4, a.z - 9), 45.46, 62)
      const height = clamp(a.y, 34, 74)
      a.orbit = { angle, radius, height }
    } else {
      a.orbit = null
      a.start =
        kind === 'top'
          ? { x: -4.0, y: 82.74, z: 10.135, yaw: 0, pitch: 1.553 }
          : { x: -42.112, z: 69.777, y: 48.44, yaw: -0.559, pitch: 0.593 }
    }
    a.from = { time: this.t, x: a.x, y: a.y, z: a.z, yaw: a.yaw, pitch: a.pitch }
  }
  flyStep(dt) {
    const a = this.flight,
      o = a.orbit
    let dest = a.start
    if (o) {
      o.angle += dt * 0.153
      dest = {
        x: -4 + o.radius * Math.sin(o.angle),
        z: 9 + o.radius * Math.cos(o.angle),
        y: o.height,
        yaw: o.angle,
        pitch: Math.atan2(o.height - 3.23, o.radius),
      }
    }
    if (!dest) return
    const src = a.from,
      f = this.p.settings.reduce ? 1 : smooth((this.t - src.time) / 1.35)
    for (const k of ['x', 'y', 'z', 'pitch']) a[k] = lerp(src[k], dest[k], f)
    a.yaw = aim(src.yaw, dest.yaw, f)
    if (f === 1) a.start = null
  }
  manualFlight() {
    if (this.flight) this.flight.orbit = this.flight.start = null
  }
  look(dx, dy, scale = 1) {
    const a = this.subject
    if (dx || dy) this.manualFlight()
    const k = this.p.settings.look * scale
    a.yaw = wrap(a.yaw - dx * k)
    a.pitch = clamp(a.pitch + dy * (this.p.settings.invert ? -1 : 1) * k, this.flight ? -0.54 : -1.36, 1.53)
  }
  leap() {
    if (!this.flight && !this.trip && !this.jump && !this.liftSpeed) {
      this.liftSpeed = 3.73
    }
  }
  move(axes, dt) {
    const a = this.subject,
      space = this.space
    const { fw, rt, up, run } = axes
    const walking = Math.hypot(fw, rt) > 0.026
    if (walking && this.path) this.path = null
    const s = Math.sin(a.yaw),
      c = Math.cos(a.yaw)
    let dx = rt * c - fw * s,
      dz = -fw * c - rt * s
    if (this.flight) {
      if (walking || up) this.manualFlight()
      if (a.orbit || a.start) {
        this.flyStep(dt)
        return
      }
      const rate = dt * (run ? 23 : 11.5)
      if (moveSurvey(a, dx * rate, up * rate, dz * rate)) a.edgeUntil = this.t + 2.7
      else if (walking) a.edgeUntil = 0
      return
    }
    const p = this.path
    const prevX = a.x,
      prevZ = a.z
    if (p && this.stroll?.path === p) {
      if (!this.stroll.advance(dt, axes.looking)) return
    } else if (p) {
      const goal = p.list[p.next]
      const d = dist(a, goal)
      if (d < 0.053) {
        p.next++
        if (p.next === p.list.length) {
          this.path = null
          this.speed = 0
          if (p.target.yaw !== undefined) {
            a.yaw = p.target.yaw
            a.pitch = p.target.pitch ?? 0.057
          } else if (p.target.actor) this.pointAt(p.target, p.target.actor.eyes)
          p.done?.()
        }
        return
      }
      dx = (goal.x - a.x) / d
      dz = (goal.z - a.z) / d
      const yaw = Math.atan2(-dx, -dz)
      if (!axes.looking) {
        a.yaw = aim(a.yaw, yaw, 1 - Math.exp(-dt * 6.37))
        a.pitch = math(a.pitch, clamp(Math.atan2(a.y - (goal.y || 0), d) * 0.6 + 0.114, -0.26, 0.53), dt, 5)
      }
      const step = Math.min(
        dt * this.world.footing.pace(a, p.target.pace ?? (this.boost > 0 ? 5.53 : 4.177)),
        d,
      )
      space.move(a, dx * step, dz * step)
      p.blocked = dist(a, { x: prevX, z: prevZ }) < step * 0.42 ? p.blocked + dt : 0
      if (p.blocked > 0.44) {
        const target = p.target,
          done = p.done
        this.path = null
        if (p.wait || !this.routeTo(target, done)) this.onStuck?.(target)
        else this.path.wait = 1
      }
    } else if (walking) {
      const pace = this.wander ? (run ? 4.35 : 2.08) : (this.boost > 0 ? 1.32 : 1) * (run ? 5.434 : 2.782)
      const k = this.world.footing.pace(a, pace) * dt
      // Gently steer around the people standing in doorways.
      let sx = dx * k,
        sz = dz * k
      for (let o of this.staff) {
        if (this.wander && !this.wander.cast) break
        if (o.follow || o.returning || Math.abs(a.y - o.y) > 1.12) continue
        const x = a.x + sx - o.x,
          z = a.z + sz - o.z,
          d = Math.hypot(x, z)
        if (d < 0.494 && d > 0.0001) {
          const delta = Math.min(0.494 - d, 0.093) / d
          sx += x * delta
          sz += z * delta
        }
      }
      space.move(a, sx, sz)
    }
    const distance = Math.hypot(a.x - prevX, a.z - prevZ)
    const speed = distance / Math.max(dt, 0.00001)
    // Wait for a sustained push. Strolling along the wall, taking a photo
    // and using automatic navigation should not produce directions.
    if (walking && speed < 0.18 && this.mode === 'play' && !p && !this.wander && this.p.settings.show) {
      const prior = this.stuckFor || 0
      this.stuckFor = prior + dt
      if (prior < 0.42 && this.stuckFor >= 0.42 && !(this.lastSign > this.t)) {
        const hint = blockedHint(a, space.obstacle(a.x + dx * 0.094, a.z + dz * 0.094, a.y))
        if (hint) {
          this.hud?.hint(hint, 'walk', 2300)
          this.lastSign = this.t + 6
        }
      }
    } else this.stuckFor = 0
    this.speed = math(this.speed, speed, dt, 13)
    this.walking = distance > 0.0005
    if (this.walking) {
      this.gait += distance * radiansPerMetre(speed)
      this.angle = aim(this.angle, Math.atan2(a.x - prevX, a.z - prevZ), 1 - Math.exp(-dt * 14.54))
    }
    this.viewY = math(this.viewY, a.y, dt, 20)
    if (this.jump || this.liftSpeed) {
      this.liftSpeed -= 11.794 * dt
      this.jump += this.liftSpeed * dt
      if (this.jump <= 0) {
        this.jump = this.liftSpeed = 0
      }
    }
    this.boost = Math.max(0, this.boost - dt)
    this.catLove = Math.max(0, this.catLove - dt)
    if (!this.wander) visit(a, this.p)
  }
  update(dt, axes) {
    this.t += dt
    const a = this.state
    if (this.trip) this.travel(dt)
    else if (this.free && !this.wander?.finder) this.move(axes, dt)
    else this.speed = math(this.speed, 0, dt, 13)
    this.stroll?.step(dt, axes.looking)
    this.population.simulate(this.t, dt, a, this.chatId, this.mode !== 'play' || !!this.trip)
    this.companionStep?.(dt)
    this.world.shutters.advance(this.p.barOpen, dt)
    const desk = this.world.patternTable
    desk.rotation.x = math(desk.rotation.x, this.p.tableFolded ? 1.563 : 0, dt, 6.47)
    this.world.headlights.visible = !!this.p.lightOn
    const subject = ((this.mode === 'stops' || this.mode === 'tourIndex') && this.focus) || a
    for (let d of this.world.doors) d.sync(subject.x, subject.z, subject.y, dt)
    this.world.curtains?.update(this, dt)
    this.relay?.update(dt)
    this.editShot?.update(dt)
    if (this.focus?.advance?.(dt)) this.redraw = true
    this.breakShot?.step()
    this.tableMatch?.entrance?.step()
    if (this.mode === 'rest') this.restTick()
    this.cameraPose(dt)
    observe(this, dt)
  }
  project(x, y, z) {
    const p = u.set(x, y, z).applyMatrix4(this.camera.matrixWorldInverse)
    const behind = p.z >= -0.03
    p.applyMatrix4(this.camera.projectionMatrix)
    return { x: (p.x + 1) * innerWidth * 0.5, y: (1 - p.y) * innerHeight * 0.5, behind: behind || p.z > 1 }
  }
  lookBetween(pt, target, fov = 57) {
    const d = v.copy(pt).sub(target)
    return {
      x: pt.x,
      y: pt.y,
      z: pt.z,
      yaw: Math.atan2(d.x, d.z),
      pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)),
      fov,
    }
  }
  deskView(o) {
    const a = this.state
    // Keep the player on the side they approached from. Avoid shooting
    // through a monitor or a wall, even if they stand behind the chair.
    const preferred = Math.sin(Math.atan2(a.x - o.x, a.z - o.z) - o.yaw) >= 0 ? 1 : -1
    const pivot = V1(o, o.actor.eyes)
    const head = pivot.clone().add(V(Math.sin(o.yaw) * 0.066, -0.115, Math.cos(o.yaw) * 0.066))
    let best = -Infinity,
      view
    for (const offset of [0.983, 1.18, 0.82, 1.29, -0.983, -1.18, -0.82]) {
      const angle = o.yaw + offset * preferred
      const goal = pivot.clone().add(V(1.207 * Math.sin(angle), 0.158, 1.207 * Math.cos(angle)))
      const cap = this.space.trace(pivot, goal, true, 0.105)
      const camera = pivot.clone().lerp(goal, clamp(cap - 0.023, 0.42, 1))
      const distance = camera.distanceTo(head)
      const score = distance - (offset < 0 ? 0.221 : 0) - 0.309 * Math.abs(Math.abs(offset) - 0.983)
      if (score < best) continue
      best = score
      const extent = this.camera.aspect < 0.98 ? 0.458 : 0.355
      const angleOfView = clamp((360 / PI) * Math.atan2(extent, Math.max(0.405, distance - 0.094)), 29, 68)
      view = this.lookBetween(camera, head, angleOfView)
      view.pitch += 0.027 / distance
    }
    return view
  }
  talkingTo(person) {
    const a = this.state
    const head = V1(person, person.actor.eyes - 0.094)
    const from = V1(a, this.eyeHeight())
    const diff = from.sub(head)
    diff.y = 0
    if (diff.length() < 0.08) diff.set(Math.sin(person.angle), 0, Math.cos(person.angle))
    diff.normalize()
    const side = V(diff.z, 0, -diff.x)
    const aimPoint = head.clone().addScaledVector(side, 0.035)
    const goal = head.clone().addScaledVector(diff, 1.534).addScaledVector(side, 0.229)
    goal.y += 0.158
    const frac = this.space.trace(head, goal, true, 0.094)
    const position = head.clone().lerp(goal, Math.max(0.45, frac - 0.034))
    // A consistent head-and-shoulders frame, including when a wall forces
    // the camera closer. Keep a little more room for the vertical chat card.
    const distance = position.distanceTo(head)
    const extent = this.camera.aspect < 0.98 ? 0.452 : 0.361
    const angle = clamp((360 / PI) * Math.atan2(extent, Math.max(0.4, distance - 0.083)), 27.7, 69)
    const view = this.lookBetween(position, aimPoint, angle)
    view.pitch += 0.0445 / distance
    return view
  }
  cameraPose(dt, cut = false) {
    const { camera: cam, state: a, population: pop } = this
    const t = this.t,
      k = this.speed,
      near = clamp(k * 0.44, 0, 1)
    const height = this.eyeHeight(),
      small = innerWidth / innerHeight < 0.98
    const bob =
      this.wander || this.p.settings.reduce || this.mode === 'photo'
        ? 0
        : near * (0.014 + 0.004 * Math.min(5, k))
    const playerY = this.viewY + height + this.jump + Math.cos(this.gait * 2) * bob * 0.79
    const view = this.flight || a
    let fov = small ? clamp(68 + (1 - this.camera.aspect) * 39, 68, 93) : 58.67
    let pos = V(a.x, playerY, a.z),
      rot = view.yaw,
      pitch = view.pitch
    let show = false,
      roll = 0
    if (this.mode === 'prints' && this.printSize !== innerWidth + '-' + innerHeight) this.printCamera()
    if (this.mode === 'board') this.fitFrame(dt)
    if (this.mode === 'epMedia') this.issuing?.update(dt)
    if (this.mode === 'duo') this.fitBooth()
    if (this.officeFocus && this.ticketSize !== innerWidth + '-' + innerHeight) {
      this.ticketSize = innerWidth + '-' + innerHeight
      this.positionTicket()
    }
    if (this.mode === 'council') this.aimCouncil()
    if (this.mode === 'meeting') this.meetingFrame()
    if (this.mode === 'rest') this.restView()
    if (this.mode === 'stretch') this.stretchView()
    if (this.mode === 'lunch') this.lunchFrame()
    let rise = 0
    if (this.relay) this.relay.compose()
    if (this.editShot) this.editShot.compose()
    const rackView = this.breakShot?.camera() || this.tableMatch?.entrance?.camera()
    const special =
      this.wander?.finder?.camera() ||
      this.scriptView ||
      this.trip?.view ||
      rackView ||
      this.focus ||
      this.stroll?.camera()
    if (cut || special || this.flight || this.mode === 'photo' || this.followMode !== a.mode) {
      this.followDistance = null
    }
    this.followMode = a.mode
    if (special) {
      pos.set(special.x, special.y, special.z)
      rot = special.yaw
      pitch = special.pitch
      fov = special.fov ?? fov
      roll = special.roll || 0
      if (
        (this.glass || special.handset !== undefined || special.pickup !== undefined) &&
        this.mode === 'stops'
      ) {
        // Match the vertical extent of the centered 16:9 frame even on a phone.
        fov = (360 / PI) * Math.atan(Math.tan((fov * PI) / 360) * Math.max(1, 16 / 9 / this.camera.aspect))
      } else if (small && this.mode === 'stops' && special !== rackView) {
        if (this.stopNo === 0) rot = this.entryYaw()
        if (special.phonePan) rot += special.phonePan
        fov = Math.min(101, fov + (1.09 - this.camera.aspect) * 51)
      }
      if (small && (this.mode === 'chat' || this.mode === 'deskChat'))
        fov += 12 * (1.3 - this.camera.aspect)
      if (special.rise)
        rise = (special.rise * Math.tan((special.fov * PI) / 360)) / Math.tan((fov * PI) / 360)
      if (special.allowPlayer && !this.operator) show = true
    } else if (this.flight) {
      pos.copy(view)
      fov = small ? clamp(67 + (1 - this.camera.aspect) * 60, 67, 105) : 54
      show = true
    } else if (this.mode === 'photo') {
      pos.set(a.x, playerY, a.z)
      const mark = this.presetEye
      if (mark) {
        const r = Math.hypot(a.x - mark.x, a.z - mark.z)
        if (r > 1.132 || this.jump > 0.109) this.presetEye = null
        else {
          const leave = smooth(clamp((r - 0.19) / 0.94, 0, 1))
          pos.y = lerp(mark.y, playerY, leave)
          rise = (mark.rise || 0) * (1 - leave)
        }
      }
    } else if (a.mode !== 1) {
      const elevated = a.mode === 2
      const target = pos.clone()
      target.y -= elevated ? 0.431 : 0.29
      const direction = eyeVector(
        elevated ? clamp(0.691 + pitch * 0.52, 0.357, 1.21) : clamp(pitch + 0.208, -0.61, 0.99),
        rot,
      )
      const eye = target.clone().addScaledVector(direction, elevated ? -6.75 : -3.172)
      if (!elevated) eye.addScaledVector(V(Math.cos(rot), 0, -Math.sin(rot)), 0.246)
      const frac = this.space.trace(target, eye, false, 0.141, a.y + 0.159)
      const limit = clamp(frac - 0.025, 0, 1)
      // Pull in immediately on contact. Ease back out as the player clears
      // the lip so the view doesn't jump up by a whole storey on the exit.
      const f = this.space.follow(limit, this.followDistance, elevated ? dt : null)
      this.followDistance = f
      show = f * target.distanceTo(eye) > 0.831
      if (show) {
        pos.lerpVectors(target, eye, f)
        pos.y = Math.max(this.viewY + 0.406, pos.y)
        const d = this.lookBetween(pos, target)
        pitch = d.pitch
        rot = d.yaw
        fov = elevated ? (small ? 68 : 54) : small ? 76 : 60
      }
    } else if (!this.p.settings.reduce && !this.wander) {
      pos.x += Math.cos(rot) * Math.sin(this.gait) * bob * 0.61
      pos.z -= Math.sin(rot) * Math.sin(this.gait) * bob * 0.61
      roll = Math.sin(this.gait) * bob * 0.134
      fov += clamp(k - 3.26, 0, 3) * 0.828
    }
    if (this.mode === 'photo' || this.mode === 'groupPhoto') {
      const lens = this.photoLens || this.p.lens || 28
      fov = photoFov(lens, cam.aspect)
      rise *= Math.min(1, (cam.aspect * 9) / 16)
    }
    if (this.bossCam) {
      const view = this.productionView()
      fov = view.fov
      rise = view.rise
    }
    cam.position.copy(pos)
    cam.rotation.set(-pitch, rot, roll, 'YXZ')
    const nearClip = pos.y > 13 ? clamp((pos.y - 13) * 0.054, 0.045, 2.17) : 0.036
    if (cam.fov !== fov || cam.near !== nearClip) {
      cam.fov = fov
      cam.near = nearClip
      cam.updateProjectionMatrix()
    }
    if (this.mode === 'board') {
      if (this.fit.photo || this.fit.take) {
        if (cam.view?.enabled) cam.clearViewOffset()
      } else cam.setViewOffset(...this.fit.shift)
    } else if (special?.atlasWindow) {
      const [x, y] = special.atlasWindow
      if (
        !cam.view?.enabled ||
        cam.view.offsetX !== x ||
        cam.view.offsetY !== y ||
        cam.view.fullWidth !== cam.aspect
      )
        cam.setViewOffset(cam.aspect, 1, x, y, cam.aspect, 1)
    } else if (special?.pairShift) {
      pairProjection(cam, special.pairShift)
    } else if (special?.offset) {
      cam.setViewOffset(cam.aspect, 1, special.offset * cam.aspect, 0, cam.aspect, 1)
    } else if (rise) {
      // A small vertical shift preserves the architectural perspective of
      // a low tripod. Keep the same offset when taking the marked photo.
      if (!cam.view?.enabled || cam.view.offsetY !== -0.5 * rise || cam.view.fullWidth !== cam.aspect)
        cam.setViewOffset(cam.aspect, 1, 0, -0.5 * rise, cam.aspect, 1)
    } else if (cam.view?.enabled) cam.clearViewOffset()
    cam.updateMatrixWorld()
    for (let i = 0; i < pop.player.length; i++) {
      const o = pop.player[i]
      // The photographer is separate from both players. Gallery.take()
      // refreshes the camera without running the actor pass, so keep the
      // borrowed player's pose in the photograph as well as the viewfinder.
      if (this.mode === 'photo' && this.tableMatch?.entrance && this.tableMatch.actors.includes(o)) {
        o.group.visible = true
        o.silhouette = false
        continue
      }
      const lane = this.mode === 'board' && this.fit.take ? this.fit.take.cast.indexOf(i) : -1
      o.group.visible = (lane !== -1 || i === (this.mode === 'board' ? this.fit.role : a.role)) && show
      // In first person the body stays out of the main camera but the
      // head, backpack and held camera can still interrupt the sun.
      o.silhouette =
        !show &&
        !this.operator &&
        i === a.role &&
        !special &&
        this.quality > 0 &&
        ((this.mode === 'play' && a.day !== 2) ||
          ((this.mode === 'play' || this.mode === 'photo') &&
            this.quality === 2 &&
            this.world.displayCasts?.some((o) => o.center.distanceToSquared(cam.position) < 45)))
      if (!o.group.visible && !o.silhouette) continue
      if (this.relay && special?.approach != null) {
        this.relay.bench.walk(o, special.approach)
        continue
      }
      if (this.mode === 'stretch') {
        this.joinPose()
        continue
      }
      if (this.mode === 'rest') {
        this.restPose()
        continue
      }
      if (this.mode === 'lunch') {
        this.lunchPose(true)
        continue
      }
      if (this.mode === 'board') {
        if (lane >= 0) entrancePose(o, lane, this.fit.take.frame, this.world.footing)
        else this.fitAvatar(o)
        continue
      }
      if (this.mode === 'meeting') {
        this.meetingHost()
        continue
      }
      if (special?.seated) {
        const seat = special.seated
        o.group.position.copy(seat.pos)
        o.group.rotation.set(seat.tilt, seat.yaw + PI, 0, 'YXZ')
        o.pose(t, 0, 0, 0, 0, { sit: seat.sit, rider: seat })
      } else {
        o.group.position.set(a.x, this.viewY + 0.012 + this.jump, a.z)
        o.group.rotation.set(0, this.angle, 0, 'YXZ')
        const cue = this.stroll?.acting(false)
        o.pose(t, this.gait, k, cue?.turn || 0, cue?.chat || 0, {
          clearance: 0.012,
          ground: this.trip ? null : this.world.footing,
          lift: this.jump,
          air: clamp(this.jump * 2.32, 0, 1),
          handsFree: !!cue,
          wave: cue?.wave || this.poseWave || 0,
          portrait: this.portraitAim,
        })
        this.stroll?.gesture(o)
      }
      if (this.trip && !special?.seated) o.shadow.position.y = 0.017 - this.jump
    }
  }
  nearPin() {
    if (this.wander || !this.free || this.mode === 'photo' || this.trip || this.flight) return
    let best = Infinity,
      pin
    const a = this.state
    const job = this.operator && this.hud?.goal?.office ? this.hud.goal : null
    if (
      job?.k === 'shoot' &&
      job.owner === this.operator &&
      dist(a, job.target) < 1.37 &&
      Math.abs(a.y - job.target.y) < 0.95
    )
      return job.target
    for (const o of this.pins) {
      if (o.action === 'roll' && this.p.reels.includes(o.index)) continue
      if (Math.abs(a.y - (o.y || 0)) > 1.053) continue
      const l = dist(a, o),
        limit =
          o.action === 'portraitCall'
            ? 3.22
            : o.desk
              ? 2.63
              : o.actor
                ? 3.946
                : o.action === 'roll'
                  ? 2.077
                  : o.action === 'rack'
                    ? 1.291
                    : o.action === 'slide'
                      ? 1.826
                      : o.action === 'carGate' || o.action === 'boatGate'
                        ? 2.97
                        : 2.096
      if (l > limit) continue
      const facing = Math.cos(a.yaw - Math.atan2(a.x - o.x, a.z - o.z))
      // A colleague walking back to their desk must not take the
      // interaction key away from the chair or a nearby machine.
      if ((o.follow || o.returning) && facing < 0.689) continue
      // The red roadster has a switch behind the portrait camera. Score
      // the prints by where the player aims rather than by case distance.
      if (o.action === 'portraitCall' && (facing < 0.809 || a.z < o.z - 0.025)) continue
      if (facing < -0.24 && l > 1.473 && a.mode === 1) continue
      const frac = this.space.trace(
        u.set(a.x, a.y + 1.215, a.z),
        v.set(o.x, (o.y || 0) + 1.18, o.z),
        true,
        0.01,
      )
      if (frac < 0.907) continue
      const score =
        (job?.point === o.id && facing > 0.3 && job?.k !== 'report' ? -1.39 : 0) +
        (o.action === 'portraitCall' ? -0.429 + 5.45 * (1 - facing) : 0) +
        l * (1.21 - facing * 0.453) +
        (o.action === 'roll'
          ? -0.7
          : o.follow || o.returning
            ? 1.11
            : o.desk
              ? 0.437
              : o.actor
                ? -0.611
                : 0)
      if (score < best) {
        best = score
        pin = o
      }
    }
    if (pin && !pin.actor) {
      if (pin.action === 'car') return { ...pin, name: this.p.lightOn ? '关闭车灯' : '打开车灯' }
      if (pin.action === 'table') return { ...pin, name: this.p.tableFolded ? '展开打样板' : '收起打样板' }
      if (pin.action === 'bar') return { ...pin, name: this.p.barOpen ? '放下吧台卷帘' : '升起吧台卷帘' }
      if (pin.action === 'cat') return { ...pin, name: '摸摸焦糖' }
    }
    return pin
  }
  // Submit just the surfaces visible from the linked camera. The renderer
  // visits even hidden children in compile(), so don't pass the whole set.
  // This temporary view only borrows leaf nodes. No transforms are reparented.
  async primeView() {
    const r = this.renderer
    if (!r.extensions.has('KHR_parallel_shader_compile')) return
    // The vertical desk view can hide both edges of a landscape still.
    // Include those materials in the same warm-up. No second render, no
    // change to the live camera and no need to compile the entire campus.
    let still
    if (this.editShot) {
      const negative = this.camera.clone(false)
      negative.aspect = 16 / 9
      negative.fov = T.MathUtils.radToDeg(2 * Math.atan(10.125 / this.editShot.lens))
      negative.updateProjectionMatrix()
      still = new T.Frustum().setFromProjectionMatrix(
        new T.Matrix4().multiplyMatrices(negative.projectionMatrix, this.camera.matrixWorldInverse),
      )
    }
    const visible = (f, o) => (o.isSprite ? f.intersectsSprite(o) : f.intersectsObject(o))
    const view = new T.Group()
    this.scene.updateMatrixWorld()
    this.scene.traverseVisible((o) => {
      if (!o.material || (!o.isMesh && !o.isLine && !o.isPoints && !o.isSprite)) return
      if (!o.layers.test(this.camera.layers) || o.material.visible === false) return
      if (o.frustumCulled && !visible(this.frustum, o) && (!still || !visible(still, o))) return
      view.children.push(o)
    })
    const saved = r.getRenderTarget()
    try {
      if (this.quality > 0 || this.linearDisplay) r.setRenderTarget(this.world.pond.getRenderTarget())
      return r.compileAsync(view, this.camera, this.scene)
    } finally {
      r.setRenderTarget(saved)
    }
  }
  draw(dt, first = false, prepareOnly = false) {
    if (this.drive) {
      this.actorShadows?.off()
      return this.drive.draw()
    }
    const { world: W, camera: cam, light } = this
    const eye = cam.position,
      h = eye.y,
      wide = h > 12
    exposeWindows(eye, buildings, this.state.day)
    const indoor = h < 10 && inside(eye.x, eye.z, -0.358)
    this.frustum.setFromProjectionMatrix(
      this.cameraMatrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    const update = first || light.sun.shadow.needsUpdate
    W.pond.visible =
      this.frustum.intersectsBox(this.pondBox) &&
      (!indoor || (Math.abs(eye.x) < 11 && Math.abs(eye.z) < 27))
    pondSync(this, first)
    for (const o of this.groups) {
      const n = o.name
      let show = true
      if (!update) {
        if (n.startsWith('树林')) {
          if (h < 6 && indoor && n.includes('边界')) show = false
          if (h < 7 && indoor && n.includes('行道树')) show = false
        } else if (n.startsWith('6号楼') && /器材|发布厅|共享中庭|创意工区/.test(n)) {
          show = !wide && ((!indoor && eye.x < 10 && eye.z < 27) || indoor?.id === 'base')
        } else if (n.startsWith('5号楼') && /摇臂|会议与后期|设计与样衣/.test(n)) {
          show = !wide && ((!indoor && eye.x > -8.5 && eye.z < 32) || indoor?.id === 'crew')
        } else if (n.startsWith('3号楼') && /桌球|餐厅|下沉客厅|吧台|电竞房/.test(n)) {
          show = !wide && ((!indoor && eye.z > 12) || indoor?.id === 'club')
        }
      }
      o.visible = show
    }
    W.moveStreet?.(this.t, eye, indoor)
    W.updateRushes?.(this)
    W.updateCuts?.(this)
    W.updateBay?.(this)
    W.updatePrints?.(this)
    const emptyWalk = this.wander && !this.wander.cast
    if (!emptyWalk)
      this.population.display(
        this.t,
        cam,
        this.state,
        this.p,
        this.chatId,
        this.catLove,
        this.mode === 'meeting' ||
          this.mode === 'council' ||
          this.mode === 'stretch' ||
          !!this.breakShot ||
          !!this.tableMatch,
        this.mode === 'lunch' ? this.lunch.o : null,
        this.editShot?.person,
        this.stroll?.guest,
      )
    this.stroll?.drawGuest()
    if (this.mode === 'stops' && this.focus?.stroke && this.focus?.handset !== undefined) {
      const person = this.staff.find((o) => o.id === 'gao')
      showCase(person.actor, this.focus.stroke, this.t, this.p.settings.reduce, this.exhibitGuide?.mouth())
      W.shelfLight?.update(person.actor)
    } else W.shelfLight?.update(null)
    if (this.mode === 'groupPhoto') meetEyes(this.population.player[this.state.role], this.buddy?.actor)
    if (!emptyWalk && W.lighting && eye.x > 23 && eye.z < -8.77 && eye.z > -16.51 && h < 4.57) {
      const person = this.population.seated[12]
      if (person?.actor.group.visible) person.padProbes?.(W.lighting.uniforms.handPads.value)
    }
    this.editShot?.brackets()
    if (
      this.wander ||
      this.mode === 'stops' ||
      this.mode === 'tourIndex' ||
      this.editShot ||
      this.relay ||
      this.stroll ||
      this.stretch ||
      this.tableMatch
    )
      for (const token of this.population.tokens) token.visible = false
    const cleared = !!(this.focus?.compare || this.presetEye?.compare || this.scriptView?.cleanSet)
    // Keep the world, distant bridges, seating and gallery props in view.
    // Only the people pass (also used by the mirror and body shadows) changes.
    this.population.root.visible = !cleared && !emptyWalk && !this.bossCam?.emptySet
    if (cleared || this.clearSet) {
      for (const piece of W.screeningFurniture)
        piece.visible = !(cleared && !this.scriptView?.cleanSet && this.stopNo === 2)
      this.clearSet = cleared
    }
    if (this.mode === 'lunch') this.lunchPose(false)
    if (this.mode === 'stretch') this.stretchCast()
    this.breakShot?.draw()
    this.tableMatch?.draw()
    if (this.mode === 'meeting' || this.mode === 'council') this.meetingActors()
    if (this.unit?.house?.active) this.unit.house.seat()
    if (!__DEV__ || !this.disablePrune) castVisibility(this)
    light.update(this.t, cam)
    if (prepareOnly) return this.primeView()
    this.actorShadows?.draw(this)
    if (!this.editShot && !first && h < 10.64) for (const probe of W.autos) probe(this)
    if (!this.editShot && !first && W.displayCasts) for (const probe of W.displayCasts) probe.draw(this)
    if (h < 7 && eye.x > 1 && eye.z > 6) W.mirror?.(this)
    if (!this.editShot) this.district.update(this, indoor)
    const haze = this.scene.fog?.density
    // The orbit's long lens is set back 127 m to keep all three roofs in
    // view. Do not add an equivalent wall of haze to the ground camera.
    if (this.rooftops && haze != null) this.scene.fog.density = haze * 0.48
    try {
      if (!first) this.floorLight.draw()
      if (!first && (!__DEV__ || !this.disableRooms)) this.rooms.apply(this)
      this.composite()
    } finally {
      if (this.rooftops && haze != null) this.scene.fog.density = haze
      this.floorLight.state.x = 0
      this.rooms.restore()
    }
  }
  composite() {
    const r = this.renderer
    const view = this.filmScene ?? this.drive?.scene ?? this.scene
    if ((this.editShot || this.relay?.run.physical) && this.quality > 0 && !this.portraitFallback) {
      try {
        const model = (this.editShot || this.relay).focusModel()
        if (!this.depthPass) this.depthPass = optics(r)
        return this.depthPass.render(this, model)
      } catch (e) {
        r.setRenderTarget(null)
        this.closeOptics()
        this.portraitFallback = true
        if (__DEV__) console.warn('Close-up depth unavailable', e.message)
      }
    }
    const pitch = this.meet?.pitch
    const house = this.unit?.house
    const screening = house?.focusSubject()
    const subject =
      screening ||
      (pitch
        ? this.meet.team[this.meet.cursor]
        : this.mode === 'chat'
          ? this.speaker
          : this.mode === 'deskChat'
            ? this.deskMate
            : null)
    if (
      subject?.actor &&
      (pitch || screening ? this.quality > 0 : this.quality === 2 && this.camera.aspect > 0.802) &&
      !this.portraitFallback
    ) {
      try {
        const c = this.camera
        const face = subject.actor.focus().applyMatrix4(c.matrixWorldInverse)
        if (-face.z > 0.34) {
          if (!this.depthPass) this.depthPass = optics(r)
          const lens = clamp(
            10.125 / Math.tan((c.fov * PI) / 360),
            pitch ? (c.aspect < 0.95 ? 38 : 32) : screening ? 27 : 22,
            51,
          )
          return this.depthPass.render(this, {
            focus: Math.max(0.25, -face.z - 0.025),
            f: screening ? house.aperture() : pitch ? 1.474 : 1.994,
            lens,
          })
        }
      } catch (err) {
        r.setRenderTarget(null)
        this.closeOptics()
        this.portraitFallback = true
        if (__DEV__) console.warn('Portrait depth unavailable', err.message)
      }
    }
    if (this.mode === 'photo' && this.iris?.f) {
      try {
        if (!this.depthPass) this.depthPass = optics(r)
        return this.depthPass.render(this)
      } catch (err) {
        r.setRenderTarget(null)
        this.closeOptics()
        this.iris.f = 0
        this.showIris()
        if (__DEV__) console.warn('Depth view unavailable', err.message)
        this.hud.hint('显卡不支持景深预览，已恢复普通取景', 'camera')
      }
    }
    // For a shot review use the same colour transform on both screens.
    // The normal walking mode on small devices keeps its lower-cost path.
    const preview = !!this.wander?.finder && this.quality > 0
    if ((preview || this.linearDisplay || this.quality === 2) && this.fxPass !== false) {
      if (!this.fxPass) this.fxPass = diffusion(r) || false
      if (this.fxPass) return this.fxPass.render(view, this.camera, this.state.day, this)
    }
    r.render(view, this.camera)
  }
}
