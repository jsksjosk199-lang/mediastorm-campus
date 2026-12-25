// On a direct link the room, the editor and the two displays come first.
// Use the time between interactions for everything that is out of sight.
// A proof is static, the working editor isn't. Yield early to camera input.
export function prepWindow(g) {
  const shot = g.editShot
  if (!shot || g.lost || shot.departing || shot.drag || document.hidden) return 0
  if (!g.dressing && !g.exteriorTask) return 0
  if (shot.stage === 'proof') return 11
  if (g.t < 0.85 || Math.abs(shot.progress - shot.target) > 0.014) return 0
  if (shot.stage === 'screen') return 4
  return shot.take.stage === 'work' && shot.target < 0.3 ? 3.5 : 0
}

export function advance(g, budget, pending) {
  if (budget <= 0) return
  const deadline = performance.now() + budget
  do {
    if (!g.dressing && !g.exteriorTask) break
    if (pending?.()) break
    g.prepareNextGroup()
  } while (performance.now() < deadline)
}

export function idlePrep(g) {
  if (g.idlePending || !prepWindow(g)) return
  g.idlePending = true
  const part = (idle) => {
    g.idlePending = false
    const room = prepWindow(g)
    if (!room) return
    const budget = idle && !idle.didTimeout ? Math.min(room, idle.timeRemaining() - 0.9) : room
    const scheduler = navigator.scheduling
    const pending = scheduler?.isInputPending
      ? () => scheduler.isInputPending({ includeContinuous: true })
      : null
    advance(g, budget, pending)
  }
  // Chromium may provide no idle deadline at all when the GPU is busy.
  // Leave a full frame between batches. Do not chain microtasks.
  if (typeof requestIdleCallback === 'function')
    requestIdleCallback(part, { timeout: g.editShot.stage === 'proof' ? 48 : 127 })
  else setTimeout(part, 39)
}

// A player may walk out before the idle work has finished. Keep the last
// rendered view visible while building the remaining layers in short batches.
// The command is delivered exactly once, with the full collision map in place.
export function finishOutside(shot, key, arg) {
  const g = shot.g
  if (!g.dressing && !g.exteriorTask && !g.pendingExit) return false
  const rig = document.getElementById('jitRig')
  const veil = document.createElement('div')
  veil.className = 'jitLeaving'
  veil.setAttribute('role', 'status')
  const door = key === 'walkIn' ? '走进剪辑室' : key === 'album' ? '打开相册' : '回到园区'
  veil.innerHTML = '<strong></strong><span></span>'
  const [heading, cue] = veil.children
  heading.textContent = door
  const show = () => {
    const label = g.exteriorTask
      ? '接通园区道路'
      : g.dressing
        ? '准备剧组  ·  还剩 ' + g.dressing.length + ' 位'
        : g.pendingExit
          ? '校准镜面反射'
          : '就绪'
    if (cue.textContent !== label) cue.textContent = label
  }
  show()
  shot.departing = true
  shot.drag = null
  g.input?.clear()
  rig.inert = true
  rig.parentElement.append(veil)
  function clear() {
    veil.remove()
    rig.inert = false
    shot.departing = false
    g.prev = 0
  }
  const next = () => {
    if (g.lost || g.editShot !== shot) {
      clear()
      return
    }
    advance(g, 11)
    show()
    if (g.dressing || g.exteriorTask || g.pendingExit) {
      requestAnimationFrame(next)
    } else {
      requestAnimationFrame(() => {
        clear()
        if (!g.lost && g.editShot === shot) shot.command(key, arg)
      })
    }
  }
  requestAnimationFrame(next)
  return true
}
