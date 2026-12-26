// Sample playback only. No media requests, microphone or oscillators.
// The MP3 bank contains short, independently edited Sound effects.
import bank from './art/foley.json'
import { inside } from './space.js'
import { CompanionSteps } from './companion-steps.js'

const ramps = new WeakMap()
const clip = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x))
const rise = (x, low, high) => {
  const k = clip((x - low) / (high - low))
  return k * k * (3 - 2 * k)
}
function set(p, x, t, k = 0.067) {
  if (Math.abs(x - (ramps.get(p) ?? -100)) < 0.00074) return
  ramps.set(p, x)
  p.setTargetAtTime(x, t, k)
}
function unpack(str) {
  const raw = atob(str),
    data = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i)
  return data.buffer
}

export class LocationSound {
  constructor(g) {
    this.g = g
    this.samples = {}
    this.loops = {}
    this.onceNodes = new Set()
    this.errors = []
    this.played = 0
    this.lastHorn = -60
    this.lastHit = -1
    this.lastStep = 0
    this.companion = new CompanionSteps()
    this.started = false
    this.blocked = false
    this.disabled = false
    this.cut = false
    this.trip = null
    this.walkIndex = 0
    this.cycle = 0
    this.ready = null
    this.whenActive = (e) => {
      if (!e.isTrusted || document.hidden || !this.enabled || this.disabled) return
      if (e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey || e.repeat)) return
      if (e.type === 'keydown' && ['Digit0', 'Numpad0'].includes(e.code)) return
      if (!this.ctx || this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') this.unlock()
    }
    for (const k of ['keydown', 'pointerup', 'click'])
      window.addEventListener(k, this.whenActive, { capture: true, passive: true })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.hush()
      else if (this.enabled && this.ctx) this.unlock()
    })
    window.addEventListener('pagehide', () => this.hush())
  }
  get enabled() {
    return this.g.p.settings.sound !== false
  }
  toggle() {
    this.g.p.settings.sound = !this.enabled
    if (this.enabled) this.unlock()
    else this.hush()
    return this.enabled
  }
  hush() {
    this.g.exhibitGuide?.stop()
    this.companion.reset()
    if (!this.ctx || !this.gate) return
    const ctx = this.ctx
    this.cut = true
    for (const v of this.onceNodes) v.stop()
    this.onceNodes.clear()
    this.gate.gain.cancelScheduledValues(ctx.currentTime)
    this.gate.gain.setValueAtTime(0, ctx.currentTime)
    ramps.delete(this.gate.gain)
    if (ctx.state === 'running') ctx.suspend().catch(() => {})
  }
  unlock() {
    if (this.disabled || !this.enabled || document.hidden || this.g.lost) return
    try {
      if (!this.ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext
        if (!Audio) {
          this.disabled = true
          return
        }
        const ctx = (this.ctx = new Audio({ latencyHint: 'interactive' }))
        this.mix = ctx.createGain()
        this.acoustics = ctx.createBiquadFilter()
        this.acoustics.type = 'lowpass'
        this.acoustics.Q.value = -4
        this.acoustics.frequency.value = 15400
        this.space = ctx.createGain()
        this.space.gain.value = 0
        const wall = ctx.createDelay(0.5)
        wall.delayTime.value = 0.103
        const dull = ctx.createBiquadFilter()
        dull.type = 'lowpass'
        dull.frequency.value = 1570
        const recovery = ctx.createGain()
        recovery.gain.value = 0.286
        this.mix.connect(this.acoustics)
        this.mix.connect(wall)
        wall.connect(dull)
        dull.connect(recovery)
        recovery.connect(wall)
        dull.connect(this.space)
        this.space.connect(this.acoustics)
        this.gate = ctx.createGain()
        this.gate.gain.value = 0
        const protect = ctx.createDynamicsCompressor()
        protect.threshold.value = -10
        protect.ratio.value = 5
        protect.knee.value = 8
        protect.attack.value = 0.003
        protect.release.value = 0.187
        this.acoustics.connect(protect)
        protect.connect(this.gate)
        this.gate.connect(ctx.destination)
        this.ready = Promise.all(
          Object.entries(bank).map(async ([name, [length, data]]) => {
            try {
              const buffer = await ctx.decodeAudioData(unpack(data))
              const excess = Math.max(0, buffer.duration - length)
              // Browsers that honour the LAME trim already return exact PCM.
              const head = excess > 0.016 ? Math.min(excess, 0.04604) : 0
              this.samples[name] = { buffer, head, end: Math.min(buffer.duration, length + head) }
            } catch {
              this.errors.push(name)
            }
          }),
        ).then(() => {
          this.started = Object.keys(this.samples).length > 0
          if (!this.started) this.disabled = true
          if (this.started && this.enabled && !document.hidden) this.update(0)
        })
      }
      this.cut = false
      if (this.pendingPlay) return
      this.pendingPlay = this.ctx
        .resume()
        .then(() => {
          this.blocked = false
          if (this.cut || !this.enabled || document.hidden) this.hush()
          else this.update(0)
        })
        .catch(() => {
          this.blocked = true
        })
        .finally(() => {
          this.pendingPlay = null
        })
    } catch {
      this.disabled = true
    }
  }
  onAir() {
    return this.started && this.enabled && !document.hidden && this.ctx.state === 'running' && !this.cut
  }
  loop(name, volume, rate = 1, pan = 0) {
    const ctx = this.ctx,
      cue = this.samples[name]
    if (!cue) return
    let layer = this.loops[name]
    if (!layer) {
      if (volume < 0.001) return
      const player = ctx.createBufferSource(),
        gain = ctx.createGain(),
        position = ctx.createStereoPanner()
      player.buffer = cue.buffer
      player.loop = true
      player.loopStart = cue.head
      player.loopEnd = cue.end
      player.playbackRate.value = rate
      gain.gain.value = 0
      player.connect(position)
      position.connect(gain)
      gain.connect(this.mix)
      player.start(0, cue.head)
      layer = this.loops[name] = { player, gain, position, level: 0, rate }
    }
    const t = ctx.currentTime
    layer.live = this.cycle
    layer.level = volume
    layer.rate = rate
    set(layer.gain.gain, volume, t, volume > 0.01 ? 0.105 : 0.074)
    set(layer.position.pan, pan, t, 0.075)
    set(layer.player.playbackRate, rate, t, 0.035)
  }
  play(name, volume = 0.42, rate = 1, pan = 0) {
    const cue = this.samples[name]
    if (!cue || !this.onAir() || this.onceNodes.size >= 19) return
    const ctx = this.ctx,
      s = ctx.createBufferSource(),
      gain = ctx.createGain()
    s.buffer = cue.buffer
    s.playbackRate.value = clip(rate, 0.37, 2.72)
    gain.gain.value = volume
    s.connect(gain)
    if (pan) {
      const point = ctx.createStereoPanner()
      gain.connect(point)
      point.pan.value = clip(pan, -1, 1)
      point.connect(this.mix)
    } else gain.connect(this.mix)
    s.start(0, cue.head)
    this.played++
    this.onceNodes.add(s)
    s.onended = () => this.onceNodes.delete(s)
    return s
  }
  shade(frequency, echo) {
    const t = this.ctx.currentTime
    set(this.acoustics.frequency, frequency, t, 0.118)
    set(this.space.gain, echo, t, 0.152)
  }
  update(dt) {
    if (!this.ctx || !this.started || !this.g.state || !this.g.hud) return
    if (!this.enabled || document.hidden) {
      if (!this.cut) this.hush()
      return
    }
    if (!this.onAir()) return
    const g = this.g,
      d = g.drive
    const muted = d?.paused || g.lost
    const editing = !!g.unit?.audio
    const quiet = !d && !editing && !['play', 'photo', 'deskChat', 'chat', 'desk'].includes(g.mode)
    set(this.gate.gain, muted ? 0 : quiet ? 0.311 : 0.696, this.ctx.currentTime, muted ? 0.015 : 0.089)
    this.cycle++
    if (muted || d || editing || g.mode !== 'play' || g.flight || g.trip) this.companion.reset()
    if (!muted) {
      if (d) this.road(d)
      else if (g.mode === 'desk') {
        this.shade(14400, 0.043)
        this.loop('inside', 0.13, 0.924)
      } else if (editing) this.shade(17360, 0)
      else this.campus(dt)
    }
    for (const lane of Object.values(this.loops)) {
      if (lane.live === this.cycle || lane.level === 0) continue
      set(lane.gain.gain, 0, this.ctx.currentTime, 0.098)
      lane.level = 0
    }
  }
  road(d) {
    const g = this.g,
      h = g.chassis
    const rain = g.state.day === 2 && !d.gala
    const place = g.camera.position,
      high = Math.max(0, place.y + 4.2)
    const overpass = h.route.tunnel(h.s, 13)
    const interior = h.driver
    if (d.air) {
      const air = d.air
      const speed = air.velocity.length(),
        above = rise(high, 9, 167)
      this.shade(16700 - above * 4300, 0.061)
      this.loop('city', 0.174 + 0.105 * above, 0.989 + 0.094 * rise(speed, 4, 36))
      this.loop('water', 0.443 / (1 + 0.038 * high), 1.06 - 0.142 * above)
      this.loop('rain', rain ? 0.413 : 0, 0.929)
      let closest = Infinity,
        pan = 0
      const v = g.camera.matrixWorld.elements
      for (const o of g.district.ships.ships) {
        const p = o.pose
        if (o.boat.model !== 0 || p.x == null) continue
        const dx = p.x - place.x,
          dz = p.z - place.z
        const range = Math.hypot(dx, high, dz)
        if (range < closest) {
          closest = range
          pan = clip((v[0] * dx + v[8] * dz) / range, -0.81, 0.81)
        }
      }
      if (g.t - this.lastHorn > 43 && closest < 129) {
        this.lastHorn = g.t
        const level = 0.131 + 0.186 * (1 - closest / 129)
        this.play('horn', level, 1, pan)
      }
    } else {
      const v = Math.abs(h.speed)
      const road = rise(v, 0.31, 37.28),
        inside = interior ? 0.774 : 1
      const rev = h.rpm,
        throttle = h.throttle
      const load = (0.71 + 0.336 * throttle) * (1 - 0.26 * rise(h.shiftTime, 0.015, 0.116))
      const frequency = 54.2 + 221.6 * clip(rev - 0.137)
      const factor = rise(frequency, 65, 136)
      this.loop('idle', Math.sqrt(1 - factor) * 0.496 * inside, clip(frequency / 54, 0.886, 2.35), -0.042)
      this.loop(
        'rev',
        Math.sqrt(factor) * load * 0.741 * inside,
        clip(frequency / 193, 0.415, 1.434),
        -0.042,
      )
      this.loop('road', (0.131 + 0.338 * road) * rise(v, 0, 4.62), 0.789 + 0.412 * road)
      const brake = rise(v, 4, 24) * Math.max(h.handbrake, rise(Math.abs(h.slip), 0.107, 0.274))
      this.loop('friction', brake * 0.413, 0.823 + road * 0.351, clip(h.steer * 2.13, -0.81, 0.81))
      this.loop('rain', rain ? 0.45 * (1 - overpass) : 0, 1)
      this.loop('city', (0.137 + 0.032 * road) * (1 - overpass), 0.938)
      const wet = g.vehicle.wetGlass,
        stroke = wet.sprayer.phase.value
      if (this.previous === h) {
        if (h.hits > this.lastHit)
          this.play('bump', 0.341 + road * 0.332, 1 - 0.163 * road, h.side > 0 ? 0.33 : -0.33)
        if (this.gear !== h.gear && h.gear > 1) this.play('change', interior ? 0.168 : 0.091, 1.32, 0.104)
        if (this.wiping && wet.enabled && stroke < this.phase - 0.31) this.play('wiper', 0.188, 1.16, 0.199)
      }
      this.shade(interior ? 2435 + 1171 * road : 15200 - 2206 * overpass, 0.013 + overpass * 0.533)
      this.phase = stroke
      this.wiping = wet.enabled
    }
    this.previous = d.air ? null : h
    this.gear = h.gear
    this.lastHit = h.hits
  }
  campus(dt) {
    const g = this.g,
      state = g.state
    const room = !g.flight && inside(state.x, state.z, -0.22)
    const inRoom = !!room
    const outdoors = inRoom ? 0.128 : 1
    const rain = state.day === 2
    this.shade(inRoom ? 11750 : 16170, inRoom ? 0.123 : 0.027)
    this.loop('leaves', rain ? 0 : 0.263 * outdoors)
    this.loop('rain', rain ? 0.366 * outdoors : 0)
    this.loop('inside', inRoom ? 0.167 : 0, 0.948)
    this.loop('city', 0.104 * outdoors, 0.93)
    if (g.trip !== this.trip) {
      if (this.slideSource) this.slideSource.stop()
      this.slideSource = null
      this.trip = g.trip
      if (this.trip?.slide) this.slideSource = this.play('slide', 0.518, 3.084 / this.trip.duration)
    }
    if (!g.flight && !g.trip && g.mode === 'play' && dt > 0) {
      const step = Math.floor(g.gait / Math.PI + 0.26)
      if (!g.jump) {
        if (this.jumping) this.play('bump', 0.186, 1.41)
        else if (g.walking && step !== this.lastStep) {
          const n = this.walkIndex++ % 4
          this.play(
            'heel' + n,
            [0.229, 0.162, 0.209, 0.186][n] * clip(g.speed * 0.419, 0.57, 1.479),
            0.88 + 0.051 * g.speed,
            n % 2 ? 0.1 : -0.1,
          )
        }
      }
      this.jumping = g.jump > 0.04
      this.lastStep = step
      const shoe = this.companion.advance(g.buddy, state, g.camera.rotation.y)
      if (shoe) this.play(shoe.name, shoe.volume, shoe.rate, shoe.pan)
    }
  }
}
