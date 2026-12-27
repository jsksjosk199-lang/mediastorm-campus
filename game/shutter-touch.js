// The scene stays on the displayed frame between pressing the shutter
// and releasing it. No off-screen capture or second exposure is needed.
export function bindShutter(shot, key, hint) {
  const abort = new AbortController()
  const opts = { signal: abort.signal }
  let pointer = null,
    previous,
    suppress = false
  const inside = (point) => {
    const r = key.getBoundingClientRect()
    return (
      point.clientX >= r.left &&
      point.clientX <= r.right &&
      point.clientY >= r.top &&
      point.clientY <= r.bottom
    )
  }
  const available = () =>
    shot.g.editShot === shot && !shot.departing && !shot.g.lost && shot.stage === 'live' && !shot.drag
  const begin = (id) => {
    if (pointer != null || !available()) return false
    previous = hint.textContent
    pointer = id
    shot.shutterHeld = true
    key.classList.add('captured')
    hint.textContent = '松手拍下这一帧，滑出快门取消'
    return true
  }
  const cancel = () => {
    if (pointer == null) return
    const id = pointer
    pointer = null
    shot.shutterHeld = false
    key.classList.remove('captured')
    if (typeof id === 'number' && key.hasPointerCapture(id)) key.releasePointerCapture(id)
    if (shot.g.editShot === shot) {
      hint.textContent = previous
      shot.g.redraw = true
    }
  }
  // The common touch handler owns touch cancellation, second fingers
  // and the compatibility click. Do not take a second shot on pointerup.
  key.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch' || !e.isPrimary || e.button !== 0) return
      suppress = !available()
      if (suppress || pointer != null || typeof key.setPointerCapture !== 'function') return
      try {
        key.setPointerCapture(e.pointerId)
      } catch {
        return
      }
      suppress = begin(e.pointerId)
    },
    opts,
  )
  key.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerId === pointer && !inside(e)) cancel()
    },
    opts,
  )
  key.addEventListener(
    'pointerup',
    (e) => {
      if (pointer !== e.pointerId) return
      const expose = inside(e) && available()
      cancel()
      if (expose) key.click()
    },
    opts,
  )
  key.addEventListener(
    'click',
    (e) => {
      if (e.detail && suppress) e.stopPropagation()
    },
    opts,
  )
  for (const name of ['pointercancel', 'lostpointercapture']) {
    key.addEventListener(
      name,
      (e) => {
        if (pointer === e.pointerId) cancel()
      },
      opts,
    )
  }
  for (const name of ['blur', 'pagehide', 'resize']) window.addEventListener(name, cancel, opts)
  document.addEventListener('visibilitychange', cancel, opts)
  return {
    cancel,
    touch(button, down) {
      if (button !== key) return true
      if (down) return begin('finger')
      const expose = pointer === 'finger' && available()
      if (pointer === 'finger') cancel()
      return expose
    },
    contains(button, point) {
      if (button === key) return inside(point)
    },
    dispose() {
      cancel()
      abort.abort()
    },
  }
}
