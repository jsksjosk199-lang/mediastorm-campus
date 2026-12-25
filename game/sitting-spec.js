// Portrait links carry a position on the light stand, not a JPEG. IDs are
// local to this fictional crew. They never include text, accounts or save data.
const base = 'https://jsksjosk199-lang.github.io/mediastorm-campus/'
export const sittingCount = 25
export const pair = [17, 23]
export const subjectIndex = (o) => (o?.desk ? 12 + Number(o.id.slice(6)) : o?.index)
export const firstPose = (id = pair[0]) => ({ id, pan: -32, elevation: 26, turn: -8, gel: 0, smile: 1 })
const code = (n) => n.toString(36).padStart(2, '0')
const within = (n, x, y) => Number.isInteger(n) && n >= x && n <= y
export function frameLink(v) {
  if (
    !v ||
    !within(v.id, 0, sittingCount - 1) ||
    !within(v.pan, -74, 74) ||
    !within(v.elevation, 2, 58) ||
    !within(v.turn, -24, 24) ||
    !within(v.gel, 0, 2) ||
    !within(v.smile, 0, 1)
  )
    return null
  return '#pass-' + code(v.id) + code(v.pan + 74) + code(v.elevation) + code(v.turn + 24) + v.gel + v.smile
}
export function readPose(s) {
  if (s === '#pass') return firstPose()
  if (typeof s !== 'string' || !/^#pass-[0-9a-z]{8}[0-2][01]$/.test(s)) return null
  const field = (i) => Number.parseInt(s.slice(i, i + 2), 36)
  const pose = {
    id: field(6),
    pan: field(8) - 74,
    elevation: field(10),
    turn: field(12) - 24,
    gel: +s[14],
    smile: +s[15],
  }
  return frameLink(pose) === s ? pose : null
}
export function photoAddress(v, loc) {
  const hash = frameLink(v)
  if (!hash) return ''
  return (loc?.protocol === 'https:' || loc?.protocol === 'http:' ? loc.origin + loc.pathname : base) + hash
}
export function portraitRoll(items) {
  const photos = new Map()
  if (Array.isArray(items))
    for (const hash of items.slice(0, sittingCount)) {
      const pose = readPose(hash)
      if (pose && frameLink(pose) === hash) photos.set(pose.id, hash)
    }
  return [...photos.values()]
}
export function replacePortrait(row, pose, restore = false) {
  const current = portraitRoll(row)
  const hash = frameLink(pose)
  if (!hash) return current
  const next = current.filter((h) => readPose(h).id !== pose.id)
  if (!restore) next.push(hash)
  return next
}
