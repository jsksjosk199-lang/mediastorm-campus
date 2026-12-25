// A table-tennis ball is light enough for the pocket jaw to kick it into
// the aisle. Keep this staged gag separate from the scored pool rules.
import { startTable, launch, advancePool, cloth } from './billiards.js'

export const shotOffset = -0.65
const dt = 1 / 240
const gravity = 9.81,
  r = 0.02
// 0 waiting, 1 hit, 2 clear of the jaw, 3 floor roll, 4 at rest.
const startX = -1.155,
  startZ = shotOffset - 0.008
const mass = 0.0027 / 0.17
const onset = 0.773
const span =
  0.719 - startX - Math.sqrt((cloth.r + r) ** 2 - (cloth.r - r) ** 2 - (startZ - shotOffset) ** 2)

export function trickSetup() {
  const s = startTable(true)
  const b = s.balls[0]
  s.balls = [b]
  b.z = shotOffset
  // Use the same cue and roll as a normal shot. The spare triangle stays
  // against the far corner and has no bearing on the cushion solver.
  const yellow = { x: startX, z: startZ, h: r, vx: 0, vz: 0, vy: 0, r }
  const speed = span / onset + 0.5 * cloth.drag * onset
  let elapsed = 0,
    phase = 0
  function note(kind, speed) {
    const { x, z, h } = yellow
    s.events.push({ kind, n: speed, x, z, h })
  }
  function contact() {
    const dx = yellow.x - b.x,
      dz = yellow.z - b.z,
      dh = r - cloth.r
    const d = Math.hypot(dx, dz, dh)
    if (d > cloth.r + r || b.vx >= 0) return
    const v = (b.vx * dx + b.vz * dz) / d
    const impulse = (1.75 * v) / (1 + mass)
    yellow.vx = (impulse * dx) / d
    yellow.vz = (impulse * dz) / d
    yellow.vy = (-0.79 * impulse * dh) / d
    b.vx -= mass * yellow.vx
    b.vz -= mass * yellow.vz
    note('hollow', impulse)
    phase = 1
  }
  function fly() {
    const a = yellow
    const air = Math.exp(-0.11 * Math.hypot(a.vx, a.vz, a.vy) * dt)
    a.vx *= air
    a.vy *= air
    a.vz *= air
    a.x += a.vx * dt
    a.z += a.vz * dt
    a.h += (a.vy - 0.5 * gravity * dt) * dt
    a.vy -= gravity * dt
    if (phase === 1 && a.x <= -1.302) {
      // Glancing off the sloping jaw. This deflection is art-directed.
      a.vy = 1.439
      a.vx = -0.927
      a.vz = -0.306
      note('jaw', 1.439)
      phase = 2
    }
    const floor = -0.817 + 0.015 + r
    const deck = a.x > -1.552 && a.z > -0.889
    const base = deck ? 0.08 + r : floor
    if (phase === 2 && a.h <= base && a.vy < 0) {
      if (-a.vy > 0.293) note(deck ? 'jaw' : 'floorTick', -a.vy)
      a.h = base + (base - a.h) * 0.644
      a.vy = -a.vy * (deck ? 0.47 : 0.634)
      a.vx *= 0.85
      a.vz *= 0.85
      if (!deck && a.vy < 0.176) {
        a.h = floor
        phase = 3
      }
    }
    if (phase === 3) {
      a.h = floor
      a.vy = 0
      const drag = Math.exp(-dt * 4.414)
      a.vx *= drag
      a.vz *= drag
      if (Math.hypot(a.vx, a.vz) < 0.03) {
        a.vx = a.vz = 0
        phase = 4
      }
    }
  }
  return {
    state: s,
    yellow,
    get moving() {
      return phase < 4
    },
    get phase() {
      return phase
    },
    run(time) {
      if (!s.hits) launch(s, Math.PI, (speed - 0.485) / 3.778)
      while (elapsed + dt <= time + 1e-10 && phase < 4) {
        if (!b.sunk || b.age < 0.22) advancePool(s, dt)
        else s.rolling = false
        if (!phase) contact()
        else fly()
        elapsed += dt
      }
    },
  }
}
