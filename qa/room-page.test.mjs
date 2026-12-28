import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { readWalk } from '../game/walk-link.js'
import { assemble } from '../site/panorama/assemble.mjs'
import { sofa } from '../site/panorama/build.mjs'
import { address, houses, locate } from '../game/visit-frame.js'

const panorama = readFileSync('site/panorama/salon.webp')
const site = 'https://jsksjosk199-lang.github.io/mediastorm-campus/'
const data = readFileSync('site/preview/lens-17.webp')
test('Two bridge previews are distinct stills with intact RIFF headers', () => {
  const alt = readFileSync('site/preview/lens-35.webp')
  assert.notDeepEqual(data, alt)
  for (const b of [data, alt, panorama]) {
    assert.equal(b.toString('ascii', 0, 4), 'RIFF')
    assert.equal(b.toString('ascii', 8, 12), 'WEBP')
    assert.equal(b.readUInt32LE(4) + 8, b.length)
  }
  assert.ok(data.length + alt.length < 39800)
})
test('Twelve addresses resolve to twelve different rooms', () => {
  const all = new Set()
  for (const [i, b] of houses.entries()) {
    assert.equal(b.marks.length, 4)
    b.marks.forEach((_, k) => {
      const hash = address(i, k)
      assert.deepEqual(locate(hash), { house: i, index: k })
      all.add(hash)
    })
  }
  assert.equal(all.size, 12)
})
test('One game seat, four clean directions and two sharing targets', async () => {
  const current = readWalk(sofa)
  assert.ok(!current.cast && current.mode === 1 && current.room.id === 'lounge')
  for (const hosted of [false, true]) {
    const { output, settings, initial } = await assemble({ slug: sofa, image: panorama, hosted })
    assert.equal(settings.share, hosted ? site + 'turn/' : '')
    assert.deepEqual(
      settings.angles.map((t) => t[0]),
      ['白沙发', '吧台', '门厅', '长窗'],
    )
    assert.equal(initial, (hosted ? site + 'play/' : './影视飓风·开机日.html') + sofa)
    assert.equal(settings.launch + sofa.split('_').slice(-2).join('_'), initial)
    assert.equal(settings.game + sofa.split('_').slice(-2).join('_'), site + 'play/' + sofa)
    assert.ok(output.includes('href="' + initial + '"'))
    assert.ok(output.includes('Copyright (c) 2009 Kazuhiko Arase'))
    assert.ok(output.includes("connect-src 'none'"))
    assert.ok(output.includes('id="storePair"'))
    assert.ok(!output.includes('src="http') && !output.includes('form action'))
    assert.ok(Buffer.byteLength(output) < 1200000)
    for (const [, angle, tilt] of settings.angles) {
      const shot = readWalk(
        new URL(settings.game + Math.round(angle * 10000) + '_' + Math.round(tilt * 10000)).hash,
      )
      assert.equal(shot.room, current.room)
      for (const k of ['x', 'y', 'z']) assert.equal(shot.pose[k], current.pose[k])
    }
  }
})
test('The asset compiler rejects a mismatched room or a missing image', async () => {
  await assert.rejects(assemble({ slug: '#space-atrium', image: panorama }))
  await assert.rejects(assemble({ slug: sofa, image: Buffer.alloc(1024) }))
})
