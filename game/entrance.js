// A filmable take. All four performers, the cloth and the camera can be
// sampled at any frame. The scrubber never advances the simulation backwards.
import { fittingRails, curtainZ } from './pleats.js'
export const lastFrame = 297
export const finish = lastFrame / 60
export const centre = 15.404
const unit = (q) => Math.max(0, Math.min(1, q))
export const ease = (a, b, x) => {
  const q = unit((x - a) / (b - a))
  return q * q * (3 - 2 * q)
}
const show = (t, a, b, c, d) => ease(a, b, t) * (1 - ease(c, d, t))
const start = [0, 0.182, 0.214, 0.065]
// The first costume has a different entrance. Only the hem rises.
// The other three panels draw to the left, at slightly different times.
export function opening(i, t, h = 0) {
  if (!i) return 0
  return ease(0.024, 0.64, t - start[i] - 0.15 * h * h)
}
export function hoist(t) {
  return 0.821 * ease(0.023, 0.462, t) * (1 - ease(2.357, 3.247, t))
}
export function lineCast(role) {
  const taken = new Set([role])
  const find = (...order) => {
    const n = order.find((k) => !taken.has(k))
    taken.add(n)
    return n
  }
  const last = find(5, 0, 3)
  return [find(4, 2, 1), find(3, 2, 0, 1), role, last]
}
// One support travels a complete stride during the other's stance.
// A planted palm moves in local space at precisely the negative root speed.
export const pace = 0.288
export function stroke(q) {
  const p = q - 2 * Math.floor(q / 2)
  const u = unit(p - 1)
  return { z: pace * (0.5 - p + 2 * ease(0, 1, u)), lift: Math.sin(Math.PI * u) ** 2 }
}
export function lowStep(t) {
  const start = -1.042
  const age = unit((t - 0.047) / 3.078)
  // Linear in the middle, with two 200ms acceleration ramps.
  const edge = 0.083
  const d =
    age < edge
      ? (age * age * 0.5) / edge
      : age > 1 - edge
        ? 1 - edge - ((1 - age) ** 2 * 0.5) / edge
        : age - edge / 2
  const phase = (8 * d) / (1 - edge)
  return {
    x: fittingRails[0] + 0.084,
    z: curtainZ + start + pace * phase,
    phase,
    up: ease(3.079, 3.795, t),
    look: show(t, 2.85, 3.69, 4.34, 4.87),
    wave: show(t, 3.62, 4.119, 4.58, 5.36),
  }
}
export const rush = [0, 1.821, 1.617, 2.037]
export function stepOut(i, t) {
  const startZ = -0.405
  const local = t - start[i],
    run = unit((local - 0.454) / rush[i])
  const travel = [0, 1.84, 1.478, 1.902][i]
  const speed = (travel * 6 * run * (1 - run)) / rush[i]
  const dist = travel * run * run * (3 - 2 * run)
  const arrive = ease(0.731, 1.69, dist)
  const offset = [0, 0.151, -0.117, -0.293][i]
  return {
    x: fittingRails[i] + 0.094 + offset * arrive,
    z: curtainZ + startZ + dist,
    yaw: offset * show(dist, 0.382, 0.776, 1.105, travel) * 0.745 + [0, 0.092, -0.035, -0.147][i] * arrive,
    speed,
    dist,
    step: (dist * Math.PI) / 0.533 + i * Math.PI,
    look: [0, -0.798, 0.655, -0.522][i] * show(local, 1.686, 2.148, 2.557, 3.073),
    sweep: show(local, 0.063, 0.342, 0.62, 0.987),
    wave: i === 1 ? show(local, 2.143, 2.632, 3.632, 4.061) : 0,
    smile: show(local, 1.93, 2.541, 3.699, 4.49),
    pose: arrive,
  }
}
// A link carries four values, never an image, user name or saved game.
// Seats are numbered from one for people, frames from zero for the camera.
export function plateHash({ role, shade, frame, side }) {
  if (
    !Number.isInteger(role) ||
    role < 0 ||
    role > 5 ||
    !Number.isInteger(shade) ||
    shade < 0 ||
    shade > 7 ||
    !Number.isInteger(frame) ||
    frame < 0 ||
    frame > lastFrame ||
    typeof side !== 'boolean'
  )
    return ''
  return '#four-' + (role + 1) + shade + (side ? 'B' : 'A') + String(frame).padStart(3, '0')
}
export function readPlate(value) {
  if (typeof value !== 'string' || !/^#four-[1-6][0-7][AB][0-9]{3}$/.test(value)) return null
  const frame = Number(value.slice(-3))
  return frame <= lastFrame
    ? { role: +value[6] - 1, shade: +value[7], side: value[8] === 'B', frame }
    : null
}
export function takeAddress(key, loc) {
  if (!readPlate(key)) return ''
  return (
    (/^https?:$/.test(loc?.protocol)
      ? loc.origin + loc.pathname
      : 'https://jsksjosk199-lang.github.io/mediastorm-campus/play/') + key
  )
}
export function entranceFrame(t) {
  return Math.min(lastFrame, Math.max(0, Math.round(t * 60)))
}
