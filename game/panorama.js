// Tideworks' wheel is a film reel held between two raked support frames.
// One rotating mesh carries both rims. The 30 independent, gravity-levelled
// cabins share their pivot positions with the camera in landing-wheel.
import { T, V } from './kit.js'
import { Faces } from './stagecraft.js'
import { Flashes } from './fixtures.js'
import { Rim, WHEEL, PITCH, ROUND } from './landing-wheel.js'
import { powder, pupil, stripLED, wheelMaterial } from './rim-light.js'
import { anchor, profile } from './iris-plate.js'
import { cabinSet } from './capsule.js'

const white = powder(0xe5ded0, 0.412, 0.928)
const steel = powder(0x8e9797, 0.653, 0.795)
const cable = powder(0x717876, 0.371, 0.768)
const cap = powder(0x243740, 0.692, 0.624)
const copper = powder(0xc45a31, 0.728, 0.866)
const brass = powder(0xefbc74, 0.518, 0.991)
const gold = stripLED(0xff922e, 4.58, 0.029)
const shell = stripLED(0xffdeb3, 4.66, 0.223)
const arc = stripLED(0xde3452, 5.94, 0.892)
const crest = stripLED(0xff403a, 3.34, 0.683)
const per = ROUND / 11
const cross = V(0, 0, 1)
const { r: R, hub: B } = WHEEL
const dial = (a, r, z) => V(Math.sin(a) * r, -Math.cos(a) * r, z)

