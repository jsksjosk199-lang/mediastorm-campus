// Camera marks were obtained by walking the full loop. The named poses
// are exact aliases. Never put arbitrary positions or a visitor save in a URL.
export const truckViews = [
  { name: '车头', url: '#spot-7', tip: '沿红色圆镜这一侧走，可以绕到车尾。' },
  {
    name: '车侧',
    url: '#pickup-side',
    tip: '透过车窗看前厅，或绕到另一侧。',
    view: { x: 11.677055, z: 14.164189, yaw: -2.657755, pitch: 0.1134, fov: 54, eye: 1.62 },
  },
  {
    name: '车尾',
    url: '#pickup-rear',
    tip: '从尾灯旁出发，向右就是玻璃电梯。',
    view: { x: 9.74917, z: 21.173244, yaw: -0.850255, pitch: 0.1134, fov: 54, eye: 1.62 },
  },
]
export function readTruckView(hash) {
  return truckViews.findIndex((m) => m.url === hash)
}
// Keep copying available even if a sandbox prevents history updates.
export function syncTruckAddress(hash) {
  if (location.hash === hash) return
  try {
    history.replaceState(history.state, '', hash)
  } catch {}
}
export function mountTruck(g, el, view) {
  const nav = document.createElement('nav')
  nav.setAttribute('aria-label', '展车机位')
  nav.className = 'truckStops'
  for (const [i, o] of truckViews.entries()) {
    const b = document.createElement('button')
    b.textContent = o.name
    b.dataset.act = 'truckView:' + i
    b.type = 'button'
    b.title = o.name + ' · 按 V 切换'
    nav.appendChild(b)
  }
  el.querySelector('.station').appendChild(nav)
  // The loader may have selected a different camera while the assets arrived.
  const initial = readTruckView(location.hash)
  switchTruck(g, initial < 0 ? 0 : initial, view, nav)
}
export function switchTruck(g, i, defaultView, nav = document.querySelector('.truckStops')) {
  if (!nav || g.mode !== 'stops' || g.stopNo !== 6 || !Number.isInteger(i)) return
  const pose = truckViews[i]
  if (!pose) return
  const view = pose.view || defaultView
  const text = nav.parentElement.querySelector('footer p')
  if (text) text.textContent = pose.tip
  Object.assign(g.focus, view, { y: (view.y || 0) + view.eye, view, pickup: i })
  Array.from(nav.children).forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)))
  syncTruckAddress(pose.url)
  // A manual fallback must never display the previous angle.
  const copy = nav.parentElement.querySelector('.stopUrl')
  if (copy) {
    const link = new URL(copy.value)
    link.hash = pose.url
    copy.value = link.href
    if (document.activeElement === copy) copy.select()
  }
  g.exhibitGuide?.change()
  g.cameraPose(0, true)
  g.redraw = true
}
