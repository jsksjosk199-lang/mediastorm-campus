import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import {
  deferPose,
  glass,
  heights,
  cycleGate,
  ratioName,
  gateBox,
  photoFov,
  fovFor,
  setup,
  selectFocal,
  tripodPose,
  recipe,
  splitRecipe,
} from '../game/finder-spec.js'
import { walkHash, walkRooms, readWalk } from '../game/walk-link.js'

const near = (a, b, eps = 1e-8) => assert.ok(Math.abs(a - b) < eps, [a, b].join(' vs '))
const stage = { x: -25.619838, y: 4.5, z: -4.83617, yaw: -Math.PI / 2, pitch: 0.071, mode: 1, day: 0 }

test('every room can share an exact two-lens view with no save, role, address, or text', () => {
  let count = 0
  for (const room of walkRooms)
    for (const a of glass)
      for (const b of glass) {
        if (a === b) continue
        for (const active of ['a', 'b'])
          for (const gate of [{ vertical: true }, { vertical: false, cinema: true }, { vertical: false }])
            for (const height of heights)
              for (const cast of [true, false])
                for (const day of [0, 1, 2]) {
                  const cfg = { a, b, active, ...gate, ...(height === 160 ? {} : { height }) }
                  const hash =
                    walkHash(room, { ...stage, role: 8, name: 'hidden', day }, cast, true) + recipe(cfg)
                  const got = readWalk(hash)
                  assert.equal(got.room.id, room.id)
                  assert.deepEqual(got.finder, cfg)
                  assert.deepEqual(tripodPose(got.pose, got.finder.height), tripodPose(stage, height))
                  assert.equal(got.cast, cast)
                  assert.equal(got.day, day)
                  assert.equal(got.mode, 1)
                  assert.equal(got.name, undefined)
                  assert.equal(got.role, undefined)
                  assert.equal(
                    hash,
                    walkHash(room, { ...got.pose, day, mode: 1 }, cast, true) + recipe(got.finder),
                  )
                  count++
                }
      }
  assert.equal(count, 38880)
})

test('invalid pairs cannot change the camera, and a bare link still starts a walk', () => {
  const base = '#space-slide-f10_-25620_4500_-4836_47124_710'
  assert.equal(readWalk(base).finder, undefined)
  assert.equal(readWalk('#space').finder, undefined)
  for (const entry of [
    base + '--cb17_50h240',
    base + '--cb17_50h160',
    base + '--wa24_50h-90',
    base + '--wa24_24',
    base + '--va13_50',
    base + '--wb50_86',
    base + '--xa14_50',
    base + '--wc24_50',
    base + '--wa24_50\n',
    base + '--wb24_50--wb24_50',
    base.replace('-f10', '-t10') + '--wa24_50',
    '#space-kit--wa24_50',
    '#space-unknown-f00_0_0_0_0_0--wa24_50',
    base + '--wb24_50#login',
  ])
    assert.equal(readWalk(entry), undefined, entry)
  for (const v of [{}, null, { ...setup(), a: 50 }, { ...setup(), b: '35' }, { ...setup(), vertical: 1 }])
    assert.equal(recipe(v), '')
  assert.equal(splitRecipe(base + '--wa24_50')?.state.a, 24)
  assert.deepEqual(tripodPose({ ...stage, yaw: -1e-7 }), tripodPose({ ...stage, yaw: 0 }))
})

test('changing slots never collapses A and B into the same lens', () => {
  const u = setup()
  const other = selectFocal(u, 50)
  assert.deepEqual(other, { ...u, active: 'b' })
  assert.deepEqual(selectFocal(other, 14), { ...other, b: 14 })
  assert.equal(selectFocal(u, 24), u)
  assert.equal(selectFocal(u, 700), u)
})

test('four corners and subject height project equally on every phone, desktop and export', () => {
  const sizes = [
    [344, 882],
    [360, 844],
    [390, 844],
    [320, 568],
    [844, 390],
    [1536, 864],
    [2560, 1080],
    [900, 1600],
    [1600, 900],
  ]
  for (const mm of glass)
    for (const tall of [true, false]) {
      const halfX = (tall ? 10.125 : 18) / mm
      const halfY = (tall ? 18 : 10.125) / mm
      for (const [width, height] of sizes) {
        const frame = gateBox(width, height, tall)
        assert.ok(frame.width <= width && frame.height <= height)
        const lens = new PerspectiveCamera(fovFor(mm, tall), frame.width / frame.height, 0.036, 120)
        for (const x of [-1, 1])
          for (const y of [-1, 1]) {
            const corner = new Vector3(x * halfX * 10, y * halfY * 10, -10).project(lens)
            near(corner.x, x)
            near(corner.y, y)
          }
        const at = (height) => new Vector3(0, height, -10).project(lens).y
        near((at(1.7) - at(0)) / 2, 1.7 / (20 * halfY))
      }
    }
  // With the old outside-the-frame projection this would require >142 degrees.
  const old = (360 / Math.PI) * Math.atan(18 / (14 * (344 / 882)))
  assert.ok(old > 146 && old < 147)
  near(fovFor(14, false), (2 * Math.atan(10.125 / 14) * 180) / Math.PI)
})

