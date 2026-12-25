import assert from 'node:assert/strict'
import { Session, dims } from './session.mjs'

const t = new Session({ prefix: 'reflected-crew', device: dims(1024, 576) })
await t.execute(async () => {
  const stats = await t.eval(() => {
    const g = game,
      r = g.renderer,
      gl = r.getContext(),
      probes = g.world.displayCasts
    g.mode = 'play'
    g.setQuality(2)
    g.resolution = 1
    g.resize()
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight
    const frame = () => {
      const pixels = new Uint8Array(w * h * 4)
      g.draw(0)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      return pixels
    }
    function diff(a, b) {
      let dark = 0,
        hot = 0,
        all = 0,
        touched = 0
      for (let i = 1; i < a.length; i += 4) {
        const d = a[i] - b[i]
        if (d > 18) dark++
        if (d < -18) hot++
        if (Math.abs(d) > 2) touched++
        all += Math.abs(d)
      }
      return { dark, hot, all, touched }
    }
    const acc = []
    for (const pass of probes) {
      const { group, center } = pass
      const truck = center.x > 0
      const yaw = truck ? 2.233 : 1.327,
        px = truck ? 1.881 : -1.806,
        pz = truck ? 0.24 : -0.219
      const x = center.x + px * Math.cos(yaw) + pz * Math.sin(yaw)
      const z = center.z - px * Math.sin(yaw) + pz * Math.cos(yaw)
      g.setQuality(2)
      const days = truck ? [0, 2] : [0]
      const geom = group.children.find((o) => o.material.name === 'Display coachwork')
      geom.geometry.computeBoundingBox()
      const { min, max } = geom.geometry.boundingBox
      const size = [max.x - min.x, max.y - min.y, max.z - min.z]
      const row = { truck, size, days: [] }
      for (const phase of days) {
        g.changeDay(phase)
        g.state.role = phase === 0 ? 0 : 3
        g.state.mode = 1
        if (!g.warp({ x, z, yaw: yaw + (truck ? 1.532 : -1.542), pitch: truck ? 0.264 : 0.463 }))
          throw Error('No access to the door')
        if (Math.hypot(g.state.x - x, g.state.z - z) > 0.088) throw Error('Footprint obstructed')
        g.cameraPose(0, true)
        frame()
        const on = frame()
        const count = pass.views
        const fading = pass.strength.x
        const draw = pass.draw
        pass.draw = () => pass.strength.set(0, 0)
        const off = frame()
        pass.draw = draw
        const again = frame()
        row.days.push({
          phase,
          fading,
          delta: diff(off, on),
          restored: diff(again, on),
          grew: pass.views > count,
          show: g.population.player[g.state.role].group.visible,
        })
      }
      const counts = []
      for (const q of [1, 0]) {
        const start = pass.views
        g.setQuality(q)
        g.cameraPose(0, true)
        g.draw(0)
        counts.push([q, pass.strength.x, pass.views - start])
      }
      row.economy = counts
      g.setQuality(2)
      g.stop(2, true)
      g.cameraPose(0, true)
      g.draw(0)
      row.off = pass.strength.length()
      g.focus = null
      g.mode = 'play'
      acc.push(row)
    }
    return acc
  })
  console.log(JSON.stringify(stats))
  assert.ok(stats.length > 0)
  for (const row of stats) {
    assert.deepEqual(row.economy, [
      [1, 0, 0],
      [0, 0, 0],
    ])
    assert.equal(row.off, 0)
    for (const d of row.days) {
      assert.ok(d.grew && !d.show && d.fading > 0.99)
      assert.ok(d.delta.dark + d.delta.hot > 360)
      assert.ok(d.restored.touched < 5)
    }
    if (row.truck) {
      assert.ok(Math.abs(row.size[0] - 2.413) < 0.083)
      assert.ok(Math.abs(row.size[2] - 5.683) < 0.084)
      assert.ok(Math.abs(row.size[1] - 1.788) < 0.056)
    }
  }
})
