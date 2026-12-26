import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { houses, firstOrbit, firstPitch, skyFrame, placards, address, locate } from '../game/visit-frame.js'

test('A tour link only selects a public destination on the named roof', () => {
  assert.deepEqual(locate('#visit'), { house: 0, index: 0 })
  const ids = []
  houses.forEach((b, i) => {
    assert.deepEqual(locate('#visit-' + b.id), { house: i, index: 0 })
    b.marks.forEach(([mark], j) => {
      assert.deepEqual(locate(address(i, j)), { house: i, index: j })
      assert.ok(!ids.includes(mark))
      ids.push(mark)
    })
  })
  assert.equal(ids.length, 12)
  for (const bad of [
    '#visit-3-3',
    '#visit-2',
    '#visit-5-01',
    '#visit-3-99',
    '#visit-4-0',
    '#visit-6-0',
    '#visit/5',
    '#visit-5--1',
    '#spot-6',
    '#visit-5-6-1',
    '#visit-3?foo',
  ])
    assert.equal(locate(bad), undefined)
})

test('Roof stems and camera rays agree in portrait, landscape and embedded views', () => {
  const sizes = [
    [320, 602],
    [375, 667],
    [390, 844],
    [412, 915],
    [480, 330],
    [568, 320],
    [667, 375],
    [844, 390],
    [680, 845],
    [720, 405],
    [748, 930],
    [900, 640],
    [1024, 768],
    [1280, 640],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
    [2240, 960],
  ]
  for (const [w, h] of sizes) {
    const c = new PerspectiveCamera(47, w / h, 0.085, 1820)
    for (const pitch of [0.52, firstPitch, 1.08])
      for (let j = 0; j < 72; j++) {
        const yaw = firstOrbit + (Math.PI * j) / 36
        const { pins, edges, camera: q } = skyFrame(w, h, yaw, pitch)
        assert.ok(edges.every(([x, y]) => x >= 0 && x <= w && y >= 0 && y <= h))
        assert.ok(q.fov > 10 && q.fov < 146, JSON.stringify([w, h, pitch, j, q.fov]))
        c.position.set(q.x, q.y, q.z)
        c.rotation.set(-q.pitch, q.yaw, 0, 'YXZ')
        c.fov = q.fov
        c.setViewOffset(c.aspect, 1, q.atlasWindow[0], q.atlasWindow[1], c.aspect, 1)
        c.updateMatrixWorld()
        houses.forEach((house, i) => {
          const p = new Vector3(...house.anchor).project(c)
          const dx = (p.x + 1) * 0.5 * w - pins[i][0],
            dy = (1 - p.y) * 0.5 * h - pins[i][1]
          assert.ok(Math.abs(dx) + Math.abs(dy) < 0.0001)
        })
        for (const k of [0, 1, 2]) {
          const labels = placards(w, h, pins, k)
          labels.forEach((a, i) => {
            assert.ok(a.left >= 0 && a.left + a.w <= w && a.top >= 0 && a.top + a.h <= h)
            for (const b of labels.slice(i + 1))
              assert.ok(
                Math.abs(a.left - b.left) >= a.w + 1 || Math.abs(a.top - b.top) >= a.h + 1,
                JSON.stringify([w, h, pitch, j, k, labels]),
              )
          })
        }
      }
  }
})
