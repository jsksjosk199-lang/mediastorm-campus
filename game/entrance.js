// A filmable take. All four performers, the cloth and the camera can be
// sampled at any frame. The scrubber never advances the simulation backwards.
import { fittingRails, curtainZ } from './pleats.js'
export const lastFrame = 297
export const finish = lastFrame / 60
export const centre = 15.404
export const front = Object.freeze({ z: -15.426, width: 6.711, aim: curtainZ })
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
  const age = t - start[i]
  const low = h * h
  const edge = 0.037 + 0.337 * low - 0.179 * Math.sin(Math.PI * h)
  const open = ease(-0.078 + edge * 0.334, 0.747 + edge * 0.426, age)
  const swing = 0.028 * Math.sin(7.3 * age + h * 4 + i) * h * ease(0.67, 1, age)
  // Hands draw the midsection first. Once the last heel is clear,
  // the fabric swings back under its own weight, from the rings down.
  const letGo = [0, 1.653, 2.249, 1.66][i]
  const returnAt = letGo + 0.224 * h
  const fall = ease(returnAt, returnAt + 1.021, age)
  const rest = [0, 0.022, 0.128, 0.143][i]
  const lag = Math.max(0, age - returnAt - 0.96)
  const drift = h * 0.068 * Math.exp(-lag * 2.08) * Math.sin(lag * 8.737)
  return unit(open * ((0.976 - 0.067 * low + swing) * (1 - fall) + fall * (rest + drift)))
}
export function hoist(t) {
  return 0.821 * ease(0.237, 0.947, t) * (1 - ease(2.229, 3.247, t))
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
  const yaw = 0.245
  const start = -1.042
  const age = unit((t - 0.529) / 2.853)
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
    x: fittingRails[0] + 0.121 + Math.tan(yaw) * start + pace * phase * Math.sin(yaw),
    z: curtainZ + start + pace * phase * Math.cos(yaw),
    yaw,
    phase,
    up: ease(3.958, 4.538, t),
    peek: show(t, 1.718, 2.115, 3.939, 4.32),
    look: show(t, 2.289, 3.009, 4.25, 4.859),
    wave: show(t, 4.216, 4.673, 4.967, 5.381),
  }
}
export const rush = [0, 1.985, 2.497, 2.442]
export function stepOut(i, t) {
  const startZ = -0.405
  const local = t - start[i],
    run = unit((local - [0, 0.533, 0.827, 0.533][i]) / rush[i])
  const travel = [0, 2.021, 1.539, 1.992][i]
  const speed = (travel * 6 * run * (1 - run)) / rush[i]
  const dist = travel * run * run * (3 - 2 * run)
  const arrive = ease(0.731, 1.69, dist)
  const offset = [0, 0.271, -0.158, -0.527][i]
  return {
    x: fittingRails[i] + 0.094 + offset * arrive,
    z: curtainZ + startZ + dist,
    yaw: offset * show(dist, 0.382, 0.776, 1.105, travel) * 0.745 + [0, 0.136, -0.035, -0.217][i] * arrive,
    speed,
    dist,
    step: (dist * Math.PI) / 0.533 + i * Math.PI,
    look: [0, -0.498, 0.366, -0.387][i] * show(local, 1.686, 2.148, 2.557, 3.073),
    sweep: show(local, 0.063, 0.39, 0.733, 1.163),
    wave: i === 1 ? show(local, 3.919, 4.34, 4.668, 5.122) : 0,
    duck: i === 1 ? show(local, 2.526, 2.934, 3.119, 3.652) : 0,
    brush: i === 1 ? show(local, 2.464, 2.932, 3.832, 4.105) : 0,
    setFeet: i === 1 ? ease(2.19, 2.518, local) : 0,
    recoil: i === 1 ? show(local, 3.112, 3.432, 3.651, 4.131) : 0,
    aside: i === 3 ? show(local, 2.312, 2.917, 3.662, 4.393) : 0,
    glance: i === 2 ? show(local, 2.983, 3.29, 3.535, 3.882) : 0,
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
