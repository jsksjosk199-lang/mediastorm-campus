// Fixed cameras, deterministic actor poses, synchronized end-of-batch timing.
// Report scene triangles and measured time separately. Throttled or software
// WebGL results are not a promise about the frame rate on other devices.
import { Session, opts } from './session.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const session = new Session({ prefix: process.env.PREFIX || 'cast-perf', device: opts() })
const n = Math.max(4, Number(process.env.N || 18))
const q = Number(process.env.Q || 1)
await session.execute(async (t) => {
  const file = 'visuals/' + t.prefix + '.json'
  const result = await t.eval(
    ({ n, q }) => {
      const g = game,
        r = g.renderer,
        gl = r.getContext(),
        info = gl.getExtension('WEBGL_debug_renderer_info')
      g.close()
      g.setQuality(q)
      const rigs = []
      g.scene.traverse((m) => {
        if (m.isSkinnedMesh && m.geometry.attributes.textile) rigs.push(m)
      })
      const resolution = [g.el.width, g.el.height]
      const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'n/a'
      return {
        n,
        q,
        gpu,
        resolution,
        rigs: rigs.length,
        levels: rigs.filter((r) => r.userData.ranges).length,
        tests: [],
      }
    },
    { n, q },
  )
  console.log(JSON.stringify(result))
  assert.equal(result.rigs, 31)
  assert.equal(result.rigs, result.levels)
  for (const point of (process.env.PLACES || '0,3,8').split(',')) {
    const study = await t.eval(
      async ([point, n]) => {
        const g = game,
          r = g.renderer,
          gl = r.getContext()
        const scene = debugGame.places[Number(point)]
        g.warp(scene)
        const buf = new Uint8Array(4)
        const flush = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, buf)
        const tick = (f) =>
          new Promise((ok) =>
            requestAnimationFrame(() => {
              f()
              ok()
            }),
          )
        const camera = g.camera
        const rounds = []
        const snapshots = {}
        const time = g.t
        const sample = (i) => {
          g.t = time + i / 48
          g.draw(0)
        }
        for (let i = 0; i < 3; i++) sample(i)
        flush()
        for (const [tier, pbr] of [
          [0, 1],
          [-1, 1],
          [-1, 0],
          [-1, 0],
          [-1, 1],
          [0, 1],
        ]) {
          const name = tier === 0 ? 'full' : pbr ? 'auto' : 'base'
          debugGame.setCrewTier(tier)
          debugGame.setPortraitDetail(pbr)
          await tick(() => sample(0))
          const when = [],
            begin = performance.now.bind(performance)
          r.info.autoReset = false
          r.info.reset()
          sample(0)
          if (!snapshots[name]) {
            snapshots[name] = {
              calls: r.info.render.calls,
              triangles: r.info.render.triangles,
              pose: [...camera.position.toArray(), camera.fov],
            }
          }
          r.info.autoReset = true
          flush()
          const start = begin()
          for (let i = 0; i < n; i++) {
            const t0 = begin()
            sample(i)
            when.push(begin() - t0)
          }
          flush()
          const ms = begin() - start
          rounds.push({ name, ms, cpuMs: when.reduce((a, b) => a + b, 0), fps: (n * 1000) / ms })
        }
        debugGame.setCrewTier(-1)
        debugGame.setPortraitDetail(1)
        return { place: scene.name, snapshots, rounds, lost: gl.isContextLost(), error: gl.getError() }
      },
      [point, n],
    )
    result.tests.push(study)
    const x = study.snapshots
    const rates = ['full', 'auto', 'base'].map((k) => {
      const ms = study.rounds.filter((v) => k === v.name).reduce((s, v) => s + v.ms, 0)
      return Math.round((n * 20000) / ms) / 10
    })
    console.log(study.place, x.full.triangles, x.auto.triangles, 'batch fps', rates)
    assert.equal(study.lost, false)
    assert.equal(study.error, 0)
    assert.ok(x.auto.triangles <= x.full.triangles)
    assert.equal(x.auto.triangles, x.base.triangles)
    assert.deepEqual(x.auto.pose, x.full.pose)
    writeFileSync(file, JSON.stringify(result, null, 2))
  }
})
