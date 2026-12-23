// Measure frames at fixed rendering scales. Profiles the actual real-time scene.
import { Session, opts } from './session.mjs'
import fs from 'node:fs'
const prefix = process.env.PREFIX || 'perf'
const t = new Session({
  device: opts(),
  init: () => {
    window.startups = []
    const m = new MutationObserver((items) => {
      const label = document.getElementById('load')?.textContent || ''
      if (window.startups.at(-1)?.[0] !== label)
        window.startups.push([label, Math.round(performance.now())])
      if (document.body?.dataset.ok) m.disconnect()
    })
    m.observe(document, { childList: true, subtree: true, characterData: true })
  },
})
await t.execute(async () => {
  const info = await t.eval(() => {
    const r = game.renderer,
      g = r.getContext(),
      mem = r.info.memory
    const ext = g.getExtension('WEBGL_debug_renderer_info')
    return {
      startup: window.startups,
      gpu: ext ? g.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '-',
      mem,
      programs: r.info.programs.length,
      viewport: [innerWidth, innerHeight, game.el.width, game.el.height],
    }
  })
  console.log('Boot', JSON.stringify(info))
  const record = { info, samples: [] }
  for (const quality of (process.env.Q || '1,0').split(',').map(Number)) {
    for (const place of (process.env.PLACES || '0,2,3,6,8,9,12,15').split(',').map(Number)) {
      const r = await t.eval(
        async ({ quality, place, size }) => {
          const G = game,
            R = G.renderer
          G.setQuality(quality)
          G.close()
          if (G.flight) G.toggleDrone()
          if (place === 15) G.toggleDrone()
          else if (!G.warp(debugGame.places[place])) throw Error('bad camera ' + place)
          const log = [],
            ms = () => performance.now(),
            frame = () => new Promise((r) => requestAnimationFrame(r))
          const st = ms(),
            sign = place % 2 === 0 ? 1 : -1
          for (let i = 0; i < 5; i++) {
            G.frame(1 / 60)
            await frame()
          }
          const warm = ms() - st
          let prev = ms()
          for (let i = 0; i < size; i++) {
            G.subject.yaw += sign * 0.0023
            const begin = ms()
            G.frame(1 / 40)
            const cpu = ms() - begin
            await frame()
            const stop = ms()
            log.push({ frame: stop - prev, cpu })
            prev = stop
          }
          const fn = R.renderBufferDirect.bind(R),
            parts = {}
          R.renderBufferDirect = (...args) => {
            const o = args[4]
            let p = o
            while (p.parent && p.parent !== G.scene) p = p.parent
            const tag = p.name || 'other'
            const line = (parts[tag] ??= { tris: 0, calls: 0 })
            let start = R.info.render.triangles
            fn(...args)
            line.calls++
            line.tris += R.info.render.triangles - start
          }
          R.info.autoReset = false
          R.info.reset()
          G.frame(1 / 30)
          const snapshot = { ...R.info.render }
          R.info.autoReset = true
          R.renderBufferDirect = fn
          const stat = (k) => {
            const a = log.map((s) => s[k]).sort((a, b) => a - b)
            return [
              a.reduce((a, b) => a + b, 0) / a.length,
              a[Math.floor(a.length / 2)],
              a[Math.floor(a.length * 0.9)],
            ].map((z) => Math.round(10 * z) / 10)
          }
          return {
            place,
            quality,
            warm: Math.round(warm),
            frame: stat('frame'),
            cpu: stat('cpu'),
            calls: snapshot.calls,
            triangles: snapshot.triangles,
            parts,
            programs: R.info.programs.length,
          }
        },
        { quality, place, size: +(process.env.N || 22) },
      )
      console.log(
        'Q' + quality,
        place,
        'warm',
        r.warm,
        'ms',
        r.frame.join('/'),
        'fps',
        Math.round(1000 / r.frame[0]),
        'cpu',
        r.cpu[0],
        'draws',
        r.calls,
        'tri',
        Math.round(r.triangles / 1000) + 'k',
      )
      record.samples.push(r)
      fs.writeFileSync('visuals/' + prefix + '.json', JSON.stringify(record, null, 1))
    }
  }
})
