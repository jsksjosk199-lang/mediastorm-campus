// A single roll can be followed forward, or rehearsed before it changes hands.
// All clocks in seconds. One input commits at most one physical operation.
export const stages = ['photo', 'eject', 'seal', 'box', 'scan', 'pass', 'find', 'done']
export const seconds = [0, 2.28, 2.14, 2.24, 4.1, 2.49, 0, 0]
export const cameraRole = 2,
  editRole = 5
const clamp = (x) => Math.max(0, Math.min(1, x))
export function progress(t, a, b) {
  const u = clamp((t - a) / (b - a))
  return u * u * (3 - 2 * u)
}
export const lensIds = [2, 16, 7]
export const wrapIndex = (i) => ((i % 3) + 3) % 3

// A public link identifies one of 18 camera/order combinations. It never
// serializes a frame, an album, personal settings, or a local file name.
function cameraOrder(k) {
  return [0, 1, 2].map((i) => wrapIndex((k % 3) + (k >= 3 ? -i : i)))
}

export function relayHash(run) {
  if (
    !run ||
    !Number.isInteger(run.slot) ||
    run.slot < 0 ||
    run.slot > 2 ||
    !Array.isArray(run.order) ||
    run.order.length !== 3
  )
    return ''
  for (let i = 0; i < 6; i++) {
    if (cameraOrder(i).every((shot, j) => shot === run.order[j])) {
      return '#relay-' + String(1 + i * 3 + run.slot).padStart(2, '0')
    }
  }
  return ''
}

export function readRelay(hash) {
  if (typeof hash !== 'string' || hash.length !== 9 || !/^#relay-(0[1-9]|1[0-8])$/.test(hash)) return null
  const id = Number(hash.slice(7)) - 1
  return { slot: id % 3, order: cameraOrder(Math.floor(id / 3)) }
}

export function shiftAddress(hash, here) {
  if (!readRelay(hash)) return ''
  // Opening the offline file must not put its path on the clipboard.
  const base =
    /^https?:$/.test(here?.protocol) &&
    typeof here.origin === 'string' &&
    typeof here.pathname === 'string' &&
    here.origin !== 'null'
      ? here.origin + here.pathname
      : 'https://jsksjosk199-lang.github.io/mediastorm-campus/play/'
  return base + hash
}

export class CardRun {
  constructor(lens = 0) {
    this.slot = wrapIndex(lens)
    this.index = 0
    this.move = 0
    this.play = 0
    this.tries = 0
    this.selected = -1
    this.pick = -1
    this.order = []
  }
  get key() {
    return stages[this.index]
  }
  get role() {
    return this.index < 6 ? cameraRole : editRole
  }
  get physical() {
    return this.index > 0 && this.index < 6
  }
  capture(v) {
    if (this.index !== 0 || !(v >= 0 && v < 1)) return false
    const k = Math.floor(v * 6)
    this.order = cameraOrder(k)
    this.index = 1
    this.pick = -1
    this.selected = -1
    return true
  }
  // Only a fresh photographer can receive a new challenge. Once the
  // editor has seen the contact sheet, retries must keep its order.
  receive(ticket) {
    if (this.index !== 0 || !relayHash(ticket) || this.slot !== ticket.slot) return false
    this.order = ticket.order.slice()
    this.index = stages.indexOf('find')
    return true
  }
  turn(dir) {
    if (this.key === 'photo') this.slot = wrapIndex(this.slot + dir)
    if (this.key === 'find') this.pick = this.pick === -1 ? (dir > 0 ? 0 : 2) : wrapIndex(this.pick + dir)
  }
  advance() {
    if (!this.physical || this.play) return false
    this.play = 1
    return true
  }
  scrub(value) {
    if (!this.physical || !Number.isFinite(value)) return false
    this.move = clamp(value)
    this.play = 0
    return true
  }
  drop() {
    if (this.physical && !this.play) this.play = this.move >= 0.72 ? 1 : -1
  }
  tick(dt, reduce = false) {
    if (!this.physical || !this.play || !Number.isFinite(dt) || dt < 0) return false
    const speed = this.play === 1 ? 1 : -2.35
    this.move = reduce ? (this.play === 1 ? 1 : 0) : clamp(this.move + (dt / seconds[this.index]) * speed)
    if (this.play === 1 && this.move >= 1 - 1e-8) {
      this.index++
      this.play = 0
      this.move = 0
      return true
    }
    if (this.play < 0 && this.move <= 0) this.play = 0
    return false
  }
  identify(i) {
    if (this.key !== 'find' || !Number.isInteger(i) || i < 0 || i > 2) return null
    this.pick = i
    this.selected = i
    this.tries++
    if (this.order[i] !== this.slot) return false
    this.index = 7
    return true
  }
}
// The operator walks in holding the handset. The second angle starts
// on the frame where the hands stop moving in world space.
export const walkEnd = 1.94 / 4.1
export const tapTime = (t) => Math.max(0, (t - walkEnd) / (1 - walkEnd))
export function shelfApproach(t) {
  const u = Math.max(0, Math.min(1, t / walkEnd))
  // Uniform steps, followed by a quadratic stop over the last half step.
  const part = Math.max(0, u - 0.579)
  const d = u - (part * part) / (2 * 0.421)
  const distance = 2.304 * d
  const speed = (2.304 / 1.94) * Math.max(0, 1 - part / 0.421)
  return {
    u,
    distance,
    speed,
    z: 0.102 + distance,
    x: -12.668 - 0.248 * d,
    raise: progress(u, 0.268, 0.947),
  }
}
// The physical case is first carried up to the open tray. After it rests in
// its cradle the door swings shut. Cancel and replay use the same transform.
export function trayPose(key, t) {
  if (key === 'scan') return [progress(tapTime(t), 0.49, 0.97), 0]
  if (key === 'pass') return [1 - progress(t, 0.637, 0.948), 1 - progress(t, 0.081, 0.56)]
  return [0, 0]
}
