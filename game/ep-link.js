// A link is a recipe for one picture-locked cut. It carries only four
// camera moves and their trims. No save data, names, files or user text.
import {
  channels,
  totalFrames,
  points,
  assignment,
  record,
  ship,
  finishEdit,
  decodeEdit,
  takeById,
} from './episode-spec.js'
import { negative } from './ep-move.js'

const prefix = '#reel-'
const fields = ['rig', 'day', 'lens', 'stop', 'rate', 'bias', 'seed']
const channelBytes = Math.ceil((points * Math.log2(2049)) / 8)
// A lane has 61 signed control samples, each with 2049 possible values.
// Base-2049 packing needs at most 84 bytes per moving lane. A completely
// static take costs just the bit mask plus its seven optical parameters.
function pack(keys, c) {
  let n = 0n
  for (let i = points - 1; i >= 0; i--) n = n * 2049n + BigInt(keys[i * channels + c] + 1024)
  const out = []
  for (let i = 0; i < channelBytes; i++) {
    out.push(Number(n & 255n))
    n >>= 8n
  }
  return out
}
function unpack(read, keys, c) {
  let n = 0n
  for (let i = 0; i < channelBytes; i++) n |= BigInt(read()) << BigInt(8 * i)
  for (let i = 0; i < points; i++) {
    keys[i * channels + c] = Number(n % 2049n) - 1024
    n /= 2049n
  }
  return n === 0n
}

// Keep the original #frame, #seat and #match references on their release cut.
export function sampleCut(plate = 1) {
  const ep = assignment(0)
  ep.plate = plate
  ep.card = 1
  for (let i = 0; i < 4; i++) {
    const m = negative(i)
    m.day = [1, 1, 2, 2][i]
    record(ep, i, m)
  }
  ship(ep)
  ep.draft.grade = 0
  finishEdit(ep, ep.draft)
  return ep
}
export function encodeCut(ep) {
  const d = decodeEdit(ep, ep?.print)
  if (!d) return null
  const plate = ep.plate ?? 1
  if (plate !== 1 && plate !== 2) return null
  const bytes = [
    plate, // v1 and v2 differ only in the axle fitted on the waterfront.
    ep.style,
    d.join,
    d.grade,
    d.sound,
    Number(d.caption) | (Number(d.bars) << 1),
    ...d.cuts.flat(),
  ]
  for (let v of d.adjust.flat()) bytes.push(v & 255, (v >> 8) & 255)
  for (let i = 0; i < 4; i++) {
    const m = takeById(ep, i, d.ids[i])
    for (let key of fields) {
      const v = m[key]
      if (key === 'seed') bytes.push(v & 255, v >>> 8)
      else bytes.push(key === 'bias' ? v + 15 : v)
    }
    const lanes = []
    let mask = 0
    for (let c = 0; c < channels; c++) {
      if (!m.keys.some((x, j) => j % channels === c && x !== 0)) continue
      mask |= 1 << c
      lanes.push(...pack(m.keys, c))
    }
    bytes.push(mask, ...lanes)
  }
  return (
    prefix +
    btoa(String.fromCharCode(...bytes))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '')
  )
}
export function decodeCut(hash) {
  if (
    typeof hash !== 'string' ||
    !hash.startsWith(prefix) ||
    hash.length > 1900 ||
    !/^[A-Za-z0-9_-]+$/.test(hash.slice(prefix.length))
  )
    return null
  try {
    const input = atob(hash.slice(prefix.length).replaceAll('-', '+').replaceAll('_', '/'))
    let pos = 0
    function byte() {
      if (pos >= input.length) throw new Error('Incomplete cut')
      return input.charCodeAt(pos++)
    }
    const short = () => ((byte() + (byte() << 8)) << 16) >> 16
    const plate = byte()
    if (plate !== 1 && plate !== 2) return null
    const style = byte(),
      join = byte(),
      grade = byte(),
      sound = byte(),
      flags = byte()
    if (style > 2 || flags > 3) return null
    const cuts = Array.from({ length: 4 }, () => [byte(), byte()])
    const adjust = Array.from({ length: 2 }, () => [short(), short(), short()])
    const ep = assignment(style)
    ep.plate = plate
    ep.card = 1
    for (let i = 0; i < 4; i++) {
      const m = negative(i, style)
      for (const k of fields)
        m[k] = k === 'seed' ? byte() + (byte() << 8) : k === 'bias' ? byte() - 15 : byte()
      const mask = byte()
      if (mask >= 1 << channels) return null
      for (let c = 0; c < channels; c++) if ((mask >> c) & 1) if (!unpack(byte, m.keys, c)) return null
      if (!record(ep, i, m)) return null
    }
    if (pos !== input.length || !ship(ep)) return null
    Object.assign(ep.draft, {
      cuts,
      adjust,
      join,
      grade,
      sound,
      bars: !!(flags & 2),
      caption: !!(flags & 1),
    })
    if (!finishEdit(ep, ep.draft) || encodeCut(ep) !== hash) return null
    return ep
  } catch {
    return null
  }
}
// Frame annotations sit *outside* the film code. The same cut is still
// editable and exportable without painting any notes onto the footage.
// 0..1023 maps to the visible negative, independent of device pixel ratio.
const pin = '#pin-'
const field = (n) => n.toString(36).padStart(2, '0')
export function markCut(ep, { frame, x, y }) {
  const cut = encodeCut(ep)
  if (!cut || ![frame, x, y].every(Number.isInteger)) return null
  if (frame < 0 || frame >= totalFrames(ep.print) || Math.min(x, y) < 0 || Math.max(x, y) > 1023)
    return null
  return pin + field(frame) + field(x) + field(y) + '-' + cut.slice(prefix.length)
}
export function readMark(hash) {
  if (typeof hash !== 'string' || hash.length > 1910 || !hash.startsWith(pin)) return null
  const start = pin.length
  const pair = (p) => parseInt(hash.slice(start + p, start + p + 2), 36)
  const point = { frame: pair(0), x: pair(2), y: pair(4) }
  const ep = decodeCut(prefix + hash.slice(start + 7))
  if (!ep || markCut(ep, point) !== hash) return null
  return { ep, point }
}
export function screeningAddress(ep, here, point) {
  const hash = point ? markCut(ep, point) : encodeCut(ep)
  if (!hash) return ''
  const site =
    here?.protocol === 'https:' || here?.protocol === 'http:'
      ? here.origin + here.pathname
      : 'https://jsksjosk199-lang.github.io/mediastorm-campus/'
  return site + hash
}
