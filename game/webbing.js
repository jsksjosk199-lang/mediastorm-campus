// Fit every load-bearing strap to its own jacket. Rasterise the jacket once
// during rig construction, after shoulder shaping and before attaching props.
import { T, V, clamp, lerp } from './kit.js'
import { cardFront } from './press-pass.js'
import { color } from './rig.js'
import { casing, fixture } from './gearbox.js'
const W = 111,
  H = 193
const depth = new Float32Array(W * H)
function front(x, y, edge = 0) {
  const a = clamp(Math.round((x + 220) / 4), 0, W - 1)
  const b = clamp(Math.round((y - 800) / 4), 0, H - 1)
  const r = Math.ceil(edge / 4)
  let z = 0
  for (let j = Math.max(0, b - 1); j <= Math.min(H - 1, b + 1); j++)
    for (let i = Math.max(a - r, 0); i <= Math.min(a + r, W - 1); i++) z = Math.max(z, depth[j * W + i])
  return z
}
function raster(m, target, top) {
  target.fill(0)
  const v = m.v
  for (let k = 0; k < m.i.length; k += 3) {
    const a = 3 * m.i[k],
      b = 3 * m.i[k + 1],
      c = 3 * m.i[k + 2]
    if (
      Math.max(v[a + 1], v[b + 1], v[c + 1]) < (top ? 1.302 : 0.8) ||
      (!top && Math.max(v[a + 2], v[b + 2], v[c + 2]) <= 0)
    )
      continue
    const t = top ? 2 : 1,
      f = top ? 1 : 2,
      offset = top ? 38 : -200
    const x = v[a] * 250 + 55,
      y = v[a + t] * 250 + offset
    const x1 = v[b] * 250 + 55,
      y1 = v[b + t] * 250 + offset
    const x2 = v[c] * 250 + 55,
      y2 = v[c + t] * 250 + offset
    const dx = x1 - x,
      dy = y1 - y,
      du = x2 - x,
      dv = y2 - y
    const det = dx * dv - dy * du
    if (Math.abs(det) < 0.001) continue
    const lo = Math.max(0, Math.ceil(Math.min(x, x1, x2))),
      hi = Math.min(W - 1, Math.floor(Math.max(x, x1, x2)))
    const l = Math.max(0, Math.ceil(Math.min(y, y1, y2))),
      h = Math.min(H - 1, Math.floor(Math.max(y, y1, y2)))
    for (let j = l; j <= h; j++)
      for (let i = lo; i <= hi; i++) {
        const u = ((i - x) * dv - (j - y) * du) / det
        const w = ((j - y) * dx - (i - x) * dy) / det
        if (u < -0.002 || w < -0.002 || u + w > 1.002) continue
        const z = ((1 - u - w) * v[a + f] + u * v[b + f] + w * v[c + f]) * 1000
        const index = j * W + i
        target[index] = Math.max(target[index], z)
      }
  }
}
const canopy = new Float32Array(W * H)
function shoulder(x, z, width) {
  const row = Math.round(z / 4) + 38
  let y = 0
  const from = Math.floor((x + 220 - width * 0.5) * 0.25)
  const to = Math.ceil((x + 220 + width * 0.5) * 0.25)
  for (let i = from; i <= to; i++) y = Math.max(y, canopy[row * W + i] || 0)
  return y
}
export function jacket(m) {
  raster(m, depth, false)
  raster(m, canopy, true)
  m.front = front
}
// The tension of the suspended load straightens the last part of a strap.
// Preserve edge clearance and both front and back faces at oblique angles.
export function belt(m, points, width, ink = 0x27282d, edge = 0x43454b, slim = 0.73, apron = false) {
  const x = points[0][0]
  // Sample the crown and back, not just the front silhouette. A short
  // lanyard can rest on a narrow shirt collar or on the shoulder itself.
  const bridge = []
  let crest = 1392
  for (let z = -64; z <= 64; z += 16) {
    const h = shoulder(x, z, width)
    if (h < 1360 || (z > 25 && h < crest - 46)) continue
    crest = Math.max(crest, h)
    bridge.push([x, h + (z === -64 && !apron ? -15 : 3.8), z])
  }
  for (let i = 1; i < bridge.length - 1; i++)
    bridge[i][1] = Math.max(bridge[i][1], (bridge[i - 1][1] + bridge[i + 1][1]) * 0.5)
  const frontPath = points.slice(1)
  frontPath[0] = [frontPath[0][0], Math.min(frontPath[0][1], crest - 20), frontPath[0][2]]
  const curve = new T.CatmullRomCurve3([...bridge, ...frontPath].map(([u, y, z = 0]) => V(u, y, z)))
  const count = Math.ceil(curve.getLength() / 11)
  const samples = curve.getSpacedPoints(count)
  const minZ = new Float32Array(count + 1)
  for (let j = 0; j <= count; j++) {
    const q = samples[j]
    const z = front(q.x, q.y, width * 0.525)
    const a = q.y > 1422 ? 0 : Math.max(58, 88 - Math.abs(q.x) * 0.15)
    const fit = clamp((q.y - 1280) / 108, 0, 1)
    const height = z + Math.min(5.35, 1.99 + width * 0.116)
    const cap = lerp(q.z, height, 0.767 * fit)
    if (j && q.z < 68 && q.y > 1395) q.y = Math.max(q.y, shoulder(q.x, q.z, width) + 3.52)
    minZ[j] = q.z = q.z < 56 || q.y > crest ? q.z : Math.max(z > 3 ? cap : q.z, height, a)
  }
  // Fit a smooth upper envelope without changing the two attachment points.
  for (let k = 0; k < 8; k++) {
    for (let j = 1; j < count; j++)
      if (samples[j].z > 52) samples[j].z = Math.max(minZ[j], (samples[j - 1].z + samples[j + 1].z) * 0.5)
  }
  // Fit a taut path around the shoulder. Redistribute the samples in
  // sagittal arc length before relaxing them, so a high lapel and low
  // front anchor cannot introduce a step or a fold in the weave.
  const shoulderLength = samples.findIndex((v) => v.y < 1315)
  const end = Math.min(count, shoulderLength < 0 ? count : shoulderLength + 2)
  const lengths = [0]
  for (let j = 1; j <= end; j++) lengths[j] = lengths[j - 1] + samples[j].distanceTo(samples[j - 1])
  const old = samples.slice(0, end + 1).map((v) => v.clone())
  let l = 1
  for (let j = 1; j < end; j++) {
    const target = (lengths[end] * j) / end
    while (l < end && lengths[l] < target) l++
    const d = (target - lengths[l - 1]) / Math.max(0.001, lengths[l] - lengths[l - 1])
    samples[j].lerpVectors(old[l - 1], old[l], d)
  }
  const tmp = V()
  for (let iter = 0; iter < 19; iter++) {
    for (let step = 1; step < end; step++) {
      const j = iter % 2 === 0 ? step : end - step
      const a = samples[j]
      tmp.lerpVectors(samples[j - 1], samples[j + 1], 0.5)
      const amount = clamp((a.y - 1312) / 84, 0, 1)
      a.lerp(tmp, amount * 0.835)
      const z = front(a.x, a.y, width * 0.44)
      if (z > 0 && a.z > 43 && a.z < z + 3 && a.y < crest) {
        const v = Math.min(z + 3.74 - a.z, 1.228) * 0.819
        const f = clamp((a.y - 1371) / 112, 0, 1)
        a.z += v * (1 - 0.517 * f)
        a.y += v * f * 0.486
      } else if (a.z <= 43 && a.z > -41) {
        const y = shoulder(a.x, a.z, width * 0.73)
        if (y > 1360) a.y += clamp(y + 3.19 - a.y, 0, 1)
      }
    }
  }
  const strip = [
    [-1, -1, 0.46],
    [-1, 0.62, 0.8],
    [-0.88, 1, 1],
    [-0.76, 1, 1],
    [-0.691, 1, 1],
    [-0.49, 1, 1.12],
    [0.49, 1, 1.12],
    [0.691, 1, 1],
    [0.76, 1, 1],
    [0.88, 1, 1],
    [1, 0.62, 0.8],
    [1, -1, 0.46],
  ]
  const n = strip.length,
    p = m.n
  if (apron) {
    // Continue down over the rear shoulder into the waist tie.
    // Use the same outline sampler as on the chest to wrap the short edges.
    const a = samples[0].clone()
    const pts = [
      V(x * 0.49, 1126, -165),
      V(x * 0.57, 1208, -145),
      V(x * 0.71, 1330, -141),
      V(x * 0.91, 1407, -115),
      V(x, 1455, -87),
      a,
      samples[1].clone(),
    ]
    const curve = new T.CatmullRomCurve3(pts)
    const more = []
    for (let i = 0; i < 38; i++) more.push(curve.getPoint(((i / 38) * 5) / 6))
    samples.unshift(...more)
  }
  const last = samples.length - 1
  for (let j = 0; j <= last; j++) {
    const o = samples[j],
      path = samples[Math.min(last, j + 1)]
        .clone()
        .sub(samples[Math.max(0, j - 1)])
        .normalize()
    const side = V(-1, 0, 0)
    side.addScaledVector(path, path.x)
    side.normalize()
    const face = V().crossVectors(side, path).normalize()
    const widthNow = (width / 2) * lerp(1, slim, clamp(((j - last + count) / count - 0.66) / 0.21, 0, 1))
    for (let i = 0; i < n; i++) {
      const [u, v, tone] = strip[i]
      const q = o
        .clone()
        .addScaledVector(side, u * widthNow)
        .addScaledVector(face, v * Math.min(widthNow * 0.286, 2.24))
      if (apron && q.y > 1440 && q.z < 40 && q.z > -87) {
        const roof = shoulder(q.x, q.z, 3)
        const amt = clamp((q.z + 87) / 22, 0, 1) * clamp((40 - q.z) / 15, 0, 1)
        if (roof > 1430) q.y = lerp(q.y, roof + 3.4 + v * 2.22, amt * 0.955)
      }
      m.vert(q.x, q.y, q.z, color(i === 2 || i === 3 || i === 8 || i === 9 ? edge : ink, tone))
      if (j) {
        const a = p + n * (j - 1) + i,
          b = p + n * (j - 1) + ((i + 1) % n)
        m.i.push(a, b, a + n, a + n, b, b + n)
      }
    }
  }
  return (t) => {
    const j = last - count + clamp(Math.round(t * count), 1, count - 1)
    const q = samples[j],
      d = samples[j + 1]
        .clone()
        .sub(samples[j - 1])
        .normalize()
    return [q.toArray(), [Math.asin(-d.z), 0, Math.atan2(d.x, -d.y)]]
  }
}
export function buckle(m, site, w, highlight = 0x685d4a) {
  fixture(m, ...site, () => {
    casing(m, 0, 0, 0, w + 6, 19, 7.5, 3, 0x1c1f23)
    m.box(0, 0, 4, w - 1, 10, 2, 0x3a3d40)
    m.box(0, 0, 6, w + 4, 3, 3, highlight)
    for (let s of [-1, 1]) m.box(s * (w + 2) * 0.5, 0, 4, 3, 18, 3, 0x4b4d51)
  })
}
export function harness(m, a) {
  const camera = a.style === 2
  // The shutter grip needs the space behind the top plate. On the
  // controller route the two ends between the sticks, above the display.
  const p = camera ? 73 : 17
  for (const s of [-1, 1]) {
    const endpoint = camera ? 172 : 251
    const d = a.mount * 1000
    const strap = belt(
      m,
      [
        [s * 83, 1505, -5],
        [s * 96, 1468, 60],
        [s * 107, 1407, 104],
        [s * 113, 1342, 131],
        [s * (camera ? 94 : 73), 1262, (camera ? 142 : 171) + d * 0.59],
        [s * p, camera ? 1173 : 1171, endpoint + d],
      ],
      camera ? 25 : 17,
      camera ? 0x212328 : 0x343b41,
      camera ? 0x955240 : 0x748185,
      camera ? 0.33 : 0.48,
    )
    buckle(m, strap(0.726), camera ? 20 : 16, 0x757271)
  }
}
export function pass(m, accent, a) {
  const ribbon = m.n
  const z = Math.max(...[1116, 1141, 1160, 1181, 1208, 1224].map((y) => front(0, y, 38))) + 11
  for (const s of [-1, 1])
    belt(
      m,
      [
        [s * 76, 1498, 4],
        [s * 85, 1442, 86],
        [s * 70, 1369, 108],
        [s * 34, 1287, z * 0.913],
        [s * 3, 1218, z],
      ],
      10,
      0x22242b,
      0x616468,
      0.86,
    )
  const clasp = m.bone('clasp', 'spine', 0, 1218, z)
  for (let j = ribbon; j < m.n; j++) {
    const f = clamp((1.333 - m.v[j * 3 + 1]) / 0.115, 0, 1)
    if (f <= 0) continue
    const a = f * f * (3 - 2 * f)
    m.skin[j * 4 + 1] = clasp.userData.index
    m.weights[j * 4] = 1 - a
    m.weights[j * 4 + 1] = a
  }
  fixture(m, [0, 1165, z], [0.017, 0.051, -0.031], () => {
    m.box(0, 52, 0, 16, 15, 6, 0x494c4e)
    m.box(0, 47, 1, 12, 9, 7, 0x939390)
    casing(m, 0, 0, 0, 68, 88, 4, 1.85, 0xdadbd6)
    cardFront(m, a)
    m.box(0, 39, 3, 11.5, 2, 2, 0x56595b)
    m.box(0, 42, 3, 8.2, 7, 2, 0x393e41)
    m.ball(0, 40, 4.15, 3, 3, 0.814, 0xa9a69e, 0, 0, 0, 8)
  })
  m.use('spine')
}
