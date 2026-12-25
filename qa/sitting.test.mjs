import assert from 'node:assert/strict'
import test from 'node:test'
import {
  firstPose,
  frameLink,
  readPose,
  portraitRoll,
  replacePortrait,
  photoAddress,
  subjectIndex,
  sittingCount,
} from '../game/sitting-spec.js'
test('a shared portrait is a bounded camera setup, including the two extremes of the light stand', () => {
  assert.equal(subjectIndex({ id: 'worker5', desk: true }), 17)
  assert.equal(subjectIndex({ index: 4 }), 4)
  for (let id = 0; id < sittingCount; id++) {
    for (const pan of [-74, 0, 74])
      for (const elevation of [2, 58])
        for (const turn of [-24, 24])
          for (let gel = 0; gel < 3; gel++)
            for (const smile of [0, 1]) {
              const v = { id, pan, elevation, turn, gel, smile }
              const hash = frameLink(v)
              assert.equal(hash.length, 16)
              assert.deepEqual(readPose(hash), v)
            }
  }
  const pose = firstPose()
  const hash = frameLink(pose)
  assert.deepEqual(readPose('#pass'), pose)
  assert.equal(
    photoAddress(pose, { protocol: 'file:' }),
    'https://jsksjosk199-lang.github.io/mediastorm-campus/' + hash,
  )
  assert.equal(
    photoAddress(pose, {
      protocol: 'https:',
      origin: 'https://example.org',
      pathname: '/play/',
      search: '?hello',
    }),
    'https://example.org/play/' + hash,
  )
})
test('portrait links never contain a file, user name or comment', () => {
  const pose = firstPose()
  const hash = frameLink(pose)
  for (const s of [
    '',
    null,
    undefined,
    {},
    hash + '-user',
    hash + '\n',
    '#pass-00zz000000',
    hash.toUpperCase(),
    hash.slice(0, -1) + '2',
    '#pass-' + '!'.repeat(2048),
  ])
    assert.equal(readPose(s), null)
  for (const p of [
    { smile: true },
    { id: -1 },
    { turn: 25 },
    { pan: 75 },
    { elevation: 0 },
    { gel: 3 },
    { turn: 0.3 },
    { id: 25 },
    { elevation: NaN },
  ])
    assert.equal(frameLink({ ...pose, ...p }), null)
  assert.equal(frameLink({ ...pose, name: 'User', file: 'none', comment: 'hello' }), hash)
})
test('each crew member can keep one portrait and undo the replacement independently', () => {
  let album = []
  for (let n = 0; n < sittingCount; n++) album = replacePortrait(album, firstPose(n))
  assert.equal(album.length, sittingCount)
  const v = { ...firstPose(0), turn: 17 }
  const next = replacePortrait(album, v)
  assert.equal(next.length, sittingCount)
  assert.deepEqual(readPose(next.at(-1)), v)
  assert.deepEqual(restore(next), album.slice(1))
  function restore(a) {
    return replacePortrait(a, v, true)
  }
  assert.deepEqual(restore(album), album.slice(1))
  assert.deepEqual(portraitRoll([null, '#pass', album[0], 'javascript:', album[0], album[2]]), [
    album[0],
    album[2],
  ])
  assert.deepEqual(portraitRoll('not an array'), [])
  assert.equal(portraitRoll(Array(30000).fill(album[0])).length, 1)
})
