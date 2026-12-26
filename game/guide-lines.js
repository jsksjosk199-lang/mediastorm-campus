// Only finished, original lines live here. Match the spoken phrases to
// sound level at 60 Hz. The media clock also handles slow frames and seeks.
import bank from './art/guide-lines.json'
import { speak, mouthCue } from './articulation.js'
const prepared = new Map()

export function gaoTake({ id, line }) {
  const record = bank[id]
  if (!record) return null
  if (prepared.has(id)) return prepared.get(id)
  const text = Array.from(line.replace(/[，。！？]/g, ''))
  let i = 0
  const phrases = record.parts.map(([from, to, count]) => {
    const actor = {}
    speak(actor, text.slice(i, i + count).join(''), 0)
    i += count
    return { from, to, actor }
  })
  if (i !== text.length) throw Error('Guide script and audio disagree')
  const energy = Uint8Array.from(atob(record.curve), (c) => c.charCodeAt(0))
  const cue = {
    id,
    ms: record.ms,
    src: 'data:audio/mpeg;base64,' + record.mp3,
    at(time) {
      const t = 1000 * time
      const part = phrases.find((p) => t >= p.from && t < p.to)
      if (!part) return null
      const j = Math.max(0, 60 * time),
        k = Math.floor(j),
        s = j - k
      const amplitude = ((energy[k] || 0) * (1 - s) + (energy[k + 1] || 0) * s) / 255
      if (amplitude < 0.035) return null
      const u = (t - part.from) / (part.to - part.from)
      const shape = mouthCue(part.actor, part.actor.speech.end * u, true)
      if (!shape) return null
      shape.open *= 0.21 + 0.79 * amplitude
      shape.accent *= amplitude
      shape.wide *= amplitude
      shape.round *= amplitude
      return shape
    },
  }
  prepared.set(id, cue)
  return cue
}
