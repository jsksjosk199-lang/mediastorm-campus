// A portrait must still be on the physical pass after the costume is built.
import assert from 'node:assert/strict'
import { Session, dims } from './session.mjs'
const session = new Session({ prefix: 'passes', device: dims(1366, 768) })
await session.execute(async (t) => {
  const rows = await t.eval(async () => {
    const img = debugGame.passes.image
    const sources = game.portraits.concat(game.faces)
    const scratch = document.createElement('canvas')
    scratch.width = img.width
    scratch.height = img.height
    const q = scratch.getContext('2d', { willReadFrequently: true })
    q.drawImage(img, 0, 0)
    const read = (x, y) => q.getImageData(x + 14, y + 62, 72, 100).data
    const rows = []
    for (const [n, src] of sources.entries()) {
      const x = (n % 6) * 192,
        y = Math.floor(n / 6) * 250
      const a = read(x, y)
      const im = new Image()
      im.src = src
      await im.decode()
      q.fillStyle = '#bdc8cc'
      q.fillRect(x + 12, y + 60, 76, 104)
      q.drawImage(im, x - 21, y + 59, 142, 142)
      const b = read(x, y)
      let full = 0,
        diff = 0
      for (let j = 0; j < a.length; j += 4) {
        if (a[j] !== 189 || a[j + 1] !== 200 || a[j + 2] !== 204) full++
        for (let k = 0; k < 3; k++) diff += Math.abs(a[j + k] - b[j + k])
      }
      rows.push([n + 1, full / 7200, diff / 21600])
    }
    return rows
  })
  assert.equal(rows.length, 18)
  for (const [card, portrait, error] of rows) {
    assert.ok(portrait > 0.18, 'missing photo ' + card)
    assert.ok(error < 2, 'portrait mismatch ' + card + ' error ' + error)
  }
  console.log(
    'All passes match the crew. Minimum ink coverage',
    Math.min(...rows.map((a) => a[1])),
    'maximum mean channel difference',
    Math.max(...rows.map((a) => a[2])),
  )
})
