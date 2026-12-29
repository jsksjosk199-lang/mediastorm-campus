import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Group, Object3D, PerspectiveCamera, OrthographicCamera } from 'three'
import { gateHair, screenHeight, minimumHairPixels } from '../game/hair-visibility.js'
function setup() {
  const scene = new Scene(),
    group = new Group(),
    mesh = new Group(),
    head = new Object3D()
  head.name = 'Silk'
  mesh.add(head)
  group.add(mesh)
  scene.add(group)
  const actor = { mesh, group }
  const cast = [actor, { group: new Group() }]
  let trace = []
  scene.onBeforeRender = function () {
    assert.equal(this, scene)
    trace.push('in')
  }
  scene.onAfterRender = function () {
    assert.equal(this, scene)
    trace.push('out')
  }
  const renderer = { getCurrentViewport: (v) => v.set(0, 0, 1920, 1080) }
  gateHair(scene, cast)
  const view = (z, ortho = false) => {
    const c = ortho
      ? new OrthographicCamera(-2, 2, 1, -1, 0.02, 200)
      : new PerspectiveCamera(48, 16 / 9, 0.02, 200)
    c.position.set(0, 0, z)
    c.updateMatrixWorld()
    scene.updateMatrixWorld()
    return c
  }
  const draw = (camera, callback) => {
    scene.onBeforeRender(renderer, scene, camera)
    try {
      callback()
    } finally {
      scene.onAfterRender(renderer, scene, camera)
    }
  }
  return { scene, head, group, actor, cast, trace, view, draw }
}
test('far overlay is out of the render list, close and reflected views remain independent', () => {
  const { head, trace, view, draw } = setup()
  const far = view(34),
    close = view(0.9)
  assert.ok(screenHeight(head, far, 1080) < minimumHairPixels)
  assert.ok(screenHeight(head, close, 1080) > minimumHairPixels)
  draw(far, () => {
    assert.equal(head.visible, false)
    draw(close, () => {
      assert.equal(head.visible, true)
      draw(far, () => assert.equal(head.visible, false))
      assert.equal(head.visible, true)
    })
    assert.equal(head.visible, false)
  })
  assert.equal(head.visible, true)
  assert.deepEqual(trace, ['in', 'in', 'in', 'out', 'out', 'out'])
  draw(close, () => {
    assert.equal(head.visible, true)
    draw(far, () => assert.equal(head.visible, false))
    assert.equal(head.visible, true)
  })
  draw(view(40, true), () => assert.equal(head.visible, true))
})
test('honours hidden layers, clothing changes and late seated meshes', () => {
  const { head, actor, group, view, draw, cast } = setup()
  head.visible = false
  draw(view(0.8), () => assert.equal(head.visible, false))
  assert.equal(head.visible, false)
  head.visible = true
  group.visible = false
  draw(view(20), () => assert.equal(head.visible, true))
  group.visible = true
  const replacement = new Group(),
    layer = new Object3D()
  layer.name = 'Silk'
  replacement.add(layer)
  actor.mesh = replacement
  group.add(replacement)
  const late = new Group(),
    thread = new Object3D()
  thread.name = 'Silk'
  late.add(thread)
  cast[1].mesh = late
  cast[1].group.add(late)
  draw(view(25), () => {
    assert.equal(layer.visible, false)
    assert.equal(thread.visible, false)
    assert.equal(head.visible, true)
  })
  assert.equal(layer.visible, true)
  assert.equal(thread.visible, true)
})
test('the threshold depends on the actual render target, not CSS screen width', () => {
  const { head, view } = setup()
  const lens = view(4)
  const small = screenHeight(head, lens, 360),
    large = screenHeight(head, lens, 2160)
  assert(small < minimumHairPixels && large > minimumHairPixels)
  assert(Math.abs(large / small - 6) < 1e-7)
})

test('floor and vehicle scenes select their own hair level and unwind in order', () => {
  const room = new Scene(),
    floor = new Scene(),
    car = new Scene(),
    group = new Group(),
    mesh = new Group(),
    hair = new Object3D()
  hair.name = 'Silk'
  mesh.add(hair)
  group.add(mesh)
  room.add(group)
  const attach = gateHair(room, [{ mesh, group }])
  attach(floor)
  attach(car)
  const first = floor.onBeforeRender
  attach(floor)
  assert.equal(floor.onBeforeRender, first)
  const far = new PerspectiveCamera(48, 16 / 9, 0.02, 200),
    close = far.clone()
  far.position.z = 34
  close.position.z = 0.8
  far.updateMatrixWorld()
  close.updateMatrixWorld()
  room.updateMatrixWorld()
  const renderer = { getCurrentViewport: (v) => v.set(0, 0, 1920, 1080) }
  room.onBeforeRender(renderer, room, far)
  assert.equal(hair.visible, false)
  floor.onBeforeRender(renderer, floor, close)
  assert.equal(hair.visible, true)
  car.onBeforeRender(renderer, car, far)
  assert.equal(hair.visible, false)
  car.onAfterRender(renderer, car, far)
  assert.equal(hair.visible, true)
  floor.onAfterRender(renderer, floor, close)
  assert.equal(hair.visible, false)
  room.onAfterRender(renderer, room, far)
  assert.equal(hair.visible, true)
})
