import { bindBoard } from './proof.js'
// A fixed-position equirectangular view of the game. No visitor analytics,
// storage or remote assets. The game itself starts only on explicit navigation.
;(() => {
  'use strict'
  const config = window.__place
  delete window.__place
  const select = (id) => document.getElementById(id)
  const room = select('room'),
    stage = select('stage'),
    title = select('heading')
  const go = select('go'),
    full = select('full'),
    copy = select('copy'),
    box = select('manual'),
    field = select('link'),
    status = select('toast')
  const menu = select('angles'),
    rightButton = select('east')
  const pi = Math.PI,
    tau = pi * 2,
    limit = 1.3
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  const turn = (v) => ((v % tau) + tau) % tau
  const delta = (b, a) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
  const read = (hash) => {
    const m = /^#look-([0-9]{1,5})_(-?[0-9]{1,5})$/.exec(hash)
    if (!m || m[0] !== hash || +m[1] > 62832 || Math.abs(+m[2]) > 13000) return null
    return [+m[1] / 10000, +m[2] / 10000]
  }
  const choices = config.angles
  let [yaw, pitch] = read(location.hash) || choices[0].slice(1)
  let canvas = stage.querySelector('canvas'),
    renderer = null,
    serial = 0,
    repaint = 0,
    tween = null,
    hold = null,
    lastMessage
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const image = new Image()
  function tell(msg, delay = 2300) {
    clearTimeout(lastMessage)
    status.textContent = msg
    if (msg && delay)
      lastMessage = setTimeout(() => {
        status.textContent = ''
      }, delay)
  }
  function basis(y = yaw, p = pitch) {
    const sy = Math.sin(y),
      cy = Math.cos(y),
      sp = Math.sin(p),
      cp = Math.cos(p)
    return [cy, 0, -sy, -sy * sp, cp, -cy * sp, -sy * cp, -sp, -cy * cp]
  }
  function tangent(aspect) {
    const vertical = aspect < 0.98 ? clamp(68 + (1 - aspect) * 39, 68, 93) : 58.67
    return Math.tan((vertical * pi) / 360)
  }
  function webgl() {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      depth: false,
      antialias: false,
      preserveDrawingBuffer: false,
      powerPreference: 'low-power',
    })
    if (!gl) return null
    const program = gl.createProgram()
    const shader = (kind, text) => {
      const item = gl.createShader(kind)
      gl.shaderSource(item, text)
      gl.compileShader(item)
      if (!gl.getShaderParameter(item, gl.COMPILE_STATUS)) throw Error('panorama shader')
      gl.attachShader(program, item)
      gl.deleteShader(item)
    }
    shader(
      gl.VERTEX_SHADER,
      '#version 300 es\nout vec2 plane;void main(){plane=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(plane,0,1);}',
    )
    shader(
      gl.FRAGMENT_SHADER,
      '#version 300 es\nprecision highp float;in vec2 plane;uniform mat3 basis;uniform vec2 frustum;uniform sampler2D hall;out vec4 result;void main(){vec3 d=normalize(basis*vec3(plane*frustum,1.));vec2 uv=vec2(0.5+atan(d.x,-d.z)*0.15915494309,acos(clamp(d.y,-1.,1.))*0.31830988618);vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=round(dx.x);dy.x-=round(dy.x);result=textureGrad(hall,uv,dx,dy);}',
    )
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('panorama link')
    gl.useProgram(program)
    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.generateMipmap(gl.TEXTURE_2D)
    if (gl.getError() !== gl.NO_ERROR) throw Error('texture')
    const axes = gl.getUniformLocation(program, 'basis'),
      edge = gl.getUniformLocation(program, 'frustum')
    canvas.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault()
      if (canvas === ev.target) fallback()
    })
    return (w, h, ratio, T, matrix) => {
      gl.viewport(0, 0, w, h)
      gl.uniformMatrix3fv(axes, false, matrix)
      gl.uniform2f(edge, T * ratio, T)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }
  function software(target = canvas) {
    const ctx = target.getContext('2d', { alpha: false })
    const map = document.createElement('canvas'),
      W = (map.width = image.naturalWidth),
      H = (map.height = image.naturalHeight)
    const m = map.getContext('2d', { willReadFrequently: true })
    m.drawImage(image, 0, 0)
    const b = m.getImageData(0, 0, W, H).data
    let frame
    return (w, h, ratio, T, arr) => {
      if (!frame || frame.width !== w || frame.height !== h) frame = ctx.createImageData(w, h)
      const out = frame.data
      const [rx, , rz, ux, uy, uz, fx, fy, fz] = arr
      let k = 0
      for (let row = 0; row < h; row++) {
        const y = (1 - ((row + 0.5) * 2) / h) * T
        const a = fx + ux * y,
          d = fy + uy * y,
          c = fz + uz * y
        for (let col = 0; col < w; col++) {
          const x = (((col + 0.5) * 2) / w - 1) * T * ratio
          const u = a + rx * x,
            v = c + rz * x
          const lon = (0.5 + Math.atan2(u, -v) / tau) * W - 0.5
          const lat = clamp((0.5 - Math.atan2(d, Math.sqrt(u * u + v * v)) / pi) * H - 0.5, 0, H - 1.001)
          const xi = Math.floor(lon),
            yi = Math.floor(lat)
          const x0 = (xi + W) % W,
            x1 = (x0 + 1) % W
          const dx = lon - xi,
            dy = lat - yi
          const p = (yi * W + x0) * 4,
            q = (yi * W + x1) * 4
          for (let i = 0; i < 3; i++) {
            const tx = b[p + i] * (1 - dx) + b[q + i] * dx
            const ty = b[p + W * 4 + i] * (1 - dx) + b[q + W * 4 + i] * dx
            out[k++] = tx * (1 - dy) + ty * dy
          }
          out[k++] = 255
        }
      }
      ctx.putImageData(frame, 0, 0)
    }
  }
  function fallback() {
    const cp = canvas.cloneNode(false)
    canvas.replaceWith(cp)
    canvas = cp
    renderer = software()
    stage.dataset.paint = 'canvas'
    paint()
  }
  function key(y = yaw, p = pitch) {
    return (Math.round(turn(y) * 10000) % 62832) + '_' + Math.round(p * 10000)
  }
  function mark() {
    return config.game + key()
  }
  function save() {
    // A copied address must match the link before the next animation frame.
    updateLinks()
    if (key() !== location.hash.slice(6)) {
      try {
        history.replaceState(history.state, '', '#look-' + key())
      } catch {}
    }
  }
  function direction(y, p) {
    let best = choices.map((row) => Math.abs(delta(row[1], y)))
    let i = best.indexOf(Math.min(...best))
    if (Math.abs(p) > 0.82 || best[i] > 0.55) i = -1
    const caption = p > 0.82 ? '地面' : p < -0.82 ? '天花' : i < 0 ? '斜角' : choices[i][0]
    return { i, caption }
  }
  function updateLinks() {
    go.href = config.launch + key()
    const { i, caption } = direction(yaw, pitch)
    if (title.textContent !== caption) title.textContent = caption
    buttons.forEach((b, z) => {
      const state = String(z === i)
      if (b.getAttribute('aria-pressed') !== state) b.setAttribute('aria-pressed', state)
    })
  }
  function paint() {
    if (!renderer) return
    const aspect = stage.clientWidth / Math.max(1, stage.clientHeight)
    const limit = stage.dataset.paint === 'canvas' ? (hold || tween ? 110000 : 560000) : 2949120
    const width = stage.clientWidth,
      height = stage.clientHeight
    if (!width || !height) return
    const factor = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(limit / (width * height)))
    const w = Math.round(width * factor),
      h = Math.round(height * factor)
    if (canvas.width !== w) canvas.width = w
    if (canvas.height !== h) canvas.height = h
    renderer(w, h, aspect, tangent(aspect), basis())
    updateLinks()
  }
  function request() {
    if (repaint || !renderer) return
    repaint = requestAnimationFrame(tick)
  }
  function tick(elapsed) {
    repaint = 0
    if (tween) {
      const t = clamp((elapsed - tween.start) / tween.length, 0, 1)
      const f = t * t * (3 - 2 * t)
      yaw = turn(tween.ay + tween.dy * f)
      pitch = tween.ap + tween.dp * f
      if (t >= 1) {
        tween = null
        save()
      } else request()
    }
    paint()
  }
  function cancel() {
    serial++
    hold = null
    tween = null
    stage.classList.remove('drag')
  }
  function seek(y, p) {
    cancel()
    const dy = delta(y, yaw),
      dp = p - pitch
    if (reduce.matches || Math.abs(dy) + Math.abs(dp) < 0.012) {
      yaw = turn(y)
      pitch = p
      save()
    } else {
      tween = { ay: yaw, ap: pitch, dy, dp, start: performance.now(), length: 360 + 140 * Math.abs(dy) }
    }
    request()
  }
  const buttons = choices.map(([name, y, p], i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.setAttribute('aria-label', '看' + name + '，数字键' + (i + 1))
    const number = document.createElement('span')
    number.textContent = '0' + (i + 1)
    number.setAttribute('aria-hidden', 'true')
    b.append(number, document.createTextNode(name))
    b.onclick = () => seek(y, p)
    menu.append(b)
    return b
  })
  rightButton.onclick = () => seek(yaw - pi / 2, pitch)
  stage.addEventListener('pointerdown', (e) => {
    if (hold || !e.isPrimary || e.button !== 0 || !renderer) return
    e.preventDefault()
    cancel()
    stage.setPointerCapture(e.pointerId)
    hold = { id: e.pointerId, x: e.clientX, y: e.clientY, ay: yaw, ap: pitch, used: false }
    stage.classList.add('drag')
  })
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerId !== hold?.id) return
    const x = e.clientX - hold.x,
      y = e.clientY - hold.y
    if (!hold.used && Math.hypot(x, y) < 3) return
    hold.used = true
    const rad = Math.min(
      0.012,
      Math.max(0.00185, (2.15 * tangent(stage.clientWidth / stage.clientHeight)) / stage.clientHeight),
    )
    yaw = turn(hold.ay + x * rad)
    pitch = clamp(hold.ap - y * rad, -limit, limit)
    request()
  })
  function release(e) {
    if (!hold || e.pointerId !== hold.id) return
    cancel()
    save()
    request()
  }
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(ev, release)
  function clean(enabled) {
    room.classList.toggle('clean', enabled)
    full.setAttribute('aria-pressed', String(enabled))
    full.title = (enabled ? '显示界面' : '隐藏界面') + ' (H)'
    full.setAttribute('aria-label', enabled ? '显示界面' : '隐藏界面')
  }
  full.onclick = () => clean(!room.classList.contains('clean'))
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || box.open || select('board').open || !renderer)
      return
    if (event.key === 'Escape' && room.classList.contains('clean')) return clean(false)
    if (event.code === 'KeyH' && !event.repeat) {
      event.preventDefault()
      clean(!room.classList.contains('clean'))
      return
    }
    if (/^[1234]$/.test(event.key)) {
      event.preventDefault()
      buttons[Number(event.key) - 1].click()
      return
    }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
    event.preventDefault()
    cancel()
    const step = event.shiftKey ? 0.026 : 0.12
    if (event.key === 'ArrowLeft') yaw = turn(yaw + step)
    if (event.key === 'ArrowRight') yaw = turn(yaw - step)
    if (event.key === 'ArrowUp') pitch = Math.max(-limit, pitch - step)
    if (event.key === 'ArrowDown') pitch = Math.min(limit, pitch + step)
    save()
    request()
  })
  window.addEventListener('resize', request)
  window.addEventListener('blur', () => {
    if (hold) {
      cancel()
      save()
      request()
    }
  })
  function applyRoute() {
    cancel()
    if (box.open) box.close()
    dismissBoard()
    ;[yaw, pitch] = read(location.hash) || choices[0].slice(1)
    updateLinks()
    request()
  }
  window.addEventListener('hashchange', applyRoute)
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) applyRoute()
  })
  go.addEventListener('click', () => {
    cancel()
    save()
  })
  copy.onclick = async () => {
    cancel()
    save()
    paint()
    const id = serial
    const url = config.share ? config.share + '#look-' + key() : mark()
    try {
      await navigator.clipboard.writeText(url)
      if (id === serial) tell('机位已复制')
    } catch {
      if (id !== serial) return
      field.value = url
      box.showModal()
      field.focus({ preventScroll: true })
      field.select()
    }
  }
  field.onclick = () => field.select()
  select('back').onclick = () => box.close()
  box.addEventListener('close', () => copy.focus({ preventScroll: true }))
  function codeFor(y, p) {
    const k = key(y, p)
    const [canonical, tilt] = k.split('_').map((v) => Number(v) * 0.0001)
    return {
      url: config.share ? config.share + '#look-' + k : config.game + k,
      name: direction(canonical, tilt).caption,
      y: canonical,
      p: tilt,
    }
  }
  const makeBoard = select('sheet')
  const dismissBoard = bindBoard({
    open: makeBoard,
    select,
    codeFor,
    message: tell,
    hold: () => {
      cancel()
      save()
      paint()
      return codeFor(yaw, pitch)
    },
    resume: () => request(),
    capture: () => {
      // Maintain a 16:9 reference independent of browser and phone screen crops.
      const target = document.createElement('canvas')
      target.width = 1088
      target.height = 612
      const draw = software(target)
      return (y, p) => {
        draw(1088, 612, 16 / 9, tangent(16 / 9), basis(y, p))
        const snapshot = document.createElement('canvas')
        snapshot.width = 1088
        snapshot.height = 612
        snapshot.getContext('2d', { alpha: false }).drawImage(target, 0, 0)
        return snapshot
      }
    },
  })
  updateLinks()
  image.onload = () => {
    if (image.width !== image.height * 2) {
      tell('全景未能打开，可以直接进入游戏。', 0)
      return
    }
    try {
      renderer = webgl()
    } catch {}
    if (!renderer) fallback()
    else {
      stage.dataset.paint = 'webgl'
      paint()
    }
    tell('')
    stage.dataset.ready = '1'
    makeBoard.disabled = false
  }
  image.onerror = () => tell('无法载入全景，可以直接进入游戏。', 0)
  image.src = config.image
})()
