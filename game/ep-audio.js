// A short location mix is shared by the trim preview, screening and movie.
// All sources are the game's existing Sound foley; no microphone or network.
import bank from './art/foley.json'
import { frameRate, totalFrames } from './episode-spec.js'
import { shotIn, startOf } from './ep-splice.js'
const rate = 48000
const decoded = new Map()
async function cue(ctx, name) {
  if (!decoded.has(name)) {
    decoded.set(
      name,
      (async () => {
        const [len, b64] = bank[name]
        const raw = atob(b64),
          v = new Uint8Array(raw.length)
        for (let i = 0; i < raw.length; i++) v[i] = raw.charCodeAt(i)
        const buffer = await ctx.decodeAudioData(v.buffer)
        const excess = buffer.duration - len
        const head = excess > 0.016 ? Math.min(excess, 0.04604) : 0
        return { buffer, head, end: Math.min(buffer.duration, len + head) }
      })(),
    )
  }
  return decoded.get(name)
}
function sheet(ep, d) {
  const [a, b, c, z, end] = [0, 1, 2, 3, 4].map((i) => startOf(d, i) / frameRate)
  const bed = d.sound === 1 ? 1 : 0.634
  const tactile = d.sound === 1 ? 0.84 : 1.47
  const result = []
  const add = (name, t, gain, tempo = 1, pan = 0, stop = null, tail = 0, lead = 0.01, offset = 0) => {
    if (t > end || (stop !== null && stop <= 0)) return
    result.push({ name, t, gain, tempo, pan, stop, tail, lead, offset })
  }
  add('inside', 0, 0.445 * bed, 0.941, 0, c + 0.17, 0.48, 0.24)
  if (shotIn(ep, d, 0).rig === 0) {
    add('leaves', 0, 0.51 * bed, 1.024, -0.17, b * 0.636, 0.362, 0.166)
    add('city', 0, 0.357 * bed, 0.985, 0.13, b * 0.678, 0.25, 0.153)
    const open = b * 0.324
    add('button', open - 0.081, 0.236 * tactile, 1.24, -0.17)
    add('friction', open, 0.313 * tactile, 1.16, -0.014, Math.min(b, open + 0.889), 0.186, 0.089)
    for (let i = 0; i < 6; i++) {
      const at = a + 0.209 + i * 0.412
      if (at < b - 0.28)
        add('heel' + (i % 4), at, 0.185 * tactile, 1.06 + 0.039 * Math.sin(2.3 * i), i % 2 ? 0.134 : -0.123)
    }
  } else add('light', 0.169, 0.355 * tactile, 0.89, -0.05)
  add('change', b - 0.096, 0.622 * tactile, 0.973, 0.151)
  add('friction', b + (c - b) * 0.295, 0.215 * tactile, 0.842, -0.22, c - 0.046, 0.206, 0.125)
  add('button', c - 0.288, 0.253 * tactile, 1.22, -0.151)
  add('lock', c - 0.12, (d.join === 1 ? 0.727 : 0.558) * tactile, 0.844, 0.02)
  add('water', c - 0.471, 0.548 * bed, 0.906, -0.064, end, 0.61, 0.617)
  add('city', c - 0.264, 0.435 * bed, 0.803, 0.113, end, 0.354, 0.346, 3.9)
  add('road', c + 0.14, 0.203 * tactile, 0.816, -0.111, z + 0.061, 0.469, 0.41)
  if (shotIn(ep, d, 2).day === 2 || shotIn(ep, d, 3).day === 2) {
    add('rain', c, 0.266 * bed, 0.986, 0.27, end, 0.41, 0.375)
  }
  add('bump', z - 0.114, 0.229 * tactile, 0.784, -0.202)
  add('horn', z + (end - z) * 0.197, 0.307 * bed, 0.977, 0.282, end - 0.019, 0.463, 0.126)
  return result
}
export async function mixTrack(ep, d) {
  if (!d.sound) return null
  const Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext
  if (!Offline) return null
  const length = (totalFrames(d) * rate) / frameRate,
    seconds = length / rate
  const ctx = new Offline(2, length, rate)
  const mix = ctx.createGain()
  mix.gain.value = 1
  mix.connect(ctx.destination)
  await Promise.all(
    sheet(ep, d).map(async (item) => {
      const { name, t, gain, tempo, pan, stop, lead, tail, offset } = item
      const { buffer, head, end } = await cue(ctx, name)
      const o = ctx.createBufferSource(),
        amp = ctx.createGain()
      o.buffer = buffer
      o.playbackRate.value = tempo
      if (stop !== null) {
        o.loop = true
        o.loopStart = head
        o.loopEnd = end
      }
      const begin = Math.max(0, t),
        finish = Math.min(seconds, stop ?? t + (end - head - offset) / tempo)
      if (finish - begin < 0.005) return
      const attack = Math.min((finish - begin) * 0.35, lead),
        release = Math.min((finish - begin) * 0.53, Math.max(0.03, tail))
      amp.gain.setValueAtTime(0, begin)
      amp.gain.linearRampToValueAtTime(gain, begin + attack)
      amp.gain.setValueAtTime(gain, finish - release)
      amp.gain.linearRampToValueAtTime(0, finish)
      o.connect(amp)
      if (pan && ctx.createStereoPanner) {
        const stereo = ctx.createStereoPanner()
        stereo.pan.value = pan
        amp.connect(stereo)
        stereo.connect(mix)
      } else amp.connect(mix)
      o.start(begin, head + offset + (begin - t) * tempo)
      o.stop(finish)
    }),
  )
  const b = await ctx.startRendering()
  let peak = 0.0001,
    total = 0
  for (let n = 0; n < 2; n++) {
    const v = b.getChannelData(n)
    for (let i = 0; i < v.length; i++) {
      peak = Math.max(peak, Math.abs(v[i]))
      total += v[i] * v[i]
    }
  }
  const rms = Math.sqrt(total / (2 * length)),
    scale = Math.min(4.21, 0.821 / peak, 0.092 / Math.max(0.001, rms))
  for (let n = 0; n < 2; n++) {
    const v = b.getChannelData(n)
    for (let i = 0; i < v.length; i++) v[i] *= scale
  }
  return b
}
export class Audition {
  constructor(g) {
    this.g = g
    this.pending = null
    this.src = null
    this.last = -1
  }
  get enabled() {
    return this.g.sound.onAir()
  }
  prepare(ep, d) {
    const key = [d.cuts.flat(), d.ids, d.sound, d.join].join('.')
    if (key !== this.key) {
      this.hush()
      this.key = key
      this.buffer = null
      this.failed = false
      this.pending = mixTrack(ep, d)
        .then((b) => {
          if (this.key === key) this.buffer = b
          return b
        })
        .catch(() => {
          if (this.key === key) this.failed = true
          return null
        })
    }
    return this.pending
  }
  hush() {
    const ctx = this.g.sound.ctx
    if (this.src) {
      const o = this.src
      this.src = null
      this.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.008)
      o.stop(ctx.currentTime + 0.025)
    }
  }
  update(t, play) {
    const ctx = this.g.sound.ctx
    if (!play || !this.enabled || !this.buffer || t >= this.buffer.duration) return this.hush()
    if (this.src) {
      const elapsed = ctx.currentTime - this.start
      if (Math.abs(t - elapsed) < 0.165) return
      this.hush()
    }
    const p = ctx.createBufferSource(),
      gain = ctx.createGain()
    p.buffer = this.buffer
    gain.gain.value = 0
    p.connect(gain)
    gain.connect(this.g.sound.mix)
    gain.gain.setTargetAtTime(0.968, ctx.currentTime, 0.006)
    p.onended = () => {
      if (this.src === p) this.src = null
      gain.disconnect()
    }
    this.gain = gain
    this.start = ctx.currentTime - t
    this.src = p
    p.start(0, t)
  }
}
