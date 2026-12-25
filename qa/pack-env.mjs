// Capture the static reflections after regenerating the global light field.
// This is a projection of game geometry, not a reference-photo asset.
import { Session, base, dims } from './session.mjs'
import { writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
const t = new Session({ prefix: 'bake', url: base + '?manual&bakeEnv', device: dims(896, 504) })
await t.execute(async () => {
  const env = await t.eval(() => {
    const G = game,
      R = G.renderer,
      W = G.world
    G.disableBodies = true
    G.setQuality(2)
    function unpack(h) {
      const e = (h >> 10) & 31,
        m = (h & 1023) / 1024
      if (e === 31 || h & 32768) return 0
      return e ? Math.pow(2, e - 15) * (1 + m) : m / 16384
    }
    function record(target, key) {
      const { width: w, height: h } = target
      const pixels = new Uint16Array(w * h * 4)
      R.readRenderTargetPixels(target, 0, 0, w, h, pixels)
      const cv = document.createElement('canvas')
      cv.width = w
      cv.height = h
      const g = cv.getContext('2d'),
        img = g.createImageData(w, h),
        o = img.data
      let peak = 0
      const values = new Float32Array(65536)
      for (let i = 0; i < 65536; i++) values[i] = unpack(i)
      for (let i = 0; i < pixels.length; i++)
        if ((i & 3) !== 3) {
          if ((pixels[i] & 0x7c00) === 0x7c00)
            throw Error(`Non-finite HDR reflection in ${key} at pixel ${i >> 2}`)
          peak = Math.max(peak, values[pixels[i]])
        }
      if (!(peak > 0.001)) throw Error('Empty environment map')
      const range = Math.log2(1 + 29 * Math.min(96, peak))
      const lut = new Uint8ClampedArray(65536)
      for (let i = 0; i < 65536; i++) lut[i] = (255 * Math.log2(1 + 29 * values[i])) / range
      for (let i = 0; i < pixels.length; i++) o[i] = (i & 3) === 3 ? 255 : lut[pixels[i]]
      g.putImageData(img, 0, 0)
      return { size: [w, h], range, source: cv.toDataURL('image/webp', 0.975) }
    }
    for (let k = 0; k < 3; k++) {
      G.changeDay(k)
      for (let i of [1, 6]) {
        G.warp(debugGame.places[i])
        G.frame(0.075)
        G.draw(0)
      }
      W.captureRooms(G, k)
    }
    return Object.fromEntries(Object.entries(W.env).map(([key, target]) => [key, record(target, key)]))
  })
  const output = process.argv[2] || 'game/art/env.json'
  assert.deepEqual(Object.keys(env).sort(), [
    'atrium0',
    'atrium1',
    'atrium2',
    'kit0',
    'kit1',
    'kit2',
    'pickup0',
    'pickup1',
    'pickup2',
    'red0',
    'red1',
    'red2',
    'room',
    'salon0',
    'salon1',
    'salon2',
    'studio0',
    'studio1',
    'studio2',
  ])
  for (let [k, r] of Object.entries(env)) {
    assert.ok(r.source.startsWith('data:image/webp;base64,'))
    assert.ok(r.source.length > 1200)
    console.log(k, r.size, Math.round(r.range * 100) / 100, r.source.length)
  }
  assert.equal(t.errors.length, 0)
  await writeFile(output, JSON.stringify({ maps: env }) + '\n')
  console.log('Wrote', output)
})
