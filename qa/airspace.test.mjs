// Headless numerical coverage of both bridges. No DOM or renderer.
import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { AirCam } from '../game/aircam.js'
import { traceway, BANK_A, BANK_B } from '../game/traceway.js'
import { Airspace, high, low, reach } from '../game/airspace.js'
const route = traceway()
const makeGame = () => ({
  t: 0,
  camera: new PerspectiveCamera(48, 16 / 9, 0.1, 4000),
  p: { settings: {} },
  district: { route },
})
test('Tracking passes sweep the bridge foundations without snapping from one side of a pier to the other', () => {
  for (let k = 0; k < 5; k++) {
    const g = makeGame(),
      air = new AirCam(g, k)
    let last = air.ship,
      highest = 0,
      clearance = Infinity,
      passes = 0,
      cuts = 0
    for (let i = 0; i <= 30 * 750; i++) {
      const p = air.eye
      const { x, y, z } = p
      g.t = i / 30
      air.pose(1 / 30)
      const edge = route.nearest(p.x, p.z)
      assert.ok(
        Math.abs(p.x) < reach && p.z >= BANK_A + 10 && p.z <= BANK_B - 10 && p.y >= low && p.y <= high,
      )
      if (edge.distance < 11.3) {
        passes++
        assert.ok(p.y < edge.roadY - 2.33 || p.y > edge.roadY + 26.5)
      }
      for (const col of air.space.piers) {
        if (p.y > edge.roadY + 10) continue
        clearance = Math.min(
          clearance,
          Math.max(Math.abs(col.x - p.x) - col.rx, Math.abs(col.z - p.z) - col.rz),
        )
      }
      for (const ship of air.space.ships) {
        const spec = ship.boat.config
        if (Math.abs(ship.x - p.x) > spec.length * 0.5 || Math.abs(ship.z - p.z) > spec.width * 0.5)
          continue
        assert.ok(p.y > ship.y + spec.height)
      }
      if (last !== air.ship) {
        // A hard cut to a new subject occurs at the end of the tracking
        // reach. There must not be a velocity impulse in the rain pass.
        assert.equal(air.velocity.length(), 0)
        cuts++
        last = air.ship
      } else if (i) highest = Math.max(highest, Math.hypot(x - p.x, y - p.y, z - p.z) * 30)
    }
    assert.ok(highest < 25 && clearance > 0.25)
    assert.ok(passes > 100)
    console.log(
      air.label,
      'samples over or under a bridge',
      passes,
      'peak speed',
      highest.toFixed(2),
      'm/s, cuts',
      cuts,
    )
  }
})
test('Camera cannot climb through a span from below or dive through it from above', () => {
  for (const x of [405, -409]) {
    const air = new Airspace(route)
    air.update(1.17)
    const p = new Vector3(x, 3.1, 364)
    const y = route.nearest(p.x, p.z).roadY
    for (let i = 0; i < 100; i++) {
      p.y += 1.5
      air.resolve(p, false)
      assert.ok(p.y < y - 2)
    }
    // Leave the bridge, climb freely, then approach from above.
    p.x += 115
    p.y = 180
    air.resolve(p, false)
    assert.equal(p.y, 180)
    p.x = x
    for (let i = 0; i < 100; i++) {
      p.y -= 1.5
      air.resolve(p, false)
      assert.ok(p.y > y + 26)
    }
  }
})
test('Switch between tracking and free movement without a lens jump', () => {
  for (let k = 0; k < 5; k++) {
    const g = makeGame(),
      air = new AirCam(g, k)
    air.pose(0)
    const before = air.eye.clone(),
      angle = g.camera.quaternion.clone()
    air.toggle()
    air.pose(0)
    assert.ok(before.distanceTo(air.eye) < 0.01 && angle.angleTo(g.camera.quaternion) < 1e-5)
    for (let i = 0; i < 600; i++) {
      g.t = i / 30
      air.pose(1 / 30, false, { gas: 1, turn: 1, push: true, vertical: 1 })
    }
    assert.ok(Math.abs(air.eye.x) <= reach && air.eye.z >= BANK_A + 10 && air.eye.z <= BANK_B - 10)
  }
})
