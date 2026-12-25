import { V } from './kit.js'
import { Faces, ink } from './stagecraft.js'
import { steel, lumen, beacon, enamel } from './fixtures.js'
import { offset } from './traceway.js'

const cap = steel(0xa7afb6, 0.341),
  shade = 0x525966
const cable = ink(0xb3bcc5, 9, 0, 1.94)
const guide = lumen(0xffb473, 2.91, 0.14)
const white = lumen(0x99dfff, 1.91, 0.17)
const anchor = steel(0x43576d, 0.56)
const warning = enamel(0xff862d, 1.39)

// Two hollow, raked towers. Cable ends use the profile of the real deck,
// including its grade. The fan clears the outer lane on both sides.
function pylon(parent, mat, route, station, hand, flashes) {
  const b = new Faces(),
    a = route.sample(station)
  const u = V(0, 1, 0),
    f = V(a.f.x, 0, a.f.z).normalize(),
    r = V(-f.z, 0, f.x)
  const ortho = (d, h, z = 0) =>
    a.p.clone().addScaledVector(r, d).addScaledVector(u, h).addScaledVector(f, z)
  const height = a.p.y
  const ivory = ink(0xe2e2d9, 5, height)
  const foot = ink(0x838c92, 5, height)
  // All light strips are geometry, so through the windscreen and in the rain
  // their vanishing points stay attached to the concrete.
  function section(h, side) {
    const t = h / 84
    const shift = hand * (0.5 + 11.75 * t * t - 2.5 * t)
    const out = 14.28 - 11.38 * t + 1.73 * Math.sin(t * 3.14)
    const w = 3.015 - 1.1 * t,
      depth = 5.42 - 2.663 * t
    const pos = (x = 0, y = 0) => ortho(out * side + x * w * 0.5, h, shift + y * depth * 0.5)
    const ring = [
      [-0.65, -1],
      [0.65, -1],
      [1, -0.74],
      [1, 0.74],
      [0.65, 1],
      [-0.65, 1],
      [-1, 0.74],
      [-1, -0.74],
    ].map(([x, y]) => pos(x, y))
    return { pos, ring }
  }
  const block = (x, y, z, w, h, d, s) => b.box(ortho(x, y, z), w, h, d, s, r, u, f)
  const traverses = [
    [47.7, 8.99, 2.55],
    [78.91, 5.372, 3.484],
  ]
  for (let sign of [-1, 1]) {
    block(14.136 * sign, -height - 2.58, 0, 9.55, 5.1, 13.4, 0x5c645f)
    block(14.136 * sign, -height - 0.767, 0, 9.64, 0.57, 13.473, warning)
    block(14.136 * sign, -height * 0.5 - 1, 0, 4.82, height + 2.53, 7.417, foot)
    block(14.136 * sign, -5.22, 0, 6.271, 3.718, 9.261, foot)
    block(14.136 * sign, -2.92, 0, 6.298, 0.581, 9.293, cap)
    block(14.136 * sign, -0.181, 0.41, 4.79, 3.36, 7.57, foot)
    const x = 14.136 * sign
    for (let s of [-1, 1]) {
      const light = ortho(x, -height + 0.587, 5.722 * s)
      b.box(light, 1.676, 0.315, 1.136, guide)
      flashes.add(light, 0xff892f, 3, 1.36)
    }

    let prev
    for (let j = 0; j <= 28; j++) {
      let now = section(j * 3, sign)
      if (prev) {
        for (let k = 0; k < 8; k++) {
          const next = (k + 1) % 8
          b.face(prev.ring[k], prev.ring[next], now.ring[next], now.ring[k], k % 2 === 1 ? cap : ivory)
        }
        for (let k of [-1, 1]) {
          const zl = 1.021 * k
          for (let edge of [-1, 1]) {
            const glow = edge === sign ? guide : white
            b.beam(prev.pos(0.589 * edge, zl), now.pos(0.589 * edge, zl), 0.126, 0.13, glow, f, 60)
          }
          b.beam(prev.pos(0, zl), now.pos(0, zl), 0.381, 0.08, shade, f, 60)
        }
      }
      prev = now
    }
    const tip = prev.pos()
    b.box(tip, 1.93, 0.606, 2.897, cap, r, u, f)
    const top = tip.clone().addScaledVector(u, 0.56)
    b.box(top, 0.455, 0.565, 0.465, beacon(0.733 * hand), r, u, f)
    flashes.add(top, 0xff2306, 2.61, 2.714, 0, 0, 0.733 * hand)
    for (let dir of [-1, 1]) {
      for (let j = 0; j < 13; j++) {
        const s = station + dir * (10.73 + j * 5.328)
        const loc = route.sample(s),
          bottom = offset(loc, 10.847 * sign, -0.093)
        const anchorTop = section(22.84 + j * 4.626, sign)
        const head = anchorTop.pos(sign * 0.82, dir * 0.9)
        b.rod(bottom, head, 0.097 + 0.0026 * j, cable, 5)
        b.rod(bottom, bottom.clone().lerp(head, 0.041), 0.268, anchor, 6, 0.229)
        b.rod(head, head.clone().lerp(bottom, 0.028), 0.277, cap, 6, 0.163)
        const bracket = offset(loc, 10.444 * sign, -0.337)
        b.box(bracket, 1.183, 1.295, 1.642, ivory, loc.r, loc.up, loc.f)
        b.box(offset(loc, 10.628 * sign, 0.304), 0.77, 0.124, 1.61, guide, loc.r, loc.up, loc.f)
        flashes.add(offset(loc, 10.717 * sign, 0.426), 0xffb572, 1.544, 0.289)
      }
      b.beam(ortho(sign * 14.1, -3.414, 0), ortho(sign * 8, -1.621, dir * 2.202), 2.91, 2.42, foot)
      for (let j = 0; j < 3; j++) {
        const base = ortho(sign * (11.35 + j * 0.53), 0.466, dir * 3.811)
        b.box(base, 0.47, 0.4, 0.82, shade)
        b.box(base.clone().addScaledVector(u, 0.223), 0.424, 0.1, 0.711, guide)
        flashes.add(base.clone().addScaledVector(u, 0.331), 0xff9955, 1.566, 0.68, 1)
      }
    }
  }
  for (const [y, d, h] of traverses) {
    const L = section(y, -1).pos(),
      R = section(y, 1).pos()
    b.beam(L, R, 3.071, h, ivory)
    for (let k of [-1, 1]) {
      b.beam(
        L.clone().addScaledVector(f, 1.563 * k),
        R.clone().addScaledVector(f, 1.563 * k),
        0.13,
        0.219,
        white,
      )
      b.beam(
        L.clone().addScaledVector(u, -h * 0.51),
        R.clone().addScaledVector(u, -h * 0.51),
        1.67,
        0.104,
        shade,
      )
    }
  }
  block(0, -2.749, 0, 28.741, 2.82, 5.7, foot)
  block(0, -4.26, 0, 26.4, 0.352, 5.472, shade)
  b.mount(parent, mat, '东桥 · 斜拉索塔 ' + hand, 8)
}

