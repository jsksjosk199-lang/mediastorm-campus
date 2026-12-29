// This loader is only used by docs/play. No third-party origin, telemetry,
// account, localStorage keys or service worker. Cached parts are verified
// again on each visit. A failed cache read always falls back to the network.
const manifest = __PARTS__
const boot = document.getElementById('boot')
const label = document.getElementById('load')
const route = new URL(location.protocol === 'file:' ? '../index.html' : '../', location.href)
route.hash = location.hash
route.search = location.search
const solo = () => location.replace(route.href)
const encoder = (n) => Array.from(n, (x) => x.toString(16).padStart(2, '0')).join('')
const digest = async (bytes) => encoder(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)))
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const progress = manifest.map.map(() => 0)
const saved = new Array(manifest.map.length)
const broken = new Set()
let running = false,
  clearPreview
// Let a visitor explicitly opt into walking while the verified game loads.
// This is per link, never a new preference or automatic checkpoint.
const walk = document.createElement('button')
walk.id = 'arrivalChoice'
walk.type = 'button'
// Keep the loader light. All 40 game views are already in verified part zero.
// No additional image request, visit log or page state. The still is only an
// orientation aid. The real shot can have a different aspect or light.
const preview = document.createElement('span')
preview.id = 'spotStill'
const caption = preview.appendChild(document.createElement('b'))
const stopNumber = () => {
  const m = /^#spot-([1-9]|[1-3]\d|40)$/.exec(location.hash)
  return m ? +m[1] : 0
}
function showStop() {
  const n = stopNumber()
  if (!n || n === 7 || !preview.style.backgroundImage || !boot.isConnected) {
    preview.remove()
    return
  }
  preview.style.backgroundPosition = ((n - 1) % 5) * 25 + '% ' + (Math.floor((n - 1) / 5) * 100) / 7 + '%'
  caption.textContent = '实机预览　/　' + n
  if (!preview.isConnected) boot.append(preview)
}
function prepareSheet(raw) {
  const start = raw.indexOf(10) + 1
  const end = raw.indexOf(10, start)
  if (!start || end <= start) return
  const src = new TextDecoder().decode(raw.subarray(start, end))
  if (!src.startsWith('data:image/webp;base64,')) return
  preview.style.backgroundImage = 'url("' + src + '")'
  showStop()
  performance.mark?.('campus-still')
}

function choose(enter) {
  const hash = location.hash
  showStop()
  walk.hidden = !stopNumber() || hash === '#spot-7'
  walk.setAttribute('aria-pressed', String(enter))
  const air = hash === '#spot-11' || hash === '#spot-16'
  walk.textContent = enter
    ? air
      ? '已选航拍 · 可取消'
      : '已选直接进入 · 可取消'
    : air
      ? '载好直接航拍'
      : '载好直接走进去'
  boot.dataset.walk = enter ? hash : ''
}
choose(false)
walk.onclick = () => choose(!boot.dataset.walk)
const clearWalk = () => choose(false)
window.addEventListener('hashchange', clearWalk)
const subtitle = boot.querySelector('.sceneIntro small')
const hint = boot.querySelector('.bootGuide')
subtitle.after(walk)
performance.mark?.('campus-preview')
const tools = document.createElement('div')
tools.className = 'netRepair'
const retry = document.createElement('button')
const fallback = document.createElement('a')
retry.type = 'button'
retry.textContent = '继续下载'
fallback.textContent = '打开单文件版'
fallback.href = route.href
tools.append(retry, fallback)
hint.after(tools)
tools.hidden = true
let visible = 0
function refresh() {
  const got = progress.reduce((a, b) => a + b, 0)
  const total = manifest.length
  const percent = Math.floor((got / total) * 100)
  // Bytes can go down if a transfer was incomplete. Show actual bytes,
  // not a timer. The preparation phase starts only after verification.
  if (visible === got) return
  visible = got
  label.textContent = '载入园区  ' + (got / 1e6).toFixed(1) + ' / ' + (total / 1e6).toFixed(1) + ' MB'
  boot.style.setProperty('--progress', got / total)
  boot.querySelector('.loader').setAttribute('aria-valuenow', String(percent))
}

