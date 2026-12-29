import { readPlate } from './entrance.js'
import { portraitRoll } from './sitting-spec.js'
import { decodeEpisode } from './episode-spec.js'
import { companySave } from './company-ledger.js'
// Local save cards. Only whitelisted, bounded progress reaches the UI.
import { roles, places, people, reels, briefs } from './data.js'
const base = 'open-film-campus-v2'
const active = base + '-active'
export const slots = [0, 1, 2]
const key = (i) => (i ? base + '-' + i : base)
const ident = (i) => Number.isSafeInteger(i) && i > 0 && i < 1e15
const bounded = (v, a, b) => Number.isFinite(v) && v >= a && v <= b
const index = (v, n, least = 0) => Number.isInteger(v) && v >= least && v < n
const numeric = (v, a, b, fallback) => (bounded(v, a, b) ? v : fallback)
const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v)
const safe = (list, check) => [...new Set(list.filter(check))]
export const jpeg = (s, max = 4000000) =>
  typeof s === 'string' &&
  s.length > 120 &&
  s.length <= max &&
  /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(s)
const init = () => ({
  version: 2,
  episode: null,
  company: null,
  met: [],
  buddy: null,
  partners: [],
  meals: [],
  talk: [],
  chatted: [],
  visits: ['entry'],
  reels: [],
  actors: [0],
  done: [],
  brief: -1,
  shots: [null, null, null],
  wall: [null, null, null],
  album: [],
  films: [],
  light: false,
  cut: null,
  released: false,
  outfits: {},
  headshots: [],
  settings: {
    quality: 1,
    look: 1,
    invert: false,
    reduce: false,
    liftControls: true,
    show: true,
    sound: true,
  },
  power: 54,
  temp: 5600,
  plays: 0,
  best: 0,
  poolBest: 0,
  focusBest: 0,
  cat: false,
  coffee: false,
  lightOn: false,
  barOpen: false,
  tableFolded: false,
  shirt: 0,
  lens: 28,
  slideRides: 0,
  stamp: 0,
})
// Early releases wrote the preview lens for seated snapshots on a tall
// screen. Only an untagged, off-assignment photo at the upper showroom
// can carry that integer. Never change the saved pixels, id or film links.
const plainPhoto = new Set(['id', 'day', 'lens', 'area', 'role', 'brief', 'target', 'thumb'])
function previousIslandPhoto(item) {
  return (
    item.area === 8 &&
    item.brief === -1 &&
    item.target === -1 &&
    index(item.lens, 14, 1) &&
    Object.keys(item).every((k) => plainPhoto.has(k))
  )
}
function photo(item) {
  const { id, day, lens, area, role, brief, target, thumb } = item ?? {}
  if (
    !ident(id) ||
    !jpeg(thumb, 166000) ||
    !index(day, 3) ||
    !bounded(
      lens,
      previousIslandPhoto(item) ? 1 : 14,
      item.glass === true && index(item.editFrame, 144) && area === 7 && brief < 0 ? 780 : 135,
    ) ||
    !index(area, 17, -1) ||
    !index(role, roles.length) ||
    !index(brief, briefs.length, -1) ||
    !index(target, 3, -1) ||
    (target === -1) !== (brief === -1)
  )
    return null
  const pair = people.find((o) => o.id === item.pair)?.id
  return {
    id,
    day,
    lens,
    area,
    role,
    brief,
    target,
    thumb,
    ...(index(item.unit, 9) && index(item.rig, 6) && brief < 0
      ? {
          unit: item.unit,
          rig: item.rig,
          take: item.rig !== 5 && item.take === true,
          ...(item.rig === 5 && index(item.gala, 3) && item.day === 2 ? { gala: item.gala } : {}),
          ...(item.rig === 5 && index(item.subject, 7) ? { subject: item.subject } : {}),
        }
      : {}),
    ...(index(item.editFrame, 144) && area === 7 && brief < 0
      ? {
          editFrame: item.editFrame,
          caught: item.caught === true,
          ...(item.glass === true ? { glass: true } : {}),
        }
      : {}),
    ...(index(item.scout, 40) ? { scout: item.scout } : {}),
    ...([1.4, 2.8, 5.6, 11].includes(item.iris) ? { iris: item.iris } : {}),
    ...(pair && brief < 0
      ? { pair }
      : item.crew === true && brief < 0
        ? { crew: true }
        : item.fitting === true && brief < 0
          ? {
              fitting: true,
              ...(Number.isInteger(item.role) && readPlate(item.entrance)?.role === item.role
                ? { entrance: item.entrance }
                : {}),
            }
          : {}),
  }
}
function movie(value, images) {
  const { id, ids, day, brief, grade } = value ?? {}
  if (
    !ident(id) ||
    !Array.isArray(ids) ||
    ids.length !== 3 ||
    !ids.every((i) => images.has(i)) ||
    !index(day, 3) ||
    !index(brief, briefs.length, -1) ||
    !index(grade, 5)
  )
    return null
  return { id, ids: [...ids], day, brief, grade }
}
export function normalize(data, strict = false) {
  if (data?.version !== 2 || !index(data.brief, briefs.length, -1)) throw Error('Unknown save')
  for (const k of ['met', 'talk', 'visits', 'reels', 'actors', 'done', 'album', 'films', 'shots']) {
    if (!Array.isArray(data[k])) throw Error('Missing ' + k)
  }
  if (data.shots.length !== 3 || data.album.length > 48 || data.films.length > 10000)
    throw Error('Invalid length')
  const p = init(),
    s = p.settings,
    cfg = isObject(data.settings) ? data.settings : {}
  const person = (id) => people.some((person) => person.id === id)
  p.met = safe(data.met, person)
  p.headshots = portraitRoll(data.headshots)
  p.buddy = p.met.includes(data.buddy) ? data.buddy : null
  p.meals = safe(Array.isArray(data.meals) ? data.meals : [], (id) => p.met.includes(id))
  p.partners = safe(Array.isArray(data.partners) ? data.partners : [], (id) => p.met.includes(id))
  p.talk = safe(data.talk, (id) => p.met.includes(id))
  p.chatted = safe(
    Array.isArray(data.chatted) ? data.chatted : [],
    (id) => typeof id === 'string' && /^worker([0-9]|1[0-2])$/.test(id),
  )
  p.visits = safe(data.visits, (id) => places.some((o) => o.id === id))
  p.reels = safe(data.reels, (i) => index(i, reels.length))
  p.actors = safe(data.actors, (i) => index(i, roles.length))
  p.done = safe(data.done, (i) => index(i, briefs.length))
  p.brief = data.brief
  p.episode = decodeEpisode(data.episode, strict)
  p.company = companySave(data.company, strict)
  const images = new Set(),
    movies = new Set()
  for (const item of data.album) {
    const still = photo(item)
    if (!still || images.has(still.id)) {
      if (strict) throw Error('Invalid album entry')
      continue
    }
    images.add(still.id)
    p.album.push(still)
  }
  for (const item of data.films) {
    const film = movie(item, images)
    if (!film || movies.has(film.id)) {
      if (strict) throw Error('Invalid film')
      continue
    }
    movies.add(film.id)
    p.films.push(film)
  }
  for (let i = 0; i < 3; i++) {
    const id = data.wall?.[i]
    if (images.has(id) && !p.wall.includes(id)) p.wall[i] = id
  }
  p.shots = data.shots.map((id) => (images.has(id) ? id : null))
  p.cut = movies.has(data.cut) ? data.cut : null
  if (strict && (p.shots.some((id, i) => id !== data.shots[i]) || p.cut !== (data.cut ?? null)))
    throw Error('Broken project')
  for (let k of ['released', 'light', 'cat', 'coffee', 'lightOn', 'barOpen', 'tableFolded'])
    p[k] = data[k] === true
  for (let k of ['invert', 'reduce', 'liftControls', 'show', 'sound'])
    if (typeof cfg[k] === 'boolean') s[k] = cfg[k]
  s.quality = index(cfg.quality, 3) ? cfg.quality : 1
  s.look = numeric(cfg.look, 0.35, 2.4, 1)
  p.power = numeric(data.power, 0, 100, 54)
  p.temp = numeric(data.temp, 2900, 6800, 5600)
  p.lens = numeric(data.lens, 14, 135, 28)
  for (let k of ['plays', 'best', 'focusBest', 'poolBest', 'slideRides', 'shirt']) {
    if (index(data[k], k === 'focusBest' ? 601 : k === 'poolBest' ? 4 : 1e9)) p[k] = data[k]
  }
  p.stamp = Math.max(0, ...images, ...movies, ident(data.stamp) ? data.stamp : 0)
  if (isObject(data.outfits))
    for (let i = 0; i < roles.length; i++) {
      if (index(data.outfits[i], 0x1000000, 1)) p.outfits[i] = data.outfits[i]
    }
  const a = data.last
  if (
    a &&
    bounded(a.x, -58, 58) &&
    bounded(a.y, -2, 20) &&
    bounded(a.z, -46, 76) &&
    bounded(a.pitch, -1.58, 1.58) &&
    bounded(a.yaw, -1e5, 1e5) &&
    index(a.role, roles.length) &&
    index(a.day, 3) &&
    index(a.mode, 3)
  ) {
    p.last = { x: a.x, y: a.y, z: a.z, pitch: a.pitch, yaw: a.yaw, role: a.role, mode: a.mode, day: a.day }
  }
  return p
}
export function readSlot(slot) {
  if (!slots.includes(slot)) throw Error('Invalid slot')
  const v = localStorage.getItem(key(slot))
  return v === null ? null : normalize(JSON.parse(v))
}
export function writeEmpty(slot, p) {
  if (!slots.includes(slot) || localStorage.getItem(key(slot)) !== null) throw Error('Not empty')
  localStorage.setItem(key(slot), JSON.stringify(p))
}
export function activate(slot) {
  if (!slots.includes(slot)) return false
  try {
    localStorage.setItem(active, String(slot))
    return true
  } catch {
    return false
  }
}
export function removeSlot(slot) {
  if (!slots.includes(slot)) return false
  try {
    localStorage.removeItem(key(slot))
    return true
  } catch {
    return false
  }
}
export function storage() {
  let slot = 0,
    p = init(),
    warn = false,
    locked = false
  try {
    const selected = Number(localStorage.getItem(active))
    if (slots.includes(selected)) slot = selected
    p = readSlot(slot) ?? init()
  } catch {
    warn = true
  }
  function save(a) {
    if (locked) return false
    if (a)
      p.last = {
        x: a.x,
        z: a.z,
        y: a.y,
        yaw: a.yaw,
        role: a.role,
        day: a.day,
        pitch: a.pitch,
        mode: a.mode,
      }
    try {
      localStorage.setItem(key(slot), JSON.stringify(p))
      warn = false
      return true
    } catch {
      warn = true
      return false
    }
  }
  function reset() {
    if (!removeSlot(slot)) return false
    for (let k of Object.keys(p)) delete p[k]
    Object.assign(p, init())
    return true
  }
  return {
    slot,
    p,
    save,
    reset,
    lock() {
      locked = true
    },
    get warn() {
      return warn
    },
  }
}
