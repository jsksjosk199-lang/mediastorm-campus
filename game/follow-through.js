import { clamp, PI } from './kit.js'

// Damped angular response to a moving attachment point. Advance in closed
// form for a constant target over the frame, so pauses and large steps don't
// inject kinetic energy. Angles are relative to the skinned torso.
function hinge(frequency, damping, lo, hi) {
  const w = 2 * PI * frequency,
    d = w * damping,
    k = Math.sqrt(w * w - d * d)
  let x = 0,
    v = 0
  return (dt, target, reset) => {
    target = clamp(target, lo, hi)
    if (reset) {
      x = target
      v = 0
      return x
    }
    const delta = x - target,
      c = Math.cos(k * dt),
      s = Math.sin(k * dt) / k,
      e = Math.exp(-d * dt)
    x = target + e * ((c + d * s) * delta + s * v)
    v = e * ((c - d * s) * v - w * w * s * delta)
    if (x < lo || x > hi) {
      x = clamp(x, lo, hi)
      v = 0
    }
    return x
  }
}

export function followThrough(b, seed) {
  if (!b.fall && !b.clasp) return null
  const mass = 0.96 + 0.085 * Math.sin(seed * 7.681)
  const tail = hinge(2.66 * mass, 0.535, -0.122, 0.122)
  const back = hinge(3.68 * mass, 0.662, -0.011, 0.115)
  const swing = hinge(2.4 * mass, 0.496, -0.16, 0.16)
  const lift = hinge(3.78 * mass, 0.55, -0.253, 0.008)
  let last = -1,
    turn = 0,
    pace = 0
  return (t, gait, walk, run, air = 0, sit = 0, freeze = false) => {
    const dt = t - last
    // Cut on teleports, frozen group photos and animation-time seeks.
    const reset = last < 0 || dt < 0 || dt > 0.186 || freeze
    if (!dt && !reset) return
    const yaw = b.head.rotation.y
    const swivel = reset ? 0 : clamp((yaw - turn) / dt, -3, 3)
    const stop = reset ? 0 : clamp((pace - walk) / dt, 0, 5)
    const step = walk * (1 - sit)
    last = t
    turn = yaw
    pace = walk
    if (b.fall) {
      const line = step * Math.sin(gait - 0.27),
        hop = step * (0.5 - 0.5 * Math.sin(gait * 2))
      const angle = freeze ? 0 : -0.017 * swivel - 0.18 * b.spine.rotation.z + (0.05 + 0.032 * run) * line
      b.fall.rotation.z = tail(dt, angle, reset)
      b.fall.rotation.x = back(
        dt,
        freeze ? 0 : hop * (0.048 + 0.043 * run) + 0.039 * air + 0.013 * stop,
        reset,
      )
    }
    if (b.clasp) {
      const side = step * Math.cos(gait + 0.17)
      const up = step * (0.5 - 0.5 * Math.cos(gait * 2 - 0.6))
      b.clasp.rotation.z = swing(dt, freeze ? 0 : 0.081 * side - 0.39 * b.spine.rotation.z, reset)
      b.clasp.rotation.x = lift(
        dt,
        freeze ? 0 : -up * (0.091 + 0.109 * run) - 0.102 * air - 0.031 * stop,
        reset,
      )
    }
  }
}