// Never require storage to start a game. Incognito HTTP caches can evict
// individual game files after just one visit. Keep one set of public parts,
// scoped to this path and separate from saves, badges and photographs.
const cacheRoot = new URL('./', location.href)
const shelf = 'open-film-campus-parts-1:' + cacheRoot.pathname
const optional = (value, ms = 1400) => Promise.race([value, wait(ms).then(() => null)]).catch(() => null)
async function openParts() {
  try {
    if (!window.caches || !navigator.storage?.estimate) return null
    const { quota, usage } = await navigator.storage.estimate()
    if (!(quota - usage > 3 * manifest.length)) return null
    return await caches.open(shelf)
  } catch {
    return null
  }
}
let cache = null
async function accept(id, body) {
  const [name, size, length] = manifest.map[id]
  if (body.byteLength !== size || (await digest(body)) !== name) throw Error('Incomplete part')
  const stream = new Blob([body]).stream().pipeThrough(new DecompressionStream('gzip'))
  const raw = new Uint8Array(await new Response(stream).arrayBuffer())
  if (raw.byteLength !== length) throw Error('Wrong part size')
  saved[id] = raw
  if (id === 0) prepareSheet(raw)
  broken.delete(id)
  progress[id] = size
  refresh()
}
async function reuse(id) {
  if (!cache || broken.has(id)) return false
  const [name, size] = manifest.map[id]
  const key = new URL(name + '.bin', cacheRoot).href
  try {
    const entry = await optional(cache.match(key))
    if (!entry || Number(entry.headers.get('Content-Length')) !== size) return false
    const body = await optional(entry.arrayBuffer())
    if (!body) return false
    await accept(id, body)
    return true
  } catch {
    return false
  }
}
async function trimParts() {
  if (!cache) return
  const keep = new Set(manifest.map.map(([name]) => name + '.bin'))
  for (const request of await cache.keys()) {
    if (!request.url.startsWith(cacheRoot.href)) continue
    const file = request.url.slice(cacheRoot.href.length)
    if (/^[0-9a-f]{64}\.bin$/.test(file) && !keep.has(file)) await cache.delete(request)
  }
}
async function fetchPart(id, reload) {
  const [name, size] = manifest.map[id]
  const controller = new AbortController()
  let timer
  const watch = () => {
    clearTimeout(timer)
    timer = setTimeout(() => controller.abort(), 24000)
  }
  watch()
  const body = new Uint8Array(size)
  let offset = 0
  try {
    const r = await fetch(name + '.bin', {
      signal: controller.signal,
      mode: 'same-origin',
      credentials: 'omit',
      redirect: 'error',
      cache: reload ? 'reload' : 'force-cache',
    })
    if (!r.ok || !r.body) throw Error('Unavailable part')
    const reader = r.body.getReader()
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      watch()
      if (offset + value.length > size) {
        controller.abort()
        throw Error('Wrong length')
      }
      body.set(value, offset)
      offset += value.length
      progress[id] = offset
      refresh()
    }
    if (offset !== size) throw Error('Wrong length')
    await accept(id, body)
    if (cache) {
      const response = new Response(body, {
        headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(size) },
      })
      await optional(cache.put(new URL(name + '.bin', cacheRoot).href, response))
    }
  } finally {
    clearTimeout(timer)
  }
}
async function part(id) {
  if (await reuse(id)) return
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await fetchPart(id, attempt > 0 || broken.has(id))
      return
    } catch {
      progress[id] = 0
      refresh()
      broken.add(id)
      if (!navigator.onLine) break
      if (attempt < 2) await wait(440 * 2 ** attempt)
    }
  }
}

