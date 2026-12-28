;(() => {
  'use strict'
  const shots = window.__SET,
    by = (id) => document.getElementById(id)
  const all = (q) => Array.from(document.querySelectorAll(q))
  const names = ['双人', '阿禾', '林渡'],
    scenes = { sofa: '白沙发', bar: '吧台' },
    aspect = { wide: '16:9', vertical: '9:16' }
  const temp = matchMedia('(orientation:portrait) and (max-width:760px)')
  const board = by('dialog')
  let room = 'sofa',
    dir = temp.matches ? 'vertical' : 'wide',
    at = 0,
    serial = 0,
    active = 0,
    touch = null,
    toast
  const images = new Map()
  const load = (k) => {
    const id = room + '-' + dir + '-' + k
    if (!images.has(id)) {
      const el = new Image()
      el.decoding = 'sync'
      el.src = shots.items[id].url
      images.set(id, el)
    }
    return images.get(id)
  }
  const picks = () => [0, 1, 2].map((k) => shots.items[room + '-' + dir + '-' + k])
  const mark = (selector, key, id) =>
    all(selector).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[key] === String(id))))
  function text(ctx, s, x, y, size, align = 'left', color = '#172427', weight = 600, maxW = 2400) {
    ctx.font = weight + ' ' + size + 'px "Microsoft YaHei","PingFang SC","Segoe UI",sans-serif'
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    if (ctx.measureText(s).width > maxW * 1.018) throw Error('字行超宽')
    ctx.fillText(s, x, y, maxW)
  }
  function rect(ctx, x, y, w, h, color, r = 0) {
    ctx.fillStyle = color
    if (!r) ctx.fillRect(x, y, w, h)
    else {
      ctx.beginPath()
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r)
      else ctx.rect(x, y, w, h)
      ctx.fill()
    }
  }
  function row(ctx, x, y, w, h, list, selected, print = false) {
    ctx.save()
    ctx.translate(x, y)
    const factor = Math.min(w / 840, h / 410)
    ctx.translate((w - factor * 840) / 2, (h - factor * 410) / 2)
    ctx.scale(factor, factor)
    const cream = print ? '#162629' : '#eef3ed',
      teal = print ? '#2a6c64' : '#93dace',
      sun = print ? '#ae521e' : '#ffb75f'
    const inactive = print ? '#536b68' : '#83969b'
    const line = (a, b, tone, width = 2, dash = []) => {
      ctx.beginPath()
      ctx.strokeStyle = tone
      ctx.lineWidth = width
      ctx.setLineDash(dash)
      ctx.moveTo(...a)
      ctx.lineTo(...b)
      ctx.stroke()
      ctx.setLineDash([])
    }
    const eyes = list[0].actors.map((k) => k.eye)
    const mid = [(eyes[0][0] + eyes[1][0]) / 2, (eyes[0][2] + eyes[1][2]) / 2]
    const forward = list[0].normal
    const travel = (p) => [
      (p[0] - mid[0]) * forward[2] - (p[2] - mid[1]) * forward[0],
      (p[0] - mid[0]) * forward[0] + (p[2] - mid[1]) * forward[2],
    ]
    const local = list.map((a) => travel(a.place))
    const s = Math.min(
      232 / Math.max(...local.map((z) => z[1])),
      326 / Math.max(...local.map((z) => Math.abs(z[0])), 1),
    )
    const project = (p) => {
      const [u, v] = travel(p)
      return [420 + u * s, 70 + v * s]
    }
    const head = eyes.map(project)
    line([80, 70], [760, 70], inactive, 2.5, [9, 10])
    const order = selected === null ? [1, 2, 0] : [0, 1, 2].filter((k) => k !== selected).concat([selected])
    for (const i of order) {
      const c = list[i],
        f = project(c.place)
      const color = selected === i ? sun : inactive
      const targets = i === 0 ? head : [head[i - 1]]
      ctx.globalAlpha = i === selected ? 0.9 : print ? 0.83 : 0.54
      for (const q of targets) line(f, q, color, i === selected ? 4.5 : 2.5, i === selected ? [] : [9, 6])
      ctx.globalAlpha = 1
    }
    for (let i = 0; i < 2; i++) {
      const [px, py] = head[i]
      ctx.fillStyle = teal
      ctx.beginPath()
      ctx.arc(px, py, 14, 0, 2 * Math.PI)
      ctx.fill()
      text(ctx, names[i + 1], px + (i ? 31 : -31), py - 34, 29, i ? 'left' : 'right', cream, 600, 101)
    }
    for (let i of order) {
      const [px, py] = project(list[i].place)
      const pen = selected === i ? sun : print ? inactive : cream
      const off = i === 1 ? 55 : i === 2 ? -55 : 0
      const target = i ? head[i - 1] : [420, 70]
      ctx.save()
      ctx.translate(px, py)
      ctx.rotate(Math.atan2(target[0] - px, py - target[1]))
      rect(ctx, -21, -11, 42, 27, pen, 5)
      rect(ctx, -10, -19, 20, 10, pen, 3)
      ctx.restore()
      const outer = off && Math.abs(px - 420) < 165
      text(ctx, '0' + (i + 1), px + (outer ? off : 0), py + (outer ? 47 : 50), 32, 'center', pen, 710, 85)
    }
    ctx.restore()
  }
  const tell = (s) => {
    clearTimeout(toast)
    by('note').textContent = s
    toast = setTimeout(() => {
      by('note').textContent = ''
    }, 2900)
  }
  function stop() {
    clearTimeout(active)
    active = 0
    by('sequence').querySelector('span').textContent = '切一遍'
    by('sequence').setAttribute('aria-label', '依次试放三个镜头')
    by('sequence').querySelector('path').setAttribute('d', 'M5 3l15 9-15 9Z')
  }
  function change(reset = true) {
    serial++
    if (reset) stop()
    const cards = picks()
    if (by('textLink').open) by('textLink').close()
    const pic = cards[at]
    if (board.open) board.close()
    by('print').removeAttribute('src')
    by('download').removeAttribute('href')
    by('save').disabled = false
    document.documentElement.classList.toggle('portrait', dir === 'vertical')
    mark('[data-scene]', 'scene', room)
    mark('[data-frame]', 'frame', dir)
    mark('nav button', 'index', at)
    by('stamp').textContent = '0' + (at + 1)
    by('who').textContent = ['双人全景', '阿禾说话', '林渡在听'][at]
    by('focal').textContent = pic.mm + ' mm'
    by('hero').src = load(at).src
    by('hero').alt = scenes[room] + ' · ' + by('who').textContent + ' · ' + aspect[dir]
    by('attention').textContent = [
      room === 'bar'
        ? '给吧台前摆上两把椅子。把中间的柱子留在两人之间。'
        : '两人分坐转角的两边。按 2 和 3，看看窗户和银幕分别落在谁身后。',
      '阿禾抬手，画面右边留给她看过去的方向。',
      '反打到林渡，镜头留在谈话轴线的同一边。他朝画面左边看。',
    ][at]
    const strip = all('nav button img')
    strip.forEach((z, j) => {
      if (z.src !== load(j).src) z.src = load(j).src
    })
    by('back').href = shots.rooms[room]
    by('back').title = shots.portable ? '打开同目录的离线游戏' : '打开在线同人游戏'
    rowView(at, cards)
    by('monitor').dataset.current = room + '-' + dir + '-' + at
    if (reset) commitPose()
  }
  function rowView(index, cards) {
    const ctx = by('plan').getContext('2d')
    ctx.clearRect(0, 0, 840, 410)
    row(ctx, 0, 0, 840, 410, cards, index)
  }
  const address = () => '#' + room + '-' + dir + '-' + (at + 1)
  function commitPose() {
    if (location.hash === address()) return
    try {
      history.replaceState(history.state, '', address())
    } catch {}
  }
  function readRoute() {
    const m = /^#(sofa|bar)-(wide|vertical)-([123])$/.exec(location.hash)
    if (m && m[0] === location.hash) {
      room = m[1]
      dir = m[2]
      at = Number(m[3]) - 1
    } else {
      room = 'sofa'
      dir = temp.matches ? 'vertical' : 'wide'
      at = 0
    }
    change()
  }
  window.addEventListener('hashchange', readRoute)
  window.addEventListener('pageshow', (ev) => {
    if (ev.persisted) readRoute()
  })
  by('copyLink').onclick = async () => {
    stop()
    commitPose()
    by('save').disabled = false
    const token = ++serial,
      key = address(),
      url = shots.share + key
    try {
      await navigator.clipboard.writeText(url)
      if (serial === token && key === address()) tell('机位已复制，对方可联网打开')
    } catch {
      if (token !== serial || key !== address() || board.open) return
      const input = by('linkValue')
      input.value = url
      by('textLink').showModal()
      input.focus({ preventScroll: true })
      input.select()
    }
  }
  by('linkValue').onclick = () => by('linkValue').select()
  by('dismissLink').onclick = () => by('textLink').close()
  by('textLink').addEventListener('close', () => by('copyLink').focus({ preventScroll: true }))
  function select(k) {
    at = (k + 3) % 3
    change()
  }
  function sequence() {
    if (active) {
      stop()
      return
    }
    const play = (i) => {
      at = i
      change(false)
      commitPose()
      active = setTimeout(() => {
        if (i < 2) play(i + 1)
        else stop()
      }, [1800, 2100, 1600][i])
    }
    by('sequence').querySelector('span').textContent = '停在这'
    by('sequence').setAttribute('aria-label', '停在当前画面')
    by('sequence').querySelector('path').setAttribute('d', 'M8 4v16M16 4v16')
    play(0)
  }
  for (const el of all('[data-scene]'))
    el.onclick = () => {
      room = el.dataset.scene
      change()
    }
  for (const el of all('[data-frame]'))
    el.onclick = () => {
      dir = el.dataset.frame
      change()
    }
  for (const el of all('[data-index]')) el.onclick = () => select(+el.dataset.index)
  by('sequence').onclick = sequence
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
  })
  window.addEventListener('pagehide', stop)
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || board.open || by('textLink').open || e.repeat) return
    if (['1', '2', '3'].includes(e.key)) {
      select(+e.key - 1)
      e.preventDefault()
    }
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      select(at + (e.key === 'ArrowRight' ? 1 : -1))
      e.preventDefault()
    }
  })
  const screen = by('monitor')
  screen.addEventListener('pointerdown', (e) => {
    if (e.isPrimary) {
      touch = { x: e.clientX, y: e.clientY, id: e.pointerId }
      screen.setPointerCapture?.(e.pointerId)
    }
  })
  screen.addEventListener('pointercancel', () => {
    touch = null
  })
  screen.addEventListener('pointerup', (e) => {
    if (touch && touch.id === e.pointerId) {
      const x = e.clientX - touch.x,
        y = e.clientY - touch.y
      if (Math.abs(x) > 43 && Math.abs(x) > Math.abs(y) * 1.2) select(at + (x > 0 ? -1 : 1))
      touch = null
    }
  })
  function printSheet(images) {
    const vertical = dir === 'vertical',
      cards = picks()
    const sheet = document.createElement('canvas')
    sheet.width = 1920
    sheet.height = vertical ? 1910 : 1808
    const ctx = sheet.getContext('2d', { alpha: false })
    const navy = '#122427',
      warm = '#ffbb65',
      paper = '#f7f4e9',
      sea = '#2a6762'
    const fill = (...p) => rect(ctx, ...p),
      say = (...p) => text(ctx, ...p)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    fill(0, 0, sheet.width, sheet.height, paper)
    fill(0, 0, sheet.width, 168, navy)
    fill(58, 53, 12, 62, warm)
    say('3 号楼   /   ' + scenes[room], 98, 86, 59, 'left', paper, 700, 850)
    say('双人访谈     ' + aspect[dir], 1852, 87, 43, 'right', paper, 670, 670)
    const draw = (i, x, y, width) => {
      const height = width * (vertical ? 16 / 9 : 9 / 16)
      ctx.drawImage(images[i], x, y, width, height)
      const cy = y + height + 49
      fill(x, cy - 25, 69, 50, i === 0 ? navy : warm)
      say('0' + (i + 1), x + 34, cy, 32, 'center', i === 0 ? paper : navy, 700, 66)
      say(['两人同框', '阿禾说话', '林渡在听'][i], x + 91, cy, 35, 'left', navy, 690, 203)
      say(cards[i].mm + ' mm', x + width, cy, 34, 'right', sea, 650, 176)
    }
    const paragraph = vertical ? 1367 : 503
    const words = vertical ? 848 : 1252
    if (vertical) {
      for (const [j, x] of [60, 672, 1284].entries()) draw(j, x, 224, 576)
      fill(60, paragraph, 1800, 2, '#bccdc7')
      row(ctx, 60, 1390, 720, 366, cards, null, true)
    } else {
      draw(0, 60, 219, 1152)
      draw(1, 60, 996, 884)
      draw(2, 976, 996, 884)
      row(ctx, 1240, 210, 620, 308, cards, null, true)
      fill(60, 959, 1800, 2, '#bccdc7')
    }
    const top = vertical ? 1452 : 589
    say('看向哪边？', words, top, 44, 'left', navy, 720, 530)
    const lines = [
      '先看两个人。阿禾说话时看向右边，',
      '切到林渡，留出他看向左边的位置。',
      room === 'sofa' ? '两人分坐在转角的两边。' : '吧台前的两把椅子为试摆。',
    ]
    lines.forEach((s, i) =>
      say(s, words, top + 98 + 62 * i, 34, 'left', i === 2 ? sea : navy, 550, vertical ? 884 : 609),
    )
    const py = sheet.height - 116
    fill(0, py, 1920, 116, navy)
    say('开机日   /   影视飓风非官方同人游戏', 60, py + 59, 33, 'left', paper, 650, 766)
    say('虚构角色与布景预演。尺寸为游戏估算，实拍请到场确认。', 1855, py + 59, 30, 'right', paper, 510, 984)
    return sheet.toDataURL('image/jpeg', 0.966)
  }
  by('save').onclick = async () => {
    stop()
    const token = ++serial
    by('save').disabled = true
    try {
      const ims = [0, 1, 2].map(load)
      await Promise.all(ims.map((img) => img.decode()))
      if (token !== serial) return
      const url = printSheet(ims)
      by('print').src = url
      await by('print').decode()
      if (token !== serial) return
      const link = by('download')
      link.href = url
      link.download =
        '开机日-3号楼-' + scenes[room] + '-双人访谈-' + (dir === 'wide' ? '横版' : '竖版') + '.jpg'
      by('heading').textContent = scenes[room] + '  /  ' + aspect[dir] + ' 机位单'
      board.showModal()
      link.focus({ preventScroll: true })
    } catch (err) {
      if (token === serial) {
        console.error(err.message)
        tell('图像生成失败，请关闭此页后重开。')
      }
    } finally {
      if (serial === token) by('save').disabled = false
    }
  }
  by('dismiss').onclick = () => board.close()
  board.addEventListener('close', () => {
    by('save').focus({ preventScroll: true })
  })
  readRoute()
})()