function arch(parent, material, route, center, span, flashes) {
  const b = new Faces(),
    count = 24
  const ox = ink(0xdd532b, 9, 0, 1.75)
  const rail = ink(0xff7737, 9, 0, 2.15)
  const night = lumen(0xff7836, 2.925, 0.1)
  const curve = (t, side, d = 0, y = 0) => {
    const a = route.sample(center + span * (t - 0.5))
    const arc = 4 * t * (1 - t)
    return offset(a, side * (12.06 - 3.73 * arc + d), y + arc * 24.601 - 0.871)
  }
  for (let j = 0; j <= count; j++) {
    const t = j / count
    const a = route.sample(center + span * (t - 0.5))
    for (let k of [-1, 1]) {
      const base = offset(a, 10.744 * k, -0.222)
      const top = curve(t, k)
      if (j) {
        const last = (j - 1) / count
        b.beam(curve(last, k), top, 1.12, 1.463, ox)
        b.beam(curve(last, k, -0.584, -0.47), curve(t, k, -0.584, -0.47), 0.126, 0.134, night)
        b.beam(curve(last, k, 0.569, 0.45), curve(t, k, 0.569, 0.45), 0.139, 0.176, guide)
        b.beam(curve(last, k, 0, 0.833), curve(t, k, 0, 0.833), 0.887, 0.216, rail)
      }
      if (j > 0 && j < count) {
        b.rod(base, top, 0.071, cable, 5)
        b.box(base, 1.266, 1.495, 1.667, ox, a.r, a.up, a.f)
        b.box(offset(a, 10.744 * k, 0.558), 1.296, 0.097, 1.64, night, a.r, a.up, a.f)
        if (j % 4 === 0) flashes.add(offset(a, 10.231 * k, 0.721), 0xff5521, 1.84, 0.65)
      } else {
        const foot = offset(a, 11.936 * k, -1.21)
        const p = V(foot.x, -4.8, foot.z)
        b.rod(foot, p, 1.908, 0x747778, 10, 2.637)
        b.box(foot, 4.831, 4.677, 6.86, 0x838485, a.r, a.up, a.f)
        b.box(p, 6.133, 4.58, 7.147, 0x6b6d6a, a.r, a.up, a.f)
      }
    }
    if (j >= 4 && j <= 20 && j % 2 === 0) {
      const L = curve(t, -1),
        R = curve(t, 1)
      b.beam(L, R, 0.765, 0.875, ox)
      b.beam(curve(t, -1, 0, -0.456), curve(t, 1, 0, -0.456), 0.179, 0.062, night)
      if (j > 4) for (let k of [-1, 1]) b.beam(curve((j - 2) / count, k), curve(t, -k), 0.339, 0.279, rail)
    }
  }
  b.mount(parent, material, '西桥 · 赤色钢拱', 8)
}
export function bridges(parent, material, route, flashes) {
  const m = route.marks
  pylon(parent, material, route, m.pylonA, 1, flashes)
  pylon(parent, material, route, m.pylonB, -1, flashes)
  const middle = 0.5 * (m.westStart + m.westEnd)
  arch(parent, material, route, middle - 67, 134, flashes)
  arch(parent, material, route, middle + 67, 134, flashes)
}
