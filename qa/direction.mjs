// Everything in the walkthrough comes from the live game and its actual UI.
// A list of [start, endExclusive, description, optional camera track].
// A track interpolates [eye xyz, yaw, pitch, vertical field of view].
export const shots = [
  [
    0,
    142,
    '从中庭看向悬空滑梯',
    [-21.096, 1.467, 5.617, -0.039, -0.254, 68],
    [-20.872, 0.852, 4.637, -0.015, -0.414, 64],
  ],
  [142, 257, '二楼走到滑梯口，出现 E 提示'],
  [257, 497, '按 E，乘滑梯到一层'],
  [
    497,
    604,
    '下层看滑梯和连桥',
    [-21.919, 0.642, -3.637, -2.556, -0.356, 62],
    [-21.289, 1.237, -3.63, -2.627, -0.289, 64],
  ],
  [
    604,
    692,
    '玻璃楼梯与木阶',
    [-10.616, 1.337, 13.6, 1.3, -0.129, 68],
    [-11.809, 1.487, 13.58, 1.209, -0.162, 64],
  ],
  [692, 815, '打开内置视频机位，查看主楼'],
  [
    815,
    984,
    '航拍厂房和庭院',
    [-64.118, 76, 87.967, -0.686, 0.768, 37],
    [-56.134, 82.879, 82.222, -0.623, 0.748, 43.8],
  ],
  [984, 1107, '步行穿过主楼感应门'],
  [
    1107,
    1248,
    '发光的木楼梯',
    [-10.637, 1.473, 13.44, 1.457, -0.019, 51],
    [-13.679, 1.141, 13.441, 1.581, -0.138, 47],
  ],
  [
    1248,
    1386,
    '绕过红色展车',
    [-12.317, 1.071, 10.77, 0.391, 0.068, 53],
    [-11.562, 0.677, 9.815, 0.664, 0.009, 49],
  ],
  [
    1386,
    1432,
    '器材间的机身和镜头',
    [-15.228, 1.451, -3.49, -1.06, 0.057, 56],
    [-14.476, 1.471, -3.853, -1.074, 0.033, 51],
  ],
  [
    1432,
    1486,
    '走近定焦镜头柜，柜门滑开',
    [-12.344, 1.483, -8.755, -1.838, 0.057, 44],
    [-11.119, 1.448, -8.626, -1.946, 0.071, 39],
  ],
  [
    1486,
    1544,
    '圆窗陈列墙',
    [-10.129, 1.392, -11.818, 0.412, 0.042, 58],
    [-10.284, 1.499, -11.941, 0.45, 0.057, 56],
  ],
  [1544, 1617, '走到制片身边'],
  [1617, 1707, '对话和追问'],
  [1707, 1784, '选择《片场的一天》'],
  [1784, 1850, '换摄影师'],
  [1850, 1921, '在镜头工作台装上广角镜头'],
  [1921, 2048, '拍摄主楼门头'],
  [2048, 2154, '演播间校准色温和功率'],
  [2154, 2217, '拍演播间'],
  [
    2217,
    2296,
    '从三号楼门口走向客厅',
    [-6.944, 1.414, 44.361, -0.035, -0.033, 67.45],
    [-7.577, 1.476, 42.7, 0.208, -0.011, 65],
  ],
  [2296, 2439, '拍下沉客厅和放映屏'],
  [2439, 2568, '通告单上的三个镜头'],
  [
    2568,
    2668,
    '五号楼门口',
    [2.54, 1.58, 13.148, -1.385, -0.116, 58.2],
    [3.8, 1.37, 13.309, -1.273, -0.075, 63],
  ],
  [
    2668,
    2752,
    '天窗和产品部',
    [19.458, 5.754, 8.185, 0, -0.126, 54.1],
    [19.488, 5.963, 6.697, -0.009, -0.123, 55.31],
  ],
  [
    2752,
    2861,
    '银色皮卡旁的红色圆镜',
    [15.433, 1.63, 12.185, 2.708, 0.153, 52.63],
    [13.976, 1.589, 12.084, 2.528, 0.106, 51],
  ],
  [2861, 3039, '按 E 对着圆镜自拍'],
  [
    3039,
    3115,
    '进入五号楼剪辑工位，切换剪辑师',
    [26.437, 1.278, -8.552, -2.475, 0.072, 43.59],
    [27.242, 1.313, -8.348, -2.363, 0.126, 39],
  ],
  [3115, 3262, '镜头换位、调色和成片'],
  [3262, 3459, '三号楼放映屏'],
  [3459, 3553, '换成飞手'],
  [3553, 3651, '从园区上空继续升高'],
  [3651, 3864, '使用航拍的环绕模式'],
  [
    3864,
    3970,
    '傍晚的水院',
    [0.53, 1.431, 8.613, 0.046, -0.147, 59],
    [-0.51, 1.578, 7.078, 0.011, -0.111, 57],
  ],
  [3970, 4105, '用地图找下一站'],
  [
    4105,
    4207,
    '开灯的红色跑车和主楼大厅',
    [-10.477, 1.483, 14.012, 1.057, -0.091, 64],
    [-11.21, 1.439, 13.667, 0.923, -0.086, 60],
  ],
  [
    4207,
    4500,
    '片尾停在亮起的门头',
    [-2.573, 1.318, 16.9, 0.706, -0.035, 53],
    [-1.972, 1.416, 16.344, 0.653, -0.059, 50],
  ],
]

