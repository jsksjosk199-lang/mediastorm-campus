// Some touch platforms suppress the synthetic click immediately after
// a quick swipe. Preserve a deliberate tap during that interval. Native
// keyboard, mouse and pen activation stay on the browser's click path.
export function afterDrag(root, track) {
  let drag = null,
    tap = null,
    until = 0
  const within = (start, e) => Math.hypot(start.x - e.clientX, start.y - e.clientY) <= 9
  track.addEventListener('pointerdown', (e) => {
    if (e.isPrimary && e.pointerType === 'touch') drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
  })
  track.addEventListener('pointerup', (e) => {
    if (drag?.id !== e.pointerId) return
    if (!within(drag, e)) until = e.timeStamp + 850
    drag = null
  })
  track.addEventListener('pointercancel', () => {
    drag = null
  })
  root.addEventListener(
    'touchstart',
    (e) => {
      const button = e.target.closest('button[data-act]')
      tap = null
      if (
        !e.cancelable ||
        !button ||
        button.disabled ||
        button.closest('[data-scroll]') ||
        e.touches.length !== 1 ||
        e.timeStamp > until
      )
        return
      e.preventDefault()
      const t = e.touches[0]
      tap = { button, id: t.identifier, x: t.clientX, y: t.clientY, time: e.timeStamp }
    },
    { passive: false },
  )
  root.addEventListener(
    'touchmove',
    (e) => {
      if (tap && (e.touches.length !== 1 || !within(tap, e.touches[0]))) tap = null
    },
    { passive: true },
  )
  root.addEventListener('touchcancel', () => {
    tap = null
  })
  root.addEventListener(
    'touchend',
    (e) => {
      const last = tap
      tap = null
      if (!last || e.touches.length || e.timeStamp - last.time > 430) return
      const touch = e.changedTouches[0],
        button = last.button
      if (touch.identifier !== last.id || !within(last, touch) || button.disabled) return
      if (!button.contains(document.elementFromPoint(touch.clientX, touch.clientY))) return
      if (e.cancelable) e.preventDefault()
      button.click()
    },
    { passive: false },
  )
}
