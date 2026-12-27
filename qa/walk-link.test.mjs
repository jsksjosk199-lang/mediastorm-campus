import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { readWalk, walkCameras, walkHash, walkRooms, roomAt } from '../game/walk-link.js'

test('a web visitor starts in the empty first-person view, without role or storage data', () => {
  const s = readWalk('#space')
  assert.equal(s.room.id, 'main')
  assert.deepEqual([s.mode, s.cast, s.day], [1, false, 0])
  assert.equal(readWalk('#space-kit').room.number, 4)
  assert.equal(readWalk('#space-5').room.house, 2)
  assert.equal(readWalk('#space-3').room.house, 1)
  assert.equal(walkRooms.length, 12)
  assert.equal(new Set(walkRooms.map((r) => r.id)).size, 12)
  assert.equal(walkCameras[1], '第一人称')
  for (const room of walkRooms) assert.equal(roomAt(room.house, room.index), room)
})

test('all 12 rooms, 3 times, 3 views, 2 cast states, precise optional floor mark', () => {
  let checked = 0
  for (const room of walkRooms)
    for (const day of [0, 1, 2])
      for (const mode of [0, 1, 2])
        for (const cast of [false, true]) {
          const state = {
            x: -14.286138,
            y: 4.5,
            z: 12.2889,
            yaw: -0.010137,
            pitch: -0.113169,
            day,
            mode,
            role: 3,
            badge: 'owner',
          }
          const compact = walkHash(room, state, cast)
          assert.deepEqual(readWalk(compact), { room, day, mode, cast })
          const hash = walkHash(room, state, cast, true)
          assert.ok(hash.startsWith(compact + '_') && !hash.includes('owner'))
          const { pose, ...match } = readWalk(hash)
          assert.deepEqual(match, { room, day, mode, cast })
          assert.ok(Math.abs(Math.sin(state.yaw) - Math.sin(pose.yaw)) < 0.000051)
          assert.ok(Math.abs(state.pitch - pose.pitch) < 0.000051)
          for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(state[k] - pose[k]) < 0.00051)
          checked++
        }
  assert.equal(checked, 216)
})
test('invalid views and poses fall through without a jump into the scene', () => {
  for (const h of [
    '#space-',
    ' #space',
    '#space-bad',
    '#space-5000',
    '#space-main-t20',
    '#space-main-f03',
    '#space-5-f00_0_0_0_0_0x',
    '#space-kit-f00_999999_0_0_0_0',
    '#space-kit-f00_0_25000_0_0_0',
    '#space-3-h10_0_0_0_62833_0',
    '#space-3-h10_0_0_0_0_-13601',
    '#space-3-h10_0_0_0_0_15301',
    '#space\n',
    '#space-5-f00_0_0_0_1',
    '#visit-3',
    '#spot-6',
    null,
    {},
    '#'.repeat(98),
  ]) {
    assert.equal(readWalk(h), undefined, String(h))
  }
  for (const a of [
    { day: 0, mode: 4 },
    { day: 0, mode: 1.3 },
    { day: 0, mode: -1 },
    { day: -1, mode: 0 },
  ])
    assert.equal(walkHash(walkRooms[0], a, false), '')
  assert.equal(walkHash(walkRooms[0], { day: 0, mode: 1 }, false, true), '')
})