test('the regular photo guide covers the same frame as a 16:9 export on narrow phones', () => {
  for (const [w, h] of [
    [320, 940],
    [344, 882],
    [360, 844],
    [390, 844],
    [844, 390],
    [1024, 768],
    [2560, 1080],
  ]) {
    const aspect = w / h
    const sx = Math.min(1, 16 / 9 / aspect)
    const sy = Math.min(1, (aspect * 9) / 16)
    for (const lens of [14, 18, 24, 28, 35, 50, 70, 85, 105, 135]) {
      const c = new PerspectiveCamera(photoFov(lens, aspect), aspect, 0.036, 120)
      const d = 7
      const point = new Vector3((18 * d) / lens, (10.125 * d) / lens, -d).project(c)
      near(point.x, sx)
      near(point.y, sy)
      if (lens === 14 && w === 344) {
        c.fov = 142
        c.updateProjectionMatrix()
        assert.ok(new Vector3((18 * d) / lens, 0, -d).project(c).x > 1.125)
      }
    }
  }
})

test('the 2:1 camera and three physical heights survive rotation and sharing', () => {
  let t = setup()
  assert.equal(ratioName(t), '16:9')
  t = cycleGate(t)
  assert.equal(ratioName(t), '9:16')
  t = cycleGate(t)
  assert.equal(ratioName(t), '2:1')
  assert.deepEqual(cycleGate(t), setup())
  assert.equal(recipe({ ...t, vertical: true }), '')
  assert.equal(recipe({ ...t, height: 255 }), '--ca24_50h255')
  assert.equal(recipe({ ...t, height: 90 }), '--ca24_50h90')
  const shot = readWalk('#space-slide-f00_-20627_4500_-4841_62732_-4814--ca17_35h255')
  assert.equal(shot.finder.a, 17)
  near(tripodPose(shot.pose, shot.finder.height).y, 7.05)
  for (const mm of glass) {
    const box = gateBox(329, 624, false, true)
    assert.equal(box.width, 2 * box.height)
    const lens = new PerspectiveCamera(fovFor(mm, false, true), 2, 0.036, 120)
    const corner = new Vector3(18 / mm, 9 / mm, -1).project(lens)
    near(corner.x, 1)
    near(corner.y, 1)
  }
})

test('an incoming view takes precedence over the previous camera debounce', () => {
  let fragment = '#space-slide-f02_-20627_4500_-4841_62732_-341--ca17_35h255'
  const next = '#space-slide-f00_-20627_4500_-4841_62732_1788--ca17_35h255'
  const callbacks = []
  const writes = []
  const clock = {
    setTimeout(fn) {
      callbacks.push(fn)
      return callbacks.length
    },
    clearTimeout() {},
  }
  const queue = deferPose(
    () => fragment,
    () => writes.push(fragment),
    clock,
  )
  queue.moved()
  fragment = next
  callbacks[0]()
  assert.deepEqual(writes, [])
  queue.moved()
  queue.moved()
  callbacks[1]()
  assert.deepEqual(writes, [])
  queue.flush()
  callbacks[2]()
  assert.deepEqual(writes, [next])
  queue.moved()
  queue.cancel()
  callbacks[3]()
  assert.deepEqual(writes, [next])
  queue.moved()
  callbacks[4]()
  assert.deepEqual(writes, [next, next])
})

test('a second pointer event cannot swallow a new fragment or commit after exit', () => {
  let hash = 'first',
    count = 0
  const callbacks = []
  const clock = {
    setTimeout(fn) {
      callbacks.push(fn)
      return 0
    },
    clearTimeout() {},
  }
  const q = deferPose(
    () => hash,
    () => count++,
    clock,
  )
  q.moved()
  hash = 'second'
  q.moved()
  q.flush()
  callbacks[0]()
  assert.equal(count, 0)
  q.moved()
  q.cancel()
  q.flush()
  callbacks[1]()
  assert.equal(count, 0)
})