export function install({ shots, width = 1920, height = 1080, quality = 2 }) {
  if (!window.game?.manual) throw Error('Requires the development build in fixed-step mode')
  const G = game,
    D = debugGame,
    A = G.state,
    dt = 1 / 60
  const { places, briefs } = D
  G.setQuality(quality)
  G.p.settings.volume = 0.94
  G.p.settings.music = false
  G.p.settings.sound = true
  G.p.settings.show = false
  const audio = new OfflineAudioContext(2, 48000 * 75, 48000)
  G.sound = new G.sound.constructor(G.p.settings, audio)
  const events = []
  let last = -1,
    current = 0
  G.sound.record = (...v) => events.push([current, ...v])
  const timer = window.setTimeout.bind(window),
    cancel = window.clearTimeout.bind(window)
  // Keep UI animation and disappearing hints on the same clock as the simulation.
  const timeouts = new Map()
  let clock = 0,
    serial = -1000
  window.setTimeout = (fn, ms, ...args) => {
    if (ms < 25 || !ms || typeof fn !== 'function') return timer(fn, ms, ...args)
    timeouts.set(--serial, { at: clock + ms, run: () => fn(...args) })
    return serial
  }
  window.clearTimeout = (n) => {
    if (n < -1000) timeouts.delete(n)
    else cancel(n)
  }
  const animStart = new WeakMap()
  const advanceCSS = () => {
    for (let anim of document.getAnimations()) {
      if (!animStart.has(anim)) {
        anim.pause()
        animStart.set(anim, clock)
      }
      anim.currentTime = clock - animStart.get(anim)
    }
  }
  const realDraw = G.draw.bind(G)
  let render = true
  G.draw = (...a) => {
    if (render) return realDraw(...a)
  }
  const keep = G.hud.sync.bind(G.hud)
  const hud = (on) => {
    G.p.settings.show = on
    keep()
  }
  const at = (pos, mode = 1) => {
    if (G.flight) G.flight = null
    if (G.mode !== 'play') G.close()
    A.mode = mode
    if (!G.warp(pos)) throw Error('Unreachable mark ' + current + ' ' + JSON.stringify(pos))
    keep()
  }
  const action = async (act, expected) => {
    await G.action(act)
    if (expected && G.mode !== expected)
      throw Error([current, act, expected, G.mode, G.nearPin()?.id].join(' / '))
    events.push([current, act, G.mode])
  }
  const check = (condition, why) => {
    if (!condition) throw Error('Frame ' + current + ' ' + why)
  }
  const down = (k) => G.input.keys.add(k),
    up = (k) => G.input.keys.delete(k)
  const straight = (t) => t * t * (3 - 2 * t) * 0.41 + 0.59 * t
  const rail = (n) => {
    const i = shots.findIndex(([a, b]) => a <= n && n < b)
    const [a, b, , from, to] = shots[i]
    if (!from) {
      G.scriptView = null
      return
    }
    const t = straight((n - a) / (b - a))
    const [x, y, z, yaw, pitch, fov] = from.map((v, j) => v + (to[j] - v) * t)
    G.scriptView = { x, y, z, yaw, pitch, fov }
  }
  const tick = async (n, paint) => {
    render = paint
    clock = (n * 1000) / 60
    current = n
    G.sound.at = n * dt
    for (let [id, task] of timeouts)
      if (task.at <= clock) {
        timeouts.delete(id)
        task.run()
      }
    rail(n)
    switch (n) {
      case 0:
        at(places[2])
        hud(false)
        break
      case 142:
        at({ x: -18.326, z: 6.642, y: 4.5, yaw: 0, pitch: 0.145 }, 0)
        hud(true)
        break
      case 158:
        down('KeyW')
        break
      case 194:
        up('KeyW')
        break
      case 251:
        check(G.nearPin()?.id === 's20', 'missing slide action ' + G.nearPin()?.id)
        break
      case 257:
        await action('interact')
        check(G.trip?.slide, 'ride did not start')
        events.push([n, 'duration', G.trip.duration])
        break
      case 496:
        check(!G.trip && G.p.slideRides === 1, 'ride not finished')
        break
      case 497:
        document.getElementById('toast').hidden = true
        hud(false)
        at(places[2])
        break
      case 604:
        at(places[1])
        break
      case 692:
        hud(true)
        at(places[0])
        await action('stations', 'stops')
        break
      case 815:
        await action('close', 'play')
        hud(false)
        break
      case 984:
        at({ x: -3.681, z: 14.232, yaw: 1.334, pitch: -0.034 })
        down('KeyW')
        break
      case 1107:
        up('KeyW')
        at(places[1])
        break
      case 1248:
        at(places[1])
        break
      case 1386:
        at(places[3])
        break
      case 1432:
        at({ x: -12.328, z: -8.382, yaw: -1.57, pitch: 0.133 })
        down('KeyW')
        break
      case 1459:
        up('KeyW')
        break
      case 1544:
        at(places[0])
        hud(true)
        break
      case 1617:
        await action('interact', 'chat')
        break
      case 1668:
        await action('ask', 'chat')
        break
      case 1707:
        await action('talkNext', 'brief')
        break
      case 1750:
        await action('briefPick:0', 'project')
        break
      case 1784:
        await action('roles', 'roles')
        break
      case 1824:
        await action('role:2', 'play')
        break
      case 1850:
        render = true
        at(briefs[0].targets[0].view)
        await action('lens', 'lens')
        break
      case 1857:
        await action('rigView:detach', 'lens')
        break
      case 1876:
        render = true
        await action('tryLens:24', 'lens')
        break
      case 1921:
        await action('lensEquip', 'photo')
        break
      case 1981:
        render = true
        await action('shutter', 'photo')
        check(G.p.shots[0], 'opening not photographed')
        break
      case 2048:
        await action('advance:warp', 'light')
        break
      case 2098:
        await action('lightAuto', 'light')
        break
      case 2134:
        await action('lightDone', 'lit')
        break
      case 2154:
        await action('take:1', 'photo')
        break
      case 2187:
        render = true
        await action('shutter', 'photo')
        check(G.p.shots[1], 'stage not photographed')
        break
      case 2217:
        at(D.stops[8].view)
        hud(false)
        break
      case 2296:
        hud(true)
        await action('take:2', 'photo')
        break
      case 2374:
        render = true
        await action('shutter', 'photo')
        check(G.p.shots.every(Boolean), 'living room not photographed')
        break
      case 2439:
        await action('project', 'project')
        break
      case 2568:
        at(places[6])
        hud(false)
        break
      case 2668:
        at(places[8])
        break
      case 2752:
        at(D.stops[6].view)
        break
      case 2861:
        at(D.stops[12].view)
        hud(true)
        break
      case 2889:
        await action('interact', 'photo')
        break
      case 2976:
        render = true
        await action('shutter', 'photo')
        check(G.p.album.length === 4, 'missing selfie')
        break
      case 3039:
        at(D.stops[14].view)
        await action('role:5', 'play')
        break
      case 3115:
        await action('advance:warp', 'edit')
        break
      case 3159:
        await action('right:0', 'edit')
        break
      case 3194:
        await action('grade:1', 'edit')
        break
      case 3224:
        await action('cut', 'cut')
        check(G.p.cut && G.p.films[0].ids[0] === G.p.shots[1], 'edit order')
        break
      case 3262:
        await action('advance:warp', 'film')
        for (let i = 0; i < 150 && !G.screening; i++) await new Promise((r) => timer(r, 10))
        check(!!G.screening, 'screen could not initialize')
        break
      case 3459:
        at(places[9])
        await action('roles', 'roles')
        break
      case 3514:
        await action('role:4', 'play')
        break
      case 3553:
        await action('ability', 'play')
        check(!!G.flight, 'drone')
        break
      case 3571:
        down('Space')
        break
      case 3646:
        up('Space')
        break
      case 3651:
        await action('fly:orbit', 'play')
        check(!!G.flight.orbit, 'drone orbit')
        break
      case 3815:
        hud(false)
        break
      case 3864:
        at(places[12])
        G.changeDay(1)
        break
      case 3970:
        hud(true)
        await action('map', 'map')
        break
      case 4105:
        at(places[1])
        hud(false)
        G.changeDay(2)
        G.p.lightOn = true
        G.sound.play('switch')
        break
      case 4207:
        at(places[0])
        G.changeDay(1)
        break
    }
    if (n >= 1544 && n < 1617) {
      const s = straight((n - 1544) / 73)
      A.yaw = 0.66 - 0.053 * s
      A.pitch = -0.046 + 0.096 * s
    }
    if (n >= 3571 && n < 3646 && G.flight) G.flight.pitch = 0.593 + 0.136 * straight((n - 3571) / 75)
    G.redraw = paint
    G.frame(dt, dt)
    advanceCSS()
  }
  const playTo = async (target, paint = true) => {
    if (target <= last) throw Error('Only forward playback')
    while (last < target) {
      last++
      try {
        await tick(last, paint && last === target)
      } catch (e) {
        throw Error(
          e.message +
            ' [mode ' +
            G.mode +
            ' at ' +
            [A.x, A.y, A.z].map((v) => v.toFixed(2)).join(',') +
            ']',
        )
      }
    }
    return [last, G.mode, A.role, G.trip?.name || G.nearPin()?.id || '', G.p.album.length]
  }
  const report = () => ({
    events,
    slides: G.p.slideRides,
    order: G.p.films[0]?.ids.map((id) => G.p.album.find((o) => o.id === id)?.area),
    shots: G.p.album.map((s) => [s.area, s.lens, s.target]),
    role: A.role,
  })
  let channels
  const mix = async () => {
    const data = await audio.startRendering()
    channels = [data.getChannelData(0), data.getChannelData(1)]
    return data.length
  }
  const part = ([start, length]) => {
    const data = new Int16Array(length * 2)
    for (let j = 0; j < length; j++)
      for (let i = 0; i < 2; i++)
        data[2 * j + i] = Math.round(Math.max(-1, Math.min(1, channels[i][j + start])) * 32767)
    const bytes = new Uint8Array(data.buffer)
    let s = ''
    for (let i = 0; i < bytes.length; i += 24576) s += String.fromCharCode(...bytes.subarray(i, i + 24576))
    return btoa(s)
  }
  window.take = { playTo, report, mix, part }
}
