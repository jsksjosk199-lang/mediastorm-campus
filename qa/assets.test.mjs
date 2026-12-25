import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { people, roles, places, briefs, editorLook } from '../game/data.js'
import { stops, archive, comparison } from '../game/stops.js'

const asset = (k) => JSON.parse(read('game/art/' + k + '.json'))
function webp(bytes) {
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length)
}
test('The ambient, diffuse and light direction volumes decompress to aligned world-space grids', () => {
  const { ao, light, incoming } = asset('light')
  for (const v of [ao, light, incoming]) {
    assert.equal(v.layout, 'cyzx')
    const expected = v.size.reduce((total, x) => total * x, v.channels)
    assert.equal(v.raw, expected)
    const bins = gunzipSync(Buffer.from(v.source, 'base64'))
    assert.equal(bins.length, expected)
    assert.ok(bins.some((x) => x > 5) && bins.some((x) => x < 240))
  }
  assert.equal(ao.channels, 1)
  assert.equal(light.channels, 4)
  assert.equal(incoming.channels, 3)
  assert.deepEqual(incoming.origin, light.origin)
  assert.deepEqual(incoming.size, light.size)
  assert.equal(incoming.cell, light.cell)
  assert.ok(Math.abs(light.cell / ao.cell - 2) < 0.001)
  assert.deepEqual(
    light.size,
    ao.size.map((x) => Math.ceil(x / 2)),
  )
  assert.deepEqual(light.origin, ao.origin)
})
test('Preview images and all cached reflections are valid WebP containers', () => {
  for (let file of ['intro', 'tour', 'takes']) webp(read('game/art/' + file + '.webp'))
  const { maps } = asset('env')
  const rooms = [
    'room',
    ...['red', 'pickup', 'atrium', 'kit', 'studio', 'salon'].flatMap((r) => [r + 0, r + 1, r + 2]),
  ]
  assert.equal(Object.keys(maps).length, rooms.length)
  for (const key of rooms) {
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

test('Reference tour has three working, shift-corrected view presets', () => {
  assert.equal(new Set(comparison).size, 3)
  for (const id of comparison) {
    const stop = stops[id]
    assert.ok(archive[stop.source]?.id)
    assert(Number.isInteger(stop.time))
    assert.ok(Number.isFinite(stop.view.rise) && Math.abs(stop.view.rise) < 1)
  }
})

test('Crew badges and materials use local, self-contained image data', () => {
  const badges = Object.values(asset('badges'))
  assert.equal(badges.length, 31)
  assert.equal(new Set(badges).size, 31)
  const maps = ['dermis', 'fibres', 'textiles', 'pigment', 'nuances'].map((n) => asset(n).source)
  maps.push(...asset('ensemble').sources.map((o) => o.source))
  for (const s of badges.concat(maps)) {
    assert.match(s, /^data:image\/webp;base64,/)
    webp(Buffer.from(s.split(',')[1], 'base64'))
  }
})
test('Outer hair guides cover the crown and avoid out-of-scale spikes', () => {
  const { rows, cols, profiles } = asset('perimeter')
  assert.equal(Object.keys(profiles).length, 10)
  for (const [name, value] of Object.entries(profiles)) {
    const bytes = Buffer.from(value, 'base64')
    assert.equal(bytes.length, rows * cols, name)
    assert.ok(bytes.filter((n) => n > 90).length > bytes.length * 0.76, name)
    assert.ok(
      bytes.slice(-cols).every((n) => n >= 116 && n < 255),
      name,
    )
  }
})
test('Contact counts and both reduced index streams match every actor', () => {
  const models = asset('levels'),
    shading = asset('contacts')
  const ids = roles
    .map((a) => a.en)
    .concat(
      people.map((a) => a.id),
      editorLook.en,
    )
  assert.equal(Object.keys(models).length, ids.length)
  for (const id of ids) {
    const [n, full, mid, far, a, b] = models[id]
    const [vertices, values] = shading[id]
    assert.equal(vertices, n, id)
    assert.equal(Buffer.from(values, 'base64').length, Math.ceil(n / 2))
    assert(full % 3 === 0 && mid % 3 === 0 && far % 3 === 0)
    assert(mid > 0 && mid < full * 0.45 && far > 0 && far < full * 0.23, id)
    for (const [src, k] of [
      [a, mid],
      [b, far],
    ]) {
      const stream = Buffer.from(src, 'base64')
      let p = 0,
        last = 0
      for (let j = 0; j < k; j++) {
        let v = 0,
          shift = 0,
          next
        do {
          if (shift > 28 || p >= stream.length) assert.fail(id + ' stream length')
          next = stream[p++]
          v |= (next & 127) << shift
          shift += 7
        } while (next & 128)
        last += (v >>> 1) ^ -(v & 1)
        if (last < 0 || last >= n) assert.fail(id + ' out of range vertex')
      }
      assert.equal(p, stream.length)
    }
  }
})
