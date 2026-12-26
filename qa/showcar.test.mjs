import test from 'node:test'
import assert from 'node:assert/strict'
import { Sheet, pitch } from '../game/showcar.js'
import { shellParts } from '../game/targa-body.js'
import { badges } from '../game/targa-lamps.js'
import { targaWheels } from '../game/targa-wheels.js'
import { targaCab } from '../game/targa-cab.js'
import { pickup } from '../game/exhibit.js'

// A zero normal can poison a floating point colour buffer when Three
// normalizes it. A wide aperture then spreads the invalid sample to its
// neighbours. Check the geometry sent to the renderer, including glass.
function unitNormals(geometry, label) {
  const n = geometry.getAttribute('normal')
  assert.ok(n.count > 0)
  for (let i = 0; i < n.count; i++) {
    const length = Math.hypot(n.getX(i), n.getY(i), n.getZ(i))
    if (!(Math.abs(length - 1) < 1e-5)) assert.fail(`${label} vertex ${i} has normal length ${length}`)
  }
  return n
}

test('Mirror poles use the limiting plane and a closed cap skips repeated points', () => {
  const sphere = new Sheet()
  sphere.loft(
    18,
    10,
    (u, v) => {
      const t = 2 * Math.PI * u
      const r = Math.sin(Math.PI * v)
      return [Math.cos(t) * r, Math.cos(Math.PI * v), Math.sin(t) * r]
    },
    pitch,
  )
  const mesh = sphere.geometry()
  const normals = unitNormals(mesh, 'sphere')
  const positions = mesh.getAttribute('position')
  for (let i = 0; i < normals.count; i++) {
    const dot =
      normals.getX(i) * positions.getX(i) +
      normals.getY(i) * positions.getY(i) +
      normals.getZ(i) * positions.getZ(i)
    assert.ok(dot > 0.99999, `inverted or tilted at ${i}`)
  }
  const cap = new Sheet()
  cap.polygon(
    [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 0],
      [1, 1, 0],
      [0, 1, 0],
      [0, 0, 0],
    ],
    pitch,
  )
  assert.equal(cap.index.length, 6)
  unitNormals(cap.geometry(), 'cap')
})

test('Main lobby bodywork, windows and headlamps have finite unit normals', () => {
  const paint = new Sheet(),
    glass = new Sheet(),
    lights = new Sheet()
  shellParts(paint)
  badges(paint, glass, lights)
  targaWheels(paint, { shade() {} })
  targaCab(paint, glass)
  for (const [key, sheet] of Object.entries({ paint, glass, lights })) {
    unitNormals(sheet.geometry(), key)
  }
})

test('Both pickup draw calls have finite unit normals', () => {
  const surfaces = new Set()
  pickup(
    {
      at(x, y, z, yaw, draw) {
        draw()
      },
      text() {},
      shade() {},
      mesh(geometry, material) {
        unitNormals(geometry, material.name)
        surfaces.add(material.transparent)
        return {}
      },
    },
    0,
    0,
    0,
  )
  assert.deepEqual(surfaces, new Set([true, false]))
})
