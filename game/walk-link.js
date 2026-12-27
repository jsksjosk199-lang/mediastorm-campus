import { houses } from './visit-frame.js'
import { splitRecipe } from './finder-spec.js'

// Public labels are stable even if a room moves to a different slot in the tour.
// A deep link can name a start alone or include a precise location in game metres.
export const roomIds = {
  1: 'main',
  3: 'atrium',
  4: 'kit',
  39: 'slide',
  9: '3',
  10: 'lounge',
  22: 'dining',
  28: 'hall',
  6: '5',
  7: 'truck',
  15: 'edit',
  8: 'tree',
}
export const walkRooms = houses.flatMap((b, house) =>
  b.marks.map(([number, alias], index) => ({
    house,
    index,
    alias,
    number,
    id: roomIds[number],
    name: b.name + ' · ' + alias,
  })),
)
export const walkCameras = ['第三人称', '第一人称', '高位跟随']
const keys = ['t', 'f', 'h']
const turn = Math.PI * 2
export const roomAt = (house, index) => walkRooms.find((r) => r.house === house && r.index === index)
export function readWalk(hash) {
  const pair = splitRecipe(hash)
  if (pair) hash = pair.base
  if (typeof hash !== 'string' || hash.length > 82) return
  const m =
    /^#space(?:-([a-z0-9]{1,8})(?:-([fth])([01])([012])(?:_(-?\d{1,6})_(-?\d{1,5})_(-?\d{1,6})_(\d{1,5})_(-?\d{1,5}))?)?)?$/.exec(
      hash,
    )
  if (!m || m[0] !== hash) return
  const room = walkRooms.find((r) => r.id === (m[1] || 'main'))
  if (!room) return
  const shot = { room, mode: keys.indexOf(m[2] || 'f'), cast: m[3] === '1', day: Number(m[4] || 0) }
  if (m[5]) {
    const [x, y, z, yaw, pitch] = m.slice(5).map(Number)
    if (
      Math.abs(x) > 95000 ||
      Math.abs(z) > 105000 ||
      y < -4000 ||
      y > 15000 ||
      yaw > 62832 ||
      pitch < -13600 ||
      pitch > 15300
    )
      return
    shot.pose = { x: x / 1000, y: y / 1000, z: z / 1000, yaw: yaw / 10000, pitch: pitch / 10000 }
  }
  if (pair) {
    if (!shot.pose || shot.mode !== 1) return
    shot.finder = pair.state
  }
  return shot
}
export function walkHash(room, a, cast, exact = false) {
  if (!room || !a || typeof cast !== 'boolean' || !Number.isInteger(a.mode) || !Number.isInteger(a.day))
    return ''
  let hash = '#space-' + room.id + '-' + keys[a.mode] + Number(cast) + a.day
  if (exact) {
    const yaw = ((a.yaw % turn) + turn) % turn
    hash +=
      '_' + [a.x * 1000, a.y * 1000, a.z * 1000, yaw * 10000, a.pitch * 10000].map(Math.round).join('_')
  }
  return readWalk(hash) ? hash : ''
}
