import assert from 'node:assert/strict'
import { Session, dims } from './session.mjs'

// Measure the moving occluder in the lit courtyard, outside either
// shoe's baked contact patch. Check that a hidden first-person rig can
// cast, but a clean architecture comparison cannot.
const t = new Session({ prefix: 'cast-shadow', device: dims(960, 540) })
await t.execute(async () => {
  const row = await t.eval(() => {
    const g = game,
      r = g.renderer,
      gl = r.getContext(),
      pass = g.actorShadows
    const actor = g.staff.find((p) => p.id === 'he')
    const old = { x: actor.x, z: actor.z, angle: actor.angle }
    g.setQuality(2)
    g.resolution = 1
    g.resize()
    g.changeDay(0)
    Object.assign(actor, { x: -2.84, y: 0, z: 20, angle: 0.344 })
    const yaw = Math.atan2(-0.683 + 2.242, 22.513 - 19.634)
    const pitch = Math.atan2(1.06 - 0.481, Math.hypot(-0.683 + 2.242, 22.513 - 19.634))
    g.scriptView = { x: -0.683, y: 1.06, z: 22.513, yaw, pitch, fov: 37 }
    g.cameraPose(0, true)
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight
    const read = () => {
      const data = new Uint8Array(w * h * 4)
      g.draw(0)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
      return data
    }
    read()
    const lit = read()
    const near = pass.close
    g.disableBodies = true
    const inactive = read()
    g.disableBodies = false
    const again = read()
    let changed = 0,
      error = 0,
      max = 0
    for (let i = Math.floor(0.08 * h); i < 0.46 * h; i++) {
      for (let j = Math.floor(0.44 * w); j < 0.79 * w; j++) {
        const k = 4 * (i * w + j)
        const floor = inactive[k + 1] - lit[k + 1]
        if (floor > 8) changed++
        if (floor > max) max = floor
        error += Math.abs(again[k + 1] - lit[k + 1])
      }
    }
    const data = actor.actor.mesh
    const before = { ...data.geometry.drawRange }
    const index = data.userData.tier
    pass.draw(g)
    const same =
      index === data.userData.tier &&
      before.start === data.geometry.drawRange.start &&
      before.count === data.geometry.drawRange.count
    Object.assign(actor, old)
    g.scriptView = null
    g.mode = 'play'
    g.state.mode = 1
    if (!g.warp({ x: -2.84, z: 20, yaw: -0.636, pitch: 0.825 }))
      throw Error('invalid first person test mark')
    g.cameraPose(0, true)
    g.draw(0)
    const body = g.population.player[g.state.role]
    const first = !body.group.visible && body.silhouette && pass.figures > 0
    const tiers = []
    for (const q of [0, 1, 2]) {
      g.setQuality(q)
      g.cameraPose(0, true)
      g.draw(0)
      tiers.push(pass.passes)
    }
    g.changeDay(2)
    g.draw(0)
    const rain = pass.figures
    g.changeDay(0)
    g.stop(2, true)
    g.cameraPose(0, true)
    g.draw(0)
    const clean = pass.figures
    return { changed, error, max, near, same, first, tiers, rain, clean, code: gl.getError() }
  })
  console.log(JSON.stringify(row))
  assert.ok(row.changed > 550 && row.max > 18)
  assert.ok(row.error < 140 && row.near >= 1)
  assert.ok(row.first && row.same)
  assert.equal(row.tiers[0], 0)
  assert.equal(row.tiers[1], 1)
  assert.ok(row.tiers[2] >= 1)
  assert.equal(row.rain + row.clean + row.code, 0)
  assert.deepEqual(t.errors, [])
})
