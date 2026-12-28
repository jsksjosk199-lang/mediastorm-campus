// Optional asset bake. Run only when the lounge itself changes. Rebuilding
// the published viewer uses the checked-in WebP and does not launch Chromium.
import { strict as assert } from 'node:assert'
import { Session, base, dims } from './session.mjs'
import { readWalk } from '../game/walk-link.js'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
const eye = '#space-lounge-f00_-18578_-390_39065_15708_1580'
const res = 1536,
  size = 3584,
  angle = 96
const walk = readWalk(eye)
assert.ok(walk?.pose && walk.room.id === 'lounge' && !walk.cast && walk.day === 0)
const root = 'bake/room-preview/'
const digest = (b) => createHash('sha256').update(b).digest('hex')
fs.mkdirSync(root, { recursive: true })
await new Session({ url: base + '?manual' + eye, device: dims(res, res), prefix: 'seat' }).execute(
  async (t) => {
    await t.page.context().setOffline(true)
    const out = await t.eval(
      async ({ eye, r, w, fov }) => {
        const verify = (value) => {
          if (!value) throw Error('Incomplete panorama')
        }
        const g = game
        if (g.sound.ready) await g.sound.ready
        verify(
          g.wander?.exact &&
            g.wander.mark() === eye &&
            !g.wander.cast &&
            g.state.mode === 1 &&
            g.state.day === 0,
        )
        g.resolution = 1
        g.setQuality(2)
        g.resize()
        for (let i = 0; i < 60; i++) g.update(1 / 60, { fw: 0, rt: 0, up: 0, run: false, looking: true })
        g.cameraPose(0, true)
        g.draw(0, true)
        g.draw(0)
        const h = w / 2,
          pi = Math.PI,
          f = r / 2 / Math.tan((fov * pi) / 360)
        const cam = g.camera,
          origin = cam.position.clone(),
          moment = g.t
        const axis = (k) => [0, 1, 2].map((j) => cam.matrixWorld.elements[k * 4 + j])
        const tile = document.createElement('canvas')
        tile.width = tile.height = r
        const reader = tile.getContext('2d', { alpha: false, willReadFrequently: true })
        const faces = []
        // Each 96° frustum overlaps its neighbours by six degrees.
        for (const [yaw, pitch] of [
          [0, 0],
          [-pi / 2, 0],
          [pi, 0],
          [pi / 2, 0],
          [0, -pi / 2],
          [0, pi / 2],
        ]) {
          cam.position.copy(origin)
          cam.rotation.set(-pitch, yaw, 0, 'YXZ')
          cam.clearViewOffset()
          cam.aspect = 1
          cam.fov = fov
          cam.updateProjectionMatrix()
          cam.updateMatrixWorld(true)
          g.draw(0)
          g.draw(0)
          verify(
            !g.population.root.visible &&
              g.el.width === r &&
              g.el.height === r &&
              cam.position.distanceTo(origin) < 1e-5 &&
              g.t === moment,
          )
          reader.drawImage(g.el, 0, 0)
          const data = reader.getImageData(0, 0, r, r).data
          faces.push({ px: axis(0), py: axis(1), pz: axis(2).map((x) => -x), data })
        }
        // Project each output ray into the relevant faces. Weight by distance
        // to the edge, and integrate four samples in approximately linear light.
        const dot = (a, x, y, z) => a[0] * x + a[1] * y + a[2] * z
        for (let a of faces) {
          for (let key of ['px', 'py', 'pz']) verify(Math.abs(dot(a[key], ...a[key]) - 1) < 1e-8)
          verify(Math.abs(dot(a.px, ...a.py)) < 1e-7)
        }
        const clamp = (n) => Math.min(1, Math.max(0, n))
        const smooth = (a) => a * a * (3 - 2 * a)
        const image = document.createElement('canvas')
        image.width = w
        image.height = h
        const ctx = image.getContext('2d', { alpha: false })
        const pix = ctx.createImageData(w, h)
        const packed = pix.data
        let missing = 0,
          smoothRows = 0,
          overlapPoints = 0,
          seamErr = 0,
          peak = 0
        function at(face, x, y, z, output) {
          const a = dot(face.pz, x, y, z)
          if (a < 0.48) return 0
          const u = (f * dot(face.px, x, y, z)) / a
          const v = (-f * dot(face.py, x, y, z)) / a
          const margin = r / 2 - Math.max(Math.abs(u), Math.abs(v))
          if (margin <= 1.5) return 0
          const blend = smooth(clamp((margin - 1.5) / (r - 2 * f - 3)))
          const cx = u + r / 2 - 0.5,
            cy = v + r / 2 - 0.5
          const i = Math.trunc(cx),
            j = Math.trunc(cy)
          const du = cx - i,
            dv = cy - j
          const b = face.data
          for (let c = 0; c < 3; c++) {
            const index = 4 * (j * r + i) + c,
              l = index + 4 * r
            const val =
              ((1 - du) * b[index] + du * b[index + 4]) * (1 - dv) + ((1 - du) * b[l] + du * b[l + 4]) * dv
            output[c] += blend * val * val
          }
          return blend
        }
        const RGB = new Float64Array(3),
          rgb = new Float64Array(3)
        const u = new Float64Array(w * 2),
          v = new Float64Array(w * 2)
        for (let i = 0; i < 2 * w; i++) {
          const lon = ((i + 0.5) * Math.PI) / w - Math.PI
          u[i] = Math.sin(lon)
          v[i] = -Math.cos(lon)
        }
        for (let y = 0; y < h; y++) {
          const ang1 = ((y + 0.25) * Math.PI) / h,
            ang2 = ((y + 0.75) * Math.PI) / h
          const y1 = Math.cos(ang1),
            s1 = Math.sin(ang1),
            y2 = Math.cos(ang2),
            s2 = Math.sin(ang2)
          for (let x = 0; x < w; x++) {
            rgb.fill(0)
            for (let sample = 0; sample < 4; sample++) {
              const p = 2 * x + (sample & 1),
                si = sample < 2 ? s1 : s2
              const dx = si * u[p],
                dy = sample < 2 ? y1 : y2,
                dz = si * v[p]
              RGB.fill(0)
              let weight = 0,
                layers = 0,
                previous = -1
              for (const face of faces) {
                const before = RGB[1]
                const k = at(face, dx, dy, dz, RGB)
                if (k) {
                  weight += k
                  layers++
                  if (k > 0.2) {
                    const photo = Math.sqrt((RGB[1] - before) / k)
                    if (previous >= 0) {
                      const jump = Math.abs(photo - previous)
                      seamErr += jump
                      overlapPoints++
                      peak = Math.max(peak, jump)
                    }
                    previous = photo
                  }
                }
              }
              if (weight <= 0) {
                missing++
                continue
              }
              if (layers > 1) smoothRows++
              for (let c = 0; c < 3; c++) rgb[c] += RGB[c] / weight
            }
            let i = 4 * (y * w + x)
            packed[i + 3] = 255
            for (let c = 0; c < 3; c++) packed[i + c] = Math.round(Math.sqrt(rgb[c] / 4))
          }
        }

        verify(!missing && overlapPoints > 100)
        ctx.putImageData(pix, 0, 0)
        return {
          position: origin.toArray(),
          size: w,
          overlapPoints,
          smoothRows,
          missing,
          edgeMean: seamErr / overlapPoints,
          peak,
          raw: image.toDataURL('image/webp', 0.94),
        }
      },
      { eye, r: res, w: size, fov: angle },
    )
    const { raw, ...check } = out
    assert.deepEqual(t.errors, [])
    assert.ok(raw.startsWith('data:image/webp;base64,') && check.edgeMean < 4)
    const photo = Buffer.from(raw.split(',')[1], 'base64')
    assert.ok(photo.length > 100000 && photo.length < 850000)
    const inputs = Object.fromEntries(
      [
        'game/art/light.json',
        'game/art/env.json',
        'game/lounge.js',
        'game/roller-blinds.js',
        'game/shutter-path.js',
        'qa/play.html',
      ].map((k) => [k, digest(fs.readFileSync(k))]),
    )
    const report = {
      ...check,
      inputs,
      eye,
      res,
      angle,
      weight: photo.length,
      source: digest(fs.readFileSync(fileURLToPath(import.meta.url))),
      hash: digest(photo),
    }
    fs.writeFileSync(root + 'photo.json', JSON.stringify(report, null, 2))
    fs.writeFileSync('site/panorama/salon.webp', photo)
    console.log('Six views at a single position', check, report.weight, report.hash)
  },
)
