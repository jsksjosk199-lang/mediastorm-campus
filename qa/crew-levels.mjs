import { Session, opts } from './session.mjs'
import assert from 'node:assert/strict'
const t = new Session({ prefix: process.env.PREFIX || 'crew-levels', device: opts() })
await t.execute(async () => {
  const results = await t.eval(() => {
    const g = game,
      view = g.camera.clone(),
      rigs = [],
      positions = []
    g.scene.traverse((o) => {
      if (o.isSkinnedMesh && o.geometry.attributes.textile) rigs.push(o)
    })
    let worst = 0,
      checks = 0
    for (const rig of rigs) {
      const geom = rig.geometry,
        ranges = rig.userData.ranges
      if (!ranges || ranges.reduce((a, b) => a + b, 0) !== geom.index.count)
        throw Error('invalid triangle ranges')
      const weights = geom.attributes.skinWeight
      for (let i = 0; i < weights.count; i++) {
        const sum = weights.getX(i) + weights.getY(i) + weights.getZ(i) + weights.getW(i)
        worst = Math.max(worst, Math.abs(sum - 1))
      }
      const h = g.renderer.getCurrentViewport({ copy: (v) => v }).w
      const center = debugGame.V(0, 0.954, 0).applyMatrix4(rig.matrixWorld)
      const size = debugGame
        .V(0, 1, 0)
        .applyMatrix4(rig.matrixWorld)
        .distanceTo(debugGame.V().applyMatrix4(rig.matrixWorld))
      // A long lens from the same mark needs full facial detail. Repeat in
      // reverse to catch stale ranges when changing from a water reflection.
      for (const [px, tier] of [
        [510, 0],
        [155, 1],
        [58, 2],
        [500, 0],
        [47, 2],
        [243, 1],
      ]) {
        view.position.copy(center)
        view.position.z += 5
        view.lookAt(center)
        view.fov = (2 * Math.atan((0.891 * h * size) / (5 * px)) * 180) / Math.PI
        view.updateProjectionMatrix()
        view.updateMatrixWorld()
        rig.onBeforeRender(g.renderer, g.scene, view, geom)
        const first = ranges.slice(0, tier).reduce((a, b) => a + b, 0)
        if (geom.drawRange.start !== first || geom.drawRange.count !== ranges[tier])
          throw Error('projection mismatch ' + tier)
        checks++
      }
    }
    g.close()
    const samples = []
    for (const [i, q] of [
      [0, 0],
      [3, 1],
      [7, 2],
      [9, 0],
      [35, 2],
      [36, 1],
    ]) {
      g.setQuality(q)
      g.stop(i)
      g.frame(0.04)
      g.draw(0)
      const gl = g.renderer.getContext()
      const visible = rigs.filter((r) => r.parent.visible)
      for (const r of visible) {
        const g = r.geometry
        if (g.drawRange.count + g.drawRange.start > g.index.count) throw Error('drawRange clipped')
      }
      positions.push(visible.length)
      samples.push([i + 1, q, gl.getError(), gl.isContextLost()])
    }
    return { rigs: rigs.length, checks, worst, positions, samples }
  })
  console.log(results)
  assert.equal(results.rigs, 31)
  assert.equal(results.checks, 186)
  assert.ok(results.worst < 0.000001)
  for (const [, , error, lost] of results.samples) {
    assert.equal(lost, false)
    assert.equal(error, 0)
  }
})
