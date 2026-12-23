import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { people, roles, places, briefs } from '../game/data.js'
import { stops, archive } from '../game/stops.js'

const asset = (k) => JSON.parse(read('game/art/' + k + '.json'))
function webp(bytes) {
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length)
}
test('The ambient and diffuse volumes decompress to aligned world-space grids', () => {
  const { ao, light } = asset('light')
  for (const v of [ao, light]) {
    const expected = v.size.reduce((total, x) => total * x, v.channels)
    assert.equal(v.raw, expected)
    const bins = gunzipSync(Buffer.from(v.source, 'base64'))
    assert.equal(bins.length, expected)
    assert.ok(bins.some((x) => x > 5) && bins.some((x) => x < 240))
  }
  assert.equal(ao.channels, 1)
  assert.equal(light.channels, 3)
  assert.ok(Math.abs(light.cell / ao.cell - 2) < 0.001)
  assert.deepEqual(
    light.size,
    ao.size.map((x) => Math.ceil(x / 2)),
  )
  assert.deepEqual(light.origin, ao.origin)
})
test('Preview images and all cached reflections are valid WebP containers', () => {
  for (let file of ['intro', 'tour']) webp(read('game/art/' + file + '.webp'))
  const { maps } = asset('env')
  for (let key of ['red0', 'red1', 'red2', 'pickup0', 'pickup1', 'pickup2', 'room']) {
    const { size, source, range } = maps[key]
    assert.ok(range > 0 && Number.isFinite(range))
    assert.equal(size[0] * 4, size[1] * 3)
    assert.match(source, /^data:image\/webp;base64,/)
    webp(Buffer.from(source.split(',')[1], 'base64'))
  }
})
test('Face and hand indices only address vertices of the same mesh', () => {
  const profiles = asset('crew')
  for (const { head, hand } of Object.values(profiles)) {
    for (const [p, i] of [head, hand]) {
      const xyz = Buffer.from(p, 'base64'),
        indices = Buffer.from(i, 'base64')
      assert.ok(xyz.length > 3 && indices.length > 3)
      assert.equal(xyz.length % 6, 0)
      assert.equal(indices.length % 6, 0)
      for (let offset = 0; offset < indices.length; offset += 2)
        assert.ok(indices.readUInt16LE(offset) < xyz.length / 6)
    }
  }
})
test('Camera cards, crew, roles and shooting locations are internally consistent', () => {
  assert.equal(roles.length, 6)
  assert.equal(new Set(people.map((p) => p.id)).size, people.length)
  for (const r of [...briefs.flatMap((b) => b.targets), ...stops]) {
    const { x, z, yaw, pitch, fov } = r.view
    assert.ok([x, z, yaw, pitch].every(Number.isFinite), r.name)
    if (fov != null) assert.ok(fov > 0 && fov < 130)
  }
  for (const s of stops) {
    assert.ok(places[s.pl], s.name)
    const mm = 10.125 / Math.tan((s.view.fov * Math.PI) / 360)
    assert.ok(mm >= 14 && mm <= 135)
    if (s.source == null) continue
    assert.match(archive[s.source].id, /^BV[A-Za-z0-9]+$/)
    assert.ok(Number.isInteger(s.time) && s.time >= 0)
  }
})
