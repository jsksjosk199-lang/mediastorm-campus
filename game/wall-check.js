import { T, matL } from './kit.js'
import { cloth } from './upholstery.js'

// A driver may link a shader successfully and still shade an entire family
// of materials black. Render a tiny neutral strip with the same programs as
// the real draw. This runs once behind the loader, never in the play loop.
function samples(g) {
  const groups = new Map()
  const include = (name, material, instanced = false) => {
    if (!groups.has(name)) groups.set(name, { name, material, instanced, family: new Set() })
    const row = groups.get(name)
    row.family.add(material)
    const score = (m) => m.color.r + m.color.g + m.color.b
    if (score(material) > score(row.material)) row.material = material
  }
  include('wall', matL, true)
  include('fabric', cloth)
  // Read the already-bound floor variants. No new texture or environmental
  // map is loaded just to check the driver.
  g.scene.traverse((o) => {
    const m = o.material
    if (!m?.isMeshStandardMaterial || !m.userData.surface || o.isInstancedMesh || m.alphaTest > 0) return
    // The two-level workshop has a solid, untextured vinyl aisle. A
    // successful textured tile says nothing about its shader. Room-mapped
    // panels have their own lighting program as well.
    const kind = m.userData.surface
    const key = m.customProgramCacheKey()
    const name =
      !m.map || m.envMap
        ? kind + (m.envMap ? '-room' : '-solid')
        : m.defines?.WET_YARD
          ? 'yard'
          : key.includes('|floor-v2')
            ? 'tiles'
            : 'floor'
    include(name, m)
  })
  return Array.from(groups.values())
}

export function checkWall(g) {
  const r = g.renderer,
    gl = r.getContext()
  if (gl.isContextLost()) return []
  const saved = r.getRenderTarget()
  const viewport = r.getViewport(new T.Vector4())
  const scissor = r.getScissor(new T.Vector4()),
    test = r.getScissorTest()
  const hdr = g.fxPass && (g.linearDisplay || g.quality === 2)
  const rows = samples(g)
  const count = rows.length,
    w = count * 3
  const target = hdr ? new T.WebGLRenderTarget(w, 3, { depthBuffer: true }) : null
  const cam = new T.PerspectiveCamera(4, count, 0.04, 0.43)
  cam.position.set(-12.166, 1.72, 4.416)
  const size = 2 * 0.31 * Math.tan((2 * Math.PI) / 180)
  const plane = new T.PlaneGeometry(size, size)
  plane.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(12).fill(1), 3))
  const bar = new T.Group()
  bar.position.copy(cam.position)
  bar.position.z -= 0.31
  rows.forEach(({ material, instanced }, i) => {
    const tile = instanced ? new T.InstancedMesh(plane, material, 1) : new T.Mesh(plane, material)
    if (instanced) tile.setColorAt(0, new T.Color(0xffffff))
    tile.position.x = (i - (count - 1) * 0.5) * size
    tile.receiveShadow = true
    bar.add(tile)
  })
  g.scene.add(bar)
  const sample = new Uint8Array(w * 4),
    reads = []
  try {
    r.setRenderTarget(target)
    if (!target) {
      const px = 3 / r.getPixelRatio()
      r.setViewport(0, 0, count * px, px)
      r.setScissor(0, 0, count * px, px)
      r.setScissorTest(true)
    }
    for (let pass = 0; pass < 3; pass++) {
      r.render(g.scene, cam)
      if (target) r.readRenderTargetPixels(target, 0, 1, w, 1, sample)
      else gl.readPixels(0, 1, w, 1, gl.RGBA, gl.UNSIGNED_BYTE, sample)
      const result = {}
      let retry = false
      rows.forEach(({ name, family }, i) => {
        const a = 4 * (3 * i + 1)
        const total = sample[a] + sample[a + 1] + sample[a + 2]
        result[name] = total
        if (!sample[a + 3] || total > (hdr ? 6 : 55) || gl.isContextLost() || pass === 2) return
        for (const material of family) {
          material.defines = { ...material.defines, LOBBY_PROGRAM_RETRY: pass + 1 }
          material.needsUpdate = true
        }
        retry = true
      })
      reads.push(result)
      if (!retry) break
    }
  } finally {
    g.scene.remove(bar)
    for (const tile of bar.children) if (tile.isInstancedMesh) tile.dispose()
    plane.dispose()
    r.setRenderTarget(saved)
    r.setViewport(viewport)
    r.setScissor(scissor)
    r.setScissorTest(test)
    target?.dispose()
  }
  return reads
}
