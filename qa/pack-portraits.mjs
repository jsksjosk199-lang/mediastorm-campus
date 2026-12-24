// Export only the small UI portraits rendered by this build. A change of
// outfit still goes through the live renderer. No external image is fetched.
import { Session, base } from './session.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const t = new Session({ prefix: 'portraits', url: base + '?manual&badges=live' })
await t.execute(async () => {
  const result = await t.eval(async () => {
    const { portraits, faces, seated, player, staff } = game.population
    const list = [...portraits, ...faces, ...seated.map((s) => s.face)]
    const keys = [...player.map((s) => s.desc.en), ...staff.map((s) => s.id), ...seated.map((s) => s.id)]
    const cv = document.createElement('canvas')
    cv.width = cv.height = 192
    const ctx = cv.getContext('2d')
    const output = {}
    for (const [i, src] of list.entries()) {
      if (!src.startsWith('data:image/png')) throw Error('badge cache was not bypassed')
      const im = new Image()
      im.src = src
      await im.decode()
      ctx.clearRect(0, 0, 192, 192)
      ctx.drawImage(im, 0, 0)
      output[keys[i]] = cv.toDataURL('image/webp', 0.92)
    }
    return output
  })
  assert(Object.keys(result).length === 31)
  assert(!Object.hasOwn(result, 'undefined'))
  assert.equal(new Set(Object.values(result)).size, 31)
  const body = JSON.stringify(result)
  writeFileSync('game/art/badges.json', body)
  console.log(Object.keys(result).length, 'distinct crew portraits,', body.length, 'bytes')
})
