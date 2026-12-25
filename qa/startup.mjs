import fs from 'node:fs'
import assert from 'node:assert/strict'
import { Session, opts, base } from './session.mjs'
// Count actual WebGL allocations made by our local QA build. Texture figures
// describe uncompressed texel storage. They are not a process or driver RSS.
function instrument() {
  const stamps = [],
    losses = []
  const storage = new Map()
  const bindings = new Map()
  const types = new Map()
  let active = 0
  window.startupMetrics = { stamps, losses, storage }
  document.addEventListener('webglcontextlost', () => losses.push(performance.now()), true)
  const observer = new MutationObserver(() => {
    const el = document.getElementById('load')
    if (el && el.textContent !== stamps.at(-1)?.[0])
      stamps.push([el.textContent, Math.round(performance.now())])
  })
  observer.observe(document, { childList: true, subtree: true, characterData: true })
  const proto = WebGL2RenderingContext.prototype
  for (const [n, k] of Object.entries({
    R8: 1,
    RG8: 2,
    RGB8: 3,
    SRGB8: 3,
    RGBA8: 4,
    SRGB8_ALPHA8: 4,
    RGBA16F: 8,
    RGBA32F: 16,
    RG16F: 4,
    RGB16F: 6,
    DEPTH_COMPONENT16: 2,
    DEPTH_COMPONENT24: 4,
    DEPTH_COMPONENT32F: 4,
  })) {
    types.set(proto[n], [k, n])
  }
  function observe(name, fn) {
    const base = proto[name]
    proto[name] = function (...args) {
      const value = base.apply(this, args)
      fn(...args)
      return value
    }
  }
  observe('activeTexture', (id) => {
    active = id - proto.TEXTURE0
  })
  observe('bindTexture', (target, item) => {
    bindings.set(active + ':' + target, item)
  })
  observe('deleteTexture', (item) => storage.delete(item))
  function add(target, levels, format, width, height, depth = 1) {
    const [k, n] = types.get(format) || [4, 'other']
    const texture = bindings.get(active + ':' + target)
    if (!texture) return
    const bytes = Math.round(
      width * height * k * depth * (target === proto.TEXTURE_CUBE_MAP ? 6 : 1) * (levels > 1 ? 4 / 3 : 1),
    )
    storage.set(texture, { width, height, depth, levels, format: n, bytes })
  }
  observe('texStorage2D', add)
  observe('texStorage3D', add)
}
const prefix = process.env.PREFIX || 'startup'
const t = new Session({ prefix, device: opts(), init: instrument, url: base + '?manual#compare' })
await t.execute(async () => {
  const m = await t.eval(async () => {
    const g = window.game
    const mb = (n) => Math.round(n / 104857.6) * 0.1
    const mem = window.startupMetrics
    const stamp = Math.round(performance.now())
    const startup = g.renderer.info
    const cold = {
      ...startup.memory,
      lastPassTriangles: startup.render.triangles,
      programs: startup.programs.length,
    }
    // A full-screen colour pass ends the first frame on HDR displays.
    // Three.js resets counters per render(), so isolate the main view
    // instead of counting that triangle or adding reflection geometry.
    const render = g.renderer.render
    let primary = null
    g.renderer.render = function (scene, camera) {
      const result = render.call(this, scene, camera)
      if (scene === g.scene && camera === g.camera) primary = { ...this.info.render }
      return result
    }
    try {
      g.draw(0)
    } finally {
      g.renderer.render = render
    }
    if (!primary) throw new Error('Missing main camera pass')
    cold.triangles = primary.triangles
    cold.calls = primary.calls
    const count = new Set()
    let meshBytes = 0
    g.scene.traverse((o) => {
      const geo = o.geometry
      if (!geo) return
      for (const a of [geo.index, ...Object.values(geo.attributes)]) {
        if (!a?.array || count.has(a.array)) continue
        count.add(a.array)
        meshBytes += a.array.byteLength
      }
    })
    const texels = () => {
      const sorted = Array.from(mem.storage.values()).sort((a, b) => b.bytes - a.bytes)
      const formats = {}
      for (const r of sorted) {
        const key = [r.width, r.height, r.depth, r.format, r.levels].join('/')
        if (!formats[key]) formats[key] = { count: 0, mb: 0 }
        formats[key].count++
        formats[key].mb = Math.round((formats[key].mb + r.bytes / 1048576) * 10) / 10
      }
      return { total: mb(sorted.reduce((n, e) => n + e.bytes, 0)), count: sorted.length, formats }
    }
    const first = texels()
    const times = [...mem.stamps, ['interactive', stamp]]
    g.close()
    g.setQuality(2)
    for (const id of [0, 2, 3, 7, 9, 13, 16, 18, 19, 26, 32, 35, 36, 38]) {
      g.stop(id)
      g.frame(0.016)
      g.draw(0.016)
    }
    g.renderer.getContext().finish()
    return {
      times,
      losses: mem.losses,
      cold,
      meshMB: mb(meshBytes),
      first,
      tour: texels(),
      end: g.renderer.info.memory,
    }
  })
  fs.writeFileSync('visuals/' + prefix + '.json', JSON.stringify(m, null, 2))
  const brief = (v) => ({
    count: v.count,
    MiB: v.total,
    heavy: Object.entries(v.formats)
      .sort((a, b) => b[1].mb - a[1].mb)
      .slice(0, 9)
      .map(([id, k]) => [id, k.count, k.mb]),
  })
  console.log(
    JSON.stringify({
      times: m.times,
      geometry: m.meshMB,
      cold: m.cold,
      first: brief(m.first),
      tour: brief(m.tour),
      end: m.end,
    }),
  )
  assert.deepEqual(m.losses, [])
  assert(m.cold.triangles > 5000 && m.first.count > 16)
})
