import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { houses, firstOrbit, firstPitch, skyFrame, placards, address, locate } from '../game/visit-frame.js'

import { stops } from '../game/stops.js'
import { zone, zones } from '../game/story.js'
import { arrivalLabel } from '../game/visit-frame.js'

test('A guest walking in sees the selected place at all twelve landing points', () => {
  const places = [
    '主楼入口',
    '主楼 · 中庭',
    '主楼 · 器材区',
    '主楼 · 滑梯',
    '3 号楼 · 入口',
    '3 号楼 · 下沉客厅',
    '3 号楼 · 餐区',
    '3 号楼 · 长廊',
    '5 号楼 · 入口',
    '5 号楼 · 前厅',
    '5 号楼 · 剪辑室',
    '5 号楼 · 产品部',
  ]
  const regions = [0, 1, 3, 5, 9, 9, 10, 11, 0, 6, 7, 8]
  let k = 0
  for (const h of houses)
    for (const [mark] of h.marks) {
      const loc = { y: 0, ...stops[mark - 1].view }
      const old = { ...loc }
      const region = zone(loc)
      assert.equal(region, regions[k])
      assert.equal(arrivalLabel(loc, region, zones[region]), places[k], String(mark))
      assert.deepEqual(loc, old)
      k++
    }
  assert.equal(k, places.length)
})

test('Across the shared courtyard the label changes while the quest region stays put', () => {
  const line = [-3.9, 0, 2.917, 5.9].map((x) => ({ x, y: 0, z: 13.485 }))
  assert.deepEqual(line.map(zone), [0, 0, 0, 0])
  assert.deepEqual(
    line.map((p) => arrivalLabel(p, zone(p), zones[zone(p)])),
    ['主楼入口', '主楼入口', '5 号楼 · 入口', '5 号楼 · 入口'],
  )
  for (const [x, y, z] of [
    [-24, 0, 14],
    [-25, 4.5, 5],
    [-20, 4.5, 39],
    [12, 0, 12.6],
    [2, 0, -7],
    [-27, 0, 42],
  ]) {
    const a = { x, y, z },
      n = zone(a)
    assert.equal(arrivalLabel(a, n, zones[n]), zones[n])
  }
})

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
