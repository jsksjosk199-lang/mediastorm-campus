import { T, random, TAU, PI, canvas, texture, clamp } from './kit.js'
const half = PI * 0.5

// Distant branches are painted procedurally into a shared, mipmapped atlas.
// Six to twelve overlapping clusters give each tree a different silhouette.
function crownTexture() {
  const rng = random(37728)
  const cv = canvas(768, 768, (g, w, h) => {
    for (let cy = 0; cy < 3; cy++)
      for (let cx = 0; cx < 3; cx++) {
        const n = 14 + Math.floor(rng() * 10)
        g.save()
        g.translate(128 + 256 * cx, 128 + 256 * cy)
        const list = []
        for (let i = 0; i < n; i++) {
          const a = i * 2.39996
          const r = Math.sqrt((i + 0.33) / n)
          const x = Math.cos(a) * r * 69,
            y = Math.sin(a) * r * 64
          const s = (0.71 + rng() * 0.58) * (1 - 0.23 * r)
          list.push({ x, y, s })
        }
        list.sort((a, b) => b.y - a.y)
        for (let o of list) {
          const k = 0.71 + rng() * 0.33
          const q = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, 46 * o.s)
          q.addColorStop(0, '#363937')
          q.addColorStop(0.56, '#353833')
          q.addColorStop(0.96, '#34373400')
          g.fillStyle = q
          g.beginPath()
          g.arc(o.x, o.y, 46 * o.s, 0, TAU)
          g.fill()
          const spots = []
          for (let j = 0; j < 115; j++) {
            const a = j * 2.39996,
              r = Math.sqrt((j + 0.115) / 115)
            const x = o.x + Math.cos(a) * r * 39 * o.s,
              y = o.y + Math.sin(a) * r * 38 * o.s
            const v = clamp(0.592 + (o.y - y) / 88 + (rng() - 0.5) * 0.527 - y / 245, 0.14, 1.1)
            const f = Math.min(255, Math.round((v * 234 + 12) * k))
            spots.push([x, y, f, 0.52 + rng() * 0.9])
          }
          spots.sort((a, b) => b[1] - a[1])
          for (let [x, y, c, s] of spots) {
            g.fillStyle = 'rgb(' + c + ',' + Math.min(255, c + 6) + ',' + Math.round(c * 0.931) + ')'
            g.beginPath()
            g.ellipse(x, y, 5.3 * s, 3.689 * s, rng() * PI, 0, TAU)
            g.fill()
            for (let i = 0; i < 4; i++)
              g.fillRect(x + rng() * 12 - 6, y + rng() * 10 - 6, 2 + rng(), 1.64 + rng())
          }
        }
        g.restore()
      }
  })
  const tex = texture(cv)
  tex.anisotropy = 1
  return tex
}
function clusters(b, trees, material, distant = false) {
  const p = [],
    sizes = [],
    uv = [],
    c = [],
    ind = []
  const rng = random(distant ? 57104 : 961083)
  const tint = new T.Color()
  const palette = [0x8eaa61, 0x789d6a, 0xa2b766, 0x648c64, 0x9ba866, 0x8e9950, 0x657d45, 0x91ad70]
  for (const [x, z, h, k, width = 1] of trees) {
    const color = palette[(k + Math.floor(rng() * 7)) % 8]
    const count = distant ? 7 : 11
    const w = (distant ? 0.64 : 0.596) * h * width
    for (let j = 0; j < count; j++) {
      const theta = 2.39996 * j + rng() * 0.451
      const r = Math.sqrt(j / count)
      const xx = x + Math.sin(theta) * w * r * 0.561,
        zz = z + Math.cos(theta) * w * r * 0.618
      const y = h * (0.883 - r * r * 0.32 + rng() * 0.112)
      const card = h * (distant ? 0.496 : 0.436) * (0.765 + 0.625 * rng())
      const id = Math.floor(rng() * 9)
      const n = p.length / 3
      const brightness = (0.939 + rng() * 0.437) * (1.46 - 0.699 * r * r)
      tint.set(color).multiplyScalar(brightness)
      const sy = card * (0.85 + rng() * 0.334)
      for (let [u, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        p.push(xx, y, zz)
        sizes.push((u - 0.5) * card * width, (v - 0.5) * sy * (0.46 + 0.54 * width))
        uv.push(((id % 3) + (u ? 0.991 : 0.009)) / 3, (Math.floor(id / 3) + (v ? 0.991 : 0.009)) / 3)
        c.push(tint.r, tint.g, tint.b)
      }
      ind.push(n, n + 1, n + 2, n, n + 2, n + 3)
    }
    if (distant) {
      b.box(x, h * 0.265, z, 0.21, h * 0.578, 0.227, 0x453e31)
      b.shade(x, z, w * 2.3, w * 2.33, -0.601)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('billOffset', new T.Float32BufferAttribute(sizes, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  geo.setIndex(ind)
  geo.computeBoundingSphere()
  geo.boundingSphere.radius += 5
  const mesh = new T.Mesh(geo, material)
  mesh.userData.noBake = true
  mesh.name = distant ? '远景 · 林荫' : '航拍 · 树冠'
  return mesh
}
function mountain(b) {
  const p = [],
    c = [],
    ind = [],
    r = random(15474),
    steps = 144
  const h = Array.from({ length: steps }, (_, j) => {
    const theta = (j * TAU) / steps
    return (
      20 +
      Math.sin(theta * 7) * 6.473 +
      Math.sin(theta * 12) * 3.265 +
      Math.cos(theta * 3) * 9.59 +
      r() * 5.799
    )
  })
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i <= steps; i++) {
      const t = (i * TAU) / steps
      const radius = 154 + row * 11.25
      p.push(
        Math.sin(t) * radius,
        Math.max(0, h[i % steps]) * (row / 4) ** 1.743 - 2.105 + Math.sin(t * 8 + row / 3) * 1.822,
        Math.cos(t) * radius,
      )
      const color = new T.Color([0x60775f, 0x637961, 0x65806d, 0x678277, 0x7a9691][row]).multiplyScalar(
        0.829 + r() * 0.13,
      )
      c.push(color.r, color.g, color.b)
      if (i && row) {
        const j = row * (steps + 1) + i
        ind.push(j - steps - 2, j - 1, j, j - steps - 2, j, j - steps - 1)
      }
    }
  }
  const m = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  geo.setIndex(ind)
  const a = b.mesh(geo, m, false)
  a.userData.noBake = true
  return m
}
function facade(seed) {
  const r = random(31202 + seed)
  const tex = texture(
    canvas(512, 384, (g, w, h) => {
      const cl = ['#bdbcb0', '#c8cdcd', '#b7afa4', '#96a3a5', '#aaadac'][seed % 5]
      g.fillStyle = cl
      g.fillRect(0, 0, w, h)
      const floors = seed === 0 ? 2 : 3 + (seed % 2),
        n = 5 + (seed % 3)
      for (let i = 0; i < floors; i++) {
        const ht = h / floors,
          top = i * ht
        g.fillStyle = '#6c686040'
        g.fillRect(0, top + 4, w, 7)
        for (let j = 0; j < n; j++) {
          const f = w / n
          g.fillStyle = ['#4e6169', '#455655', '#576363', '#64706b', '#384b54'][Math.floor(r() * 5)]
          g.fillRect(j * f + 8, top + ht * 0.16, f - 16, ht * 0.6)
          g.fillStyle = '#89928f'
          g.fillRect((j + 0.5) * f, top + ht * 0.16, 3, ht * 0.6)
          g.fillStyle = '#89928f'
          g.fillRect(j * f + 7, top + 0.33 * ht, f - 12, 2)
          g.fillStyle = '#ffffff8f'
          g.fillRect(j * f + 6, top + ht * 0.768, f - 12, 6)
          if (r() < 0.145) {
            g.fillStyle = '#9a9d98'
            g.fillRect(j * f + 9, top + 0.822 * ht, 35, 0.201 * ht)
            g.fillStyle = '#47494a'
            g.fillRect(j * f + 12, top + 0.843 * ht, 19, 0.13 * ht)
          }
        }
      }
    }),
    [1, 1],
  )
  const m = new T.MeshLambertMaterial({ map: tex, color: 0xdde2e6 })
  m.userData.manualLighting = true
  return m
}

export function landscape(W, b) {
  const r = random(4132871)
  const m = new T.MeshBasicMaterial({
    map: crownTexture(),
    vertexColors: true,
    alphaTest: 0.399,
    alphaToCoverage: true,
  })
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute vec2 billOffset;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        'vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);mvPosition.xy+=billOffset;gl_Position=projectionMatrix*mvPosition;',
      )
  }
  const ridge = mountain(b)
  const mats = Array.from({ length: 5 }, (_, i) => facade(i))
  const roofs = [0x837f75, 0xaaaa9f, 0x959d9d, 0x96958c, 0x797c7c]
  const points = []
  const row = (x, z, dx, dz, n, base = 6.5) => {
    for (let j = 0; j < n; j++) {
      points.push([x + dx * j + (r() - 0.5) * 2, z + dz * j + (r() - 0.5) * 2, base + r() * 4.385, j % 5])
    }
  }
  // A series of narrow lots and service lanes along the perimeter
  function depot(x, z, w, d, j) {
    const h = [7.55, 13.74, 10.9, 14.072, 10.575][j] + r() * 0.9
    const mh = mats[j],
      roof = roofs[j]
    const edge = [0xccc7bf, 0xa8acab, 0xbab4a9, 0xadb7b6, 0x9e9f9e][j]
    const nx = Math.max(1, Math.round(w / 20)),
      nz = Math.max(1, Math.round(d / 20))
    b.at(x, -0.533, z, 0, () => {
      b.box(0, h / 2, 0, w, h, d, edge)
      b.box(0, h + 0.068, 0, w + 0.214, 0.235, d + 0.214, roof)
      for (let k of [-1, 1]) {
        b.box(0, h + 0.348, k * d * 0.5, w + 0.168, 0.426, 0.215, edge)
        b.box(k * w * 0.5, h + 0.348, 0, 0.23, 0.424, d + 0.18, edge)
        for (let i = 0; i < nx; i++)
          b.plane(
            ((i + 0.5) / nx - 0.5) * w,
            h * 0.5,
            k * (d * 0.5 + 0.099),
            w / nx,
            h,
            k > 0 ? 0 : PI,
            0,
            mh,
          )
        for (let i = 0; i < nz; i++)
          b.plane(k * (w * 0.5 + 0.099), h * 0.5, ((i + 0.5) / nz - 0.5) * d, d / nz, h, k * half, 0, mh)
      }
      if (j === 0 || j === 4) {
        for (let k = 0; k < 4; k++) {
          b.box((k - 1.5) * w * 0.209, h + 0.387, 0.15, w * 0.173, 0.27, d * 0.672, 0x384e59, 0, 0.021)
        }
      } else {
        const count = 2 + Math.floor(r() * 4)
        for (let i = 0; i < count; i++) {
          const a = -w * 0.354 + i * 2.152,
            c = -d * 0.311
          b.box(a, h + 0.76, c, 1.797, 1.249, 1.692, 0xa4a79d)
          b.box(a, h + 1.44, c, 1.095, 0.183, 1.006, 0x525754)
        }
        const side = j === 2 ? -1 : 1
        b.box(side * w * 0.259, h + 1.158, d * 0.144, w * 0.355, 2.177, d * 0.419, edge)
        b.box(side * w * 0.259, h + 2.307, d * 0.144, w * 0.372, 0.224, d * 0.446, roof)
      }
      b.shade(0, 1, w * 1.751, d * 1.77, 0.122)
    })
  }
  // Foliage and haze hide the end of the scenery without a hard cutoff.
  for (let z of [-145, -113, -81, -49, -17, 15, 47, 99, 131, 163]) {
    for (let x of [-148, -113, -78, -43, -8, 27, 62, 97, 132]) {
      if (Math.hypot(x, z) > 172) continue
      if (z >= -49 && z <= 47 && x >= -78 && x <= 62) continue
      if (z === 99 && x >= -43 && x <= 27) continue
      if ((x <= -100 && z <= 47) || (x <= 62 && z <= -81)) {
        // West and north open onto field strips instead of continuous warehouses.
        const widths = [0x596e42, 0x5b7648, 0x768254, 0x516e3e, 0x526a4c, 0x627958]
        const size = 7
        for (let j = -2; j <= 2; j++) {
          const c = widths[Math.floor(r() * widths.length)]
          b.box(x + size * j, -0.593, z, size - 0.377, 0.148, 24.43, c)
          for (let n = -2; n <= 2; n++)
            b.box(x + size * j + n * 1.271, -0.503, z, 0.065, 0.016, 24.133, 0x58644c)
        }
        if (x === -113 || z === -81) row(x - 14, z - 11, 6.86, 0.126, 5, 6.831)
        continue
      }
      if (r() < 0.18) {
        row(x - 12, z - 1, 4.131, 0.376, 7, 9)
        row(x + 11, z + 5, -5.19, 0.422, 5, 8)
        continue
      }
      depot(x, z, 21 + r() * 8.334, 14 + r() * 6.285, Math.floor(5 * r()))
      row(x - 14, z + 12.052, 6.173, 0, 5)
    }
  }
  for (let z of [-162, -131, -99, -66, 117, 147]) {
    b.box(-3, -0.543, z, 316, 0.098, 6.9, 0x6e7372)
    b.box(-3, -0.486, z, 316, 0.035, 0.149, 0xc6c4b0)
    for (let k of [-1, 1]) b.box(-3, -0.382, z + k * 3.4, 316, 0.319, 0.158, 0xb8b8a9)
  }
  for (let x of [-95, 80]) {
    b.box(x, -0.472, -2, 7, 0.161, 274, 0x6e7372)
    b.box(x, -0.377, -2, 0.136, 0.073, 274, 0xc6c4b0)
    row(x + 5, -85, 0.056, 6.247, 28)
  }
  row(-64, -58, 6.46, 0.26, 22, 9)
  row(-67, -60, 0.084, 6.23, 20, 7.5)
  row(68, -62, -0.05, 6.08, 19, 8)
  row(-87, 89, 5.273, 0.024, 33, 6.8)
  row(-65, 53, 6, 0, 4)
  row(-90, 56, 4.98, 0.12, 14, 7.8)
  row(-54, -55, 0.196, 5.23, 19, 6.242)
  row(-57, -66, 6.03, 0.034, 21, 7.86)
  row(-39, 117, 6.856, 0.081, 12)
  const border = clusters(b, points, m, true)
  border.frustumCulled = false
  b.add(border)
  W.treetops = clusters(b, W.canopyPoints, m)
  W.treetops.visible = false
  W.scene.add(W.treetops)
  W.changeLandscape = (k) => {
    const light = [1, 0.834, 0.239][k]
    m.color.set([0xffffff, 0xffdfb5, 0x9bbdef][k]).multiplyScalar(light)
    ridge.color.set([0xffffff, 0xffe4bc, 0x91ace2][k]).multiplyScalar(light)
  }
}
