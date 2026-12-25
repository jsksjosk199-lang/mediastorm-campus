import { T, V, PI, TAU, lerp, canvas, texture, random } from './kit.js'
import { white } from './materials.js'

const materials = new Map()
function sprig(kind) {
  if (materials.has(kind)) return materials.get(kind)
  const r = random(6520 + kind * 269)
  const palette = [
    ['#5d702e', '#69844a', '#8da059', '#627b3e', '#4e6334', '#829944'],
    ['#465733', '#426246', '#657648', '#789053', '#819e5c', '#7d9751'],
    ['#547537', '#536f34', '#91ab57', '#a6b966', '#748e3c', '#9ba840'],
    ['#626759', '#737b68', '#6f7d66', '#535d4a', '#7f896c', '#5b6955'],
    ['#527742', '#7e9151', '#5f7b36', '#737839', '#9d8439', '#779051'],
  ][kind % 5]
  const near = kind === 3
  const tex = texture(
    canvas(384, 384, (g, w, h) => {
      const leaf = (x, y, a, size, c) => {
        g.save()
        g.translate(x, y)
        g.rotate(a)
        const d = size * (near ? 0.199 : 0.298)
        g.beginPath()
        g.moveTo(0, 0)
        g.bezierCurveTo(-d, -size * 0.29, -d, -size * 0.66, 0, -size)
        g.bezierCurveTo(d, -size * 0.67, d, -size * 0.268, 0, 0)
        g.fillStyle = c
        g.fill()
        g.lineWidth = 1.05
        g.strokeStyle = '#eee9a632'
        g.beginPath()
        g.moveTo(0, 0)
        g.lineTo(0, -size * 0.85)
        g.stroke()
        g.restore()
      }
      function branch(x, y, a, len, depth) {
        const ex = x + Math.sin(a) * len,
          ey = y - Math.cos(a) * len
        g.strokeStyle = depth > 0 ? '#6c6044' : '#736b4a'
        g.lineWidth = 0.927 + depth * 0.835
        g.beginPath()
        g.moveTo(x, y)
        g.quadraticCurveTo((x + ex) / 2 + len * 0.058, (y + ey) / 2, ex, ey)
        g.stroke()
        const n = depth > 0 ? 5 : 8
        for (let i = 0; i < n; i++) {
          const t = 0.211 + (0.772 * (i + 0.45)) / n,
            s = i % 2 ? 1 : -1
          const X = lerp(x, ex, t) + Math.sin(t * PI) * len * 0.023,
            Y = lerp(y, ey, t)
          const A = a + s * (0.453 + r() * 0.586)
          if (depth > 0) branch(X, Y, A, len * (0.468 + 0.211 * r()), depth - 1)
          else
            leaf(
              X,
              Y,
              A,
              (near ? 19 : 36) + r() * (near ? 21 : 33),
              palette[Math.floor(r() * palette.length)],
            )
        }
        leaf(ex, ey, a, (near ? 27 : 53) + r() * 15, palette[2])
      }
      branch(191, 373, 0.05, 196, 2)
      if (!near) {
        branch(185, 335, -0.573, 141, 1)
        branch(207, 314, 0.855, 127, 1)
      }
    }),
  )
  tex.anisotropy = 2
  const m = new T.MeshStandardMaterial({
    map: tex,
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.34,
    roughness: 0.979,
    envMapIntensity: 0.158,
  })
  m.alphaToCoverage = true
  m.userData.manualLighting = true
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <aomap_fragment>',
      `
   #include <aomap_fragment>
   reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,diffuseColor.rgb*.381,.22);
   reflectedLight.indirectDiffuse*=.83;
  `,
    )
  }
  materials.set(kind, m)
  return m
}
function leafCloud(b, tufts, kind) {
  const p = [],
    normal = [],
    uv = [],
    ind = [],
    col = []
  const r = random(43783 + kind)
  for (let j = 0; j < tufts.length; j++) {
    const [o, a, e, w, h, color] = tufts[j]
    const side = V(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(w * 0.5)
    const v = V(Math.sin(a) * Math.sin(e), Math.cos(e), Math.cos(a) * Math.sin(e)).multiplyScalar(h)
    const top = o.clone().add(v)
    const q = V(Math.sin(a) * 0.357, 0.841, Math.cos(a) * 0.357).normalize()
    const mx = 0.83 + 0.21 * r()
    for (const t of [
      o.clone().sub(side),
      o.clone().add(side),
      top.clone().add(side),
      top.clone().sub(side),
    ]) {
      p.push(...t.toArray())
      normal.push(q.x, q.y, q.z)
      col.push(color * mx, color, color * 0.956)
    }
    uv.push(0, 0, 1, 0, 1, 1, 0, 1)
    const i = j * 4
    ind.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  geo.setIndex(ind)
  const mesh = b.mesh(geo, sprig(kind), true)
  mesh.userData.noBake = true
  return mesh
}
export function tree(b, x, y, z, h, kind = 0, seed = 12, far = false) {
  const r = random(seed * 11 + 815),
    near = kind === 3
  const bark = near ? 0x74614d : [0x524638, 0x5f5241, 0x665342, 0x665640][kind % 4]
  const tufts = []
  b.at(x, y, z, seed * 4.18, () => {
    const c = near ? 0.67 : 1
    const points = [
      [0, 0, 0],
      [0.007, 0.127, 0.008],
      [0.033, 0.262, -0.006],
      [0.015, 0.422, -0.028],
      [0.008, 0.587, -0.014],
      [0.049, 0.761, 0.026],
    ].map((a) => V(...a).multiplyScalar(h))
    for (let j = 1; j < points.length; j++) {
      const u = points[j - 1],
        v = points[j],
        radius = h * c * (0.0275 - 0.0035 * j)
      b.rod(u.x, u.y - 0.012, u.z, v.x, v.y + 0.041, v.z, radius, bark)
      if (j < 4 && !far) b.ball(u.x, u.y, u.z, radius * 2.002, radius * 2.114, radius * 2.02, bark)
    }
    const count = near ? 13 : far ? 6 : 10
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996 + r() * 0.349,
        t = (i + 0.403) / count
      const origin = points[2 + Math.floor(t * 3)],
        distance = (0.214 + r() * 0.098) * (1.14 - 0.61 * t) * h
      const tip = V(distance * Math.sin(a), h * (0.505 + 0.351 * t + 0.061 * r()), distance * Math.cos(a))
      const middle = origin
        .clone()
        .lerp(tip, 0.59)
        .add(V((r() - 0.5) * h * 0.078, (r() - 0.492) * 0.12 * h, (r() - 0.5) * h * 0.061))
      b.rod(
        ...origin.toArray(),
        ...middle.toArray(),
        h * (near ? 0.013 : 0.016) * (1 - t * 0.5),
        bark,
        'cone',
      )
      b.rod(
        ...middle.toArray(),
        ...tip.toArray(),
        h * (near ? 0.0061 : 0.009) * (1 - t * 0.5),
        bark,
        'cone',
      )
      for (let j = 0; j < (near ? 4 : far ? 2 : 3); j++) {
        const A = a + (j % 2 ? -1 : 1) * (0.324 + 1.15 * r())
        const origin2 = middle.clone().lerp(tip, 0.088 + 0.778 * r())
        const end = tip
          .clone()
          .add(
            V(
              Math.sin(A) * (0.04 + r() * 0.131),
              r() * 0.109 - 0.029,
              Math.cos(A) * (0.061 + r() * 0.08),
            ).multiplyScalar(h * (near ? 0.854 : 1)),
          )
        if (!far) b.rod(...origin2.toArray(), ...end.toArray(), h * (near ? 0.0024 : 0.005), bark, 'cone')
        const base = (near ? 0.213 : far ? 0.52 : 0.344) * h
        const amount = near ? 5 : far ? 4 : 6
        for (let k = 0; k < amount; k++) {
          const az = A + k * 2.37 + r() * 0.3,
            tilt = 0.218 + r() * 1.731
          const q = end
            .clone()
            .add(V((r() - 0.5) * 0.212, -0.219 + r() * 0.285, (r() - 0.5) * 0.166).multiplyScalar(base))
          tufts.push([
            q,
            az,
            tilt,
            base * (0.688 + 0.512 * r()),
            base * (0.492 + 0.557 * r()),
            (0.687 + 0.517 * t) * (0.872 + 0.406 * r()),
          ])
        }
      }
    }
    b.shade(0, 0, h * 0.786, h * 0.755, 0.021)
    b.shade(0, 0, h * 0.228, h * 0.212, 0.024)
    leafCloud(b, tufts, kind)
  })
}
// Forking indoor olive tree. Rings follow the changing trunk tangent so there
// are no hard joints between branches, even when looking straight up into it.
export function indoorTree(b, x, y, z) {
  const rng = random(78648),
    positions = [],
    normals = [],
    faces = [],
    tints = [],
    twigs = []
  const trunk = [
    [0, 0, 0, 0.109],
    [-0.024, 0.179, -0.008, 0.103],
    [0.037, 0.459, 0.071, 0.084],
    [0.198, 0.816, 0.122, 0.071],
    [0.284, 1.125, 0.115, 0.061],
    [0.173, 1.43, 0.071, 0.052],
    [0.185, 1.893, -0.043, 0.036],
    [0.304, 2.359, -0.145, 0.023],
    [0.339, 3.05, -0.291, 0.012],
    [0.214, 3.706, -0.512, 0.005],
  ]
  const bases = [
    trunk,
    [
      [0.205, 0.822, 0.099, 0.069],
      [-0.139, 1.172, 0.071, 0.054],
      [-0.46, 1.419, 0.154, 0.044],
      [-0.73, 1.77, 0.251, 0.036],
      [-0.847, 2.252, 0.184, 0.025],
      [-1.08, 2.916, 0.127, 0.014],
      [-1.24, 3.481, 0.028, 0.005],
    ],
    [
      [0.287, 1.075, 0.11, 0.051],
      [0.613, 1.431, 0.171, 0.041],
      [0.715, 1.938, 0.163, 0.032],
      [0.931, 2.29, 0.27, 0.027],
      [1.299, 2.831, 0.29, 0.018],
      [1.435, 3.43, 0.279, 0.006],
    ],
    [
      [0.106, 0.576, 0.085, 0.049],
      [0.073, 0.892, -0.208, 0.045],
      [-0.042, 1.37, -0.538, 0.034],
      [-0.38, 2.077, -0.714, 0.023],
      [-0.511, 2.663, -0.855, 0.016],
      [-0.592, 3.423, -1.22, 0.005],
    ],
    [
      [0.23, 1.22, 0.099, 0.045],
      [0.015, 1.624, 0.656, 0.036],
      [-0.125, 2.039, 0.871, 0.025],
      [0.044, 2.633, 1.055, 0.017],
      [0.021, 3.351, 1.288, 0.006],
    ],
  ]
  function branch(points, count = 6, n = 6) {
    const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => V(x, y, z)))
    const frames = curve.computeFrenetFrames(count, false)
    const start = positions.length / 3
    const tone = new T.Color(0x716456).multiplyScalar(0.71 + rng() * 0.506)
    for (let i = 0; i <= count; i++) {
      const a = i / count,
        p = curve.getPointAt(a)
      const f = curve.getUtoTmapping(a) * (points.length - 1),
        j = Math.min(points.length - 2, Math.floor(f))
      const rad = lerp(points[j][3], points[j + 1][3], f - j)
      for (let s = 0; s < n; s++) {
        const phi = (s * TAU) / n
        const normal = frames.normals[i]
          .clone()
          .multiplyScalar(Math.cos(phi))
          .addScaledVector(frames.binormals[i], Math.sin(phi))
        const u = p.clone().addScaledVector(normal, rad * (0.882 + rng() * 0.147))
        const value = 0.8 + 0.19 * rng() + 0.077 * Math.cos(phi * 3)
        positions.push(u.x, u.y, u.z)
        normals.push(normal.x, normal.y, normal.z)
        tints.push(tone.r * value, tone.g * value, tone.b * value)
        if (i) {
          const v = start + (i - 1) * n + s,
            w = start + (i - 1) * n + ((s + 1) % n)
          faces.push(v, w, w + n, v, w + n, v + n)
        }
      }
    }
    return curve
  }
  for (const [k, list] of bases.entries()) {
    const main = branch(list, k ? 14 : 22, k ? 8 : 11)
    for (let j = 0; j < 8; j++) {
      const t = 0.219 + 0.106 * j + 0.028 * rng(),
        p = main.getPointAt(t)
      const phi = k * 2.29 + j * 2.382 + 0.276 * rng(),
        reach = (0.855 + 0.754 * rng()) * (1.397 - t * 0.449)
      const high = Math.max(3.38 + rng() * 0.421, p.y + 0.688 + rng() * 0.583)
      const tip = V(
        p.x * 0.82 + Math.sin(phi) * reach,
        Math.min(4.652, high),
        p.z * 0.888 + Math.cos(phi) * reach,
      )
      const middle = p
        .clone()
        .lerp(tip, 0.49)
        .add(V((rng() - 0.5) * 0.297, -0.152, (rng() - 0.5) * 0.424))
      const side = branch(
        [
          [...p.toArray(), 0.016],
          [...middle.toArray(), 0.0121],
          [...tip.toArray(), 0.0035],
        ],
        7,
        5,
      )
      for (let i = 0; i < 5; i++) {
        const q = side.getPointAt(0.19 + 0.175 * i),
          ang = phi + 1.71 * i + 1.471 * rng()
        const r = 0.241 + 0.457 * rng()
        const top = q.clone().add(V(Math.sin(ang) * r, 0.357 + rng() * 0.546, Math.cos(ang) * r))
        branch(
          [
            [...q.toArray(), 0.0052],
            [
              ...q
                .clone()
                .lerp(top, 0.433)
                .add(V(0.065, -0.041, 0.027))
                .toArray(),
              0.0031,
            ],
            [...top.toArray(), 0.001],
          ],
          3,
          4,
        )
        for (let l = 0; l < 3; l++) {
          const o = q.clone().lerp(top, 0.234 + l * 0.361)
          let s = 0.431 + rng() * 0.374
          // A trained olive has air between the two lowest forks. Thin it
          // toward the centre without changing the branch seed downstream.
          if (o.y < 2.532 && Math.abs(o.x) < 0.802) s *= 0.581
          if (o.y < 2.354) s *= 0.56
          if (o.y > 4.54) s *= 0.761
          twigs.push([
            o,
            ang + 0.791 * l,
            0.445 + 0.671 * rng(),
            s * 1.087,
            s * 1.076,
            0.587 + rng() * 0.318,
          ])
        }
      }
    }
  }
  b.at(
    x,
    y,
    z,
    0,
    () => {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
      geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
      geo.setIndex(faces)
      b.mesh(
        geo,
        new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.886, envMapIntensity: 0.176 }),
      )
      // Sparse sprays coming back off the lateral shoots catch the roof light.
      const spray = random(618226)
      for (const [o, a, e, w, h, c] of twigs.slice()) {
        if (o.y < 2.136 || spray() < 0.45) continue
        twigs.push([
          o,
          a + 0.929 + spray() * 0.728,
          e - 0.225,
          w * 0.676,
          h * 0.658,
          c * (0.911 + spray() * 0.36),
        ])
      }
      leafCloud(b, twigs, 3)
    },
    0.883,
  )
}
export function shrub(b, x, y, z, w, d, h = 0.65, kind = 1, seed = 598) {
  const r = random(seed),
    n = Math.ceil(w * d * 4.56),
    tufts = []
  b.at(x, y, z, 0, () => {
    for (let i = 0; i < n; i++) {
      const p = V((r() - 0.5) * w, -0.153, (r() - 0.5) * d)
      for (let j = 0; j < 3; j++)
        tufts.push([
          p,
          r() * TAU,
          0.022 + r() * 1.413,
          0.535 + r() * 0.648,
          h * (0.742 + r() * 0.671),
          0.66 + r() * 0.534,
        ])
    }
    b.shade(0, 0, w * 1.431, d * 1.62, 0.036)
    leafCloud(b, tufts, kind)
  })
}
export function pot(b, x, y, z, h = 1.16, color = white, seed = 566) {
  b.at(
    x,
    y,
    z,
    0.35,
    () => {
      b.cone(0, 0.219, 0, 0.483, 0.444, 0.483, color, 0, PI)
      b.cyl(0, 0.432, 0, 0.508, 0.061, 0.508, color)
      b.cyl(0, 0.466, 0, 0.459, 0.011, 0.459, 0x534736)
      shrub(b, 0, 0.521, 0, 0.388, 0.391, 0.844, 1, seed)
    },
    h / 1.275,
  )
}
