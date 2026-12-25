// A pinch or a fast swipe can swallow the next compatibility click, even
// after the camera has stopped moving. Own deliberate button taps from
// touchstart to touchend. Mouse, pen, keyboard and scroll lists stay native.
export function afterDrag(root) {
  let tap = null
  const matches = (t) =>
    t && t.identifier === tap.id && Math.hypot(t.clientX - tap.x, t.clientY - tap.y) <= 9
  const cancel = () => {
    tap = null
  }
  root.addEventListener(
    'touchstart',
    (e) => {
      cancel()
      const button = e.target.closest('button[data-act]')
      if (!e.cancelable || !button || button.disabled || button.closest('[data-scroll]')) return
      // Suppress the emulated click at its source. Each completed tap is
      // dispatched once, even on a button that swaps out the whole overlay.
      e.preventDefault()
      if (e.touches.length !== 1) return
      const t = e.touches[0]
      tap = { button, id: t.identifier, x: t.clientX, y: t.clientY }
    },
    { passive: false },
  )
  root.addEventListener(
    'touchmove',
    (e) => {
      if (tap && (e.touches.length !== 1 || !matches(e.touches[0]))) cancel()
    },
    { passive: true },
  )
  root.addEventListener('touchcancel', cancel)
  root.addEventListener(
    'touchend',
    (e) => {
      const touch = e.changedTouches[0]
      const button = tap && !e.touches.length && matches(touch) && tap.button
      cancel()
      if (
        !button ||
        button.disabled ||
        !button.contains(document.elementFromPoint(touch.clientX, touch.clientY))
      )
        return
      if (e.cancelable) e.preventDefault()
      button.click()
    },
    { passive: false },
  )
}
