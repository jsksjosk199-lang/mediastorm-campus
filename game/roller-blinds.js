import { T, Batch, canvas, texture } from './kit.js'
import { barScreen as track, letterX, nameplate, pitch, lip, slat, ShutterDrive } from './shutter-path.js'

// One texture for all nine signs. Optical centres refer to the ink bounds,
// independent of the baseline selected by the browser's installed typeface.
function printing() {
  const image = canvas(2304, 448, (g, w, h) => {
    const one = w / nameplate.length
    g.font = '900 157px "Arial Black",Arial,sans-serif'
    g.textAlign = 'left'
    g.textBaseline = 'alphabetic'
    for (let i = 0; i < nameplate.length; i++) {
      const x = i * one
      const ramp = g.createLinearGradient(x, 0, x + one, 0)
      for (const [p, c] of [
        [0, '#4e5151'],
        [0.033, '#777b7c'],
        [0.16, '#888d8c'],
        [0.43, '#969995'],
        [0.83, '#8b8e8b'],
        [0.978, '#727877'],
        [1, '#565a59'],
      ])
        ramp.addColorStop(p, c)
      g.fillStyle = ramp
      g.fillRect(x, 0, one, h)
      const ch = nameplate[i]
      const m = g.measureText(ch)
      const left = m.actualBoundingBoxLeft,
        right = m.actualBoundingBoxRight
      const a = m.actualBoundingBoxAscent,
        b = m.actualBoundingBoxDescent
      const wide = ch === 'M' ? 0.566 : ch === 'A' ? 0.497 : ch === 'T' ? 0.421 : 0.448
      g.save()
      g.translate(x + one * 0.5, (h * (track.head - track.glyph)) / track.drop)
      g.scale(
        (one * wide) / (pitch - track.gap) / (left + right),
        (h * track.glyphHeight) / track.drop / (a + b),
      )
      g.fillStyle = '#101316'
      g.fillText(ch, (left - right) / 2, (a - b) / 2)
      g.restore()
    }
    const polished = g.createLinearGradient(0, 0, 0, h)
    for (const [a, c] of [
      [0, '#18242231'],
      [0.08, '#d9e0d508'],
      [0.44, '#dedfd703'],
      [0.79, '#39342e09'],
      [0.97, '#18232428'],
      [1, '#16201b37'],
    ])
      polished.addColorStop(a, c)
    g.fillStyle = polished
    g.fillRect(0, 0, w, h)
    for (let j = 0; j < track.count; j++) {
      const y = (j * h) / track.count
      g.fillStyle = '#081c2029'
      g.fillRect(0, y, w, 1.13)
      g.fillStyle = '#f9f9ed2d'
      g.fillRect(0, y + 1.19, w, 0.98)
    }
  })
  const map = texture(image)
  map.anisotropy = 4
  return new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    roughness: 0.455,
    metalness: 0.41,
    envMapIntensity: 0.513,
  })
}
export function buildShutter(W) {
  const belt = new T.BufferGeometry(),
    rows = track.count * 2,
    pair = rows + 1
  const count = nameplate.length * 2 * pair
  const vertices = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
  const normals = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
  const uv = new T.BufferAttribute(new Float32Array(count * 2), 2)
  const indices = []
  const fabric = new T.Mesh(belt, printing())
  const group = new T.Group()
  group.name = '吧台 · 卷帘'
  group.userData.noBake = true
  fabric.name = '九扇铝帘'
  fabric.receiveShadow = true
  group.add(fabric)
  const sill = new Batch(group, '卷帘 · 下梁')
  for (let i = 0; i < nameplate.length; i++) {
    const cx = letterX(i)
    for (let j = 0; j <= rows; j++) {
      const p = 2 * (i * pair + j)
      if (j < rows) indices.push(p, p + 2, p + 1, p + 1, p + 2, p + 3)
      for (let side = 0; side < 2; side++) {
        vertices.setX(p + side, cx + (pitch - track.gap) * (side - 0.5))
        uv.setXY(p + side, (i + 0.003 + side * 0.994) / nameplate.length, 1 - j / rows)
      }
    }
    sill.box(cx, -0.009, track.face - 0.008, pitch - 0.014, 0.024, 0.041, 0xb4c0bd)
    sill.box(cx, -0.021, track.face - 0.008, pitch - 0.014, 0.006, 0.038, 0x373e3c)
  }
  belt.setIndex(indices)
  belt.setAttribute('position', vertices)
  belt.setAttribute('normal', normals)
  belt.setAttribute('uv', uv)
  // Keep the full possible bounds. Frustum tests must not forget the bottom
  // edge if an open shade is lowered from outside the camera's field of view.
  belt.boundingBox = new T.Box3(
    new T.Vector3(track.centre - track.width / 2, lip(1) - 0.04, track.face - 0.3),
    new T.Vector3(track.centre + track.width / 2, track.head + 0.16, track.face + 0.025),
  )
  belt.boundingSphere = belt.boundingBox.getBoundingSphere(new T.Sphere())
  const foot = sill.finish()
  W.scene.add(group)
  W.reflectOmit.push(group)
  const drive = new ShutterDrive()
  let amount = -1
  const pose = {}
  function display(next) {
    if (next === amount) return amount
    amount = next
    foot.position.y = lip(amount)
    for (let j = 0; j <= rows; j++) {
      slat(j, amount, pose)
      for (let i = 0; i < nameplate.length; i++) {
        const p = 2 * (i * pair + j)
        for (let r = p; r < p + 2; r++) {
          vertices.setY(r, pose.y)
          vertices.setZ(r, pose.z)
          normals.setXYZ(r, 0, pose.ny, pose.nz)
        }
      }
    }
    vertices.needsUpdate = normals.needsUpdate = true
    return amount
  }
  display(1)
  W.shutters = {
    group,
    fabric,
    foot,
    reset(open) {
      return display(drive.reset(open))
    },
    advance(open, dt) {
      return display(drive.advance(open, dt))
    },
    get fraction() {
      return amount
    },
  }
}
