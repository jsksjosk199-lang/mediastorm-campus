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
let running = false
const subtitle = boot.querySelector('.sceneIntro small')
const hint = boot.querySelector('.bootGuide')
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
  const bytes = new Uint8Array(manifest.decoded)
  let cursor = 0
  for (const [id, at, length] of manifest.plan) {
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
// Three camera positions from one playable lap. A hash changes the
// starting composition only. The game handles walking and saves on entry.
function viewPickup() {
  const poses = __PICKUP_MARKS__
  const opening = poses.findIndex((a) => a[0] === location.hash)
  if (opening < 0) return
  const films = __PICKUP_VIEWS__
  const intro = boot.querySelector('.sceneIntro')
  const tray = document.createElement('div')
  tray.className = 'pickupBoard'
  intro.before(tray)
  const holder = document.createElement('figure')
  const img = document.createElement('img')
  img.alt = '银色展车'
  img.width = 960
  img.height = 540
  img.draggable = false
  const badge = document.createElement('figcaption')
  badge.textContent = '实机预览'
  holder.append(img, badge)
  tray.append(holder, intro)
  intro.querySelector('b').textContent = '开机日　／　5 号楼'
  intro.querySelector('strong').textContent = '银色皮卡'
  const labels = document.createElement('nav')
  labels.setAttribute('aria-label', '切换展车机位')
  const note = document.createElement('p')
  note.className = 'pickupNext'
  note.textContent = '载入后从选中的机位开始。'
  subtitle.after(labels, note)
  const buttons = poses.map((v, k) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = v[1]
    b.addEventListener('click', () => select(k, true))
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      const next = (k + (e.key === 'ArrowRight' ? 1 : 2)) % 3
      buttons[next].focus()
      select(next, true)
    })
    labels.appendChild(b)
    return b
  })
  function select(index, update) {
    const [hash, desc, tip] = poses[index]
    if (boot.classList.contains('ready')) return
    if (update && hash !== location.hash) {
      const next = new URL(location.href)
      next.hash = hash
      history.replaceState(history.state, '', next)
      route.hash = hash
      fallback.href = route.href
    }
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)))
    img.alt = '5 号楼银色皮卡 · ' + desc + '实机预览'
    img.src = 'data:image/webp;base64,' + films[index]
    subtitle.textContent = tip
    boot.dataset.pickup = String(index)
  }
  select(opening, false)
  const hints = hint.querySelectorAll('i')
  hints[0].textContent = '点选机位　　E 走进去'
  hints[1].textContent = '选好机位，再点「走进去」'
  boot.style.backgroundImage = 'none'
  boot.classList.add('pickupView')
  // If another link in this document takes over, never keep a stale view.
  window.addEventListener('hashchange', () => {
    if (!boot.isConnected) return
    const k = poses.findIndex((a) => a[0] === location.hash)
    if (k < 0) return
    route.hash = location.hash
    fallback.href = route.href
    select(k, false)
  })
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
  const take = location.hash.match(/^#four-[1-6][0-7]([AB])([0-9]{3})$/)
  const invitation =
    {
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
      '#desk': ['在 5 号楼拍下剪辑师抬眼的瞬间。', '按 D 对准齐远　　空格拍照', '点齐远摇镜　　点快门拍照'],
      '#spot-13': [
        '进 5 号楼，在红框镜子里找找自己。',
        '走进去　　数字键 1 至 6 换身份　　E 自拍',
        '走进去　　点头像换身份　　点自拍',
      ],
      '#spot-24': ['来 3 号楼吃顿饭，看看谁坐你对面。', '走进去　　按 E 坐下吃饭', '走进去　　点坐下吃饭'],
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
        '第一排七台旧手机，你用过哪台？',
        '数字键 1 到 7 选手机　F 拍照',
        '点一台看机背　再点一次退回整排',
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
  if (invitation) {
    const [a, b] = hint.querySelectorAll('i')
    subtitle.textContent = invitation[0]
    a.textContent = invitation[1]
    b.textContent = invitation[2]
  }
  viewPickup()
  retry.onclick = begin
  begin()
}
