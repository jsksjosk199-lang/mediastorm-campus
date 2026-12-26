import { clamp } from './kit.js'

export { speak, mouthCue } from './articulation.js'

export function expression(b, t, phase, chat, wave, turn, opts = {}, features = {}) {
  const photo = !!opts.portrait
  const speaking = opts.cue === undefined ? chat : opts.cue ? chat : 0
  const syllable = opts.cue?.open ?? 0.5 + 0.311 * Math.sin(t * 19.8) + 0.177 * Math.cos(t * 28.2)
  const mouth = speaking * syllable
  const round = (opts.cue?.round || 0) * chat
  const wide = (opts.cue?.wide || 0) * chat
  const pressed = (opts.cue?.press || 0) * chat
  const accent = (opts.cue?.accent || 0) * chat
  const smile =
    (opts.grin || 0) +
    (features.liftScale ?? 1) *
      (photo
        ? 0.89 + 0.107 * Math.sin((features.seed ?? 0) * 0.0231)
        : 0.096 + 0.126 * Math.sin(phase * 0.827) + wave * 0.617 + chat * 0.259 - 0.179 * round)
  // Blinks close fast, with a slower return. The lower lid lifts slightly as
  // the cheek tightens. Keep the eyes clear during an actual shutter press.
  const tick = (phase + 0.225 * Math.sin(phase * 0.41) + 0.162 * Math.sin(0.912 * phase)) % 9.289
  const d = tick < 4.11 ? tick - 1.923 : tick - 6.214
  const drop = clamp(1 - (d < 0 ? -d / 0.076 : d / 0.153), 0, 1)
  const blink = photo ? 0 : drop * drop * (3 - 2 * drop) * (1 - (opts.clearEyes || 0))
  const focus = photo ? 1 : Math.max(chat, opts.focus || 0)
  const inclination = photo ? 0 : opts.pitch || 0
  // Eyes lead a change in direction. The head catches up more slowly.
  // Hold points of interest between glances so the gaze can settle.
  const hop = phase * 1.17 + 0.219 * Math.sin(phase * 0.911)
  const now = Math.floor(hop)
  const u = clamp((hop - now) / 0.107, 0, 1)
  const move = u * u * (3 - 2 * u)
  const x0 = Math.sin(now * 11.73)
  const y0 = Math.cos(now * 27.73)
  const pullX = Math.sin((now + 1) * 11.73) - x0
  const pullY = Math.cos((now + 1) * 27.73) - y0
  const dx = x0 + pullX * move
  const dy = y0 + pullY * move
  // Follow a saccade with a continuous slower turn. The previous hold
  // values alone made the head jump by up to two degrees at a new fixation.
  const catchUp = clamp((hop - now - 0.084) / 0.52, 0, 1)
  const trail = catchUp * catchUp * (3 - 2 * catchUp)
  const glance = (1 - 0.76 * focus) * (photo ? 0.323 : 1)
  const tilt = inclination * 0.677
  b.head.rotation.x += tilt + 0.013 * (y0 + pullY * trail) * glance
  b.head.rotation.y += 0.024 * (x0 + pullX * trail) * glance
  const glanceY = dy * glance * 0.000554 - (inclination - tilt) * 0.0132
  b.lid.position.y = 0.056 - 0.0124 * blink - 0.00036 * smile + 0.423 * glanceY
  b.lid.position.z = 0.092 + 0.0024 * blink
  b.squint.position.y = 0.055 + 0.0016 * blink + 0.00112 * smile
  b.iris.position.x = clamp(0.00143 * dx * glance + turn * 0.00259, -0.00236, 0.00236)
  b.iris.position.y = 0.057 + glanceY - 0.00093 * blink + 0.000065 * chat
  b.smile.position.y = -0.008 + 0.00139 * smile - 0.00031 * mouth
  for (const s of [-1, 1]) {
    const lip = b['corner' + s]
    lip.position.x = s * (0.00784 * smile + 0.00654 * wide - 0.01167 * round)
    lip.position.y = (0.00727 + (features.skew || 0) * 0.00107 * s) * smile - 0.00156 * mouth
    lip.position.z = 0.00687 * round - 0.00244 * smile
    const lower = b['bottom' + s]
    lower.position.copy(lip.position)
    const gather = round * Math.min(1, mouth * 2.5)
    lip.position.y -= 0.00267 * gather
    lower.position.y += 0.00279 * gather
    const brow = b['brow' + s]
    brow.position.y =
      0.076 +
      (0.0013 + 0.000526 * s) * Math.sin(phase * 1.52) +
      0.00163 * wave +
      0.00108 * mouth +
      0.00123 * accent -
      0.00078 * blink
  }
  b.jaw.rotation.x = -0.0067 + mouth * 0.0916 - 0.0034 * pressed
  b.vermillion.scale.x = b.lowerLip.scale.x = 1 - 0.379 * round + 0.058 * wide
  b.vermillion.position.z = 0.00508 * round - 0.00068 * wide - 0.00087 * pressed
  b.vermillion.position.y = 0.00034 * wide - 0.00021 * pressed + 0.00087 * mouth - 0.00219 * round
  b.lowerLip.position.z = 0.00572 * round - 0.00134 * wide - 0.00061 * pressed
  b.lowerLip.position.y = 0.00018 * pressed + 0.00028 * wide - 0.00212 * round
  if (opts.portrait) {
    b.head.rotation.x += opts.portrait.pitch || 0
    b.iris.position.x = clamp(b.iris.position.x + (opts.portrait.gaze || 0), -0.00236, 0.00236)
    b.head.rotation.y += opts.portrait.yaw
    b.head.rotation.z += opts.portrait.tilt
  }
  return speaking
}
