// A/B matched, same-time checks for the cast and reflections.
import { Session } from './session.mjs'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
const prefix = process.env.PREFIX || 'occlusion'
const s = new Session({ prefix })
await s.execute(async (t) => {
  const list = await t.eval(() => debugGame.stops.map((q, i) => i))
  let rows = []
  for (const quality of [2, 1]) {
    await t.eval((n) => game.setQuality(n), quality)
    for (const id of list) {
      const result = await t.eval((i) => {
        const g = game,
          el = g.el,
          o = g.world
        g.stop(i)
        g.frame(0.1)
        const c = document.createElement('canvas')
        c.width = el.width
        c.height = el.height
        const ctx = c.getContext('2d', { willReadFrequently: true })
        const read = (omit) => {
          g.disablePrune = omit
          o.reflectCast = []
          g.mirrorPose = null
          g.draw(0)
          ctx.drawImage(el, 0, 0)
          return {
            pixels: ctx.getImageData(0, 0, c.width, c.height).data,
            snap: el.toDataURL('image/jpeg', 0.95).split(',')[1],
          }
        }
        const a = read(true),
          b = read(false)
        let changed = 0,
          sm = 0,
          critical = 0,
          x1 = c.width,
          y1 = c.height,
          x2 = 0,
          y2 = 0
        for (let k = 0; k < a.pixels.length; k += 4) {
          const q =
            Math.abs(a.pixels[k] - b.pixels[k]) +
            Math.abs(a.pixels[k + 1] - b.pixels[k + 1]) +
            Math.abs(a.pixels[k + 2] - b.pixels[k + 2])
          sm += q
          if (q > 53) {
            changed++
            if (q > 171) critical++
            const x = (k / 4) % c.width,
              y = Math.floor(k / 4 / c.width)
            x1 = Math.min(x1, x)
            x2 = Math.max(x2, x)
            y1 = Math.min(y1, y)
            y2 = Math.max(y2, y)
          }
        }
        return {
          id: i,
          changed,
          critical,
          average: sm / (c.width * c.height * 3),
          box: [x1, y1, x2, y2],
          files: changed > 120 ? [a.snap, b.snap] : null,
        }
      }, id)
      const { files, ...row } = result
      if (files)
        for (let j = 0; j < 2; j++)
          fs.writeFileSync(
            'visuals/' + prefix + '-' + quality + '-' + id + '-' + j + '.jpg',
            Buffer.from(files[j], 'base64'),
          )
      rows.push({ quality, ...row })
    }
  }
  fs.writeFileSync('visuals/' + prefix + '.json', JSON.stringify(rows, null, 2))
  assert.equal(rows.length, 2 * list.length)
  for (const row of rows) {
    assert.ok(Number.isFinite(row.average))
    assert.ok(row.average < 0.08, 'Visible difference at stop ' + (row.id + 1))
  }
  console.log(
    JSON.stringify(
      rows
        .filter((o) => o.changed > 5)
        .map((o) => [o.quality, o.id, o.changed, o.critical, Math.round(o.average * 1000)]),
    ),
  )
})
