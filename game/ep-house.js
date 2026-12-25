import { T, PI, V, texture, canvas, clamp } from './kit.js'
import { plantSoles } from './seating.js'
import { lapHands } from './hands.js'
import { stowKit } from './detail-level.js'
import { speak, mouthCue } from './expression.js'

const atZ = [1, 3, 0, 4].map((i) => 37.698 + 0.762 * i)
const ease = (u) => {
  u = clamp(u, 0, 1)
  return u * u * (3 - 2 * u)
}
export class House {
  constructor(g, notes, feed) {
    this.g = g
    this.notes = notes
    this.actors = notes.map(([id]) => g.staff[id])
    this.count = 0
    this.t = g.t
    this.speaker = -1
    this.center = false
    this.target = this.from = this.moved = 0
    this.duration = 0
    this.home = g.world.screen
    const tex = (this.tex = texture(feed))
    tex.minFilter = T.LinearFilter
    tex.generateMipmaps = false
    this.surface = canvas(feed.width, feed.height)
    this.ctx = this.surface.getContext('2d', { alpha: false })
    this.active = false
  }
  dispose() {
    this.home.mat.map = this.home.home
    this.tex.dispose()
    for (const a of this.actors) {
      stowKit(a.actor, false)
      a.speech = null
    }
  }
  reaction(i) {
    this.speaker = i
    this.mark = this.t
    if (i >= 0) speak(this.actors[i], this.notes[i][1], this.t)
  }
  // The fifth chair is between the camera operator and the editor. Keep a
  // small lead for the viewer's eyes before either neighbour looks back.
  gaze(delay = 0) {
    if (!this.duration) return this.target
    const u = ease((this.t - this.moved - delay) / this.duration)
    return this.from + (this.target - this.from) * u
  }
  watch(center, side = 0) {
    this.center = center
    const target = center ? side : 0
    if (target === this.target) return
    this.from = this.gaze()
    this.moved = this.t
    this.duration = !center || this.g.p.settings.reduce ? 0 : 0.41 + 0.224 * Math.abs(target - this.from)
    this.target = target
  }
  get turning() {
    return !!this.duration && this.t - this.moved < this.duration + 0.51
  }
  seat() {
    if (!this.active) return
    const t = this.t
    for (const token of this.g.population.tokens) token.visible = false
    for (let i = 0; i < this.actors.length; i++) {
      const member = this.actors[i],
        actor = member.actor,
        { look, group, b } = actor
      const a = atZ[i] - 39.242
      const talk = this.speaker === i
      const f = t * 1.445 + i * 3.834
      const scale = look.tall
      const speech = talk ? clamp(((member.speech?.end ?? this.mark + 5) - t) * 3.2, 0, 1) : 0
      const focus = this.center && i < 2 ? ease((this.gaze(0.34) * Math.sign(a) - 0.21) / 0.79) : 0
      const turn =
        this.speaker < 0
          ? -a * 0.234 - Math.sign(a) * 1.03 * focus
          : clamp(talk ? (a > 0 ? -0.33 : 0.33) : (atZ[this.speaker] - atZ[i]) * 0.683, -0.94, 0.94)
      group.visible = true
      group.position.set(-26.515, 0.004, atZ[i])
      group.rotation.set(0, -PI / 2 + 0.121 * turn, 0)
      stowKit(actor, true)
      actor.pose(t, 0, 0, -Math.sign(a) * focus, speech, {
        handsFree: true,
        focus,
        cue: mouthCue(member, t, speech),
      })
      b.root.position.set(0.007 * Math.sin(f), 0.549 / scale, -0.016)
      b.root.rotation.set(0.02, 0, 0)
      b.spine.rotation.set(0.074 + 0.012 * Math.cos(f), 0.283 * turn, 0.015 * Math.cos(f * 1.089))
      b.head.rotation.set(
        (this.speaker < 0 ? -0.208 + 0.14 * focus : -0.079) +
          0.033 * Math.sin(f * 1.1) +
          0.04 * speech * Math.sin(6.1 * t),
        0.598 * turn + 0.044 * Math.cos(f * 0.921),
        0.023 * Math.sin(f),
      )
      plantSoles(b, scale, 0, actor.feet)
      lapHands(b, look, i, f, speech * (0.451 + 0.259 * Math.sin(f * 3.1)), false)
      actor.shadow.position.y = 0.018
    }
  }
  frame(feed, at) {
    const { g, surface, ctx } = this
    this.tex.image = feed
    this.tex.needsUpdate = true
    const { width: w, height: h } = surface
    const time = g.t,
      previous = g.scriptView
    const i = this.speaker
    // Dolly toward the actual screen rectangle, then replace the last
    // few pixels of the bezel with the unfiltered source. This protects
    // the cut itself from double tonemapping and lens effects.
    const slide = ease((at - 0.481) / 2.538)
    let eye, aim, fov
    if (i < 0 && this.center) {
      const turn = this.gaze()
      const u = Math.abs(turn)
      const sway = this.g.p.settings.reduce ? 0 : 0.009 * Math.sin(this.t * 1.724)
      // A small lean forward clears the back of the chair on either side.
      eye = V(-26.534 - 0.312 * u, 1.253 - u * 0.037 + sway, 39.222 + turn * 0.034)
      const heading = 1.869 * turn
      aim = V(eye.x - Math.cos(heading), eye.y + 0.146 - u * 0.217, eye.z + Math.sin(heading))
      fov = 77.55 - 20.65 * u
    } else if (i < 0) {
      const x = -24.18 - 1.923 * slide
      const f = (360 / PI) * Math.atan(0.9555 / (28.204 + x))
      eye = V(x, 1.918 - 0.327 * slide, 39.242 - 0.16 * (1 - slide))
      aim = V(-28.204, 1.591 - 0.129 * (1 - slide), 39.242)
      fov = f * (1.756 - 0.756 * slide)
    } else {
      const z = atZ[i],
        away = z < 39.242 ? 1 : -1,
        q = ease((this.t - this.mark) / 5.3)
      eye = V(-28.034 + q * 0.128, 1.26 + 0.02 * q, z + away * (0.531 - 0.129 * q))
      aim = V(-26.532, 1.11, z)
      fov = 35.75 - 2.41 * q
    }
    g.scriptView = g.lookBetween(eye, aim, fov)
    g.t = this.t
    this.home.mat.map = this.tex
    this.active = true
    try {
      g.cameraPose(0, true)
      g.draw(0)
      ctx.drawImage(g.el, 0, 0, w, h)
    } finally {
      this.active = false
      this.home.mat.map = this.home.home
      g.t = time
      g.scriptView = previous
    }
    if (i < 0 && !this.center && at > 2.417) {
      ctx.globalAlpha = ease((at - 2.417) / 0.602)
      ctx.drawImage(feed, 0, 0, w, h)
      ctx.globalAlpha = 1
    }
  }
}
