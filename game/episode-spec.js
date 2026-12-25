// The negative is a short, bounded camera move. Keep it portable between
// the single-file build and Pages. Every exposure is rerendered from the 3D
// scene, never stored as a sequence of JPEGs in localStorage.
export const epTitle = '把摩天轮装进镜头里'
export const frameRate = 24,
  sourceSeconds = 5,
  sourceFrames = sourceSeconds * frameRate
export const hz = 12,
  channels = 4,
  points = sourceSeconds * hz + 1
export const shots = [
  {
    tag: 'A',
    title: '进主楼',
    note: '红廊门头与展车',
    crew: 2,
    role: 2,
    spot: 23,
    place: 1,
    rig: '稳定器',
  },
  {
    tag: 'B',
    title: '光圈开合',
    note: '拍清叶片转动',
    crew: 7,
    role: 2,
    spot: 22,
    place: 3,
    rig: '微距滑轨',
  },
  {
    tag: 'C',
    title: '从轮轴拉远',
    note: '让两圈在切点重合',
    crew: 5,
    role: 4,
    spot: 13,
    place: 0,
    rig: '航拍',
  },
  {
    tag: 'D',
    title: '舱里看江',
    note: '从窗框移向江面',
    crew: 8,
    role: 2,
    spot: 13,
    place: 0,
    rig: '手持',
  },
]
export const treatments = [
  {
    name: '追光',
    line: '日光下装镜，趁太阳下山升到江面。',
    days: [0, 0, 1, 1],
    tone: 1,
    rig: [0, 0, 0, 0],
  },
  {
    name: '蓝调',
    line: '让轮轴的灯接住镜头里的最后一点光。',
    days: [1, 1, 2, 2],
    tone: 2,
    rig: [1, 1, 1, 1],
  },
  {
    name: '原色',
    line: '用白天的自然光，讲清楚这两个圆。',
    days: [0, 0, 0, 0],
    tone: 0,
    rig: [2, 2, 2, 2],
  },
]
export const phases = [
  ['开选题会', '主楼 · 找导演定分镜', 1, 1, 43, 2, 'clap'],
  ['领 37 号卡', '器材区 · 存储卡柜', 7, 0, 45, 3, 'album'],
  ...shots.map((o, i) => [
    o.title,
    ['主楼 · 红色跑车旁', '器材区 · 挑一支镜头', '红色连廊 · 出外景', '红色连廊 · 去登舱'][i],
    o.crew,
    o.role,
    o.spot,
    o.place,
    o.role === 4 ? 'drone' : 'camera',
  ]),
  ['回库送剪', '器材区 · 归还 37 号卡', 7, 0, 45, 3, 'album'],
  ['对齐两个圆', '5 号楼 · 剪辑室', 4, 5, 4, 7, 'film'],
  ['给同事看片', '3 号楼 · 下沉客厅', 6, 1, 8, 9, 'play'],
  ['收工', '3 号楼 · 重播或导出', 6, 1, 8, 9, 'check'],
]
export const reel = (ep, shot) => ep?.rushes[shot]?.find((t) => t.id === ep.picks[shot]) ?? null
export function phase(ep) {
  if (!ep) return 0
  if (!ep.card) return 1
  const empty = shots.findIndex((_, i) => !reel(ep, i))
  if (empty !== -1) return 2 + empty
  return ep.card === 1
    ? 6
    : !ep.print || ep.picks.some((id, i) => id !== ep.print.ids[i])
      ? 7
      : !ep.shown
        ? 8
        : 9
}
export const cardStatus = (ep) => (ep?.card === 2 ? 3 : phase(ep) === 6 ? 2 : ep?.card === 1 ? 1 : 0)
export function slate(ep, spots) {
  const pos = phase(ep),
    [title, sub, crew, role, id, place, icon] = phases[pos]
  const target = spots[id]
  return {
    title,
    sub,
    role,
    place,
    icon,
    episode: true,
    target,
    step: pos,
    point: target.id,
    verb: title,
    crew,
  }
}
export function assignment(style = 0) {
  return {
    version: 1,
    plate: 2,
    style,
    card: 0,
    active: true,
    auto: true,
    rushes: [[], [], [], []],
    picks: [0, 0, 0, 0],
    serial: 0,
    draft: null,
    print: null,
    shown: false,
  }
}
const bounded = (n, a, b) => Number.isInteger(n) && n >= a && n <= b
export function record(ep, i, move) {
  if (!ep || ep.card !== 1 || !bounded(i, 0, 3) || ep.serial >= 1000000) return false
  let shot = decodeMove({ ...move, id: ep.serial + 1 })
  if (!shot) return false
  let bin = ep.rushes[i]
  if (bin.length >= 3) return false
  ep.serial++
  bin.push(shot)
  ep.picks[i] = shot.id
  return true
}
export function ship(ep) {
  if (phase(ep) !== 6) return false
  ep.card = 2
  // Keep the last print playable while a retake changes the working copy.
  const draft = ep.draft || freshEdit(ep)
  draft.ids = ep.picks.slice()
  ep.draft = draft
  return true
}
export function retake(ep) {
  if (!ep || ep.card !== 2) return false
  ep.card = 1
  return true
}
export function inUse(ep, i, id) {
  return ep.print?.ids[i] === id || ep.draft?.ids[i] === id
}
export function selectTake(ep, i, id) {
  if (!ep?.card || !bounded(i, 0, 3) || !takeById(ep, i, id)) return false
  ep.picks[i] = id
  if (ep.draft) ep.draft.ids[i] = id
  return true
}
export function removeTake(ep, i, id) {
  if (!ep?.card || !bounded(i, 0, 3) || inUse(ep, i, id) || !takeById(ep, i, id)) return false
  const rest = ep.rushes[i].filter((m) => m.id !== id)
  if (!rest.length && (ep.card === 2 || ep.draft || ep.print)) return false
  if (ep.picks[i] === id) ep.picks[i] = rest[rest.length - 1]?.id || 0
  ep.rushes[i] = rest
  return true
}
export function finishEdit(ep, edit) {
  if (ep?.card !== 2) return false
  const result = decodeEdit(ep, edit)
  if (!result) return false
  const old = ep.print
  ep.print = result
  ep.picks = result.ids.slice()
  ep.draft = decodeEdit(ep, result)
  if (JSON.stringify(old) !== JSON.stringify(result)) ep.shown = false
  return true
}
export function freshEdit(ep) {
  return {
    ids: ep.picks.slice(),
    cuts: [
      [1, 109],
      [6, 105],
      [9, 107],
      [12, 113],
    ],
    // Reframe B and C independently, in per mille of the native frame.
    adjust: [
      [1000, 0, 0],
      [1000, 0, 0],
    ],
    join: 0,
    grade: treatments[ep.style].tone,
    sound: 1,
    bars: false,
    caption: true,
  }
}
export const takeById = (ep, i, id) => ep?.rushes[i]?.find((m) => m.id === id)
export const totalFrames = (edit) => edit.cuts.reduce((n, p) => n + p[1] - p[0], 0)
export function atFrame(edit, k) {
  k = Math.min(totalFrames(edit) - 1, Math.max(0, Math.floor(k)))
  for (let i = 0; i < 4; i++) {
    const [lo, hi] = edit.cuts[i]
    if (k < hi - lo) return { i, frame: lo + k, elapsed: k, duration: hi - lo }
    k -= hi - lo
  }
}
export function decodeMove(m) {
  if (
    !m ||
    !bounded(m.id, 1, 1000000) ||
    !bounded(m.rig, 0, 2) ||
    !bounded(m.day, 0, 2) ||
    !bounded(m.lens, 0, 7) ||
    !bounded(m.stop, 0, 3) ||
    !bounded(m.rate, 50, 150) ||
    !bounded(m.bias, -15, 15) ||
    !bounded(m.seed, 0, 65535) ||
    !Array.isArray(m.keys) ||
    m.keys.length !== points * channels ||
    m.keys.some((v) => !bounded(v, -1024, 1024))
  )
    return null
  const { id, rig, day, lens, stop, rate, bias, seed, keys } = m
  return { id, rig, day, lens, stop, rate, bias, seed, keys: keys.slice() }
}
export function decodeEdit(ep, m) {
  if (
    !m ||
    !Array.isArray(m.ids) ||
    m.ids.length !== 4 ||
    !m.ids.every((id, i) => takeById(ep, i, id)) ||
    !Array.isArray(m.cuts) ||
    m.cuts.length !== 4 ||
    !m.cuts.every(
      (a) =>
        Array.isArray(a) &&
        a.length === 2 &&
        bounded(a[0], 0, sourceFrames - 24) &&
        bounded(a[1], a[0] + 24, sourceFrames),
    ) ||
    !Array.isArray(m.adjust) ||
    m.adjust.length !== 2 ||
    !m.adjust.every(
      (a) =>
        Array.isArray(a) &&
        a.length === 3 &&
        bounded(a[0], 1000, 2000) &&
        [a[1], a[2]].every((v) =>
          bounded(v, -Math.floor((a[0] - 1000) / 2), Math.floor((a[0] - 1000) / 2)),
        ),
    ) ||
    !bounded(m.join, 0, 2) ||
    !bounded(m.grade, 0, 3) ||
    !bounded(m.sound, 0, 2)
  )
    return null
  const { ids, cuts, adjust, join, grade, sound, bars, caption } = m
  return {
    ids: ids.slice(),
    cuts: cuts.map((a) => a.slice()),
    adjust: adjust.map((a) => a.slice()),
    join,
    grade,
    sound,
    bars: bars === true,
    caption: caption === true,
  }
}
export function decodeEpisode(m, strict = false) {
  if (m == null) return null
  function invalid() {
    if (strict) throw new Error('Invalid episode')
    return null
  }
  if (
    m.version !== 1 ||
    (m.plate !== undefined && m.plate !== 1 && m.plate !== 2) ||
    !bounded(m.style, 0, 2) ||
    !bounded(m.card, 0, 2) ||
    !bounded(m.serial, 0, 1000000) ||
    !Array.isArray(m.rushes) ||
    m.rushes.length !== 4 ||
    !Array.isArray(m.picks) ||
    m.picks.length !== 4
  )
    return invalid()
  const ep = assignment(m.style),
    ids = new Set()
  // Projects without an axle choice were shot with the original set.
  ep.plate = m.plate ?? 1
  ep.card = m.card
  ep.serial = m.serial
  ep.active = m.active === true
  ep.auto = m.auto !== false
  for (let i = 0; i < 4; i++) {
    const group = m.rushes[i]
    if (!Array.isArray(group) || group.length > 3 || (!ep.card && group.length)) return invalid()
    for (let t of group) {
      const item = decodeMove(t)
      if (!item || item.id > ep.serial || ids.has(item.id)) return invalid()
      ids.add(item.id)
      ep.rushes[i].push(item)
    }
    if (group.length ? !takeById(ep, i, m.picks[i]) : m.picks[i] !== 0 || ep.card === 2) return invalid()
    ep.picks[i] = m.picks[i]
  }
  for (const key of ['draft', 'print'])
    if (m[key] != null) {
      ep[key] = decodeEdit(ep, m[key])
      if (!ep[key]) return invalid()
    }
  ep.shown = !!ep.print && m.shown === true
  return ep
}
