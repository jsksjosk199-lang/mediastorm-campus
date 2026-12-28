// A camera can change while the browser asks for clipboard permission.
// Keep the address and the optional manual copy field on the current view.
export function syncStationAddress(hash, station) {
  try {
    if (location.hash !== hash) history.replaceState(history.state, '', hash)
  } catch {
    // Offline and embedded browsers may block history updates.
  }
  const input = station?.querySelector('.stopUrl')
  if (!input) return
  const next = new URL(input.value)
  next.hash = hash
  input.value = next.href
  if (document.activeElement === input) input.select()
  // The identifying part is at the end, which narrow screens would otherwise hide.
  input.scrollLeft = input.scrollWidth
}

export async function copyStation(station, urlForView, done) {
  if (!station) return
  const prev = station.querySelector('.stopUrl')
  if (prev) {
    prev.remove()
    return
  }
  // Only the newest permission result belongs to this view.
  const attempt = {}
  owners.set(station, attempt)
  const link = urlForView()
  try {
    await navigator.clipboard.writeText(link)
  } catch {
    if (!station.isConnected || owners.get(station) !== attempt) return
    // Selection can move between 'writeText' and its rejection.
    const input = document.createElement('input')
    input.className = 'stopUrl'
    input.setAttribute('aria-label', '手动复制机位链接')
    input.readOnly = true
    input.value = urlForView()
    station.appendChild(input)
    input.focus()
    input.select()
    input.scrollLeft = input.scrollWidth
    input.addEventListener('click', () => {
      input.select()
      input.scrollLeft = input.scrollWidth
    })
    return
  }
  if (station.isConnected && owners.get(station) === attempt) done(urlForView() === link)
}
const owners = new WeakMap()
