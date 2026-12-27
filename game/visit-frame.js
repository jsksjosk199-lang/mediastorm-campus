// All coordinates are in the same metres as base.js, club.js and crew.js.
// Fit the three actual roofs to the space left by the interface rather than
// stretching a poster or estimating from latitude and longitude.
export const houses = [
  {
    id: 6,
    label: '主楼',
    name: '经典主楼',
    head: '在主楼挑一台相机',
    anchor: [-20.5, 11.96, 1.5],
    bounds: [-32.24, -8.76, -26, 22, 12],
    marks: [
      [1, '门口'],
      [3, '中庭'],
      [4, '器材区'],
      [39, '滑梯'],
    ],
  },
  {
    id: 3,
    label: '3 号楼',
    name: '3 号楼',
    head: '去 3 号楼坐坐',
    anchor: [-22.5, 11.35, 37.5],
    bounds: [-44, -4, 28.9, 46.1, 11.5],
    marks: [
      [9, '入口'],
      [10, '客厅'],
      [22, '餐区'],
      [28, '长廊'],
    ],
  },
  {
    id: 5,
    label: '5 号楼',
    name: '5 号楼',
    head: '到 5 号楼看后期',
    anchor: [19.5, 13.3, 1.8],
    bounds: [8.83, 30.17, -26, 22, 13.3],
    marks: [
      [6, '入口'],
      [7, '前厅'],
      [15, '剪辑室'],
      [8, '产品部'],
    ],
  },
]
// The activity regions drive quests. A sign at the entrance can be more
// specific without changing those regions or the player's save data.
export function arrivalLabel({ x, y, z }, area, fallback) {
  if (area === 0 && y < 2.35 && x >= 1.1 && x <= 9.4 && z >= 8.23 && z <= 17.04) return '5 号楼 · 入口'
  if (area === 1 && x >= -24.4 && x <= -18.25 && z < 7.93) return '主楼 · 中庭'
  if (area === 5 && (x + 18.326) ** 2 + (z - 5.496) ** 2 < 2.56) return '主楼 · 滑梯'
  if (area === 9 && x > -9.36 && z > 37.93) return '3 号楼 · 入口'
  if (area === 11 && x >= -27.68 && x <= -10.19 && z < 33.69) return '3 号楼 · 长廊'
  return fallback
}

export const firstOrbit = -0.421
export const firstPitch = 0.589
const pivot = [-6, 5.8, 10],
  radius = 127
const hull = houses.flatMap(({ bounds: [xa, xb, za, zb, y] }) =>
  [xa, xb].flatMap((x) =>
    [za, zb].flatMap((z) => [
      [x, 0, z],
      [x, y, z],
    ]),
  ),
)
export function locate(hash) {
  const m = hash.match(/^#visit(?:-([356])(?:-([1-9]\d?))?)?$/)
  if (!m) return
  const house = houses.findIndex((b) => b.id === Number(m[1] || '6'))
  const index = m[2] ? houses[house].marks.findIndex((a) => a[0] === Number(m[2])) : 0
  return index < 0 ? undefined : { house, index }
}
export const address = (house, index = 0) =>
  '#visit-' + houses[house].id + '-' + houses[house].marks[index][0]
// Keep the progress and photo album untouched when someone opens a view.
// The suffixes are the house numbers used by the existing tour.
export function plateLink(hash) {
  if (typeof hash !== 'string' || hash.length > 48) return
  const group =
    /^#day-night(?:-([356]))?(?:-([wv])(0|[1-9]\d?|100)(?:-a(0|[1-9]\d{0,4})-p([1-9]\d{3,4}))?)?$/.exec(
      hash,
    )
  if (!group || group[0] !== hash) return
  const id = Number(group[1] || 0)
  const target = { proof: true, plate: id, house: id ? houses.findIndex((v) => v.id === id) : 0 }
  if (group[2]) {
    target.tall = group[2] === 'v'
    target.reveal = Number(group[3])
  }
  if (group[4]) {
    if (id || Number(group[4]) > 62832 || Number(group[5]) < 5200 || Number(group[5]) > 10800) return
    target.yaw = Number(group[4]) / 10000
    target.pitch = Number(group[5]) / 10000
  }
  return target
}

