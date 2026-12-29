import { T, PI, canvas, texture, mark } from './kit.js'
import { walks, signPosition, boardingZ } from './approaches.js'
import { floor, surface, concrete, aluminium, graphite } from './materials.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Turf beside the south entrance, cut back from pedestrian paths.
function borders(b) {
  const patches = []
  const trace = (pts, curb = true) => {
    const path = new T.Shape()
    path.moveTo(pts[0][0], -pts[0][1])
    for (let i = 1; i < pts.length; i++) {
      const [x, z, x1, z1, x2, z2] = pts[i]
      if (x2 === undefined) path.lineTo(x, -z)
      else path.bezierCurveTo(x, -z, x1, -z1, x2, -z2)
    }
    path.closePath()
    if (curb) {
      const ring = path.getPoints(9)
      for (let i = 1; i < ring.length; i++) {
        const p = ring[i - 1],
          q = ring[i],
          d = p.distanceTo(q)
        if (d < 0.005) continue
        b.box(
          (p.x + q.x) / 2,
          0.019,
          -(p.y + q.y) / 2,
          d + 0.027,
          0.078,
          0.113,
          0xc2c2b4,
          Math.atan2(q.y - p.y, q.x - p.x),
        )
      }
    }
    const g = new T.ShapeGeometry(path, 9)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3.88, uv.getY(i) / 3.88)
    patches.push(g.rotateX(-PI / 2).translate(0, 0.034, 0))
  }
  trace([
    [-44.353, 46.389],
    [-11.416, 46.389],
    [-10.712, 48.274, -12.067, 49.226, -14.62, 49.54],
    [-21.344, 51.224, -25.609, 50.113, -31.871, 49.896],
    [-38.052, 49.68, -42.551, 50.039, -44.353, 46.389],
  ])
  trace([
    [-45.71, 62.209],
    [-45.71, 55.885],
    [-38.245, 52.286, -30.711, 52.081, -24.047, 52.45],
    [-15.022, 52.903, -10.402, 51.918, -5.984, 52.4],
    [-4.276, 53.402, -4.68, 58.033, -3.633, 62.344],
    [-45.71, 62.209],
  ])
  trace([
    [3.737, 62.323],
    [4.05, 55.356, 6.903, 52.341, 11.32, 51.327],
    [18.554, 50.003, 23.371, 51.221, 25.52, 52.099],
    [28.483, 53.301, 30.859, 59.986, 30.11, 62.344],
    [3.737, 62.323],
  ])
  trace([
    [38.479, 62.275],
    [38.326, 58.375, 36.453, 55.188, 37.848, 50.789],
    [44.626, 48.266],
    [44.626, 62.275],
    [38.479, 62.275],
  ])
  b.mesh(mergeGeometries(patches), surface('grass', 1, 1, 0xa7b9a0), false)
}

