import test from 'node:test'
import assert from 'node:assert/strict'
import { exhibit, localReader } from '../game/exhibit-guide.js'

test('the full shelf, each handset and each truck view have different recordings', () => {
  const all = [
    ...Array.from({ length: 8 }, (_, handset) => exhibit({ handset })),
    ...[0, 1, 2].map((pickup) => exhibit({ pickup })),
  ]
  assert.equal(new Set(all.map((c) => c.id)).size, 11)
  assert.equal(new Set(all.map((c) => c.line)).size, 11)
  for (const f of [null, {}, { handset: -1 }, { handset: 8 }, { handset: 2.5 }, { pickup: 3 }])
    assert.equal(exhibit(f), null)
})
test('only use a Chinese voice marked local by the browser', () => {
  const voices = [
    { localService: false, lang: 'zh-CN' },
    { lang: 'zh-CN' },
    { lang: 'en', localService: true },
  ]
  assert.equal(localReader(voices), undefined)
  const a = { lang: 'zh-Hans', localService: true }
  const b = { lang: 'zh-CN', localService: true }
  assert.equal(localReader([...voices, a]), a)
  assert.equal(localReader([...voices, a, b]), b)
})