// No saved photo, identity, room progress or author origin goes into the link.
// The recipient redraws the two plates on their own device.
export function plateAddress(id, tall, reveal, yaw, pitch) {
  if (![0, 3, 5, 6].includes(id) || !Number.isInteger(reveal) || reveal < 0 || reveal > 100) return ''
  const label = '#day-night' + (id ? '-' + id : '')
  let hash = label + (tall ? '-v' : '-w') + reveal
  if (!id) {
    if (!Number.isFinite(yaw) || !Number.isFinite(pitch)) return ''
    const cycle = Math.PI * 2
    const angle = ((yaw % cycle) + cycle) % cycle
    hash += '-a' + Math.round(angle * 10000) + '-p' + Math.round(pitch * 10000)
  }
  return plateLink(hash) ? 'https://jsksjosk199-lang.github.io/mediastorm-campus/play/' + hash : ''
}
export function skyFrame(w, h, yaw, pitch, plate = false) {
  const [x0, y0, z0] = pivot
  const sy = Math.sin(yaw),
    cy = Math.cos(yaw),
    sp = Math.sin(pitch),
    cp = Math.cos(pitch)
  const uv = ([x, y, z]) => {
    const dx = x - x0,
      dy = y - y0,
      dz = z - z0
    const along = sy * dx + cy * dz
    const zc = radius - cp * along - sp * dy
    return [(dx * cy - dz * sy) / zc, (cp * dy - sp * along) / zc, zc]
  }
  const angular = hull.map(uv)
  const [lo, hi, bt, top] = [0, 1].flatMap((j) => {
    const d = angular.map((p) => p[j])
    return [Math.min(...d), Math.max(...d)]
  })
  const narrow = w < 690,
    wideShort = h < 535
  const marginX = Math.min(w * 0.066, 110)
  const title = wideShort ? 46 : narrow ? 83 : 82
  const foot = wideShort ? (w < 580 ? 88 : 80) : narrow ? 158 : 105
  const available = Math.max(h * 0.43, h - title - foot)
  const fit = Math.min((w - 2 * marginX) / (hi - lo), available / (top - bt))
  // The opening aerial sees the road in front of the canopy. A screen-fit
  // alone cuts most of it off. Ease in the measured long shot on wide
  // displays; keep the whole footprint tappable on a narrow phone.
  const broad = plate ? 1 : Math.max(0, Math.min(1, (w / h - 1.02) / 0.59))
  const sight = Math.max(0, Math.cos(yaw - firstOrbit) * 0.8 + 0.2) ** 5
  const level = Math.max(0, 1 - Math.abs(pitch - firstPitch) * 3.1)
  const blend = broad * broad * (3 - 2 * broad) * level * sight
  const ideal = h * (plate ? 0.9596 : 1.013)
  const scale = fit - Math.max(0, fit - ideal) * blend
  const to = (v, k, lo, hi) => v + (Math.max(lo, Math.min(hi, k)) - v) * blend
  const cx = to((w - (lo + hi) * scale) * 0.5, w * 0.5014, marginX - lo * scale, w - marginX - hi * scale)
  const originY = to(
    (h + title - foot + (top + bt) * scale) * 0.5,
    h * (plate ? 0.3181 : 0.328),
    (plate ? 0 : title) + top * scale,
    h - foot + bt * scale,
  )
  const screen = (p) => {
    const [s, t] = uv(p)
    return [cx + s * scale, originY - t * scale]
  }
  return {
    camera: {
      x: x0 + radius * cp * sy,
      y: y0 + radius * sp,
      z: z0 + radius * cp * cy,
      yaw,
      pitch,
      fov: (360 / Math.PI) * Math.atan(h / (2 * scale)),
      atlasWindow: [(w * 0.5 - cx) / h, (h * 0.5 - originY) / h],
    },
    pins: houses.map((b) => screen(b.anchor)),
    edges: hull.map(screen),
  }
}
// The stem sits on the model. At a glancing angle, labels can share a
// column. Keep button hit areas separate without moving the roof markers.
export function placards(w, h, pins, selected = 0) {
  const slim = w < 690 || h < 535,
    bw = slim ? 78 : 106,
    bh = slim ? 36 : 43
  const minY = h < 535 ? 48 : 76,
    maxY = Math.max(minY, h - (h < 535 ? 82 : w < 690 ? 152 : 110) - bh)
  const clamp = (x, l, r) => Math.max(l, Math.min(r, x))
  const placed = [],
    out = Array(3)
  for (const i of [selected, ...[0, 1, 2].filter((n) => n !== selected)]) {
    const [x, y] = pins[i],
      ideal = y - bh - (slim ? 19 : 28)
    let best,
      loss = Infinity
    const stepX = (bw + 6) * 0.5,
      stepY = bh + 6
    for (let a = -2; a <= 2; a++)
      for (let b = -2; b <= 3; b++) {
        const left = clamp(x - bw * 0.5 + a * stepX, 6, w - bw - 6)
        const top = clamp(ideal + b * stepY, minY, maxY)
        const d = placed.filter(
          (c) => Math.abs(c.left - left) < bw + 5 && Math.abs(c.top - top) < bh + 4,
        ).length
        const occlude = pins.filter(
          ([u, v]) => u > left - 3 && u < left + bw + 3 && v > top - 5 && v < top + bh + 5,
        ).length
        const cost =
          d * 1e5 + occlude * 180 + Math.hypot(left + bw * 0.5 - x, top - ideal) + (b < 0 ? 3 : 0)
        if (cost < loss) {
          best = { left, top, w: bw, h: bh, x, y }
          loss = cost
        }
      }
    out[i] = best
    placed.push(best)
  }
  return out
}
