// Run the articulated character at every speech sample. The clock comes
// from the final compressed clip; a pause may never make the lips chatter.
import { castSource } from './trace/source.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { exhibit } from '../game/exhibit-guide.js'
const { actors, createActor, pointPath, showCase, gaoTake } = await castSource('bake/narrator')
const role = createActor(actors.find((a) => a.id === 'gao'))
const lines = JSON.parse(readFileSync('game/art/guide-lines.json', 'utf8'))
const pose = role.b
let samples = 0,
  calm = 0,
  spoke = 0,
  range = 0
for (let i = 0; i < 11; i++) {
  const cue = exhibit(i < 8 ? { handset: i } : { pickup: i - 8 })
  const part = gaoTake(cue)
  const entry = lines[cue.id]
  assert.equal(part.id, cue.id)
  assert.ok(!part.at(-0.1) && !part.at(entry.ms / 1000) && entry.ms >= 3000 && entry.ms <= 7000)
  assert.equal(
    entry.parts.reduce((a, k) => a + k[2], 0),
    cue.line.replace(/[，。？！]/g, '').length,
  )
  assert.deepEqual(Object.keys(entry).sort(), ['curve', 'mp3', 'ms', 'parts'])
  assert.ok(
    entry.parts.every(
      ([a, b, count], j) =>
        a >= 0 && b > a && b <= entry.ms && count > 0 && (!j || a >= entry.parts[j - 1][1]),
    ),
  )
  const amplitude = Buffer.from(entry.curve, 'base64')
  let quiet = 0,
    open = 0,
    maximum = 0
  const mark = pointPath(Math.min(7, Math.max(1, i)), true)
  for (let f = 0; f < amplitude.length; f++) {
    const now = f / 60
    const words = part.at(now)
    showCase(role, mark, now, false, words)
    const jaw = pose.jaw.rotation.x
    assert.ok(Number.isFinite(jaw) && jaw > -0.02 && jaw < 0.14)
    if (words && words.open > 0.21) open++
    if (amplitude[f] === 0) {
      assert.equal(words, null)
      assert.ok(Math.abs(jaw + 0.0067) < 1e-7)
      quiet++
    }
    maximum = Math.max(maximum, jaw)
    if (words) {
      showCase(role, mark, now, true, words)
      assert.ok(Math.abs(pose.jaw.rotation.x + 0.0067) < 1e-7)
    }
    samples++
  }
  assert.ok(
    quiet >= 5 && open >= 21 && maximum > 0.021,
    JSON.stringify({ id: cue.id, quiet, open, maximum }),
  )
  range = Math.max(range, maximum)
  calm += quiet
  spoke += open
}
console.log('Exhibit speech', JSON.stringify({ clips: 11, samples, calm, spoke, range }))
