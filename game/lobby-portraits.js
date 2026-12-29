import { Batch, T, cn, en, txt, paint, clamp } from './kit.js'
import { guests, pedestalZ, floorTop } from './call.js'
import art from './art/guest-plates.json'

// A pair of immobile, shallow sculpted prints. All coordinates below are in
// the original paintings. The camera moves; neither print ever faces it.
const tim = [
  [469, 139, 104, 132, 0.061],
  [481, 177, 29, 34, 0.013],
  [491, 300, 79, 128, 0.023],
  [504, 549, 209, 375, 0.054],
  [361, 426, 58, 123, 0.021],
  [620, 407, 92, 187, 0.021],
  [555, 317, 60, 84, 0.033],
  [658, 498, 75, 112, 0.033],
  [309, 635, 92, 117, 0.04],
  [376, 697, 82, 115, 0.074],
  [425, 974, 89, 298, 0.034],
  [603, 986, 88, 292, 0.037],
  [397, 1300, 66, 168, 0.033],
  [611, 1310, 66, 168, 0.031],
  [377, 1450, 74, 56, 0.05],
  [635, 1457, 68, 61, 0.049],
]
const siwei = [
  [423, 188, 119, 151, 0.065],
  [440, 211, 31, 35, 0.013],
  [421, 351, 105, 116, 0.026],
  [414, 619, 255, 412, 0.059],
  [194, 498, 85, 181, 0.026],
  [167, 672, 92, 163, 0.041],
  [618, 578, 76, 216, 0.032],
  [616, 857, 71, 69, 0.041],
  [321, 658, 140, 165, 0.055],
  [307, 770, 86, 76, 0.03],
  [318, 1138, 105, 358, 0.042],
  [498, 1149, 98, 330, 0.04],
  [283, 1458, 79, 177, 0.035],
  [507, 1453, 78, 206, 0.036],
  [262, 1661, 71, 87, 0.055],
  [550, 1644, 119, 64, 0.052],
]
function relief(spec, image, volumes) {
  const scale = spec.tall / (spec.sole - spec.top)
  const step = 0.012
  const geometry = new T.PlaneGeometry(0.78, spec.tall + 0.04, Math.round(0.78 / step), 156)
  const { position: p, uv } = geometry.attributes
  for (let j = 0; j < p.count; j++) {
    const x = spec.centre + p.getX(j) / scale
    const y = (spec.sole + spec.top) * 0.5 - p.getY(j) / scale
    uv.setXY(j, x / image.width, 1 - y / image.height)
    let relief = 0
    for (const [u, v, w, h, z] of volumes) {
      const f = 1 - ((x - u) / w) ** 2 - ((y - v) / h) ** 2
      if (f > 0) relief += f * (2 - f) * z
    }
    // The untouched source colors are printed onto this single solid surface.
    p.setZ(j, relief * 0.196)
    // The ground in each painted source recedes slightly. Seat both toes
    // on one physical plane, preserving the silhouette above the ankles.
    const left = x < spec.centre
    const sole = spec.id === 'tim' ? (left ? 1507 : 1517) : left ? 1741 : 1714
    const foot = clamp((y - (sole - 165)) / 161, 0, 1)
    p.setY(j, p.getY(j) - (spec.sole - sole + 2.1) * scale * foot * foot * (3 - 2 * foot))
  }
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

export function readPortraits() {
  const loader = new T.TextureLoader()
  return Promise.all(guests.map(({ id }) => loader.loadAsync(art[id])))
}
export function printBadge(i) {
  return '<i class="guestPrint p' + i + '" aria-hidden="true"></i>'
}

export function portraitSet(W, maps) {
  const b = new Batch(W.scene, '6号楼 · 摄影双人展')
  W.guests = b.group
  for (let i = 0; i < 2; i++) {
    const s = guests[i]
    document.documentElement.style.setProperty('--guest' + i, 'url("' + art[s.id] + '")')
    const map = maps[i]
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const face = new T.MeshBasicMaterial({ map, toneMapped: false, alphaTest: 0.41 })
    const shape = relief(s, map.image, i ? siwei : tim)
    const mount = new T.Group()
    mount.name = s.name + ' · 定格'
    mount.position.set(s.x, floorTop + s.tall * 0.5, pedestalZ)
    mount.rotation.y = s.yaw
    const print = new T.Mesh(shape, face)
    const back = new T.Mesh(
      shape,
      new T.MeshBasicMaterial({
        map,
        alphaTest: 0.41,
        side: T.BackSide,
        color: 0x111313,
      }),
    )
    back.position.z = -0.003
    mount.add(print, back)
    b.group.add(mount)
    b.at(s.x, 0, pedestalZ, s.yaw, () => {
      lightBox(b, i)
      b.shade(0, 0.008, 1.328, 0.89, 0.021)
      b.round(0, 0.042, 0, 0.806, 0.06, 0.51, 0x2b3337)
      b.round(0, 0.077, 0, 0.832, 0.032, 0.536, 0x77766f)
      b.round(0, 0.091, 0, 0.826, 0.006, 0.531, 0xdbd9d4)
      b.lit(0, 0.067, 0.261, 0.74, 0.004, 0.001, 0xfdd9a4)
      b.shade(0, 0, 0.75, 0.47, floorTop + 0.002)
      for (const sign of [-1, 1]) {
        const foot = sign < 0 ? -0.153 : 0.156
        b.shade(foot, 0.011, 0.317, 0.293, floorTop + 0.003)
        b.shade(foot, 0.009, 0.219, 0.118, floorTop + 0.004)
        b.shade(foot, 0.012, 0.22, 0.058, floorTop + 0.005)
        b.box(sign * 0.355, 0.095, 0.204, 0.051, 0.003, 0.008, 0xb48850)
        b.box(sign * 0.377, 0.095, 0.184, 0.007, 0.003, 0.044, 0xb48850)
      }
      b.sign(
        0,
        0.0405,
        0.256,
        0.408,
        0.051,
        0,
        (g, w, h) => {
          paint('#293036')(g, w, h)
          txt(g, '0' + (i + 1), w * 0.16, h * 0.52, h * 0.43, '#d9ba79', 'left', en, 500)
          txt(g, s.name, w * 0.55, h * 0.5, h * 0.69, '#fcf6e8', 'center', i ? cn : en, 650)
        },
        { res: 384, alpha: false },
      )
    })
    // The artwork throws a diffuse shadow onto the inset frosted surface.
    const shadowMat = new T.MeshBasicMaterial({
      map,
      color: 0x0a0c10,
      transparent: true,
      depthWrite: false,
      opacity: 0.41,
    })
    shadowMat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor *= texture2D(map, vMapUv, 4.7);',
      )
    }
    const shadow = new T.Mesh(shape, shadowMat)
    shadow.position.set(-0.03, -0.021, -0.067)
    shadow.renderOrder = 1
    mount.add(shadow)
  }
  b.finish()
}

