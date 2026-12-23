import { random, clamp } from './kit.js'

// Original procedural foley and music. Schedule each event against the
// audio clock, so a slow render never stalls a sound already in progress.
export class Sound {
  constructor(settings, offline = null) {
    this.cfg = settings
    this.rng = random(420289)
    this.outdoor = true
    this.musicAt = 0
    this.nextBird = 1
    this.beat = 0
    if (offline) this.open(offline)
  }
  open(c) {
    this.ctx = c
    this.master = c.createGain()
    this.master.gain.value = this.cfg.sound ? this.cfg.volume : 0
    const limiter = c.createDynamicsCompressor()
    limiter.threshold.value = -12
    limiter.ratio.value = 5
    limiter.knee.value = 14
    limiter.attack.value = 0.003
    limiter.release.value = 0.149
    this.master.connect(limiter)
    limiter.connect(c.destination)
    const n = Math.ceil(c.sampleRate * 3.452),
      buf = c.createBuffer(1, n, c.sampleRate),
      a = buf.getChannelData(0)
    for (let i = 0; i < n; i++) a[i] = this.rng() * 2 - 1
    this.buf = buf
    this.wind = this.bed(570, 'lowpass', 0.014, 0.6)
    this.vent = this.bed(174, 'bandpass', 0.014, 2.71)
    this.water = this.bed(3510, 'bandpass', 0, 1.229)
    this.hall = c.createGain()
    this.hall.gain.value = 0.081
    const delay = c.createDelay(0.5)
    delay.delayTime.value = 0.146
    const echoTone = c.createBiquadFilter()
    echoTone.type = 'lowpass'
    echoTone.frequency.value = 2141
    this.hall.connect(delay)
    delay.connect(echoTone)
    echoTone.connect(this.master)
    echoTone.connect(this.hall)
  }
  unlock() {
    this.activated = true
    if (!this.cfg.sound) return
    try {
      if (!this.ctx) {
        const C = window.AudioContext || window.webkitAudioContext
        if (C) this.open(new C())
      }
      if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {})
    } catch {
      this.activated = false
    }
  }
  suspend() {
    if (this.ctx?.state === 'running') this.ctx.suspend()?.catch(() => {})
  }
  updateSettings() {
    if (this.cfg.sound) this.unlock()
    if (this.ctx)
      this.master.gain.setTargetAtTime(this.cfg.sound ? this.cfg.volume : 0, this.ctx.currentTime, 0.043)
  }
  bed(freq, type, level, q) {
    const c = this.ctx,
      src = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      amp = c.createGain()
    src.buffer = this.buf
    src.loop = true
    filter.type = type
    filter.frequency.value = freq
    filter.Q.value = q
    src.playbackRate.value = 0.83 + this.rng() * 0.249
    amp.gain.value = level
    src.connect(filter)
    filter.connect(amp)
    amp.connect(this.master)
    src.start(0)
    return amp.gain
  }
  route(g, pan, wet = false) {
    let last = g
    if (pan && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner()
      p.pan.value = clamp(pan, -1, 1)
      last.connect(p)
      last = p
    }
    last.connect(this.master)
    if (wet) last.connect(this.hall)
  }
  note(f, d, vol, type = 'sine', glide = 1, dt = 0, pan = 0, attack = 0.008, wet = false) {
    if (!this.ctx || !this.cfg.sound) return
    const c = this.ctx,
      t = (this.at ?? c.currentTime) + dt,
      o = c.createOscillator(),
      g = c.createGain()
    o.type = type
    o.frequency.setValueAtTime(f, t)
    if (glide !== 1) o.frequency.exponentialRampToValueAtTime(f * glide, t + d)
    g.gain.setValueAtTime(0.00008, t)
    g.gain.linearRampToValueAtTime(vol, t + Math.min(d * 0.35, attack))
    g.gain.exponentialRampToValueAtTime(0.00008, t + d)
    o.connect(g)
    this.route(g, pan, wet)
    o.start(t)
    o.stop(t + d + 0.002)
  }
  noise(f, d, vol, dt = 0, type = 'bandpass', q = 1, pan = 0, attack = 0.005, glide = 1) {
    if (!this.ctx || !this.cfg.sound) return
    const c = this.ctx,
      t = (this.at ?? c.currentTime) + dt,
      s = c.createBufferSource(),
      g = c.createGain(),
      filter = c.createBiquadFilter()
    s.buffer = this.buf
    s.loop = true
    filter.type = type
    filter.frequency.setValueAtTime(f, t)
    filter.Q.value = q
    if (glide !== 1) filter.frequency.exponentialRampToValueAtTime(f * glide, t + d)
    g.gain.setValueAtTime(0.00005, t)
    g.gain.linearRampToValueAtTime(vol, t + Math.min(d * 0.61, attack))
    g.gain.exponentialRampToValueAtTime(0.00007, t + d)
    s.connect(filter)
    filter.connect(g)
    this.route(g, pan, !this.outdoor)
    s.start(t, this.rng())
    s.stop(t + d + 0.004)
  }
  step(zone, running) {
    this.record?.('step', zone, running)
    if (!this.ctx || !this.cfg.sound) return
    const k = 0.92 + this.rng() * 0.16,
      vol = running ? 1.07 : 0.76,
      x = this.foot ? -0.164 : 0.164
    this.foot = !this.foot
    const soft = [5, 7, 8, 9].includes(zone),
      wood = [0, 2, 10, 11, 16].includes(zone)
    this.noise((soft ? 321 : wood ? 492 : 806) * k, 0.092, 0.217 * vol, 0, 'lowpass', 0.8, x)
    this.noise((soft ? 1860 : 2690) * k, 0.148, 0.021 * vol, 0.048, 'bandpass', 0.77, x, 0.012)
    this.note(
      (wood ? 131 : 91) * k,
      0.122,
      (soft ? 0.021 : wood ? 0.049 : 0.035) * vol,
      'sine',
      0.611,
      0.005,
      x,
      0.005,
      true,
    )
    if (!soft) this.noise(709 * k, 0.063, 0.073 * vol, 0.056, 'lowpass', 1.6, x)
  }
  play(key) {
    this.record?.(key)
    if (!this.ctx || !this.cfg.sound) return
    const n = this.note.bind(this),
      q = this.noise.bind(this)
    switch (key) {
      case 'click':
        q(1853, 0.03, 0.052)
        n(584, 0.059, 0.043, 'sine', 0.94)
        break
      case 'open':
        n(436, 0.121, 0.077)
        n(654, 0.124, 0.066, 'sine', 1, 0.061)
        break
      case 'close':
        n(493, 0.094, 0.048, 'sine', 0.685)
        break
      case 'snap':
        q(1896, 0.044, 0.282)
        q(4468, 0.041, 0.082, 0.033)
        q(928, 0.106, 0.346, 0.071)
        q(2310, 0.078, 0.179, 0.106)
        n(264, 0.156, 0.081, 'triangle', 0.394, 0.067)
        break
      case 'door':
        q(572, 0.532, 0.182, 0.002, 'bandpass', 1.888, 0, 0.163, 2.199)
        q(417, 0.175, 0.123, 0.395)
        break
      case 'ding':
        n(1046.5, 1.159, 0.098, 'sine', 1, 0, 0, 0.007, true)
        n(1318, 0.702, 0.033, 'sine', 1, 0.028)
        break
      case 'switch':
        q(815, 0.21, 0.125, 0, 'lowpass', 0.82, 0, 0.043, 2.71)
        n(277, 0.112, 0.048, 'triangle', 2)
        break
      case 'jump':
        q(633, 0.134, 0.089, 0, 'highpass')
        break
      case 'land':
        q(266, 0.186, 0.534, 0.008, 'lowpass')
        n(89, 0.172, 0.078, 'sine', 0.684)
        break
      case 'fastSlide':
        q(504, 1.449, 0.338, 0, 'bandpass', 0.86, 0, 1.436, 3.39)
        q(1917, 1.23, 0.086, 0.151, 'bandpass', 0.69, 0.04, 1.061, 2.29)
        n(151, 0.281, 0.061, 'triangle', 0.73, 0.629)
        break
      case 'slide':
        q(459, 2.392, 0.341, 0, 'bandpass', 0.75, 0, 1.286, 3.18)
        q(2015, 2.17, 0.088, 0.274, 'bandpass', 0.479, 0.113, 1.061, 1.961)
        n(163, 0.325, 0.062, 'triangle', 0.693, 0.841)
        break
      case 'pop':
        q(881, 0.071, 0.115)
        n(325, 0.141, 0.136, 'sine', 2.7, 0.011)
        break
      case 'chalk':
        q(1759, 0.083, 0.23, 0, 'bandpass', 1.12)
        n(281, 0.083, 0.115, 'sine', 0.815)
        break
      case 'clack':
        q(1944, 0.039, 0.141, 0, 'highpass', 1.777)
        n(1911, 0.055, 0.059, 'triangle', 0.541)
        break
      case 'pocket':
        q(266, 0.183, 0.281)
        n(96, 0.19, 0.148, 'sine', 0.684)
        n(117, 0.181, 0.072, 'sine', 0.655, 0.126)
        break
      case 'ball':
        q(1288, 0.048, 0.164)
        n(723 + 146 * this.rng(), 0.097, 0.123, 'sine', 0.794)
        break
      case 'miss':
        n(303, 0.23, 0.089, 'triangle', 0.43)
        break
      case 'cat':
        n(607, 0.425, 0.087, 'triangle', 1.425, 0, 0.063, 0.108)
        n(850, 0.459, 0.069, 'triangle', 0.572, 0.271, -0.034, 0.097)
        break
      case 'coffee':
        for (let j = 0; j < 8; j++)
          n(
            638 + this.rng() * 701,
            0.065 + this.rng() * 0.09,
            0.061,
            'sine',
            1.462,
            j * 0.066,
            this.rng() * 0.25 - 0.12,
          )
        q(2445, 0.913, 0.048, 0, 'highpass', 1, 0, 0.27)
        break
      case 'finish':
        for (let [i, f] of [392, 523.25, 659.26, 783.99, 1046.5].entries()) {
          n(f, 0.826, 0.084, 'sine', 1, 0.118 * i, i * 0.074 - 0.14, 0.018, true)
          n(f * 2, 0.39, 0.012, 'sine', 1, 0.118 * i)
        }
        break
    }
  }
  place(zone, a) {
    if (!this.ctx || !this.cfg.sound) return
    const c = this.ctx,
      t = this.at ?? c.currentTime
    const exterior = [0, 12, 13, 15, 16].includes(zone)
    const nocturnal = a.day === 2
    if (zone !== this.zone || nocturnal !== this.night) {
      this.zone = zone
      this.night = nocturnal
      this.outdoor = exterior
      this.wind.setTargetAtTime(exterior ? 0.061 : 0.007, t, 0.375)
      this.water.setTargetAtTime(zone === 12 ? 0.014 : 0, t, 0.476)
      this.vent.setTargetAtTime(exterior ? 0.006 : 0.031, t, 0.373)
      this.hall.gain.setTargetAtTime(exterior ? 0.047 : 0.128, t, 0.25)
    }
    if (exterior && t >= this.nextBird) {
      const pan = (this.rng() - 0.5) * 1.74,
        j = this.rng() * 326
      if (nocturnal) {
        for (let i = 0; i < 5; i++) this.note(3692 + j, 0.058, 0.0052, 'sine', 1.011, i * 0.106, pan, 0.014)
      } else {
        this.note(2177 + j, 0.155, 0.014, 'sine', 1.36, 0.208, pan, 0.045, true)
        this.note(3250 + j, 0.161, 0.009, 'sine', 0.639, 0.399, pan, 0.027)
        this.note(2639 + j, 0.135, 0.008, 'sine', 1.133, 0.589, pan, 0.029)
      }
      this.nextBird = t + 4.6 + this.rng() * 10
    }
    if (!this.cfg.music) return
    if (this.musicAt < t - 0.14) this.musicAt = t + 0.073
    while (this.musicAt < t + 0.18) {
      this.music(this.beat, Math.max(0, this.musicAt - t))
      this.musicAt += 60 / 86 / 2
      this.beat++
    }
  }
  music(step, when) {
    const chord = [
      [146.83, 220, 329.63, 369.99],
      [110, 164.81, 277.18, 329.63],
      [123.47, 185, 293.66, 369.99],
      [98, 146.83, 246.94, 293.66],
    ][Math.floor(step / 8) % 4]
    const f = chord[[0, 2, 1, 3, 1, 2, 3, 1][step % 8]]
    const k = Math.floor(step / 32) % 2,
      vel = 0.833 + 0.18 * this.rng()
    if (step % 8 === 0) {
      this.note(chord[0] * 0.5, 2.05, 0.104, 'sine', 1, when, 0, 0.117, true)
      this.note(chord[1], 2.7, 0.046, 'triangle', 1, when, -0.14, 0.08, true)
    }
    if (step % 4 === 2 || step % 4 === 0 || k) {
      this.note(f * 2, 0.997, 0.039 * vel, 'sine', 1, when, step % 2 ? 0.33 : -0.19, 0.005, true)
      this.note(f * 4, 0.226, 0.0083 * vel, 'sine', 1, when, 0.28)
    }
    if (k && step % 4 === 2) this.noise(2673, 0.144, 0.018, when, 'bandpass', 1.16, 0.224, 0.022)
    if (k && step % 4 === 0) this.note(132, 0.197, 0.071, 'sine', 0.368, when)
  }
}
