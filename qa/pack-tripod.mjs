// Regenerate just the two small, non-interactive stills for the exact bridge link.
// Run after build:dev. Both are real camera exports from the same simulation tick.
import { Session, base, dims } from './session.mjs'
import { readWalk } from '../game/walk-link.js'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const hash = (b) => createHash('sha256').update(b).digest('hex')
const desk = '#space-slide-f00_-20627_4500_-4841_62732_-4814--ca17_35h255'
const out = resolve('site/preview')
const r = new Session({ url: base + '?manual' + desk, device: dims(1624, 988), prefix: 'tripod' })
let pair
await r.execute(async (t) => {
  await t.page.context().setOffline(true)
  pair = await t.eval(() => {
    const g = game,
      cam = g.wander.finder
    if (!cam || g.wander.cast || !g.wander.exact || g.state.day !== 0) throw Error('wrong walk')
    g.setQuality(2)
    g.resolution = 1
    g.resize()
    for (let i = 0; i < 60; i++) g.update(1 / 60, { fw: 0, rt: 0, looking: true, run: false, up: 0 })
    g.cameraPose(0, true)
    g.draw(0)
    g.draw(0)
    const photos = []
    for (const slot of ['a', 'b']) {
      cam.spec.active = slot
      const lens = cam.lens
      g.cameraPose(0, true)
      g.draw(0)
      const image = g.gallery.frame(lens, 0, false, true)
      if (image.width !== 2 * image.height || g.population.root.visible)
        throw Error('not a clean wide photograph')
      const canvas = document.createElement('canvas')
      canvas.width = 832
      canvas.height = 416
      const ctx = canvas.getContext('2d', { alpha: false })
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(image, 0, 0, 832, 416)
      const candidates = [0.91, 0.89, 0.87, 0.85, 0.83, 0.81, 0.79, 0.77, 0.75, 0.73, 0.71].map((q) => ({
        q,
        photo: canvas.toDataURL('image/webp', q),
      }))
      photos.push({
        slot,
        lens,
        at: g.t,
        pose: g.camera.position.toArray(),
        link: g.wander.mark(),
        candidates,
      })
      image.width = 1
    }
    return photos
  })
  assert.deepEqual(t.errors, [])
})
assert.deepEqual(
  pair.map((t) => t.lens),
  [17, 35],
)
assert.deepEqual(
  pair.map((t) => t.link),
  [desk, desk.replace('--ca', '--cb')],
)
assert.equal(pair[0].at, pair[1].at)
assert.deepEqual(pair[0].pose, pair[1].pose)
mkdirSync(out, { recursive: true })
for (const shot of pair) {
  const t = readWalk(shot.link)
  assert.equal(t.finder.active, shot.slot)
  assert.ok(t.finder.height === 255 && t.finder.cinema)
  const candidate = shot.candidates.find((q) => q.photo.length < 26500)
  assert.ok(candidate, 'image needs review')
  assert.ok(candidate.photo.startsWith('data:image/webp;base64,'))
  const data = Buffer.from(candidate.photo.split(',')[1], 'base64')
  const path = 'lens-' + shot.lens + '.webp'
  writeFileSync(resolve(out, path), data)
  console.log(path, candidate.q, data.length, hash(data), shot.link)
}
