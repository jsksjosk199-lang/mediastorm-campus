import { lawnRims, avenueTrees, timber } from './south-walk.js'
import { places, reels, buildings, FLOOR } from './data.js'
import { approachColumns, canopyGrid, canopyPlan } from './arcade-plan.js'
import { canvas, cn, en, txt, random, PI, TAU, dist } from './kit.js'
import { walks, boardingZ, perimeter } from './approaches.js'
import { levelOf } from './space.js'
import { pinOfGoal } from './story.js'

const maps = new Map(),
  S = 12,
  L = 108,
  origin = [-1, 14]
const pinShade = [
  '#f2a76c',
  '#9bbec2',
  '#f2a76c',
  '#b2c5dc',
  '#aba5e0',
  '#bac5d9',
  '#9ad3d1',
  '#9ad3d1',
  '#ffd670',
  '#82cfb4',
  '#f3bf8c',
  '#b7add3',
  '#85baca',
  '#d3d8d9',
  '#bad7ea',
]
function disk(g, x, y, r, fill, stroke, width = 0.1) {
  g.beginPath()
  g.arc(x, y, r, 0, TAU)
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = width
    g.stroke()
  }
}
function line(g, a, b, w, c) {
  g.lineWidth = w
  g.strokeStyle = c
  g.beginPath()
  g.moveTo(...a)
  g.lineTo(...b)
  g.stroke()
}
function imageFor(G, k) {
  if (maps.has(k)) return maps.get(k)
  const cv = canvas(S * L, S * L, (g, w, h) => {
    g.translate(w / 2, h / 2)
    g.scale(S, S)
    g.translate(-origin[0], -origin[1])
    const rect = (x, z, w, d, c) => {
      g.fillStyle = c
      g.fillRect(x, z, w, d)
    }
    const block = (o, color) => rect(o.x0, o.z0, o.x1 - o.x0, o.z1 - o.z0, color)
    const rng = random(32653)
    rect(-55, -40, 108, 108, '#182b31')
    rect(perimeter.x0, perimeter.z0, perimeter.x1 - perimeter.x0, perimeter.z1 - perimeter.z0, '#304b4b')
    rect(-50.47, -40, 3.235, 100, '#276177')
    rect(-37.2, -28, 74, 76.7, '#47585d')
    rect(-33.9, -26, 65.77, 48.1, '#586568')
    rect(-45.2, -35.5, 2.37, 91, '#5c7274')
    rect(-46.2, 48.345, 90.4, 3.82, '#526768')
    rect(-14, 26.79, 45.73, 23, '#4a6366')
    rect(-46, 63, 90, 3, '#5c7274')
    rect(-54, 66, 108, 7, '#2e4144')
    rect(-4, 48, 8, 17.5, '#546a6e')
    rect(31.31, 49, 6.42, 16.38, '#546a6e')
    line(g, [7.5, 61.348], [23.832, 56.26], 1.091, '#b8bdad')
    rect(35, -34, 5.67, 89, '#42575b')
    for (let x = -43; x < 44; x += 5.8) rect(x, 66.06, 2.174, 0.214, '#6e7f82')
    for (const { centre, half } of walks) {
      for (let i = 0; i < 9; i++) rect(centre - half, 66.4 + i * 0.78, half * 2, 0.4, '#788688')
    }
    // Planted perimeter and the courtyard walkways.
    for (let i = 0; i < 92; i++) {
      const n = i % 4,
        x = n === 0 ? -35.91 : n === 1 ? 32.42 : rng() * 82 - 45
      const z = n === 2 ? -31.25 : n === 3 ? 56.616 : rng() * 65 - 28
      const xp = x + rng() * 4 - 2,
        zp = z + rng() * 2 - 0.94,
        r = 1.14 + rng() * 2.09
      if (n === 3 && xp < -5) continue
      disk(g, xp, zp + 0.4, r + 0.21, '#192a304d')
      disk(g, xp, zp, r, ['#295147', '#385e50', '#376556'][i % 3], '#60907188', 0.12)
      disk(g, xp - 0.505, zp - 0.54, r * 0.59, '#96c28a16')
    }
    for (let i = 0; i < 10; i++) {
      rect(-37.4, -20 + i * 5, 0.86, 2.1, '#7e968564')
      rect(-8.96, -25.77 + i * 5.01, 17.92, 0.063, '#aab8b954')
    }
    // Continue the pale walk to the pavement between the two lawns.
    rect(-45.55, 46.43, 40.586, 16.329, '#547073')
    for (const edge of lawnRims) {
      g.beginPath()
      g.moveTo(...edge[0])
      for (const segment of edge.slice(1)) {
        if (segment.length === 6) g.bezierCurveTo(...segment)
        else g.lineTo(...segment)
      }
      g.closePath()
      g.fillStyle = '#30504b'
      g.fill()
    }
    for (const [x, z, height] of avenueTrees) disk(g, x, z, height * 0.209, '#365f51', '#60907188', 0.12)
    for (let i = 1; i < timber.length; i++) line(g, timber[i - 1], timber[i], 0.568, '#fd954b')
    // The drawing, roof mesh and camera constraints share the same six spans.
    for (const [cx, cz, w, d] of Object.values(canopyPlan)) {
      const x = cx - w / 2,
        z = cz - d / 2,
        [nx, nz] = canopyGrid(w, d)
      rect(x, z, w, d, '#865d4c')
      for (let j = 0; j <= nz; j++) {
        const at = z + (j * d) / nz
        line(g, [x, at], [x + w, at], 0.119, '#ffaf787c')
      }
      for (let j = 0; j <= nx; j++) {
        const at = x + (j * w) / nx
        line(g, [at, z], [at, z + d], 0.099, '#ffaf7866')
      }
    }
    approachColumns((x, z) => disk(g, x, z, 0.351, '#dc7954'))
    rect(-4.815, -22.271, 9.63, 28.685, '#10394b')
    rect(-4.531, -21.994, 9.062, 28.102, '#226b80')
    for (let j = 0; j < 20; j++)
      rect(-4.37 + rng() * 5, -21.8 + rng() * 27, 1.527 + rng() * 2, 0.079, '#afdbe47d')
    rect(-6.02, -24.79, 12.04, 1.08, '#b35e46')
    for (let b of buildings) {
      block(b, '#2a353f')
      rect(
        b.x0 + 0.282,
        b.z0 + 0.282,
        b.x1 - b.x0 - 0.564,
        b.z1 - b.z0 - 0.564,
        b.id === 'base' ? '#889397' : b.id === 'club' ? '#72938e' : '#889b9f',
      )
      if (k === 1) block(b, '#253039')
    }
    if (k === 1) {
      for (let b of G.space.slabs) block(b, '#859698')
      rect(-30.84, 33.69, 9.1, 7.84, '#718fa8')
    } else {
      rect(-30.86, -25.376, 20.76, 10.45, '#6f7f91')
      rect(-16.483, -13.76, 6.97, 12.926, '#697888')
      rect(-28.2, 34.744, 15.518, 9.057, '#4b806d')
      rect(-27, 31.185, 14.118, 1.918, '#39725c')
      rect(11.48, -22, 17.03, 22.913, '#70858c')
    }
    for (let m of G.space.items) {
      if (
        m.slab ||
        m.onlyCamera ||
        m.noTrace ||
        m.y0 > (k ? FLOOR : 0) + 1.83 ||
        m.y1 < (k ? FLOOR : 0) + 0.16
      )
        continue
      if (m.glass || m.wall) {
        block(m, m.glass ? '#b8dadd' : '#283e49')
        if (!m.glass && m.x1 - m.x0 > 0.61 && m.z1 - m.z0 > 0.61)
          rect(m.x0 + 0.173, m.z0 + 0.173, m.x1 - m.x0 - 0.346, m.z1 - m.z0 - 0.346, '#4b5b65')
      } else block(m, '#354a52a0')
    }
    for (const stop of walks) {
      disk(
        g,
        stop.centre,
        boardingZ,
        1.28,
        stop.action === 'carGate' ? '#e9763e' : '#56baba',
        '#203b40',
        0.22,
      )
      line(g, [stop.centre - 0.61, boardingZ - 0.165], [stop.centre, boardingZ + 0.476], 0.215, '#fff8e3')
      line(g, [stop.centre + 0.61, boardingZ - 0.165], [stop.centre, boardingZ + 0.476], 0.215, '#fff8e3')
    }
    for (let r of G.space.stairs) {
      block(r, '#596165')
      for (let i = 0; i < 13; i++) {
        if (r.u) rect(r.x0 + ((r.x1 - r.x0) * i) / 13, r.z0, 0.152, r.z1 - r.z0, '#ddd2b9')
        else rect(r.x0, r.z0 + ((r.z1 - r.z0) * i) / 13, r.x1 - r.x0, 0.152, '#ddd2b9')
      }
    }
    for (let l of G.space.lifts) {
      rect(l.x - 1.04, l.z - 1.04, 2.08, 2.08, '#f4cdc2')
      txt(g, '↕', l.x, l.z, 1.78, '#593a2e', 'center', cn)
    }
    for (let b of buildings) {
      const x = b.id === 'base' ? -28.687 : b.id === 'crew' ? 12.227 : -40.142,
        z = b.id === 'club' ? 42.27 : -22.422
      disk(g, x, z, 2.12, '#172633d9', '#ffffffe1', 0.16)
      txt(g, b.num + '', x, z + 0.088, 2.506, '#ffffff', 'center', en)
    }
    for (let i = -40; i < 50; i += 5) {
      line(g, [i, -40], [i, 60], 0.028, '#fbfbd146')
      line(g, [-51, i], [49, i], 0.028, '#fbfbd146')
    }
  })
  maps.set(k, cv)
  return cv
}
function player(g, x, y, angle, r, drone) {
  g.save()
  g.translate(x, y)
  g.rotate(-angle)
  const look = g.createRadialGradient(0, 0, r * 0.38, 0, 0, r * 4.12)
  look.addColorStop(0, '#ffd461a5')
  look.addColorStop(1, '#ffd46100')
  g.fillStyle = look
  g.beginPath()
  g.moveTo(0, 0)
  g.arc(0, 0, r * 4.12, -PI * 0.756, -PI * 0.244)
  g.fill()
  disk(g, 0, 0, r * 0.91, '#13222eb5', '#ffe9bcbf', r * 0.06)
  g.beginPath()
  g.moveTo(0, -r * 1.274)
  g.lineTo(r * 0.737, r * 0.693)
  g.lineTo(0, r * 0.316)
  g.lineTo(-r * 0.737, r * 0.693)
  g.closePath()
  g.fillStyle = drone ? '#a5ddff' : '#ffbf59'
  g.strokeStyle = '#33291b'
  g.lineWidth = r * 0.143
  g.stroke()
  g.fill()
  g.restore()
}
export function mapDraw(cv, G, p, goal, big = false, selection = 0, floor) {
  const g = cv.getContext('2d'),
    w = cv.width,
    h = cv.height,
    mid = G.subject
  const level = floor ?? (G.flight ? 0 : levelOf(G.state.y)),
    art = imageFor(G, level)
  const overview = big || G.flight
  const s = overview ? w / L : w / 44,
    cx = overview ? origin[0] : mid.x,
    cz = overview ? origin[1] : mid.z
  const X = (x) => w / 2 + (x - cx) * s,
    Y = (z) => h / 2 + (z - cz) * s
  g.save()
  g.fillStyle = '#21353d'
  g.fillRect(0, 0, w, h)
  g.drawImage(art, X(origin[0] - L / 2), Y(origin[1] - L / 2), L * s, L * s)
  const dest = goal.icon === 'spark' ? null : pinOfGoal(goal, G.state, G.staff)
  const path = G.path ? G.path.list.slice(G.path.next) : big ? G.previewRoute : null
  if (path?.length) {
    g.save()
    g.beginPath()
    g.moveTo(X(G.state.x), Y(G.state.z))
    for (let q of path) g.lineTo(X(q.x), Y(q.z))
    g.lineJoin = 'round'
    g.lineCap = 'round'
    g.lineWidth = big ? 9 : 7
    g.strokeStyle = '#284448cc'
    g.stroke()
    g.setLineDash(big ? [6, 11] : [3, 9])
    g.strokeStyle = '#fbd579'
    g.lineWidth = big ? 5 : 4
    g.stroke()
    g.restore()
  }
  if (!big) {
    for (let o of G.staff) {
      if (levelOf(o.y) !== level || dist(o, mid) > 22) continue
      disk(g, X(o.x), Y(o.z), 6.59, '#fcf1d9', '#364047', 2.6)
    }
    for (let [i, r] of reels.entries())
      if (p.actors.includes(0) && !p.reels.includes(i) && levelOf(r.y) === level && dist(r, mid) < 10)
        disk(g, X(r.x), Y(r.z), 5.13, '#ff9860', '#ffe7b1', 1.96)
    if (dest && !G.flight) {
      let px = X(dest.x) - w / 2,
        py = Y(dest.z) - h / 2
      const outside = Math.hypot(px, py) > 0.414 * w,
        k = outside ? (0.414 * w) / Math.hypot(px, py) : 1
      if (Math.hypot(px, py) < w * 0.094) {
        px += 23
        py -= 20
      }
      g.save()
      g.translate(w / 2 + px * k, h / 2 + py * k)
      g.rotate(PI / 4)
      g.fillStyle = '#ffd36b'
      g.strokeStyle = '#1c282e'
      g.lineWidth = 4
      g.fillRect(-10, -10, 20, 20)
      g.strokeRect(-10, -10, 20, 20)
      g.restore()
    }
  } else {
    const k = w / 1000
    for (let j = 0; j < places.length; j++) {
      const o = places[j]
      if (levelOf(o.y) !== level) continue
      const active = selection === j,
        c = active ? '#ffbf70' : pinShade[j]
      const x = X(o.x),
        z = Y(o.z)
      g.save()
      g.translate(x, z)
      g.scale(k, k)
      disk(g, 0, 0, active ? 24 : 17, active ? '#ffb75d' : '#14252d', c, active ? 5 : 3.65)
      txt(
        g,
        String(j + 1).padStart(2, '0'),
        0,
        1.97,
        active ? 26 : 21,
        active ? '#342716' : '#fff',
        'center',
        en,
      )
      if (active) {
        const width = 105
        g.fillStyle = '#14252feb'
        g.beginPath()
        g.roundRect(-width / 2, -65, width, 35, 8)
        g.fill()
        txt(g, o.tag, 0, -46, 23, '#fff', 'center', cn)
      }
      g.restore()
    }
    g.save()
    g.scale(k, k)
    g.fillStyle = '#e6ede9'
    g.beginPath()
    g.moveTo(932, 100)
    g.lineTo(942, 57)
    g.lineTo(952, 100)
    g.lineTo(942, 95)
    g.fill()
    txt(g, 'N', 942, 38, 23, '#e6ede9', 'center', en)
    g.fillRect(49, 940, 100, 4)
    g.fillRect(49, 929, 4, 15)
    g.fillRect(145, 929, 4, 15)
    txt(g, '10 m', 97, 911, 22, '#e6ede9', 'center', en, 500)
    g.restore()
  }
  let px = X(mid.x),
    pz = Y(mid.z)
  if (G.flight) {
    disk(g, X(G.state.x), Y(G.state.z), big ? 10 : 8, '#ffb96f', '#21272c', 3)
    const dx = px - w / 2,
      dz = pz - h / 2,
      scale = Math.min(
        1,
        (w * (big ? 0.469 : 0.424)) /
          Math.max(0.01, big ? Math.max(Math.abs(dx), Math.abs(dz)) : Math.hypot(dx, dz)),
      )
    px = dx * scale + w / 2
    pz = dz * scale + h / 2
  }
  player(g, px, pz, mid.yaw, big ? w / 54 : w / 19, !!G.flight)
  g.restore()
}
export function mapClick(cv, event, level) {
  const b = cv.getBoundingClientRect()
  const x = ((event.clientX - b.left) / b.width) * L + origin[0] - L / 2,
    z = ((event.clientY - b.top) / b.height) * L + origin[1] - L / 2
  let id = -1,
    d = 6.42
  for (let [j, o] of places.entries()) {
    const q = dist(o, { x, z })
    if (levelOf(o.y) === level && q < d) {
      d = q
      id = j
    }
  }
  return id
}