function disc(f, r, z, m, n = 42) {
  const o = V(0, 0, z)
  for (let i = 0; i < n; i++) f.tri(o, dial((i * ROUND) / n, r, z), dial(((i + 1) * ROUND) / n, r, z), m)
}
function lip(f, r, z, to, d, m, n = 48) {
  for (let i = 0; i < n; i++) {
    const a = (i * ROUND) / n,
      b = ((i + 1) * ROUND) / n
    f.face(dial(a, r, z), dial(b, r, z), dial(b, to, d), dial(a, to, d), m)
  }
}
// A v1.3 note may call out precisely the join that was rebuilt. Keep the
// original drawing as a real second piece of hardware for those screenings.
function firstPlate(f, h) {
  const p = (a, r, z = 0) => dial(a, r, h * (4.12 + z))
  disc(f, 2.314, h * 4.094, cap)
  disc(f, 1.029, h * 4.127, pupil)
  lip(f, 2.147, h * 3.86, 2.364, h * 4.185, copper)
  lip(f, 2.364, h * 4.185, 2.238, h * 4.221, gold)
  for (let i = 0; i < 11; i++) {
    const a = i * per
    const d = p(a + 1.019, 1, 0.018),
      e = p(a + per + 1.019, 1, 0.018)
    f.face(p(a, 2.242), p(a + per, 2.242), e, d, i % 2 ? steel : brass)
    f.beam(p(a, 2.231, 0.052), p(a + 1.019, 1, 0.085), 0.058, 0.028, shell, cross)
  }
  lip(f, 0.963, h * 4.249, 1.042, h * 4.19, arc)
}
function aperture(f, h) {
  disc(f, 2.314, h * 4.094, cap)
  disc(f, 1.047, h * 4.127, pupil, 72)
  lip(f, 2.147, h * 3.86, 2.364, h * 4.185, copper)
  lip(f, 2.364, h * 4.185, 2.238, h * 4.221, gold, 88)
  const panel = (a, row, k, d = 0) => dial(a + anchor(h, row.angle) + k * h, row.r, h * (row.z + d))
  for (let i = 0; i < 11; i++) {
    const a = i * per
    let s = 0
    for (let j = 1; j < profile.length; j++) {
      const l = profile[j - 1],
        r = profile[j]
      for (let q = 0; q < 3; q++) {
        const u = (per * q) / 3,
          v = (per * (q + 1)) / 3
        f.face(panel(a, l, u), panel(a, r, u), panel(a, r, v), panel(a, l, v), i % 2 ? steel : brass)
      }
      const bottom = panel(a, l, -l.half, 0.006),
        top = panel(a, r, -r.half, 0.006)
      const span = bottom.distanceTo(top)
      f.face(
        bottom,
        panel(a, l, l.half, 0.006),
        panel(a, r, r.half, 0.006),
        top,
        shell,
        0.032,
        span,
        null,
        0,
        s,
      )
      s += span
    }
  }
  lip(f, 1.004, h * 4.219, 1.047, h * 4.184, arc, 88)
}
function frames(f, light) {
  for (const sign of [-1, 1]) {
    for (const hand of [-1, 1]) {
      const base = V(hand * 12.173, -WHEEL.y + 0.71, sign * 6.878),
        top = V(hand * 0.866, -0.31, sign * 3.217)
      f.rod(base, top, 0.718, white, 12, 0.511)
      f.rod(base.clone().add(V(-hand * 1.657, 0, sign * 0.818)), top, 0.363, steel, 10, 0.239)
      f.block(
        base.x - 0.81 * hand,
        base.y - 0.251,
        base.z + 0.36 * sign,
        3.619,
        1.306,
        2.383,
        powder(0x86786c, 0.13),
        31,
      )
      const led = (k) =>
        base
          .clone()
          .lerp(top, k)
          .add(V(0, 0, sign * (0.751 - k * 0.192)))
      f.beam(led(0.03), led(0.968), 0.094, 0.075, gold)
      for (const t of [0.036, 0.077, 0.232, 0.429, 0.629, 0.819, 0.924]) {
        const a = base.clone().lerp(top, t),
          b = base.clone().lerp(top, t + 0.008)
        f.rod(a, b, 0.807 - t * 0.153, t <= 0.08 ? cap : steel, 12)
        f.beam(
          a,
          base
            .clone()
            .lerp(top, t + 0.011)
            .add(V(-hand * 1.657 * (1 - t), 0, sign * 0.818 * (1 - t))),
          0.189,
          0.29,
          steel,
        )
      }
      light.add(led(0.038), 0xffab6e, 3.1, 0.813, 1.96)
    }
    const p = (s, h) => V(s * 12.173 * (1 - h), -WHEEL.y * (1 - h), sign * (6.878 - 3.661 * h))
    f.beam(p(-1, 0.667), p(1, 0.667), 0.537, 0.421, steel)
    f.beam(p(-1, 0.677), p(1, 0.877), 0.267, 0.242, white)
    f.beam(p(1, 0.677), p(-1, 0.877), 0.267, 0.242, white)
    f.rod(V(0, 0, 2.93 * sign), V(0, 0, 3.85 * sign), 2.052, cap, 33)
  }
  f.rod(V(0, 0, -3.243), V(0, 0, 3.243), 0.92, steel, 26)
}
function rim(b, lights) {
  const n = WHEEL.cars
  for (let k = 0; k < n; k++) {
    const a = k * PITCH,
      next = a + PITCH
    for (let s of [-1, 1]) {
      const at = (h, r, t = B) => dial(h, r, s * t)
      const start = at(a, R)
      b.rod(at(a, R, 1.379), at(a, R, 2.187), 0.238, cap, 9)
      b.rod(at(a, R, 2.187), at(a, R, 2.233), 0.226, steel, 9, 0.144)
      b.rod(at(a, R, 2.219), at(a, R, 2.241), 0.147, shell, 9, 0.001)
      b.beam(start, at(next, R), 0.334, 0.316, white, cross)
      b.beam(at(a, R - 0.704), at(next, R - 0.704), 0.268, 0.246, steel, cross)
      b.beam(at(a, R + 0.279), at(next, R + 0.279), 0.139, 0.168, gold, cross)
      for (let unit = 0; unit < 4; unit++) {
        const t = a + (unit * PITCH) / 4,
          u = t + PITCH / 4
        const r0 = unit % 2 ? R : R - 0.704,
          r1 = unit % 2 ? R - 0.704 : R
        b.beam(at(t, r0), at(u, r1), 0.089, 0.093, white, cross)
        b.beam(at(t, r0, 2.006), at(u, r1, 2.006), 0.044, 0.068, shell, cross)
      }
      b.beam(at(a, R, 2.028), at(next, R, 2.028), 0.089, 0.128, arc, cross)
      b.beam(at(a, R - 0.704, 1.981), at(next, R - 0.704, 1.981), 0.113, 0.173, arc, cross)
      b.rod(at(a, R - 0.793), at(a, R + 0.214), 0.141, white, 5)
      const half = a + PITCH * 0.5
      // Put the structural spoke at the truss midpoint, away from
      // the sight line straight out of a carriage at the top.
      b.beam(at(half, 1.341, 2.174), at(half, R - 0.816), 0.122, 0.147, white, cross)
      b.beam(at(half, 2.411, 2.29), at(half, R - 0.817, 1.959), 0.069, 0.122, crest, cross)
      b.rod(at(half, R - 0.918), at(half, R - 0.119), 0.112, steel, 6)
      b.rod(at(a + 0.439, 2.007, 2.554), at(a + PITCH * 0.5, R - 0.724), 0.037, cable, 3)
      b.rod(at(a - 0.439, 2.007, 2.444), at(a - PITCH * 0.5, R - 0.724), 0.037, cable, 3)
      if (!(k % 3)) {
        const z = 2.036
        b.beam(at(half, 5.363, z), at(half + PITCH, 5.363, z), 0.066, 0.083, brass, cross)
      }
      lights.add(at(a, R, 2.297), k % 2 ? 0xffd0a4 : 0xff8256, 3.061, 0.647, 0.924)
    }
    if (k % 2 === 0) {
      b.beam(dial(a, 4.217, B), dial(a + PITCH, 4.217, -B), 0.102, 0.112, steel, cross)
      b.beam(dial(a, 4.217, -B), dial(a + PITCH, 4.217, B), 0.102, 0.112, steel, cross)
    }
  }
  for (const s of [-1, 1]) {
    lip(b, 2.347, s * 2.735, 2.496, s * 1.753, white)
    lip(b, 2.496, s * 1.753, 2.178, s * 1.751, gold)
    lip(b, 2.355, s * 2.689, 2.356, s * 2.571, crest)
    lip(b, 4.138, s * 2.189, 4.263, s * 2.194, shell)
    lip(b, 4.237, s * 1.951, 4.239, s * 2.197, copper)
    for (let i = 0; i < 11; i++) lights.add(dial(i * per, 2.331, s * 4.362), 0xffa963, 1.87, 0.481)
  }
}
export function panorama(group, U) {
  const root = new T.Group()
  root.name = '北岸 · 胶片摩天轮'
  root.position.set(WHEEL.x, WHEEL.y, WHEEL.z)
  const rotating = new T.Group()
  root.add(rotating)
  const motion = new Rim()
  const uniforms = { ...U, rimTime: { value: 0 } }
  const metal = wheelMaterial(uniforms)
  const glass = wheelMaterial(uniforms, true)
  const supports = new Faces(),
    baseGlow = new Flashes()
  frames(supports, baseGlow)
  const frame = supports.mount(root, metal, '摩天轮 · 支座', 49)
  baseGlow.mount(root, U, '灯晕 · 塔柱')
  const reel = new Faces(),
    glow = new Flashes()
  rim(reel, glow)
  const ring = reel.mount(rotating, metal, '摩天轮 · 胶片辐条', 50)
  glow.mount(rotating, U, '灯晕 · 轴端')
  function fit(build, name) {
    const cover = new Faces()
    for (const side of [-1, 1]) build(cover, side)
    return cover.mount(rotating, metal, name, 50)
  }
  const second = fit(aperture, '轴盖 · 光圈')
  let first
  const swapPlate = (plate) => {
    if (plate === 1 && !first) first = fit(firstPlate, '轴盖 · 初版')
    second.visible = plate !== 1
    if (first) first.visible = !second.visible
  }
  const set = cabinSet(root, metal, glass)
  group.add(root)
  root.updateMatrixWorld(true)
  const center = V(WHEEL.x, WHEEL.y, WHEEL.z)
  const plate = new T.Sphere(center, 35.81)
  return {
    root,
    frame,
    ring,
    set,
    motion,
    swapPlate,
    update(g) {
      const active = g.mode === 'drive' || (!g.clearSet && g.frustum.intersectsSphere(plate))
      const dist = center.distanceTo(g.camera.position)
      root.visible = active && dist < 1094
      if (!root.visible) return
      uniforms.rimTime.value = g.t
      motion.update(g.t)
      rotating.rotation.z = motion.turn
      set.update(motion, g.camera.position)
    },
  }
}
