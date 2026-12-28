// Every address consists only of the item number and the type of view.
// A visitor's microphone, selected voice, files and album never travel with it.
export const shelfRoute = '#spot-29'
export function phoneAddress(handset, guide = false) {
  if (!Number.isInteger(handset) || handset < 1 || handset > 7) return shelfRoute
  return (guide ? '#point-' : '#phone-') + handset
}
export function readPhoneAddress(hash) {
  if (hash === shelfRoute) return { handset: 0, guide: false }
  if (typeof hash !== 'string') return null
  const match = /^#(phone|point)-([1-7])$/.exec(hash)
  if (!match || match[0] !== hash) return null
  return { handset: Number(match[2]), guide: match[1] === 'point' }
}
