import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch, T, V } from '../game/kit.js'
import { rails, display, originalSet, upperRail, wallX, wallZ } from '../game/archive-wall.js'
import { handsetGeometry, pocketWall } from '../game/pocket-phones.js'

test('eight shelves, forty-five backs, only one deep black aerial cover', () => {
  assert.equal(display.length, 45)
  assert.equal(rails.length, 8)
  assert.deepEqual(
    originalSet.map((p) => p.style),
    ['twoTone', 'convex', 'convex', 'glass', 'glass', 'bands', 'bands'],
  )
  assert.ok(originalSet[6].h > originalSet[5].h && originalSet[5].h > originalSet[4].h)
  assert.equal(new Set(display.map((p) => p.serial)).size, 45)
  const g = handsetGeometry()
  const boxes = display.map((p, i) => {
    const { first, count, serial } = g.userData.ranges[i]
    assert.equal(serial, p.serial)
    const bounds = new T.Box3()
    for (let n = first; n < first + count; n++)
      bounds.expandByPoint(V().fromBufferAttribute(g.attributes.position, n).multiplyScalar(1000))
    const shelf = rails.filter((r) => p.y === r.y && Math.abs(p.x - r.x) < r.width / 2)
    assert.equal(shelf.length, 1)
    const { x, y, width } = shelf[0]
    assert.ok(bounds.min.x > x - width / 2 + 3 && bounds.max.x < x + width / 2 - 3)
    assert.ok(bounds.min.y >= y + 2.999 && bounds.min.y < y + 3.001)
    assert.ok(bounds.max.y < y + 182)
    assert.ok(bounds.min.z > 26 && bounds.max.z < 69)
    return bounds
  })
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) assert.ok(!boxes[i].intersectsBox(boxes[j]))
  assert.equal(rails[0], upperRail)
})
test('each phone is a closed, consistently wound shell with finite normals and finish', () => {
  const g = handsetGeometry()
  const { position, normal, finishKey, color } = g.attributes
  assert.equal(g.userData.ranges.length, 45)
  assert.equal(g.groups.length, 0)
  assert.ok(g.index.count / 3 < 12000)
  for (const attr of [position, normal, finishKey, color]) {
    assert.equal(attr.count, position.count)
    assert.ok(attr.array.every(Number.isFinite))
  }
  const v = V()
  for (let i = 0; i < normal.count; i++)
    assert.ok(Math.abs(v.fromBufferAttribute(normal, i).length() - 1) < 1e-5)
  assert.ok(finishKey.array.every((x) => x >= 0 && x <= 1))
  const tri = g.index.array,
    a = V(),
    b = V(),
    c = V(),
    edges = new Set()
  const edge = (i, j) => {
    assert.equal(edges.has(i * position.count + j), false)
    edges.add(i * position.count + j)
  }
  for (let k = 0; k < tri.length; k += 3) {
    const i = tri[k],
      j = tri[k + 1],
      l = tri[k + 2]
    a.fromBufferAttribute(position, i)
    b.fromBufferAttribute(position, j)
    c.fromBufferAttribute(position, l)
    const n = b.sub(a).cross(c.sub(a))
    assert.ok(n.lengthSq() > 1e-24)
    assert.ok(n.dot(v.fromBufferAttribute(normal, i)) > -1e-10)
    edge(i, j)
    edge(j, l)
    edge(l, i)
  }
  for (const id of edges)
    assert.ok(edges.has((id % position.count) * position.count + Math.floor(id / position.count)))
})

test('a level window stays straight on each glass panel, including both ends of the rounded rectangle', () => {
  const geometry = handsetGeometry()
  const normals = geometry.getAttribute('normal')
  const points = geometry.getAttribute('position')
  for (const [i, p] of display.entries()) {
    const { first, count } = geometry.userData.ranges[i]
    const last = first + count - 1
    const M = new T.Matrix4().makeRotationFromEuler(new T.Euler(-p.lean, p.yaw, 0, 'YXZ')).invert()
    const panel = V().fromBufferAttribute(points, last)
    const v = V(),
      q = V()
    let vertices = 0
    for (let k = first; k <= last; k++) {
      q.fromBufferAttribute(points, k).sub(panel).applyMatrix4(M)
      v.fromBufferAttribute(normals, k).transformDirection(M)
      if (Math.abs(q.z) > 1e-6) continue
      vertices++
      if (p.style === 'convex' || p.style === 'twoTone') {
        assert.ok(Math.abs(v.x / v.z - 1.73 * q.x) < 0.000001)
        assert.ok(Math.abs(v.y / v.z - 0.593 * q.y) < 0.000001)
      } else {
        assert.ok(
          v.z > 0.99999999 && Math.hypot(v.x, v.y) < 1e-6,
          'flat shell ' + p.serial + ' normal ' + k,
        )
      }
    }
    assert.ok(vertices >= (p.serial <= 7 ? 33 : 17), 'entire cover sampled ' + p.serial)
  }
})

test('case trim, camera apertures, inscriptions and the custom enamel buffer agree in world space', () => {
  const root = new T.Group()
  const rack = new Batch(root, 'museum')
  const tags = []
  rack.sign = function (x, y, z, w, h, ry, draw, opt) {
    const p = V(x, y, z).applyMatrix4(this.mx)
    tags.push({ p, key: opt.key })
  }
  rack.at(wallX, 0, wallZ, -Math.PI / 2, () => pocketWall(rack))
  root.updateMatrixWorld()
  const shell = rack.group.children.find((m) => m.geometry.attributes.finishKey)
  assert.ok(shell)
  assert.equal(tags.length, 7)
  assert.equal(new Set(tags.map((t) => t.key)).size, 7)
  const data = shell.geometry.attributes.position
  const point = V()
  const caps = []
  for (let i = 0; i < tags.length; i++) {
    const p = tags[i].p.clone().applyMatrix4(shell.matrixWorld.clone().invert())
    const { first, count } = shell.geometry.userData.ranges[i]
    const bounds = new T.Box3()
    for (let n = first; n < first + count; n++) bounds.expandByPoint(point.fromBufferAttribute(data, n))
    assert.ok(Math.abs(p.x - bounds.getCenter(V()).x) < 0.002)
    assert.ok(bounds.min.y < p.y && p.y < bounds.max.y)
    assert.ok(bounds.min.z < p.z && p.z < bounds.max.z + 0.002)
  }
  for (const group of rack.geo.values()) {
    for (const [mx, color] of group) {
      assert.ok(mx.elements.every(Number.isFinite))
      if (color.getHex() === 0x14171b) caps.push(V().setFromMatrixPosition(mx))
    }
  }
  assert.ok(caps.length > 0)
  assert.ok(caps.every((p) => Math.abs(p.z - (wallZ + originalSet[0].x * 0.001)) < 0.002))
  const shader = {
    uniforms: {},
    vertexShader: T.ShaderLib.standard.vertexShader,
    fragmentShader: T.ShaderLib.standard.fragmentShader,
  }
  shell.material.onBeforeCompile(shader)
  assert.match(shader.vertexShader, /vEnamel=finishKey;/)
  assert.match(shader.fragmentShader, /vec3 backRay=/)
  assert.match(shader.fragmentShader, /metalnessFactor=vEnamel.y;/)
})