// Studio cases have real sidewalls and a recessed light source. Seen
// edge-on they read as an exhibit, without stretching the subject's face.
function lightBox(b, i) {
  const edge = 0x454c4c
  const bronze = 0xb9a67f
  const tone = i ? 0xbbe2dd : 0xffda93
  b.round(0, 1.06, -0.135, 0.815, 1.945, 0.095, edge)
  b.sign(
    0,
    1.061,
    -0.086,
    0.79,
    1.915,
    0,
    (g, w, h) => {
      const grad = g.createRadialGradient(w * 0.52, h * 0.38, 0, w * 0.5, h * 0.39, h * 0.75)
      grad.addColorStop(0, i ? '#b8d1c9' : '#edd8b4')
      grad.addColorStop(0.5, i ? '#799599' : '#a99a89')
      grad.addColorStop(1, i ? '#324854' : '#464640')
      g.fillStyle = grad
      g.fillRect(0, 0, w, h)
      // Interrupted flutes leave the centre smooth.
      for (let j = 0; j < 24; j++) {
        g.fillStyle = 'rgba(255,255,255,' + (0.135 - 0.0055 * j) + ')'
        g.fillRect(5 + j * 8, 0, 2, h)
        g.fillRect(w - 7 - j * 8, 0, 2, h)
        g.fillStyle = 'rgba(19,28,34,' + (0.078 - 0.003 * j) + ')'
        g.fillRect(8 + j * 8, 0, 2, h)
        g.fillRect(w - 10 - j * 8, 0, 2, h)
      }
      g.fillStyle = '#ffffffc5'
      g.fillRect(w * 0.058, h * 0.037, w * 0.1, h * 0.0016)
      txt(g, '0' + (i + 1), w * 0.106, h * 0.065, w * 0.072, '#faf7ef', 'center', en, 560)
      txt(g, guests[i].name, w * 0.928, h * 0.049, w * 0.058, '#fffcf5', 'right', i ? cn : en, 640)
    },
    { res: 1024, alpha: false },
  )
  b.round(0, 2.038, -0.042, 0.85, 0.02, 0.289, edge)
  b.lit(0, 2.024, -0.011, 0.749, 0.006, 0.134, 0xffeed8)
  for (const d of [-1, 1]) {
    b.box(0.412 * d, 1.057, -0.04, 0.014, 1.952, 0.292, edge)
    b.box(0.413 * d, 1.057, 0.107, 0.013, 1.952, 0.008, bronze)
    b.lit(0.401 * d, 1.057, -0.08, 0.008, 1.925, 0.006, tone)
    b.lit(0.403 * d, 1.057, 0.024, 0.003, 1.917, 0.008, tone)
    for (let y of [0.144, 1.993]) b.ball(0.413 * d, y, 0.11, 0.005, 0.005, 0.004, edge)
  }
}
