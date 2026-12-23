import { T, PI, Batch, canvas, texture, mark } from './kit.js'
import { floor, surface, concrete, aluminium, graphite, glowWarm } from './materials.js'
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
  b.mesh(mergeGeometries(patches), surface('grass', 1, 1, 0xc6d9c0), false)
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

// Low-poly visual traffic remains outside the walkable kerb. No player vehicles.
function smallCar(b, body = 0xb6b7b7, van = false) {
  const rubber = 0x191b1e,
    window = 0x253139
  b.box(0, 0.439, 0, 4.331, 0.348, 1.784, body)
  b.box(0, 0.757, 0, 4.226, 0.357, 1.751, body)
  b.box(-0.13, 1.123, 0, van ? 3.491 : 2.369, 0.577, 1.573, window)
  b.box(-0.179, 1.457, 0, van ? 3.638 : 2.318, 0.126, 1.604, body)
  if (!van)
    for (let s of [-1, 1]) {
      b.box(s * 1.369 - 0.145, 1.167, 0, 0.637, 0.14, 1.598, window, 0, 0, -s * 0.948)
      b.box(s * 1.461 - 0.145, 1.012, 0, 0.333, 0.192, 1.519, window)
    }
  for (let s of [-1, 1]) {
    b.box(-0.22, 1.147, 0.805 * s, 0.116, 0.577, 0.047, rubber)
    if (van) b.box(-0.901, 1.149, 0.806 * s, 1.717, 0.569, 0.039, body)
    for (let i of [-1, 1]) {
      b.cyl(i * 1.363, 0.323, 0.865 * s, 0.649, 0.206, 0.649, rubber, 0, PI / 2)
      b.cyl(i * 1.363, 0.322, 0.96 * s, 0.401, 0.041, 0.401, 0x93999c, 0, PI / 2)
    }
    b.lit(2.114, 0.812, 0.563 * s, 0.035, 0.158, 0.444, 0xf9edcc)
    b.lit(-2.122, 0.787, 0.622 * s, 0.049, 0.199, 0.43, 0xc82320)
  }
  b.box(2.125, 0.681, 0, 0.055, 0.164, 0.722, window)
  b.shade(0, 0, 6.789, 3.382, 0.021)
}

function traffic(W, b) {
  const palette = [0xdadede, 0x393d3d, 0x3a4a58, 0xc2bfc1, 0xb74238, 0x959482, 0x34403b]
  const rows = [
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
  rows.forEach(([x, i, yaw], k) =>
    b.at(x, -0.046, -51.941 + i * 3.274, yaw, () =>
      smallCar(b, palette[(k + 3) % palette.length], k === 8),
    ),
  )
  const mobile = []
  for (const [i, lane, offset] of [
    [0, 0, 48],
    [1, 0, 141],
    [2, 0, 176],
    [0, 1, 116],
    [2, 1, 170],
    [3, 2, 118],
    [5, 2, 145],
    [0, 2, 233],
    [6, 3, 136],
    [1, 3, 37],
  ]) {
    const q = new Batch(W.scene, '园区外 · 过路车辆', true)
    const side = lane < 2 ? 1 : -1
    smallCar(q, palette[i], i === 5)
    const body = q.finish()
    body.traverse((m) => {
      m.castShadow = false
    })
    body.userData.noBake = true
    body.rotation.y = side > 0 ? 0 : PI
    body.position.set(0, -0.017, 75.264 + side * (2.178 + (lane % 2) * 4.368))
    mobile.push({ body, speed: [12.523, 9.587, 11.211, 8.944][lane], side, offset })
    W.reflectOmit.push(body)
  }
  return (t, eye, interior) => {
    const show = !interior && (eye.z >= 9 || eye.y > 9)
    for (const { body, speed, side, offset } of mobile) {
      body.visible = show
      if (show) body.position.x = side * (((speed * t + offset) % 260) - 130)
    }
  }
}

export function southGarden(W, b) {
  const S = W.space
  floor(b, -0.455, 60.984, 91.984, 10.152, 'pavers', -0.023, 4.032)
  floor(b, -0.455, 64.438, 91.978, 3.094, 'sidewalk', -0.011, 3.423)
  b.box(-0.415, -0.291, 56.05, 92.112, 0.453, 20.014, concrete)
  floor(b, 34.444, 59.337, 6.431, 13.175, 'sidewalk', -0.006, 4.145)
  // A tactile strip stops at the zebra crossing.
  for (let j = 0; j < 4; j++) b.box(-0.3, 0.0025, 64.783 + j * 0.088, 90.814, 0.008, 0.051, 0xc9ac6e)
  for (let j = 0; j < 4; j++) b.box(34.377 + j * 0.088, 0.002, 63.099, 0.051, 0.008, 5.279, 0xc9ac6e)
  borders(b)
  for (let i = -4; i <= 4; i++)
    if (i !== 1 && i !== 0) {
      const x = i * 15.45
      for (let k of [-1, 1]) {
        const z = 75.264 + 9.947 * k
        b.pole(x, 3.938, z, 0.141, 7.912, 0.141, aluminium)
        b.pole(x, 0.61, z, 0.245, 1.323, 0.245, graphite)
        b.rod(x, 7.831, z, x, 8.352, z - 1.716 * k, 0.059, aluminium)
        b.box(x, 8.323, z - 1.877 * k, 0.434, 0.137, 0.98, 0x697178)
        b.lit(x, 8.244, z - 1.884 * k, 0.381, 0.039, 0.917, glowWarm)
        if (k < 0 && Math.abs(x) < 45) S.add(x, z, 0.254, 0.254, 7.968)
      }
    }
  // Low guide rail at the edge of the forecourt.
  for (let x = -45.4; x < 44; x += 2.35) {
    if (x > 31 && x < 38) continue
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
  const wind = flags(W, b),
    flow = traffic(W, b)
  W.moveStreet = (t, eye, interior) => {
    wind(t)
    flow(t, eye, interior)
  }
}
