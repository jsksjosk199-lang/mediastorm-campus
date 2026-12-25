import { markCut, sampleCut } from '../game/ep-link.js'
import { startOf } from '../game/ep-splice.js'
import assert from 'node:assert/strict'
// Keep BigInt and all editing logic out of the tiny comparison page.
export const recipes = [1, 2].map((plate) => {
  const ep = sampleCut(plate)
  const frame = startOf(ep.print, 2)
  assert.equal(frame, 207)
  const pin = markCut(ep, { frame, x: 0, y: 0 })
  assert.match(pin, /^#pin-[a-z0-9]{2}0000-/)
  return pin.slice(0, 7) + '@xy@' + pin.slice(11)
})
