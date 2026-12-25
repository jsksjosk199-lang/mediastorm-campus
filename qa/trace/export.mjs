// Export the procedural scene into a compact triangle stream for offline tracing.
// The bake only needs geometry, so the canvas shim can ignore drawing commands.
import { build } from 'esbuild'
import { writeFile, mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
const dir = path.resolve(process.argv[2] || 'bake')
await mkdir(dir, { recursive: true })
const void2d = () => {}
const grad = () => ({ addColorStop: void2d })
function element() {
  const ctx = new Proxy(
    {
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      getImageData: () => ({ data: [] }),
      createRadialGradient: grad,
      createLinearGradient: grad,
      createConicGradient: grad,
      measureText: () => ({ width: 0 }),
      createPattern: grad,
    },
    { get: (x, k) => x[k] ?? void2d },
  )
  return { width: 0, height: 0, getContext: () => ctx, addEventListener: void2d }
}
globalThis.document = { createElement: element, createElementNS: element }
globalThis.window = { innerWidth: 1024, innerHeight: 576, devicePixelRatio: 1 }
globalThis.Path2D = class {}
const out = path.join(dir, 'scene.mjs')
await build({
  stdin: {
    contents:
      "export {campus} from './game/campus.js';export {T} from './game/kit.js';export * as data from './game/data.js';",
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  define: { __DEV__: 'false' },
  outfile: out,
})
const { T, campus } = await import(pathToFileURL(out))
const scene = new T.Scene()
campus(scene)
scene.updateMatrixWorld(true)
const m = new T.Matrix4(),
  temp = new T.Matrix4(),
  color = new T.Color(),
  p = new T.Vector3()
const unit = new T.BoxGeometry()
const output = []
const sizes = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
const stats = {}
let dropped = 0
function geometry(g, c, mat, irr) {
  let geo = g
  if (!geo.boundingBox) geo.computeBoundingBox()
  if (geo.boundingBox.isEmpty()) return
  const a = geo.boundingBox.getSize(sizes[0]),
    b = sizes[1].setFromMatrixScale(m)
  a.multiply(b)
  const area = a.x * a.y + a.x * a.z + a.z * a.y
  const source = mat.isMeshBasicMaterial
  if (area < (source ? 0.011 : 0.016)) {
    dropped++
    return
  }
  if (geo.attributes.position.count > 34 && area < 2.25 && geo.type !== 'BufferGeometry') {
    temp.makeScale(...geo.boundingBox.getSize(sizes[2]).toArray())
    temp.setPosition(geo.boundingBox.getCenter(sizes[2]))
    m.multiply(temp)
    geo = unit
  }
  let rgb = c
  if (mat.map && !source) {
    const kind = mat.userData?.surface
    const palette = {
      planks: 0xb89a81,
      oak: 0xccaa87,
      carpet: 0x909494,
      deck: 0x968475,
      tile: 0xe3e4e0,
      cement: 0xcccac8,
      pavers: 0xb4b3ae,
      metal: 0xb8bdbb,
      grass: 0x526a35,
      sidewalk: 0xaaa89f,
      painted: 0xe8e7dd,
    }
    rgb = c.clone().multiply(new T.Color(palette[kind] || 0xd6d7d3))
  }
  const r = rgb.r,
    gc = rgb.g,
    bl = rgb.b
  const attr = geo.attributes.position,
    index = geo.index
  const start = geo.drawRange.start
  const stop = Math.min(start + geo.drawRange.count, index ? index.count : attr.count)
  const pigment = mat.vertexColors && geo.attributes.color
  for (let j = start; j < stop; j += 3) {
    let pr = 0,
      pg = 0,
      pb = 0
    for (let i = 0; i < 3; i++) {
      const k = index ? index.getX(j + i) : j + i
      if (pigment) {
        pr += pigment.getX(k)
        pg += pigment.getY(k)
        pb += pigment.getZ(k)
      }
      p.fromBufferAttribute(attr, k).applyMatrix4(m)
      output.push(p.x, p.y, p.z)
    }
    if (pigment) output.push((r * pr) / 3, (gc * pg) / 3, (bl * pb) / 3, irr)
    else output.push(r, gc, bl, irr)
  }
}
for (const group of scene.children) {
  if (
    !group.visible ||
    !group.isGroup ||
    group.userData.noBake ||
    /自动移门|展车灯|云|树林|叶丛|远景|河面/.test(group.name)
  )
    continue
  const start = output.length
  group.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry || o.userData.noBake || o.isReflector) return
    const mat = o.material
    if (!mat?.color || mat.transparent || mat.alphaTest > 0.2 || mat.isShaderMaterial) return
    if (!mat.isMeshBasicMaterial && !o.castShadow && o.geometry.attributes.position.count > 10000) return
    const irr = mat.isMeshBasicMaterial ? (mat.map ? 1.8 : 5.4) : 0
    if (o.isInstancedMesh) {
      for (let k = 0; k < o.count; k++) {
        o.getMatrixAt(k, temp)
        m.multiplyMatrices(o.matrixWorld, temp)
        if (o.instanceColor) o.getColorAt(k, color)
        else color.set(0xffffff)
        color.multiply(mat.color)
        geometry(o.geometry, color, mat, irr)
      }
    } else {
      m.copy(o.matrixWorld)
      geometry(o.geometry, mat.color, mat, irr)
    }
  })
  stats[group.name] = (output.length - start) / 13
}
if (!output.every(Number.isFinite)) throw Error('Non-finite geometry')
await writeFile(path.join(dir, 'mesh.f32'), Buffer.from(new Float32Array(output).buffer))
await writeFile(
  path.join(dir, 'mesh.json'),
  JSON.stringify(
    { triangles: output.length / 13, flags: 'xyz xyz xyz rgb emission', stats, dropped },
    null,
    2,
  ),
)
console.log('Triangles', output.length / 13, 'filtered', dropped, stats)
