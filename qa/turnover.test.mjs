// Exercise the transitions independently of the GPU, event rate and active language.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CardRun,
  stages,
  seconds,
  cameraRole,
  editRole,
  trayPose,
  lensIds,
  readRelay,
  relayHash,
  shiftAddress,
} from '../game/turnover.js'

test('one press is one operation, including a long frame or reduced motion', () => {
  for (const fps of [20, 24, 30, 50, 60, 72, 90, 120, 144, 165, 240, 1000]) {
    for (const reduced of [true, false]) {
      const f = new CardRun()
      for (const q of [-1, NaN, 1, 2]) assert.equal(f.capture(q), false)
      assert.equal(f.capture(0), true)
      assert.equal(f.capture(0.5), false)
      assert.equal(f.identify(0), null)
      for (let n = 1; n < 6; n++) {
        assert.equal(f.key, stages[n])
        assert.equal(f.role, cameraRole)
        assert.ok(f.advance())
        assert.equal(f.advance(), false)
        const count = reduced ? 1 : Math.ceil(seconds[n] * fps - 1e-9)
        for (let j = 1; j < count; j++) assert.equal(f.tick(1 / fps, reduced), false)
        assert.ok(f.tick(1 / fps, reduced))
        assert.equal(f.tick(60), false)
        assert.equal(f.play, 0)
        assert.equal(f.move, 0)
      }
      assert.equal(f.role, editRole)
      assert.equal(f.key, 'find')
      assert.ok(!f.advance())
    }
  }
})
test('all three camera marks survive all six shuffles, mistakes, keyboard wrapping and repeated clicks', () => {
  const variants = new Set()
  for (let i = 0; i < 6; i++)
    for (let n = 0; n < 3; n++) {
      const f = new CardRun(n)
      f.turn(-1)
      f.turn(1)
      assert.equal(f.slot, n)
      f.capture((i + 0.98) / 6)
      const deck = f.order.slice()
      assert.deepEqual([...deck].sort(), [0, 1, 2])
      variants.add(deck.join(''))
      while (f.physical) {
        f.turn(1)
        f.advance()
        f.tick(9)
      }
      assert.equal(f.slot, n)
      const win = deck.indexOf(n)
      for (const wrong of [-1, 4, 1.2, NaN, '2']) assert.equal(f.identify(wrong), null)
      assert.equal(f.tries, 0)
      f.turn(-1)
      assert.equal(f.pick, 2)
      f.turn(1)
      assert.equal(f.pick, 0)
      for (let j = 1; j < 3; j++) {
        assert.equal(f.identify((win + j) % 3), false)
        assert.equal(f.key, 'find')
        assert.deepEqual(f.order, deck)
      }
      assert.equal(f.identify(win), true)
      assert.equal(f.key, 'done')
      assert.equal(f.tries, 3)
      assert.equal(f.identify(win), null)
      assert.ok(lensIds[f.slot] >= 0)
    }
  assert.equal(variants.size, 6)
})
test('drag is reversible before the detent and finishes once past it', () => {
  const f = new CardRun()
  assert.equal(f.scrub(0.91), false)
  f.capture(0.005)
  for (let index = 1; index < 6; index++) {
    assert.equal(f.scrub(-0.3), true)
    assert.equal(f.move, 0)
    f.scrub(1.3)
    assert.equal(f.move, 1)
    f.scrub(0.71999)
    assert.equal(f.scrub(NaN), false)
    f.drop()
    f.tick(2.6)
    assert.equal(f.move, 0)
    assert.equal(f.play, 0)
    assert.equal(f.index, index)
    f.scrub(0.72)
    f.drop()
    assert.ok(f.tick(2.6))
    assert.equal(f.index, index + 1)
  }
})
test('door fully opens before the case enters, remains open until the case clears the hinge', () => {
  assert.deepEqual(trayPose('scan', 0), [0, 0])
  assert.deepEqual(trayPose('scan', 1), [1, 0])
  assert.deepEqual(trayPose('pass', 0), [1, 1])
  assert.deepEqual(trayPose('pass', 1), [0, 0])
  let angle = 1,
    offset = 1
  for (let i = 0; i <= 2400; i++) {
    const [a, b] = trayPose('pass', i / 2400)
    assert.ok(a <= angle && b <= offset)
    assert.ok(a >= 0 && b >= 0)
    if (b > 0) assert.equal(a, 1)
    angle = a
    offset = b
  }
})

test('all eighteen handovers retain the shuffled order and start at the editor', () => {
  const unique = new Set()
  for (let slot = 0; slot < 3; slot++)
    for (let row = 0; row < 6; row++) {
      const camera = new CardRun(slot)
      assert.equal(relayHash(camera), '')
      camera.capture((row + 0.5) / 6)
      const hash = relayHash(camera)
      assert.match(hash, /^#relay-[01][0-9]$/)
      unique.add(hash)
      const t = readRelay(hash)
      assert.deepEqual(t, { slot, order: camera.order })
      const f = new CardRun(t.slot)
      assert.ok(f.receive(t))
      assert.equal(f.role, editRole)
      assert.equal(f.key, 'find')
      assert.equal(f.tries, 0)
      assert.equal(f.pick, -1)
      assert.equal(f.selected, -1)
      t.order.reverse()
      assert.deepEqual(f.order, camera.order)
      const right = f.order.indexOf(slot)
      assert.equal(f.identify((right + 1) % 3), false)
      assert.equal(f.receive(readRelay(hash)), false)
      assert.equal(f.identify(right), true)
      assert.equal(f.tries, 2)
      assert.equal(f.key, 'done')
      assert.equal(relayHash(f), hash)
    }
  assert.equal(unique.size, 18)
})
test('only a catalog number travels in a handover URL, even when the game is saved offline', () => {
  for (const s of [
    null,
    undefined,
    52,
    '#relay-2',
    '#relay-00',
    '#relay-19',
    '#relay-03x',
    '#relay-010',
    '#relay-05?more',
    '#relay-01\n',
    '#relay',
    '/#relay-01',
    '#relay-0a',
  ]) {
    assert.equal(readRelay(s), null)
    assert.equal(shiftAddress(s, null), '')
  }
  const run = new CardRun()
  for (const b of [
    null,
    { slot: 2, order: [0, 2, 1] },
    { slot: 0, order: [2, 1, 2] },
    { slot: 0, order: [] },
    { slot: 0, order: '021' },
    { slot: 0, order: [0, 1, 3] },
    { slot: 0.2, order: [0, 1, 2] },
  ])
    assert.equal(run.receive(b), false)
  assert.equal(run.key, 'photo')
  assert.equal(
    shiftAddress('#relay-09', { protocol: 'file:', origin: 'null', pathname: '/example/local.html' }),
    'https://jsksjosk199-lang.github.io/mediastorm-campus/play/#relay-09',
  )
  assert.equal(
    shiftAddress('#relay-17', {
      protocol: 'https:',
      origin: 'https://example.org',
      pathname: '/v/',
      search: '?preview=1',
      hash: '#old',
    }),
    'https://example.org/v/#relay-17',
  )
})
