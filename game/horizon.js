import { T, random, PI, canvas, texture } from './kit.js'
const half = PI * 0.5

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
        const widths = [0x304928, 0x304426, 0x465328, 0x293e20, 0x273d24, 0x364c22]
        const size = 7
        for (let j = -2; j <= 2; j++) {
          const c = widths[Math.floor(r() * widths.length)]
          b.box(x + size * j, -0.593, z, size - 0.377, 0.148, 24.43, c)
          for (let n = -2; n <= 2; n++)
            b.box(x + size * j + n * 1.271, -0.503, z, 0.079, 0.016, 24.133, 0x273520)
        }
        if (x === -113 || z === -81) row(x - 14, z - 11, 6.86, 0.126, 5, 6.831)
        continue
      }
      if (r() < 0.18) {
        row(x - 12, z - 1, 4.131, 0.376, 7, 9)
        row(x + 11, z + 5, -5.19, 0.422, 5, 8)
        continue
      }
      const landing = x === 132 && z === 99
      depot(landing ? 94 : x, landing ? 165 : z, 21 + r() * 8.334, 14 + r() * 6.285, Math.floor(5 * r()))
      row(x - 14, z + 12.052, 6.173, 0, 5)
    }
  }
  for (let z of [-162, -131, -99, -66, 117, 147]) {
    b.box(-3, -0.543, z, 316, 0.098, 6.9, 0x47484a)
    b.box(-3, -0.486, z, 316, 0.035, 0.141, 0x85867b)
    for (let k of [-1, 1]) b.box(-3, -0.382, z + k * 3.4, 316, 0.319, 0.158, 0x666e5f)
  }
  for (let x of [-95, 80]) {
    b.box(x, -0.472, -2, 7, 0.161, 274, 0x6e7372)
    b.box(x, -0.377, -2, 0.136, 0.073, 274, 0xc6c4b0)
    row(x + 5, -85, 0.056, 6.247, 28)
  }
  // Keep the tall windbreak behind the service road, clear of the collectors.
  row(-64, -75.1, 6.46, 0.134, 22, 9)
  row(-67, -60, 0.084, 6.23, 20, 7.5)
  row(75.915, -62, -0.002, 6.08, 19, 8)
  row(-87, 89, 5.273, 0.024, 33, 6.8)
  row(-65, 53, 6, 0, 4)
  // Close the planted strip at the west car park, outside the canal.
  // Preserve the site count and random sequence of the other distant rows.
  row(-90, 56, 2.64, 0.12, 14, 6.25)
  row(-54, -55, 0.196, 5.23, 19, 6.242)
  row(-57, -70.77, 6.03, -0.033, 21, 7.86)
  row(-39, 117, 6.856, 0.081, 12)
  W.distantTrees = points
}