function flags(W, b) {
  const S = W.space,
    x = 15.923,
    z = 58.84,
    phi = 0.315
  const badge = texture(
    canvas(384, 256, (g, w, h) => {
      g.fillStyle = '#b91d2e'
      g.fillRect(0, 0, w, h)
      mark(g, 123, 127, 94, '#fff5e9')
      g.fillStyle = '#fff2d4'
      for (let i = 0; i < 3; i++) g.fillRect(196, 94 + i * 24, 99 - i * 16, 12)
    }),
  )
  const fabric = new T.MeshLambertMaterial({ side: T.DoubleSide, map: badge })
  const wind = { value: 0 }
  fabric.onBeforeCompile = (s) => {
    s.uniforms.weatherT = wind
    s.vertexShader =
      'uniform float weatherT;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
   vec3 transformed=vec3(position);
   float u=uv.x;
   float p=-2.68*weatherT+7.27*u+1.27*uv.y+.74*position.x;
   transformed.z+=(.16*sin(p)+.085*cos(1.8*p-.602*weatherT)+.196*cos(.427*p))*u;
   transformed.y+=u*(-.18+.071*sin(p*.791)+.026*sin(p*2.76));
   transformed.x-=u*(.08+.05*sin(p));
  `,
      )
  }
  const cloth = []
  b.at(x, 0, z, phi, () => {
    b.box(0, 0.08, 0, 16.688, 0.165, 1.203, 0xb5b3a8)
    b.box(0, 0.182, 0, 16.479, 0.08, 1.036, 0xd4d1c4)
    for (let i = 0; i < 8; i++) {
      const a = 2.01 * (i - 3.5),
        h = 7.31
      b.metal(() => {
        b.pole(a, h / 2, 0, 0.086, h, 0.086, aluminium)
        b.cyl(a, 0.454, 0, 0.184, 0.486, 0.184, aluminium)
        b.ball(a, h + 0.014, 0, 0.169, 0.169, 0.169, aluminium)
      })
      S.add(x + a * Math.cos(phi), z - a * Math.sin(phi), 0.258, 0.249, h)
      const geo = new T.PlaneGeometry(1.58, 0.99, 16, 5)
      geo
        .translate(0.828, 0, 0)
        .rotateY(-0.29)
        .translate(a, h - 0.765, 0)
      cloth.push(geo)
    }
    b.mesh(mergeGeometries(cloth), fabric, false).userData.noBake = true
  })
  return (t) => {
    wind.value = t
  }
}

export const parkedCars = [
  [-59.28, 3, PI],
  [-58.683, 13, PI],
  [-58.742, 16, PI],
  [-58.4, 23, PI],
  [-58.662, 27, PI],
  [-78.546, 1, 0],
  [-78.651, 7, 0],
  [-77.825, 12, 0],
  [-77.908, 18, 0],
  [-77.981, 19, 0],
  [-78.31, 25, 0],
]

// A two-sided stop beyond each clear walking corridor. Use the same
// coordinates as route selection and the painted stripes in the road shader.
function exteriorStops(b, S) {
  for (const stop of walks) {
    const x = signPosition(stop),
      z = boardingZ - 0.301
    const warm = stop.action === 'carGate'
    b.pole(x, 0.832, z, 0.096, 1.665, 0.096, graphite)
    b.box(x, 0.073, z, 0.342, 0.142, 0.294, 0x626463)
    b.box(x, 1.659, z, 1.248, 0.611, 0.091, 0x1d3337)
    b.box(x, 2.002, z, 1.263, 0.059, 0.107, warm ? 0xef632d : 0x58bfb8)
    S.add(x, z, 0.15, 0.15, 1.426)
    S.add(x, z, 1.248, 0.107, 0.677, 1.353)
    for (const facing of [-1, 1]) {
      b.sign(
        x,
        1.659,
        z + facing * 0.051,
        1.225,
        0.588,
        facing < 0 ? PI : 0,
        (g, w, h) => {
          g.fillStyle = '#1d3337'
          g.fillRect(0, 0, w, h)
          g.textAlign = 'center'
          g.textBaseline = 'middle'
          g.fillStyle = warm ? '#ff9e6d' : '#88ebe0'
          g.font = '700 ' + h * 0.177 + 'px sans-serif'
          g.fillText(warm ? '01    /    CAMERA CAR' : '02    /    AERIAL', w * 0.5, h * 0.25, w * 0.84)
          g.fillStyle = '#f9f5e5'
          g.font = '800 ' + h * 0.362 + 'px sans-serif'
          g.fillText(warm ? '摄影车' : '江面航拍', w * 0.5, h * 0.661, w * 0.766)
        },
        { res: 384 },
      )
    }
    b.shade(x, z, 1.187, 0.962, 0.041)
  }
}

export function southGarden(W, b) {
  const S = W.space
  floor(b, -0.455, 60.984, 91.984, 10.152, 'pavers', -0.023, 4.032)
  floor(b, -0.455, 64.438, 91.978, 3.094, 'sidewalk', -0.011, 3.423)
  b.box(-0.415, -0.291, 56.05, 92.112, 0.453, 20.014, concrete)
  floor(b, 34.444, 59.337, 6.431, 13.175, 'sidewalk', -0.006, 4.145)
  // Both walks reach the tactile strip beyond the grass.
  for (let j = 0; j < 4; j++) b.box(-0.3, 0.0025, 64.783 + j * 0.088, 90.814, 0.008, 0.051, 0xc9ac6e)
  for (const { centre } of walks)
    for (let j = 0; j < 4; j++)
      b.box(centre + (j - 1.5) * 0.088, 0.002, 63.099, 0.051, 0.008, 5.279, 0xc9ac6e)
  borders(b)
  exteriorStops(b, S)
  // Metal pole positions match the ring road. Only the inner three are walkable.
  for (const x of [-23.548, 0, 23.548]) S.add(x, 65.313, 0.297, 0.297, 8.18)
  // Low guide rail at the edge of the forecourt.
  for (let x = -45.4; x < 44; x += 2.35) {
    if (walks.some(({ centre, mouth }) => Math.abs(centre - x) < mouth)) continue
    b.pole(x, 0.357, 65.631, 0.13, 0.743, 0.13, graphite)
    b.pole(x, 0.647, 65.631, 0.132, 0.043, 0.132, 0xe3ce91)
    S.add(x, 65.631, 0.14, 0.14, 0.75)
  }
  // A small company marker near the lawn rather than a real street address.
  b.at(-7.651, 0, 60.134, -0.283, () => {
    b.box(0, 1.677, 0, 2.183, 3.334, 0.483, 0xe2e2da)
    b.box(0, 0.144, 0, 2.284, 0.259, 0.555, 0x79817b)
    b.sign(
      0,
      1.987,
      0.252,
      1.811,
      1.722,
      0,
      (g, w, h) => {
        mark(g, w * 0.5, h * 0.34, h * 0.472, '#bf4e26')
        g.fillStyle = '#243038'
        g.font = '900 ' + h * 0.118 + 'px sans-serif'
        g.textAlign = 'center'
        g.fillText('STORM BASE', w * 0.5, h * 0.841, w * 0.913)
      },
      { res: 368 },
    )
    b.text(0, 1.932, -0.252, 1.876, 0.503, PI, '开 机 日', '#9e401f', null, { res: 256, size: 0.608 })
  })
  S.add(-7.651, 60.134, 2.36, 0.936, 3.328)
  for (let i = 0; i < 6; i++) {
    const x = -24.63 + i * 1.354
    b.box(x, 0.293, 51.43, 1.334, 0.26, 0.47, 0xd55615)
    if (i % 2 === 0) b.box(x - 0.532, 0.093, 51.426, 0.217, 0.212, 0.394, graphite)
  }
  S.add(-21.241, 51.433, 8.091, 0.471, 0.435)
  W.moveStreet = flags(W, b)
  for (const [x, i] of parkedCars) b.shade(x, -51.941 + i * 3.274, 6.048, 3.016, 0.013)
}
