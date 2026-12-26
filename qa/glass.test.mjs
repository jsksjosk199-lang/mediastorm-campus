import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, Vector3 } from 'three'
import { fitOptics } from '../game/optical-glass.js'
import { LightResponse } from '../game/light-response.js'
import { displaySpace, grindLens, reflectDisplays } from '../game/screen-reflection.js'
import { GlassMeter } from '../game/glass-meter.js'

const close = (a, b, epsilon = 1e-6) => assert.ok(Math.abs(a - b) < epsilon, a + ' vs ' + b)

test('same cut, same aperture response at different render rates, including partial reversals', () => {
  const track = (hz) => {
    const light = new LightResponse()
    const span = (seconds) => {
      const frames = Math.round(seconds * hz)
      for (let k = 0; k < frames; k++) light.step(seconds / frames)
      return light.iris
    }
    light.switchTo(true)
    assert.equal(span(0.16), 0)
    const growing = span(0.49)
    assert.ok(growing > 0.4 && growing < 0.8)
    light.switchTo(false)
    assert.equal(span(0.12), growing)
    const falling = span(0.2)
    assert.ok(falling < growing && falling > 0)
    light.switchTo(true)
    const midway = span(0.4)
    assert.ok(midway > falling && midway < 1)
    light.switchTo(false, true)
    assert.equal(light.iris, 0)
    light.switchTo(true, true)
    assert.equal(light.iris, 1)
    light.reset()
    assert.equal(light.step(8), 0)
    return [growing, falling, midway]
  }
  const reference = track(24)
  for (const hz of [12, 15, 30, 60, 75, 90, 120, 240]) {
    track(hz).forEach((a, k) => close(a, reference[k], 1e-10))
  }
})

test('LCD origin and corners include the editing room rotation, Y down', () => {
  const frame = new Matrix4().makeRotationY(-1.58).setPosition(27.75, 0, -12.36)
  const saved = frame.clone()
  const space = displaySpace(frame, -0.33, 1.11, -0.76, 0.64, 0.36)
  for (const [u, v] of [
    [0, 0],
    [0.5, -0.5],
    [-0.5, 0.5],
    [0.23, 0.44],
  ]) {
    const screen = new Vector3(-0.33 + 0.64 * u, 1.11 - 0.36 * v, -0.76)
    const p = screen.applyMatrix4(frame).applyMatrix4(space)
    close(p.x, u)
    close(p.y, v)
    close(p.z, 0)
  }
  assert.ok(frame.equals(saved))
})

test('a custom grind is a local copy with outward, unit, symmetric normals', () => {
  const first = new Group(),
    second = new Group()
  for (const head of [first, second]) fitOptics({ b: { head } }, { f: false, id: 'edit' }, 0.745, 36)
  const lenses = first.getObjectByName('Spectacles')
  const blank = lenses.geometry
  const save = blank.attributes.position.array.slice()
  assert.equal(second.getObjectByName('Spectacles').geometry, blank)
  const glass = grindLens(blank)
  const { position: p, normal: n } = glass.attributes
  const side = p.count / 2
  assert.equal(side, 217)
  for (let i = 0; i < side; i++) {
    close(p.getX(i), -p.getX(i + side))
    close(p.getY(i), p.getY(i + side))
    close(p.getZ(i), p.getZ(i + side))
    const normal = new Vector3().fromBufferAttribute(n, i)
    close(normal.length(), 1)
    assert.ok(normal.z > 0.8)
    close(normal.x, -n.getX(i + side))
    close(normal.y, n.getY(i + side))
  }
  const tick = { value: 103 }
  const panels = [new Matrix4(), new Matrix4()]
  reflectDisplays(first, '', { frame: tick }, panels)
  reflectDisplays(first, '', { frame: tick }, panels)
  assert.notEqual(lenses.geometry, blank)
  assert.deepEqual(blank.attributes.position.array, save)
  assert.equal(lenses.children.length, 1)
  const live = lenses.children[0]
  assert.equal(live.geometry, lenses.geometry)
  assert.equal(live.material.uniforms.frame, tick)
  assert.equal(live.material.uniforms.rightDisplay.value, panels[1])
  assert.equal(second.getObjectByName('Monitor glints'), undefined)
})

test('a centre hit cannot count a cropped barrel or a ray behind the camera', () => {
  // A planar mirror at x=-1 projects the display with a 2x magnification in
  // panel space. It spans (u,v) = [.2,.8] x [.2,.8] on the reflected image.
  const mirror = new Mesh(new PlaneGeometry(0.3, 0.3, 5, 5).translate(-1, 0, 0))
  const inverse = displaySpace(new Matrix4().makeRotationY(Math.PI), 1, 0, -1, 1, 1)
  const marks = [
    [
      [0.5, 0.5],
      [0.35, 0.49],
      [0.65, 0.49],
      [0.5, 0.74],
    ],
    [
      [0.5, 0.5],
      [0.49, 0.92],
    ],
    [
      [0.5, 0.5],
      [0.1, 0.5],
    ],
  ]
  const meter = new GlassMeter(mirror, inverse, marks)
  const cam = new PerspectiveCamera(52, 16 / 9, 0.01, 10)
  cam.position.set(-1, 0, 1)
  cam.updateMatrixWorld()
  assert.equal(meter.read(cam), 1)
  cam.fov = 8
  cam.updateProjectionMatrix()
  assert.equal(meter.read(cam), 0)
  cam.fov = 52
  cam.updateProjectionMatrix()
  cam.position.z = -1
  cam.lookAt(-1, 0, 0)
  cam.updateMatrixWorld()
  assert.equal(meter.read(cam), 0)
  assert.equal(meter.samples, 0)
  cam.position.z = 1
  cam.lookAt(-1, 0, 2)
  cam.updateMatrixWorld()
  assert.equal(meter.read(cam), 0)
})
