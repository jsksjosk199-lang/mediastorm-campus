// A portrait should not look sideways when the photographer walks around
// the actor and the pair both rotate. Check this on the real skinning shader.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { start } from './browser.mjs'

const modules = await build({
  stdin: {
    contents: [
      "export {T} from './game/kit.js'",
      "export {people} from './game/data.js'",
      "export {prepareSkin} from './game/surface.js'",
      "export {createActor} from './game/actors.js'",
    ].join(';'),
    resolveDir: process.cwd(),
  },
  globalName: 'cast',
  bundle: true,
  minify: true,
  format: 'iife',
  legalComments: 'none',
  write: false,
  define: { __DEV__: 'true' },
})
const { browser, page } = await start({ viewport: { width: 640, height: 220 } })
try {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 920))
  })
  await page.setContent('<canvas></canvas>')
  await page.addScriptTag({ content: modules.outputFiles[0].text })
  const result = await page.evaluate(async () => {
    const { T, createActor, people, prepareSkin } = cast
    await prepareSkin()
    const w = 640,
      h = 220
    const renderer = new T.WebGLRenderer({ canvas: document.querySelector('canvas'), antialias: false })
    renderer.setSize(w, h, false)
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(2.5, w / h, 0.1, 5)
    const light = new T.HemisphereLight(0xe8f2ff, 0xffeee1, 1.668)
    scene.add(light)
    const gl = renderer.getContext()
    const buf = new Uint8Array(w * h * 4)
    const rows = []
    let instrumented = false
    for (const who of ['qiu', 'yan']) {
      const seed = people.findIndex((x) => x.id === who)
      const a = createActor({ ...people[seed], seed })
      const mat = a.mesh.material
      if (!instrumented) {
        // Keep the real coverage and occlusion of foreground strands, but
        // do not count ordinary blue highlights as exposed sclera.
        const silk = a.b.head.getObjectByName('Silk').material
        silk.onBeforeCompile = (s) => {
          const end = s.fragmentShader.lastIndexOf('}')
          s.fragmentShader =
            s.fragmentShader.slice(0, end) + 'gl_FragColor.rgb=vec3(0.);\n' + s.fragmentShader.slice(end)
        }
        const original = mat.onBeforeCompile
        mat.onBeforeCompile = function (s, ...args) {
          original.call(this, s, ...args)
          if (!s.fragmentShader.includes('retina=iris*detail;'))
            throw Error('Iris instrument needs updating')
          const start = s.fragmentShader
            .replace('float retina=0.;', 'float retina=0.;float irisMask=0.;')
            .replace('retina=iris*detail;', 'retina=iris*detail;irisMask=pupilMask;')
          const end = start.lastIndexOf('}')
          s.fragmentShader =
            start.slice(0, end) +
            'gl_FragColor=vec4(irisMask,retina,part==3.?1.:0.,1.);\n' +
            start.slice(end)
        }
        instrumented = true
      }
      scene.add(a.group)
      const take = (yaw, ambient, close = false) => {
        light.intensity = ambient
        a.group.rotation.y = yaw
        a.group.position.set(4 * Math.sin(yaw), 0.381, 3 * Math.cos(yaw))
        a.pose(4.552, 0, 0, 0, 0, { portrait: { yaw: 0, tilt: 0 } })
        if (close) {
          a.b.lid.position.y = 0.056 - 0.0124
          a.b.lid.position.z = 0.0944
          a.b.squint.position.y = 0.0566
        }
        const point = a.b.head.localToWorld(new T.Vector3(0, 0.057, 0.119))
        camera.position.copy(point).add(new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)))
        camera.lookAt(point)
        renderer.render(scene, camera)
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf)
        const sides = []
        for (let side = 0; side < 2; side++) {
          let mass = 0,
            x = 0,
            y = 0,
            iris = 0,
            white = 0
          for (let j = 0; j < h; j++)
            for (let i = (side * w) / 2; i < ((1 + side) * w) / 2; i++) {
              const k = 4 * (j * w + i),
                p = buf[k] / 255
              mass += p
              x += p * i
              y += p * j
              iris += buf[k + 1] / 255
              white += buf[k + 2] / 255
            }
          sides.push({ x: x / Math.max(1, mass), y: y / Math.max(1, mass), mass, iris, white })
        }
        return sides
      }
      const base = take(0, 1.668)
      const shots = [-0.81, -1.57, 1.57, 2.49, Math.PI].map((yaw) => take(yaw, 1.668))
      const dark = take(0, 0.668)
      const closed = take(0, 1.668, true)
      const shift = Math.max(
        ...shots.flatMap((r) => r.map(({ x, y }, i) => Math.hypot(x - base[i].x, y - base[i].y))),
      )
      rows.push({ who, shift, base, dark, closed })
      scene.remove(a.group)
      a.dispose()
    }
    const error = gl.getError()
    renderer.dispose()
    return { rows, error }
  })
  assert.deepEqual(errors, [])
  assert.equal(result.error, 0)
  for (const { who, shift, base, dark, closed } of result.rows) {
    console.log(who, 'peak shift in pixels', shift.toFixed(3), 'day / dim / closed')
    for (let k = 0; k < 2; k++) {
      console.log([base[k].mass, dark[k].mass, closed[k].white].map(Math.round).join(' / '))
      assert(base[k].mass > 95 && base[k].iris > base[k].mass * 2)
      assert(dark[k].mass > 1.25 * base[k].mass)
      assert(closed[k].white < 2)
    }
    assert(shift < 0.51, 'Pupil slipped as the body turned')
  }
} finally {
  await browser.close()
}