async function play() {
  label.textContent = '正在检查素材…'
  performance.mark?.('campus-parts')
  const bytes = new Uint8Array(manifest.decoded)
  let cursor = 0
  const heads = manifest.map.map(() => 0)
  for (const slot of manifest.plan.split('.')) {
    const range = parseInt(slot, 36)
    const id = range % 32,
      length = Math.floor(range / 32),
      at = heads[id]
    heads[id] += length
    bytes.set(saved[id].subarray(at, at + length), cursor)
    cursor += length
  }
  if (cursor !== bytes.byteLength) throw Error('Incomplete game')
  if (bytes.byteLength !== manifest.decoded || (await digest(bytes)) !== manifest.hash)
    throw Error('Wrong game build')
  const decoder = new TextDecoder('utf-8', { fatal: true })
  const themeStart = bytes.length - manifest.themeLength
  if (themeStart <= 0 || manifest.themeLength < 1000) throw Error('Missing stylesheet')
  const text = decoder.decode(bytes.subarray(0, themeStart))
  const theme = decoder.decode(bytes.subarray(themeStart))
  const first = text.indexOf('\n'),
    second = text.indexOf('\n', first + 1)
  if (first < 1 || second < first + 2) throw Error('No footage')
  document.getElementById('editTakes').dataset.src = text.slice(0, first)
  const tour = document.getElementById('tourSheet')
  tour.src = text.slice(first + 1, second)
  if (tour.decode) await tour.decode()
  saved.fill(null)
  trimParts().catch(() => {})
  document.getElementById('foyer').textContent = theme
  tools.remove()
  hint.hidden = false
  const done = new MutationObserver(() => {
    done.disconnect()
    clearPreview?.()
    window.removeEventListener('hashchange', clearWalk)
  })
  done.observe(document.body, { attributes: true, attributeFilter: ['data-ok'] })
  boot.removeAttribute('data-phase')
  const bar = boot.querySelector('.loader')
  for (const name of ['role', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-label'])
    bar.removeAttribute(name)
  boot.style.removeProperty('--progress')
  label.textContent = '正在布置片场…'
  const script = document.createElement('script')
  script.textContent = text.slice(second + 1)
  document.body.append(script)
}
async function begin() {
  if (running) return
  running = true
  tools.hidden = true
  hint.hidden = false
  label.textContent = saved.some(Boolean) ? '接着载入园区…' : '正在连接园区…'
  if (!cache) cache = await optional(openParts())
  const todo = manifest.map.map((_, i) => i).filter((id) => !saved[id])
  async function worker() {
    while (todo.length) {
      await part(todo.shift())
      if (!navigator.onLine && !cache) return
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker))
  const left = manifest.map.length - saved.filter(Boolean).length
  if (left) {
    label.textContent = navigator.onLine
      ? '剩余 ' + left + ' 份素材未能载入'
      : '网络已断开，进度已保留在本页'
    hint.hidden = true
    tools.hidden = false
    running = false
    return
  }
  try {
    await play()
  } catch {
    solo()
  }
}
// Let the visitor pick a view before the full model has finished loading.
// Only exact, previously rendered poses are eligible. Never approximate a
// shared lens or orientation by the "nearest" still.
function showPreview(initial, updateHint) {
  const trucks = __PICKUP_MARKS__
  const wide = __LENS_MARKS__
  const intro = boot.querySelector('.sceneIntro')
  const category = intro.querySelector('b')
  const headline = intro.querySelector('strong')
  const hints = hint.querySelectorAll('i')
  const origin = [category, headline, subtitle, ...hints]
  const background = boot.style.backgroundImage
  const leads = ['#company', '#tim-office', '#siwei-office']
  const switcher = document.createElement('nav')
  switcher.id = 'openingRole'
  switcher.setAttribute('aria-label', '经营身份')
  for (const i of [1, 2]) {
    const seat = document.createElement('button')
    seat.type = 'button'
    seat.textContent = i === 1 ? 'Tim · 定选题' : '李四维 · 谈合作'
    seat.onclick = () => {
      const url = new URL(location.href)
      url.hash = location.hash === leads[i] ? leads[0] : leads[i]
      history.replaceState(history.state, '', url)
      sync()
    }
    switcher.append(seat)
  }
  const restore = () => {
    origin.forEach((e, i) => (e.textContent = initial[i]))
    boot.classList.remove('pickupView', 'previewLenses')
    boot.style.backgroundImage = background
    delete boot.dataset.pickup
    delete boot.dataset.lens
  }
  let active
  function target(value) {
    route.hash = value
    fallback.href = route.href
  }
  function show(hasLens) {
    const poses = hasLens ? wide : trucks
    const films = hasLens ? __LENS_VIEWS__ : __PICKUP_VIEWS__
    const tray = document.createElement('div')
    tray.className = 'pickupBoard'
    const holder = document.createElement('figure')
    const img = document.createElement('img')
    img.width = hasLens ? 832 : 960
    img.height = hasLens ? 416 : 540
    img.draggable = false
    const badge = document.createElement('figcaption')
    badge.textContent = '实机预览'
    holder.append(img, badge)
    intro.before(tray)
    tray.append(holder, intro)
    category.textContent = hasLens ? '开机日　／　主楼连桥' : '开机日　／　5 号楼'
    headline.textContent = hasLens ? '同一盏灯' : '银色皮卡'
    const labels = document.createElement('nav')
    labels.setAttribute('aria-label', hasLens ? '选择试拍镜头' : '切换展车机位')
    const note = document.createElement('p')
    note.className = 'pickupNext'
    note.textContent = hasLens ? '先点 A 或 B。载入后接着用这支镜头。' : '载入后从选中的机位开始。'
    subtitle.after(labels, note)
    const buttons = poses.map((v, k) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = v[1]
      b.addEventListener('click', () => select(k, true))
      b.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
        e.preventDefault()
        const size = poses.length
        const next = (k + (e.key === 'ArrowRight' ? 1 : size - 1)) % size
        buttons[next].focus()
        select(next, true)
      })
      labels.appendChild(b)
      return b
    })
    function select(index, update) {
      const [hash, desc, tip] = poses[index]
      if (!boot.isConnected || boot.classList.contains('ready') || !tray.isConnected) return
      if (update && hash !== location.hash) {
        const next = new URL(location.href)
        next.hash = hash
        history.replaceState(history.state, '', next)
        target(hash)
      }
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)))
      img.alt = (hasLens ? '连桥上的灯 · ' : '5 号楼银色皮卡 · ') + desc + '实机预览'
      img.src = 'data:image/webp;base64,' + films[index]
      subtitle.textContent = tip
      boot.dataset[hasLens ? 'lens' : 'pickup'] = String(index)
    }
    hints[0].textContent = hasLens ? '左右键选镜头　进场按 C 保存照片' : '点选机位　　E 走进去'
    hints[1].textContent = hasLens ? '载入后可以拖动画面，继续找角度' : '选好机位，再点「走进去」'
    boot.style.backgroundImage = 'none'
    boot.classList.add('pickupView')
    if (hasLens) boot.classList.add('previewLenses')
    const retire = () => {
      labels.remove()
      note.remove()
      tray.before(intro)
      tray.remove()
      restore()
    }
    return { poses, select, retire }
  }
  // The same venue and room ids as the overhead tour. A visitor can select
  // a roof and a room without waiting for textures or entering the game.
  const mapData = __OVERVIEW__
  function roomInHash(value) {
    for (const [building, row] of mapData.entries()) {
      const [, , places, , , id] = row
      if (value === '#visit-' + id || (building === 0 && value === '#visit')) return [building, 0]
      const mark = places.findIndex((a) => a[0] === value)
      if (mark >= 0) return [building, mark]
    }
  }
  function showMap() {
    const tray = document.createElement('div')
    tray.className = 'pickupBoard loadingMap'
    const map = document.createElement('figure')
    map.setAttribute('aria-label', '三栋楼的实机鸟瞰预览')
    map.style.backgroundImage = background
    intro.before(tray)
    tray.append(map, intro)
    const nav = document.createElement('nav')
    nav.setAttribute('aria-label', '选择楼内地点')
    const note = document.createElement('p')
    note.className = 'pickupNext'
    note.setAttribute('aria-live', 'polite')
    subtitle.after(nav, note)
    category.textContent = '开机日　／　影视飓风同人'
    subtitle.textContent = '先在图上选楼，再选想去的房间。'
    hints[0].textContent = '载入后按回车走进去'
    hints[1].textContent = '载入后点「走进去」'
    let selected = 0
    function button(parent, x, k, run) {
      const b = document.createElement('button')
      b.type = 'button'
      b.addEventListener('click', () => run(k))
      b.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
        e.preventDefault()
        const children = parent.children
        const index =
          (k + children.length + (['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1)) % children.length
        children[index].focus()
        run(index)
      })
      b.textContent = x
      parent.append(b)
      return b
    }
    const roofs = mapData.map(([title, name, marks, x, y], i) => {
      const b = button(map, name, i, (k) => select(k, 0, true))
      b.setAttribute('aria-label', '选择' + title)
      b.style.left = x + '%'
      b.style.top = y + '%'
      return b
    })
    const rooms = mapData[0][2].map((a, i) => button(nav, a[1], i, (k) => select(selected, k, true)))
    function select(house, which, update) {
      if (!tray.isConnected || boot.classList.contains('ready')) return
      const [title, , marks] = mapData[house]
      const [value, room] = marks[which]
      if (update && value !== location.hash) {
        const next = new URL(location.href)
        next.hash = value
        history.replaceState(history.state, '', next)
        target(value)
      }
      selected = house
      headline.textContent = title
      for (const [i, b] of roofs.entries()) b.setAttribute('aria-pressed', String(i === house))
      for (const [i, b] of rooms.entries()) {
        b.textContent = marks[i][1]
        b.setAttribute('aria-pressed', String(i === which))
      }
      note.textContent = '载入后点「走进去」，从' + room + '开始。'
      boot.dataset.room = value.slice(1)
    }
    boot.style.backgroundImage = 'none'
    boot.classList.add('pickupView')
    return {
      poses: mapData,
      select,
      retire() {
        nav.remove()
        note.remove()
        tray.before(intro)
        tray.remove()
        delete boot.dataset.room
        restore()
      },
    }
  }
  function sync() {
    if (!boot.isConnected || boot.classList.contains('ready')) return
    target(location.hash)
    const selectedRoom = roomInHash(location.hash)
    const poses = selectedRoom ? mapData : [wide, trucks].find((p) => p.some((v) => v[0] === location.hash))
    if (poses !== active?.poses) {
      active?.retire()
      active = selectedRoom ? showMap() : poses ? show(poses === wide) : null
    }
    if (!poses) updateHint()
    const lead = leads.indexOf(location.hash)
    if (lead >= 0) {
      if (!switcher.isConnected) subtitle.after(switcher)
      Array.from(switcher.children).forEach((el, j) =>
        el.setAttribute('aria-pressed', String(lead === j + 1)),
      )
      subtitle.textContent = lead
        ? '已选，载好后直接到现场。再点可取消。'
        : '先选一个人，也可以等载好后再选。'
      hints[0].textContent = '7 / 8 切人　E 互动　Q 工作台'
      hints[1].textContent = '点左下角工牌切人，点工作台开会'
    } else switcher.remove()
    if (selectedRoom) active.select(...selectedRoom, false)
    else if (poses)
      active.select(
        poses.findIndex((v) => v[0] === location.hash),
        false,
      )
  }
  sync()
  // The game attaches its own hash handler after the network phase.
  const changes = () => {
    if (boot.isConnected && !boot.classList.contains('ready')) sync()
    else window.removeEventListener('hashchange', changes)
  }
  window.addEventListener('hashchange', changes)
  return () => window.removeEventListener('hashchange', changes)
}

