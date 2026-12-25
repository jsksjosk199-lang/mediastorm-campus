import { strict as assert } from 'node:assert'
import { Session, dims } from './session.mjs'
import fs from 'node:fs'
import crypto from 'node:crypto'
const label = process.env.PREFIX || 'sight',
  out = 'visuals/' + label
fs.mkdirSync(out, { recursive: true })
const t = new Session({ prefix: label, device: dims(1104, 621) })
const report = {
  hash: crypto.createHash('sha256').update(fs.readFileSync('qa/play.html')).digest('hex'),
  rows: [],
}
const E = process.env
await t.execute(async () => {
  for (const grade of (E.GRADES || '12').split('').map(Number)) {
    await t.eval((q) => {
      game.setQuality(q)
      game.renderer.info.autoReset = false
    }, grade)
    const ids = await t.eval(() => [-1, ...debugGame.stops.map((_, i) => i)])
    for (const id of ids) {
      const pair = await t.eval(async (i) => {
        const g = game,
          r = g.renderer
        if (i === -1) g.close()
        else if (i >= 0) g.stop(i)
        g.frame(0.11)
        g.draw(0)
        const cv = document.createElement('canvas')
        cv.width = g.el.width
        cv.height = g.el.height
        const ctx = cv.getContext('2d', { willReadFrequently: true })
        const snap = (off) => {
          g.disableRooms = off
          g.mirrorPose = null
          r.info.reset()
          g.draw(0)
          ctx.drawImage(g.el, 0, 0)
          const { calls, triangles } = r.info.render
          const rgba = ctx.getImageData(0, 0, cv.width, cv.height).data
          return { calls, triangles, rgba, jpg: cv.toDataURL('image/jpeg', 0.985).split(',')[1] }
        }
        const a = snap(true),
          b = snap(false)
        let changed = 0,
          large = 0,
          delta = 0,
          sum = 0,
          peak = 0
        for (let u = 0; u < a.rgba.length; u += 4) {
          const k =
            Math.abs(a.rgba[u] - b.rgba[u]) +
            Math.abs(a.rgba[u + 1] - b.rgba[u + 1]) +
            Math.abs(a.rgba[u + 2] - b.rgba[u + 2])
          if (k) changed++
          if (k > 54) large++
          delta += k
          peak = Math.max(k, peak)
        }
        return {
          stats: g.rooms.stats,
          calls: [a.calls, b.calls],
          t: [a.triangles, b.triangles],
          changed,
          large,
          delta,
          peak,
          images: i === -1 || large > 30 ? [a.jpg, b.jpg] : null,
        }
      }, id)
      if (pair.images) {
        pair.images.forEach((img, k) =>
          fs.writeFileSync(out + '/' + [grade, id, k].join('_') + '.jpg', Buffer.from(img, 'base64')),
        )
        delete pair.images
      }
      report.rows.push({ id, grade, ...pair })
      fs.writeFileSync(out + '/rooms.json', JSON.stringify(report, null, 2))
      console.log(
        grade,
        id,
        pair.t.join('>'),
        pair.calls.join('>'),
        'changed',
        pair.changed,
        'large',
        pair.large,
        'peak',
        pair.peak,
        'out',
        pair.stats.clipped,
        'behind',
        pair.stats.blocked,
      )
      assert.ok(pair.large < 8, 'Interior screen changed visible details at stop ' + id)
      if (t.errors.length) throw Error(t.errors.join('\n'))
    }
  }
})
const before = report.rows.reduce((n, r) => n + r.t[0], 0)
const after = report.rows.reduce((n, r) => n + r.t[1], 0)
console.log(
  'Interior visibility test:',
  report.rows.length,
  'poses,',
  ((1 - after / before) * 100).toFixed(1) + '% fewer submitted triangles',
)
assert.ok(after < before)
