// Render the three reference frames for the lightweight comparison desk.
// The published page uses these checked-in stills for deterministic builds.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { Session, base, dims } from './session.mjs'
import { sampleCut } from '../game/ep-link.js'
import { startOf } from '../game/ep-splice.js'
const frame = startOf(sampleCut(2).print, 2)
assert.equal(frame, 207, 'update displayed timecodes when changing the demo')
const s = new Session({ prefix: 'iris', device: dims(1920, 1080), url: base + '?manual#iris' })
const folder = 'docs/iris'
fs.mkdirSync(folder, { recursive: true })
await s.execute(async (t) => {
  await t.eval(() => {
    game.setQuality(2)
    game.resize()
    game.unit.negative.resize(1920)
  })
  for (const [name, plate, k] of [
    ['glass', 1, frame - 1],
    ['straight', 1, frame],
    ['curved', 2, frame],
  ]) {
    const picture = await t.eval(
      ([plate, k]) => {
        const u = game.unit
        u.ep.plate = plate
        const cv = u.negative.picture(u.draft, k)
        if (cv.width !== 1920 || cv.height !== 1080) throw Error('Expected a full HD film frame')
        return cv.toDataURL('image/webp', 0.922)
      },
      [plate, k],
    )
    assert.ok(picture.startsWith('data:image/webp;base64,'))
    const bytes = Buffer.from(picture.split(',')[1], 'base64')
    assert.ok(bytes.length > 30000)
    fs.writeFileSync(folder + '/' + name + '.webp', bytes)
    console.log(name, k, bytes.length)
  }
})