if (
  !window.isSecureContext ||
  !window.crypto?.subtle ||
  !window.DecompressionStream ||
  !Blob.prototype.stream
) {
  solo()
} else {
  const bar = boot.querySelector('.loader')
  bar.setAttribute('role', 'progressbar')
  bar.setAttribute('aria-valuemin', '0')
  bar.setAttribute('aria-valuemax', '100')
  bar.setAttribute('aria-valuenow', '0')
  bar.setAttribute('aria-label', '载入园区')
  const standard = [
    ...boot.querySelectorAll('.sceneIntro b, .sceneIntro strong, .sceneIntro small, .bootGuide i'),
  ].map((n) => n.textContent)
  const updateHint = () => {
    const [a, b] = hint.querySelectorAll('i')
    const targets = [subtitle, a, b]
    const requested = stopNumber()
    const text =
      invite() ||
      (requested
        ? [__STOP_NAMES__.split('|')[requested - 1], '载入后按 E 进入', '载入后点「走进去」']
        : standard.slice(2))
    targets.forEach((el, i) => {
      if (el.textContent !== text[i]) el.textContent = text[i]
    })
  }
  function invite() {
    const place = __PHONE_MARKS__.indexOf(location.hash)
    if (place !== -1) {
      const index = (place >> 1) + 1
      return place % 2
        ? [
            '老高指给你看左起第 ' + index + ' 台。',
            '按 ' + index + ' 看特写　按 G 换镜头',
            '再点 ' + index + ' 看这台的特写',
          ]
        : [
            '左起第 ' + index + ' 台手机的机背。',
            '按 G 请老高指给你看　F 拍照',
            '点「指一指」　看它在第几台',
          ]
    }
    const take = location.hash.match(/^#four-[1-6][0-7]([AB])([0-9]{3})$/)
    return (
      {
        '#duo': ['交换相机 · 你拍 Tim，谁拍你？', 'F 快门　E 下一镜　G 换景别', '拍齐三张，点第四张'],
        '#spot-3': ['主楼中庭 · 滑梯在连桥下面', '上二楼找滑梯入口', '走进去，点滑梯旁的提示'],
        '#spot-11': [
          '园区航拍 · 从空中看三栋楼',
          '航拍时 G 去江面　J 回来　X 落地',
          '航拍时点「江面」　回程点左上角',
        ],
        '#spot-16': [
          '园区全景 · 沿马路看向水院',
          '航拍时 WASD 飞行　X 落地',
          '左手飞行　右手转向　点返航落地',
        ],
        '#spot-10': ['3 号楼 · 下沉客厅', '沿着绿台阶走到放映墙', '走进去，拖动画面看四周'],
        '#spot-9': [
          '3 号楼 · 红色连廊',
          '机位页 G 去长凳　坐好按 G 升空',
          '机位页点「去长凳」　坐好点「升空」',
        ],
        '#spot-4': ['器材区 · 选镜头', '走进去，按 G', '走进去，点相机再换镜头'],
        '#scout': [
          '六个机位，从滑梯拍到电竞房。',
          '选一张照片　空格拍摄　点下一处',
          '点照片取景　拍完点下一处',
        ],
        '#spot-8': ['5 号楼二楼，树下见。', '按 G 坐下　按 V 换镜头', '点「树下坐坐」看方凳滑出来'],
        '#spot-39': ['二楼到一楼，走滑梯。', '按 E 走进去　再按 E 坐滑梯', '点走进去　再点坐快速滑梯'],
        '#space-lounge-f00_-18578_-390_39065_15708_1580': [
          '3 号楼白沙发右边，藏着什么？',
          '向右转　V 切视角　K 显示人物',
          '向右划一下　看看沙发另一边',
        ],
        '#space-lounge-f00_-18578_-390_39065_0_1580': [
          '吧台占了整面墙。沙发在哪边？',
          '向左转　V 切视角　K 显示人物',
          '向左划一下　找白沙发',
        ],
        '#space-lounge-f00_-18578_-390_39065_62498_-270': [
          '站在吧台前，找一找白沙发。',
          '向左转　V 切视角　K 显示人物',
          '向左划一下　找白沙发',
        ],
        '#relay': [
          '当摄影师拍一张，换剪辑师找回来。',
          '左右换机位　空格拍摄　E 还卡',
          '选好机位拍摄　向右拖动滑块',
        ],
        '#glint': [
          '齐远的眼镜里，能拍到几支镜头？',
          'A、D 平移　　W 居中　　等 3 / 3 按空格',
          '左右划　　看到 3 / 3 时点快门',
        ],
        '#desk': [
          '在 5 号楼拍下剪辑师抬眼的瞬间。',
          '按 D 对准齐远　　空格拍照',
          '点齐远摇镜　　点快门拍照',
        ],
        '#spot-13': [
          '进 5 号楼，在红框镜子里找找自己。',
          '走进去　　数字键 1 至 6 换身份　　E 自拍',
          '走进去　　点头像换身份　　点自拍',
        ],
        '#spot-24': [
          '来 3 号楼吃顿饭，看看谁坐你对面。',
          '走进去　　按 E 坐下吃饭',
          '走进去　　点坐下吃饭',
        ],
        '#spot-26': [
          '在 3 号楼，和芝麻打一局乒乓球。',
          '走进去　　E 接球挑战　　空格挥拍',
          '走进去　　点接球挑战',
        ],
        '#spot-27': [
          '白球撞上乒乓球，会发生什么？',
          'V 换一杆　　走进去按 E 开局',
          '换一杆　　或走进去打台球',
        ],
        '#spot-28': [
          '3 号楼，约个同事沿长廊去健身。',
          '走进去　　E 坐下　　G 去健身区',
          '走进去　　靠窗坐一会儿　　去健身区',
        ],
        '#spot-29': [
          '第一排七台手机，老高能换多快？',
          '按 G　再按 7 和 3　再按 3 看特写',
          '点「指一指」　再点 7、3、3',
        ],
        '#spot-32': [
          '滑梯旁边开看片会，十二个同事等你入镜。',
          '走进去　E 入场　F 拍全员合影',
          '走进去　点看片会　选全员合影',
        ],
        '#spot-38': [
          '5 号楼的试衣间，左起第三间是你的。',
          '走进去　　E 试穿　　G 四人出场',
          '走进去　　试穿工作服　　四人出场',
        ],
      }[location.hash] ||
      (/^#relay-(0[1-9]|1[0-8])$/.test(location.hash) && [
        '摄影师交来一张样片，换你剪了。',
        '先看样片　 1、2、3 选片　 R 重看',
        '先看样片　 进剪辑室从三张里选',
      ]) ||
      (/^#space-[a-z0-9]+-f.*--[wvc][ab][0-9]{2}_[0-9]{2}(?:h90|h255)?$/.test(location.hash) && [
        '站在同一处，看看两支镜头差多少。',
        '1、2 换镜头　R 调机高　X 切画幅',
        '点 A、B 换镜头　拖动画面转向',
      ]) ||
      (/^#space(?:-|$)/.test(location.hash) && [
        '自己走一遍影视飓风的楼。',
        'WASD 移动　V 切视角　K 显示人物',
        '左侧移动　拖动转向　点下方切视角',
      ]) ||
      (/^#visit(?:-|$)/.test(location.hash) && [
        '一起逛影视飓风的三栋楼。',
        '拖动画面选楼　　回车进门',
        '点楼名和房间　　点走进去',
      ]) ||
      (take && Number(take[2]) <= 297
        ? [
            '5 号楼试衣间 · ' + (take[1] === 'B' ? '侧面' : '正面') + '机位',
            'R 重播　　V 切换机位　　F 留张照',
            '点继续　　拖动进度条查看每一帧',
          ]
        : null)
    )
  }
  clearPreview = showPreview(standard, updateHint)
  retry.onclick = begin
  begin()
}
