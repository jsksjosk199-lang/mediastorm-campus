import { clamp } from './kit.js'
import { $ } from './hud.js'
import { surveyHeight } from './survey.js'
import { guestHit } from './exchange.js'

const keyActions = {
  KeyE: 'interact',
  KeyQ: 'ability',
  KeyF: 'photo',
  KeyP: 'album',
  KeyM: 'map',
  KeyR: 'roles',
  KeyV: 'view',
  KeyB: 'project',
  KeyN: 'day',
  KeyY: 'together',
  KeyK: 'people',
  KeyH: 'quiet',
  KeyG: 'lens',
  KeyL: 'lock',
  KeyT: 'stations',
  KeyZ: 'goal',
  Slash: 'help',
  F1: 'help',
  Escape: 'close',
  Space: 'jump',
  Enter: 'enter',
  NumpadEnter: 'enter',
  KeyX: 'leaveDrone',
  KeyO: 'fly:orbit',
  KeyC: 'screenShot',
  KeyU: 'scout',
  Digit1: 'role:0',
  Digit2: 'role:1',
  Digit3: 'role:2',
  Digit4: 'role:3',
  Digit5: 'role:4',
  Digit6: 'role:5',
}
const movement = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'KeyI',
  'ArrowUp',
  'ArrowLeft',
  'ArrowDown',
  'ArrowRight',
  'PageUp',
  'PageDown',
  'Space',
  'KeyJ',
  'KeyO',
])
const heldKeys = new Set([
  'jump',
  'ascend',
  'descend',
  'run',
  'left',
  'right',
  'accelerate',
  'brake',
  'park',
  'boost',
])
function overUI(el) {
  return el.closest('input,select,textarea,a,button,[data-touch]')
}
export class Controls {
  constructor(G, action) {
    this.G = G
    this.action = action
    this.keys = new Set()
    this.held = new Map()
    this.views = new Map()
    this.jx = 0
    this.jy = 0
    this.looked = -2
    this.pinch = 0
    this.drag = null
    this.setup()
  }
  get lock() {
    return document.pointerLockElement === this.G.el
  }
  release() {
    if (this.lock) document.exitPointerLock?.()
  }
  request() {
    const el = this.G.el
    if (!el.requestPointerLock) return this.G.hud.hint('这里不支持鼠标锁定，按住拖动也能转身', 'mouse')
    try {
      const r = el.requestPointerLock()
      r?.catch(() => this.G.hud.hint('未锁定鼠标，可以按住拖动转身', 'mouse'))
    } catch {
      this.G.hud.hint('未锁定鼠标，可以按住拖动转身', 'mouse')
    }
  }
  clear() {
    this.keys.clear()
    this.held.clear()
    this.views.clear()
    this.drag = null
    this.pinch = 0
    this.resetPad()
  }
  resetPad() {
    this.stick = null
    this.jx = this.jy = 0
    $('joy')?.classList.remove('held')
    if ($('knob')) $('knob').style.transform = ''
  }
  setPad(x, y) {
    const r = this.stick
    let dx = (x - r.x) / r.radius,
      dy = (y - r.y) / r.radius
    const k = Math.max(1, Math.hypot(dx, dy))
    this.jx = dx / k
    this.jy = dy / k
    if ($('knob'))
      $('knob').style.transform = 'translate(' + this.jx * r.radius + 'px,' + this.jy * r.radius + 'px)'
  }
  adjust(dx, dy, touch = false) {
    const G = this.G
    if (G.drive) {
      const k = touch ? Math.min(0.0081, 3.17 / Math.min(innerWidth, innerHeight)) : 0.00571
      return G.drive.look(dx * k, dy * k)
    }
    if (G.free && !G.trip) {
      const zoom = G.mode === 'photo' || G.wander?.finder ? clamp(G.camera.fov / 60, 0.115, 1.18) : 1
      const scale = touch
        ? Math.min(0.0063, 2.517 / Math.min(innerWidth, innerHeight))
        : this.lock
          ? 0.00211
          : 0.00375
      G.look(dx * scale, dy * scale, zoom)
      this.looked = G.t + 0.473
    }
  }
  read(dt) {
    const keys = this.keys,
      h = [...this.held.values()]
    const x = +keys.has('KeyD') - keys.has('KeyA') + this.jx
    const f = +keys.has('KeyW') - keys.has('KeyS') - this.jy
    const h1 = +keys.has('ArrowRight') - keys.has('ArrowLeft')
    const v1 = +keys.has('ArrowDown') - keys.has('ArrowUp')
    if ((h1 || v1) && this.G.free) {
      this.G.look(
        h1 * 1.918 * dt,
        v1 * 1.153 * dt,
        this.G.mode === 'photo' || this.G.wander?.finder ? clamp(this.G.camera.fov / 60, 0.17, 1.28) : 1,
      )
      this.looked = this.G.t + 0.326
    }
    const up =
      +(keys.has('Space') || keys.has('PageUp') || keys.has('KeyI') || h.includes('ascend')) -
      (keys.has('ControlLeft') || keys.has('PageDown') || keys.has('KeyJ') || h.includes('descend'))
    const run =
      keys.has('ShiftLeft') ||
      keys.has('ShiftRight') ||
      h.includes('run') ||
      Math.hypot(this.jx, this.jy) > 0.908
    const k = Math.max(1, Math.hypot(f, x))
    return { fw: f / k, rt: x / k, up, run, looking: this.G.t < this.looked }
  }
  setup() {
    const G = this.G,
      el = G.el,
      action = this.action
    window.addEventListener('blur', () => this.clear())
    window.addEventListener('contextmenu', (e) => {
      if (e.target === el) e.preventDefault()
    })
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.altKey || (e.ctrlKey && e.code !== 'ControlLeft')) return
      const code = e.code
      if (
        G.unit &&
        code !== 'Digit0' &&
        code !== 'Numpad0' &&
        !(e.target.matches('button,a') && ['Enter', 'Space'].includes(code)) &&
        G.unit.keydown(e)
      )
        return
      if (
        (e.target.matches('input,select,textarea') && code !== 'Escape') ||
        (e.target.matches('button,a') && ['Enter', 'Space'].includes(code))
      )
        return
      if (code === 'Digit0' || code === 'Numpad0') {
        e.preventDefault()
        if (!e.repeat) action('sound')
        return
      }
      if (
        G.wander &&
        (!G.wander.panel.hidden || (G.wander.contact && !G.wander.contact.el.hidden)) &&
        code !== 'Escape'
      )
        return
      if (['office', 'officeTicket', 'officeShot'].includes(G.mode)) {
        const key = code.at(-1)
        let cmd = {
          Escape: 'close',
          KeyQ: 'ability',
          KeyB: 'project',
          KeyE: 'interact',
          Enter: 'enter',
          Space: 'enter',
          KeyZ: 'goal',
        }[code]
        if (/^(Digit|Numpad)[789]$/.test(code)) cmd = key === '9' ? 'coProof' : 'officeRole:' + (+key - 6)
        if (G.decisionKey && /^(Digit|Numpad)[123]$/.test(code))
          cmd = document.querySelectorAll('.coChoices button')[+key - 1]?.dataset.act
        if (cmd) {
          e.preventDefault()
          if (!e.repeat) action(cmd)
        }
        return
      }
      if (G.exchange) {
        const act = {
          Digit7: 'duo:1',
          Digit8: 'duo:2',
          Digit9: 'duo:0',
          Numpad7: 'duo:1',
          Numpad8: 'duo:2',
          Numpad9: 'duo:0',
          ArrowLeft: 'duo:' + ((G.exchange.i + 2) % 3),
          ArrowRight: 'duo:' + ((G.exchange.i + 1) % 3),
          KeyW: 'walkFromCall',
          KeyE: 'callNext',
          KeyF: 'callSnap',
          Space: 'callSnap',
          Enter: 'callNext',
          Escape: 'close',
          KeyG: 'callLens',
        }[code]
        if (act) {
          e.preventDefault()
          if (!e.repeat) action(act)
        }
        return
      }
      if (G.rooftops) return G.rooftops.keydown(e)
      if (code === 'F4' && G.mode === 'play' && !G.flight) {
        e.preventDefault()
        if (!e.repeat) action('exploreSite')
        return
      }
      if (G.relay) return G.relay.keydown(e)
      if (G.editShot) return G.editShot.keydown(e)
      if (code === 'F3' && G.mode === 'play' && !G.flight) {
        e.preventDefault()
        if (!e.repeat) action('desk')
        return
      }
      if (G.booth) return G.booth.keydown(e)
      if (G.mode === 'drive') return G.drive.keydown(e)
      let act = keyActions[code]
      if (
        !G.wander &&
        !G.flight &&
        (G.bossCam || ['play', 'roles', 'people', 'credits'].includes(G.mode)) &&
        /^(?:Digit|Numpad)[789]$/.test(code)
      )
        act = code.endsWith('9') ? 'duo:0' : 'officeRole:' + (Number(code.at(-1)) - 6)
      if (code === 'KeyI' && G.mode === 'play' && !G.flight) act = 'ep:book'
      if (code === 'F2' && ['play', 'chat', 'deskChat'].includes(G.mode) && !G.flight) act = 'headshot'
      if (code === 'KeyJ' && G.mode === 'play' && !G.flight) act = 'drive'
      if (code === 'KeyG' && G.mode === 'play' && G.flight) act = 'riverFlight'
      if (G.mode === 'photo' && code === 'KeyV') act = 'aperture'
      if (G.mode === 'photo' && code === 'KeyQ' && G.iris?.f) act = 'af'
      if (G.mode === 'photo' && ['Space', 'Enter', 'KeyE', 'NumpadEnter'].includes(code)) act = 'shutter'
      if (G.mode === 'photo' && ['Equal', 'NumpadAdd', 'BracketRight'].includes(code)) act = 'zoom:1'
      if (G.mode === 'photo' && ['Minus', 'NumpadSubtract', 'BracketLeft'].includes(code)) act = 'zoom:-1'
      if (G.mode === 'focusGame' && ['Space', 'Enter', 'KeyE', 'NumpadEnter'].includes(code))
        act = 'focusShot'
      if (G.mode === 'arcade' && code === 'KeyV') act = 'rallyReverse'
      if (G.mode === 'arcade' && code === 'KeyR') act = 'pingReview'
      if (G.mode === 'arcade' && ['Space', 'Enter', 'KeyE'].includes(code)) act = 'returnBall'
      if (G.trip && ['Space', 'Enter', 'KeyE', 'Escape'].includes(code)) act = 'skip'
      if (G.mode === 'film' && ['Space', 'Enter'].includes(code)) act = 'pauseFilm'
      if (G.mode === 'lens') {
        if (['ArrowRight', 'KeyD', 'BracketRight'].includes(code)) act = 'cycleLens:1'
        if (['ArrowLeft', 'KeyA', 'BracketLeft'].includes(code)) act = 'cycleLens:-1'
        if (['Space', 'Enter', 'KeyE', 'KeyF'].includes(code)) act = 'lensEquip'
        if (code === 'KeyV') act = 'rigView:detach'
        if (code === 'ArrowUp' || code === 'KeyW') act = 'ringTurn:-1'
        if (code === 'ArrowDown' || code === 'KeyS') act = 'ringTurn:1'
        if (code === 'KeyI') act = 'rigView:macro'
      }
      if (G.mode === 'board') {
        if (['Enter', 'NumpadEnter', 'KeyE'].includes(code)) act = 'wear'
        if (['ArrowLeft', 'KeyA'].includes(code)) act = 'fitTurn:-1'
        if (['ArrowRight', 'KeyD'].includes(code)) act = 'fitTurn:1'
        if (['ArrowUp', 'KeyW'].includes(code)) act = 'fitRole:-1'
        if (['ArrowDown', 'KeyS'].includes(code)) act = 'fitRole:1'
        if (code === 'KeyV') act = 'fitZoom'
        if (code === 'KeyG' || (G.fit?.take && code === 'Escape')) act = 'fitGroup'
        if (code === 'KeyF' || code === 'Space')
          act = G.fit?.take && code === 'Space' ? 'fitRun' : 'fitPhoto'
        if (G.fit?.take && code === 'KeyR') act = 'fitReset'
      }
      if (G.mode === 'prints') {
        if (['Space', 'KeyE', 'Enter', 'NumpadEnter'].includes(code)) act = 'frameSet'
        if (['ArrowLeft', 'KeyA'].includes(code)) act = 'frameTurn:-1'
        if (['ArrowRight', 'KeyD'].includes(code)) act = 'frameTurn:1'
      }
      if (G.mode === 'pool') {
        if (['Space', 'KeyE', 'Enter', 'NumpadEnter'].includes(code)) act = 'poolFire'
        if (code === 'KeyR') act = 'poolReset'
        if (code === 'KeyV') act = 'poolHelp'
        if (['ArrowLeft', 'KeyA'].includes(code)) act = 'poolNudge:-1'
        if (['ArrowRight', 'KeyD'].includes(code)) act = 'poolNudge:1'
        if (['ArrowUp', 'KeyW'].includes(code)) act = 'poolPower:1'
        if (['ArrowDown', 'KeyS'].includes(code)) act = 'poolPower:-1'
      }
      if (G.mode === 'meeting') {
        if (['Space', 'Enter', 'KeyE', 'NumpadEnter'].includes(code)) act = 'meetNext'
        if (code === 'KeyQ') act = 'meetChat'
        if (code === 'KeyV') act = 'meetView'
        if (code === 'KeyF') act = 'meetPic'
      }
      if (G.mode === 'rest') {
        if (['Space', 'KeyE', 'Enter', 'NumpadEnter'].includes(code)) act = 'restRise'
        if (code === 'KeyV') act = 'restView'
        if (code === 'KeyF') act = 'restPhoto'
        if (code === 'KeyB' && G.rest?.outdoor) act = 'cropFlip'
        if (code === 'KeyG') act = G.rest?.outdoor ? 'restCrane' : 'restGym'
      }
      if (G.mode === 'stretch') {
        if (['Space', 'KeyE', 'Enter', 'NumpadEnter'].includes(code)) act = 'joinCast'
        if (code === 'KeyV') act = 'castView'
        if (code === 'KeyG') act = 'castFollow'
        if (code === 'KeyF') act = 'castPhoto'
      }
      if (G.mode === 'lunch') {
        if (['Space', 'KeyE', 'Enter', 'NumpadEnter'].includes(code)) act = 'mealNext'
        if (code === 'KeyV') act = 'mealView'
        if (code === 'KeyF') act = 'mealPic'
      }
      if (G.mode === 'groupPhoto') {
        if (['ArrowRight', 'KeyD', 'BracketRight'].includes(code)) act = 'pairAngle:1'
        if (['ArrowLeft', 'KeyA', 'BracketLeft'].includes(code)) act = 'pairAngle:-1'
        if (['Space', 'KeyE', 'Enter', 'NumpadEnter'].includes(code)) act = 'pairShot'
        if (code === 'KeyV') act = 'pairPose'
        if (code === 'KeyG') act = 'pairFrame'
      }
      if (G.mode === 'tourIndex' && ['KeyI', 'KeyT'].includes(code)) act = 'close'
      if (G.mode === 'stops') {
        if (G.stopNo === 7 && code === 'KeyG') act = 'treeSit'
        if (G.stopNo === 8 && code === 'KeyG') act = 'benchRoute'
        if (G.exhibitGuide && code === 'KeyL') act = 'sayLine'
        if (G.focus?.pickup !== undefined && code === 'KeyV')
          act = 'truckView:' + ((G.focus.pickup + 1) % 3)
        if (G.breakShot && !G.p.settings.reduce && code === 'KeyV') act = 'rerack'
        if (G.focus?.handset !== undefined) {
          if (code === 'KeyG') act = 'shelf:8'
          if (code === 'KeyV') act = 'shelf:' + ((G.focus.handset + 1) % 8)
          if (/^(?:Digit|Numpad)[1-7]$/.test(code)) act = 'shelf:' + code.at(-1)
        }
        if (code === 'KeyI') act = 'tourIndex'
        if (['ArrowRight', 'KeyD'].includes(code)) act = 'stopNext'
        if (['ArrowLeft', 'KeyA'].includes(code)) act = 'stopPrev'
      }
      if ((G.mode === 'chat' || G.mode === 'deskChat') && ['Space', 'KeyE', 'Enter'].includes(code))
        act = 'talkNext'
      if (!act && !movement.has(code)) return
      e.preventDefault()
      if (e.repeat) return
      this.keys.add(code)
      if (act) action(act)
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    document.addEventListener('pointerlockchange', () => {
      this.views.clear()
      document.body.classList.toggle('locked', this.lock)
      if (this.lock) G.hud.hint('已锁定鼠标 · 按 Esc 释放', 'mouse')
    })
    document.addEventListener('pointerlockerror', () => G.hud.hint('这里可以按住鼠标拖动转身', 'mouse'))
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') document.body.classList.add('touched')
      if (G.wander && (!G.wander.panel.hidden || (G.wander.contact && !G.wander.contact.el.hidden))) return
      if (e.target.closest('#joy') && G.free) {
        if (this.stick) return
        const j = $('joy'),
          b = j.getBoundingClientRect()
        j.setPointerCapture(e.pointerId)
        this.stick = {
          id: e.pointerId,
          x: b.x + b.width / 2,
          y: b.y + b.height / 2,
          radius: b.width * 0.351,
        }
        j.classList.add('held')
        this.setPad(e.clientX, e.clientY)
        return
      }
      const hold = e.target.closest('[data-held]')
      if (hold && heldKeys.has(hold.dataset.held)) {
        hold.setPointerCapture(e.pointerId)
        this.held.set(e.pointerId, hold.dataset.held)
        if (hold.dataset.held === 'jump') action('jump')
        return
      }
      if (overUI(e.target)) return
      if (e.target !== el && !this.lock) return
      if (this.lock) {
        if (e.button === 0 && G.mode === 'photo') action('shutter')
        else if (e.button === 2) action('photo')
        else if (e.button === 0) action('interact')
        return
      }
      if ((!G.free && !G.drive) || G.trip || G.drive?.panel.shown) return
      el.setPointerCapture(e.pointerId)
      this.views.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        moved: 0,
        at: G.t,
        kind: e.pointerType,
      })
    })
    window.addEventListener('pointermove', (e) => {
      if (this.lock) return this.adjust(e.movementX, e.movementY)
      if (this.stick?.id === e.pointerId) return this.setPad(e.clientX, e.clientY)
      const v = this.views.get(e.pointerId)
      if (!v) return
      const dx = e.clientX - v.x,
        dy = e.clientY - v.y
      v.x = e.clientX
      v.y = e.clientY
      v.moved += Math.abs(dx) + Math.abs(dy)
      if (this.views.size > 1 && (G.mode === 'photo' || G.drive)) {
        const [a, b] = [...this.views.values()]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (this.pinch && d > 8) {
          if (G.drive) G.drive.magnify(820 * Math.log(this.pinch / d))
          else action('magnify:' + d / this.pinch)
        }
        this.pinch = d
        a.moved = b.moved = 100
      } else if (v.moved > 3) this.adjust(dx, dy, e.pointerType === 'touch')
    })
    const end = (e) => {
      if (this.stick?.id === e.pointerId) this.resetPad()
      this.held.delete(e.pointerId)
      const v = this.views.get(e.pointerId)
      this.views.delete(e.pointerId)
      this.pinch = 0
      if (!v || v.moved > 5 || e.type !== 'pointerup' || G.t - v.at > 0.54) return
      if (G.drive) {
        if (G.drive.bare) G.drive.hide(false)
        else if (e.button === 2) action('unit:shot')
        return
      }
      if (e.button === 2) {
        action('photo')
        return
      }
      if (G.mode === 'photo' && G.iris?.f) {
        G.focusHere(v.x, v.y)
        return
      }
      if (G.mode === 'photo' && v.kind === 'mouse') {
        action('shutter')
        return
      }
      if (G.mode === 'play') {
        if (G.wander) {
          if (G.wander.bare) action('quiet')
          return
        }
        if (!G.p.settings.show) {
          action('quiet')
          return
        }
        if (G.flight) return
        const which = guestHit(G, v.x, v.y)
        if (which >= 0) return action('duo:' + which)
        // An employee can be selected by clicking the 3D figure as well as the label.
        let close = Infinity,
          target
        for (const o of [...G.staff, ...G.population.seated]) {
          if (o.desk && Math.hypot(o.x - G.state.x, o.z - G.state.z) > 3.67) continue
          const pt = G.project(o.x, o.y + 1.02, o.z)
          const head = G.project(o.x, o.y + o.actor.eyes, o.z)
          const h = Math.abs(pt.y - head.y)
          if (pt.behind || h < 4 || distPixel(v, pt) > h * 1.75 || Math.abs(pt.x - v.x) > h * 0.49 + 4)
            continue
          const d = Math.hypot(G.state.x - o.x, G.state.z - o.z)
          if (
            d < close &&
            d < 12.94 &&
            G.space.trace(G.camera.position, { x: o.x, y: o.y + 1.24, z: o.z }, true, 0.018) > 0.96
          ) {
            target = o
            close = d
          }
        }
        if (target) action('near:' + target.id)
        else if (G.path) G.path = null
      }
    }
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) window.addEventListener(k, end)
    el.addEventListener(
      'wheel',
      (e) => {
        if (G.drive) {
          e.preventDefault()
          G.drive.magnify(e.deltaY)
        } else if (G.mode === 'photo') {
          e.preventDefault()
          action('magnify:' + Math.exp(-clamp(e.deltaY, -211, 211) * 0.00171))
        } else if (G.flight) {
          e.preventDefault()
          G.manualFlight()
          G.flight.y = surveyHeight(G.flight.z, G.flight.y + e.deltaY * 0.023)
        }
      },
      { passive: false },
    )
    $('ui').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]')
      if (!b || b.disabled) return
      const actionName = b.dataset.act
      if (e.detail) b.blur()
      action(actionName, e)
    })
  }
}
const distPixel = (v, p) => Math.hypot(v.x - p.x, v.y - p.y)
