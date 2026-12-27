// Use a 36 x 20.25 mm gate, its portrait rotation, or a 36 x 18 mm open 2:1 crop.
// The actual render buffer has this aspect. The field of view is independent
// of the UI, the device and the height of the user's in-game character.
export const glass = Object.freeze([14, 17, 24, 35, 50, 85])
export const setup = () => ({ a: 24, b: 50, active: 'a', vertical: false })

export const heights = Object.freeze([90, 160, 255])
export const ratioName = (s) => (s.cinema ? '2:1' : s.vertical ? '9:16' : '16:9')
export const heightText = (s) => ((s.height ?? 160) / 100).toFixed(2) + ' m'
export function cycleGate(s) {
  const { vertical, cinema, ...pair } = s
  return { ...pair, vertical: !vertical && !cinema, ...(vertical ? { cinema: true } : {}) }
}
export function fovFor(lens, vertical, cinema = false) {
  if (!glass.includes(lens) || typeof vertical !== 'boolean') throw RangeError('Unsupported lens or format')
  if (cinema && vertical) throw RangeError('Conflicting frame formats')
  return (360 / Math.PI) * Math.atan((vertical ? 18 : cinema ? 9 : 10.125) / lens)
}

export function gateBox(spaceWidth, spaceHeight, vertical, cinema = false) {
  const w = vertical ? 9 : 16
  const h = vertical ? 16 : cinema ? 8 : 9
  const u = Math.max(1, Math.floor(Math.min(spaceWidth / w, spaceHeight / h)))
  return { width: u * w, height: u * h, unit: u }
}

export function recipe(spec) {
  if (!spec || !glass.includes(spec.a) || !glass.includes(spec.b) || spec.a === spec.b) return ''
  if (!['a', 'b'].includes(spec.active) || typeof spec.vertical !== 'boolean') return ''
  if (spec.cinema !== undefined && typeof spec.cinema !== 'boolean') return ''
  if (spec.cinema && spec.vertical) return ''
  if (spec.height !== undefined && !heights.includes(spec.height)) return ''
  const gate = spec.cinema ? 'c' : spec.vertical ? 'v' : 'w'
  const extra = spec.height && spec.height !== 160 ? 'h' + spec.height : ''
  return '--' + gate + spec.active + spec.a + '_' + spec.b + extra
}

// The suffix is optional. Keep pre-existing room, cast, light and pose links intact.
export function splitRecipe(value) {
  if (typeof value !== 'string' || value.length > 98) return
  const m = /^(#space-.+)--([wvc])([ab])(\d{2})_(\d{2})(?:h(90|255))?$/.exec(value)
  if (!m || m[0] !== value) return
  const state = { active: m[3], vertical: m[2] === 'v', a: +m[4], b: +m[5] }
  if (m[2] === 'c') state.cinema = true
  if (m[6]) state.height = Number(m[6])
  if (!recipe(state) || m[1].includes('--') || m[1] + recipe(state) !== value) return
  return { base: m[1], state }
}

export function selectFocal(current, mm) {
  if (!recipe(current) || !glass.includes(mm)) return current
  const slot = current.active
  const other = slot === 'a' ? 'b' : 'a'
  if (current[slot] === mm) return current
  if (current[other] === mm) return { ...current, active: other }
  return { ...current, [slot]: mm }
}

// The saved view is quantised exactly like a walk link, including its yaw wrap.
export function tripodPose(state, height = 160) {
  if (!heights.includes(height)) throw RangeError('Unrecognised tripod height')
  const turn = 2 * Math.PI
  const snap = (n) => Math.round(n * 1000) / 1000
  const yaw = ((state.yaw % turn) + turn) % turn
  return {
    x: snap(state.x),
    y: snap(state.y) + height / 100,
    z: snap(state.z),
    pitch: Math.round(state.pitch * 10000) / 10000,
    yaw: (Math.round(yaw * 10000) % 62832) / 10000,
  }
}

// Normal photo mode uses a centred 16:9 guide on a full-screen canvas.
// Its vertical FOV must include the matte above and below the saved image.
export function photoFov(lens, aspect) {
  const factor = Math.max(1, 16 / 9 / Math.max(aspect || 1, 0.0001))
  return (360 / Math.PI) * Math.atan((10.125 / lens) * factor)
}

// The fragment changes before the browser dispatches hashchange. If a delayed
// camera update lands in between, the incoming link must win.
export function deferPose(readFragment, writePose, clock = globalThis) {
  let pending = null
  function cancel() {
    if (pending) clock.clearTimeout(pending.timer)
    pending = null
  }
  function flush() {
    const task = pending
    cancel()
    if (task && task.from === readFragment()) writePose()
  }
  function moved() {
    const from = readFragment()
    if (pending && pending.from !== from) return cancel()
    cancel()
    const task = { from }
    task.timer = clock.setTimeout(() => {
      if (pending === task) flush()
    }, 185)
    pending = task
  }
  return { moved, flush, cancel }
}
