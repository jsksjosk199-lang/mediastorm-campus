import { T, canvas, texture, en, cn, txt, TAU, clamp } from './kit.js'
import { sets, locationOf } from './roadbook.js'

const orange = '#ff7132',
  ice = '#8de3ff',
  white = '#f1f5f6',
  muted = '#8295ae'
function screen(parent, x, y, z, w, h, cols, rows) {
  const art = canvas(cols, rows),
    ctx = art.getContext('2d')
  const map = texture(art)
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  const object = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, toneMapped: false }))
  object.position.set(x, y, z)
  object.rotation.x = -0.047
  parent.add(object)
  return { ctx, map, object }
}
function dot(p, x, y, r, color) {
  p.beginPath()
  p.arc(x, y, r, 0, TAU)
  p.fillStyle = color
  p.fill()
}
function speedo(p, speed, gear, rpm, auto) {
  p.fillStyle = '#070b0e'
  p.fillRect(0, 0, 518, 196)
  const k = Math.round(42 * rpm)
  for (let i = 0; i < 42; i++) {
    p.fillStyle = i < k ? (i > 35 ? '#ff3224' : i > 26 ? orange : ice) : '#223142'
    p.fillRect(28 + 11 * i, 13, 8, 12 + (i % 7 === 0 ? 6 : 0))
  }
  txt(p, '' + speed, 254, 94, 105, white, 'center', en, 650)
  txt(p, 'km/h', 96, 149, 19, muted, 'center', en, 450)
  txt(p, gear < 0 ? 'R' : gear === 0 ? 'N' : 'D' + gear, 95, 106, 49, orange, 'center', en, 650)
  txt(p, auto ? 'AUTO' : 'CAM  1', 415, 108, 25, auto ? '#7ce8bf' : muted, 'center', en, 650)
  p.fillStyle = '#435461'
  p.fillRect(373, 134, 84, 3)
}
function routeMonitor(p, h, speed, survey, stations) {
  const loc = locationOf(h.s),
    next = (loc + 1) % sets.length
  const b = p.createLinearGradient(0, 0, 516, 310)
  b.addColorStop(0, '#142832')
  b.addColorStop(0.4, '#132028')
  b.addColorStop(1, '#040912')
  p.fillStyle = b
  p.fillRect(0, 0, 660, 293)
  p.fillStyle = '#1a3544'
  p.fillRect(0, 102, 359, 89)
  p.lineWidth = 1.3
  p.strokeStyle = '#223842'
  p.beginPath()
  for (let i = 0; i < 11; i++) {
    p.moveTo(0, i * 35 - 90)
    p.lineTo(348, i * 35 - 28)
  }
  for (let j = 0; j < 8; j++) {
    p.moveTo(78 + j * 44, 0)
    p.lineTo(j * 44, 293)
  }
  p.stroke()
  p.save()
  p.translate(179, 147)
  p.lineJoin = p.lineCap = 'round'
  for (let [color, width] of [
    ['#080e15', 18],
    ['#647888', 11],
    ['#b0c4d2', 3],
  ]) {
    p.strokeStyle = color
    p.lineWidth = width
    p.stroke(survey)
  }
  for (const station of stations) {
    dot(p, station.x * 0.265, station.z * 0.265 - 102, 6, '#6ba3b8')
    dot(p, station.x * 0.265, station.z * 0.265 - 102, 3, '#e2ecec')
  }
  const focus = h.route.sample(h.s)
  const x = 0.265 * focus.p.x,
    y = 0.265 * focus.p.z - 102
  p.translate(x, y)
  dot(p, 0, 0, 25, '#fb731f55')
  dot(p, 0, 0, 17, '#ff7229')
  p.rotate(Math.atan2(focus.f.z, focus.f.x))
  p.beginPath()
  p.moveTo(12, 0)
  p.lineTo(-9, -9)
  p.lineTo(-5, 0)
  p.lineTo(-9, 9)
  p.closePath()
  p.fillStyle = 'white'
  p.fill()
  p.restore()
  p.fillStyle = '#0d131c'
  p.fillRect(350, 0, 310, 293)
  txt(p, 'CAM 01', 388, 40, 28, ice, 'left', en, 650)
  dot(p, 612, 39, 8, orange)
  txt(p, sets[loc].name, 383, 117, 49, white, 'left', cn, 700)
  const delta = h.route.wrap(sets[next].start - h.s)
  txt(p, Math.round(delta) + ' m', 389, 200, 43, orange, 'left', en, 600)
  txt(p, '→ ' + sets[next].short, 527, 199, 26, muted, 'left', cn, 600)
  p.fillStyle = '#243343'
  p.fillRect(388, 251, 223, 4)
  p.fillStyle = ice
  p.fillRect(388, 251, clamp(h.s / h.route.length, 0, 1) * 223, 4)
}
export function dashboard(parent, g) {
  const dial = screen(parent, -0.391, 0.849, -0.505, 0.261, 0.099, 518, 196)
  const nav = screen(parent, 0.016, 0.766, -0.456, 0.331, 0.154, 660, 293)
  dial.object.name = '仪表 · 挡位与转速'
  nav.object.name = '车载导航 · 下一处外景'
  let code = '',
    tag = '',
    survey,
    stations
  return (speed, gear, inside) => {
    const h = g.chassis,
      kph = Math.round(Math.abs(speed) * 3.6)
    const rpm = h?.rpm ?? 0.386
    const curr = [kph, gear, Math.round(rpm * 42), h?.cruise].join('/')
    if (curr !== code && (inside || !code)) {
      speedo(dial.ctx, kph, gear, rpm, h?.cruise)
      dial.map.needsUpdate = true
      code = curr
    }
    const part = h ? Math.floor(h.s / 3) : 'none'
    if (part !== tag && (inside || tag === '')) {
      if (h) {
        if (!survey) {
          survey = new Path2D()
          const r = h.route
          for (let i = 0; i <= 240; i++) {
            const { x, z } = r.sample((i * r.length) / 240).p
            survey.lineTo(x * 0.265, z * 0.265 - 102)
          }
          survey.closePath()
          stations = sets.map((a) => r.sample(a.entry).p)
        }
        routeMonitor(nav.ctx, h, kph, survey, stations)
      } else {
        nav.ctx.fillStyle = '#0b1520'
        nav.ctx.fillRect(0, 0, 660, 293)
        txt(nav.ctx, 'L U M E N', 330, 150, 69, white, 'center', en, 600)
      }
      nav.map.needsUpdate = true
      tag = part
    }
  }
}
