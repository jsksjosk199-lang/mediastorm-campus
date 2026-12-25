import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import { fieldBytes, decodeField } from '../game/field-bytes.js'

for (const channels of [1, 3, 4]) {
  test(channels + ' channel directional field unpacks byte-for-byte', async () => {
    const size = [11, 5, 7],
      [w, h, d] = size
    const raw = w * h * d * channels
    const planar = Buffer.alloc(raw)
    const legacy = new Uint8Array(raw)
    const expected = []
    for (let z = 0, j = 0; z < d; z++)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          for (let c = 0; c < channels; c++) {
            const v = (z * 59 + y * 83 + x * 23 + c * 37) & 255
            legacy[j++] = v
            expected.push(v)
            planar[((c * h + y) * d + z) * w + x] = v
          }
          if (channels === 3) expected.push(255)
        }
    const meta = { size, raw, channels }
    assert.deepEqual([...fieldBytes(meta, legacy)], expected)
    assert.throws(() => fieldBytes(meta, legacy.subarray(1)))
    assert.throws(() => fieldBytes({ ...meta, layout: 'unknown' }, legacy))
    const file = { ...meta, source: gzipSync(planar).toString('base64'), layout: 'cyzx' }
    const out = await decodeField(file)
    assert.deepEqual([...out], expected)
  })
}
