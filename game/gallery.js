import { assignmentTitle } from './assignments.js'
import { pairProjection } from './group-frame.js'
import { meetEyes } from './sight-line.js'
import { T, texture, canvas, clamp, cn, en, txt, mark } from './kit.js'
import { nightShots } from './gala-book.js'
import { airNames } from './aircam.js'
import { sets as unitSets } from './roadbook.js'
import { zones, zone, ratioNames, captures } from './story.js'
import { briefs, people, roles } from './data.js'
import { smooth } from './travel.js'

export const LENSES = [14, 18, 24, 28, 35, 50, 70, 85, 105, 135]
export const filters = [
  'none',
  'contrast(1.08) sepia(.21) saturate(1.21) brightness(1.022)',
  'saturate(.78) hue-rotate(12deg) contrast(1.12)',
  'grayscale(1) contrast(1.25)',
  'contrast(.94) sepia(.37) saturate(1.42) brightness(1.08)',
]
export const gradeName = (k) => ratioNames[k] || ratioNames[0]
export const sceneTime = (v) =>
  String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(Math.floor(v % 60)).padStart(2, '0')
const prefix = '开机日'
export function downloadUrl(url, name) {
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.style.display = 'none'
  document.body.append(a)
  a.click()
  a.remove()
}
export function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob)
  downloadUrl(url, name)
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
export function database(slot = 0) {
  return new Promise((resolve) => {
    let req
    try {
      req = indexedDB.open('OpenFilmCampus-local-v2' + (slot ? '-' + slot : ''), 1)
    } catch {
      return resolve(null)
    }
    req.onupgradeneeded = () => req.result.createObjectStore('stills')
    req.onerror = req.onblocked = () => resolve(null)
    req.onsuccess = () => resolve(req.result)
  })
}
async function loadImg(uri) {
  const a = new Image()
  a.src = uri
  await a.decode()
  return a
}
export function drawShot(g, img, w, h, k, zoom = 1, shift = 0) {
  g.save()
  g.filter = filters[k] || 'none'
  const sx = 1 / zoom
  const sw = img.width * sx,
    sh = img.height * sx
  g.drawImage(img, (img.width - sw) * (0.5 + shift), (img.height - sh) * 0.5, sw, sh, 0, 0, w, h)
  g.restore()
  if (k === 1 || k === 2 || k === 4) {
    g.fillStyle = ['', '#fc994c13', '#235bb619', '', '#fe90311c'][k]
    g.fillRect(0, 0, w, h)
  }
}
export class Gallery {
  constructor(game) {
    this.G = game
    this.p = game.p
    this.db = database(game.store.slot)
    this.memory = new Map()
    this.pending = new Map()
  }
  find(id) {
    return this.p.album.find((x) => x.id === id)
  }
  async tx(op, key, value) {
    const db = await this.db
    if (!db) return null
    return new Promise((resolve) => {
      try {
        const trans = db.transaction('stills', op === 'get' ? 'readonly' : 'readwrite')
        const st = trans.objectStore('stills')
        const req = op === 'put' ? st.put(value, key) : op === 'clear' ? st.clear() : st[op](key)
        trans.oncomplete = () => resolve(op === 'get' ? req.result : true)
        trans.onerror = trans.onabort = () => resolve(null)
      } catch {
        resolve(null)
      }
    })
  }
  async imageUrl(id) {
    if (this.memory.has(id)) return this.memory.get(id)
    if (this.pending.has(id)) return this.pending.get(id)
    const url = await this.tx('get', id)
    if (typeof url === 'string' && url.startsWith('data:image/jpeg;base64,')) return url
    return this.find(id)?.thumb
  }
  async erase(id) {
    const p = this.p
    if ((!p.released && p.shots.includes(id)) || p.films.some((f) => f.ids.includes(id))) return false
    if (this.pending.has(id)) return false
    const i = p.album.findIndex((x) => x.id === id)
    if (i < 0) return false
    p.album.splice(i, 1)
    p.wall = p.wall.map((v) => (v === id ? null : v))
    p.shots = p.shots.map((s) => (s === id ? null : s))
    this.G.store.save(this.G.state)
    this.memory.delete(id)
    await this.tx('delete', id)
    return true
  }
  removeFilm(id) {
    const p = this.p
    const i = p.films.findIndex((f) => f.id === id)
    if (i === -1) return false
    p.films.splice(i, 1)
    if (p.cut === id) p.cut = null
    this.G.keep()
    return true
  }
  async clear() {
    this.memory.clear()
    this.pending.clear()
    await this.tx('clear')
  }
  // Render directly into the selected image gate. No DOM capture or overlay is included.
  frame(focal, filter = 0, portrait = false, cinema = false, proof = null) {
    const G = this.G,
      R = G.renderer,
      c = G.camera
    const old = {
      fov: c.fov,
      aspect: c.aspect,
      pixelRatio: R.getPixelRatio(),
      size: R.getSize(new T.Vector2()),
    }
    const edge = [1280, 1600, 1920][G.quality],
      width = proof
        ? proof.ratio < 1
          ? Math.round(edge * proof.ratio)
          : proof.ratio === 3 / 2
            ? 3 * Math.floor(edge / 3)
            : edge
        : portrait
          ? (edge * 9) / 16
          : edge,
      height = proof
        ? Math.round(width / proof.ratio)
        : portrait
          ? edge
          : cinema
            ? edge / 2
            : (edge * 9) / 16
    const frame = canvas(width, height)
    const shift = G.mode === 'groupPhoto' ? G.focus?.pairShift : 0
    // Changing pixel ratio alone resizes the whole buffer. Restoring a phone
    // at its display density would also magnify the photo buffer.
    // Restore dimensions and pixel ratio together in one allocation.
    const resize = old.size.x !== width || old.size.y !== height || old.pixelRatio !== 1
    try {
      if (resize) R.setDrawingBufferSize(width, height, 1)
      c.aspect = width / height
      if (proof && c.view?.enabled) c.clearViewOffset()
      c.fov = proof
        ? proof.printFov
        : focal
          ? T.MathUtils.radToDeg(2 * Math.atan((portrait ? 36 : cinema ? 18 : 20.25) / (2 * focal)))
          : (G.drive?.air?.field ?? old.fov)
      pairProjection(c, shift)
      if (G.drive) G.drive.draw()
      else G.composite()
      frame.getContext('2d').drawImage(G.el, 0, 0)
    } finally {
      if (resize) R.setDrawingBufferSize(old.size.x, old.size.y, old.pixelRatio)
      c.aspect = old.aspect
      c.fov = old.fov
      if (proof) {
        c.updateProjectionMatrix()
        G.cameraPose(0, true)
      } else pairProjection(c, shift)
      if (G.drive) G.drive.draw()
      else G.composite()
    }
    return frame
  }
  take(partner = null) {
    const G = this.G,
      p = this.p,
      a = G.state
    if (p.album.length >= 48) {
      G.hud.hint('相册已满，先导出并删除一张闲置照片', 'album')
      return null
    }
    const id = Math.max(Date.now(), p.stamp + 1)
    p.stamp = id
    const pt = G.subject
    const driving = G.mode === 'drive' && !!G.drive
    if (!driving) G.cameraPose(0)
    if (G.mode === 'groupPhoto') meetEyes(G.population.player[G.state.role], G.buddy?.actor)
    const cap = partner || G.mode === 'rest' ? null : captures(p, pt, G.camera, G).find((x) => x.ok)
    const focal = driving
      ? Math.min(135, Math.max(14, G.drive.air?.lens ?? 10.125 / Math.tan((G.camera.fov * Math.PI) / 360)))
      : G.photoLens
    const frame = this.frame(driving ? 0 : focal)
    const thumb = canvas(304, 171, (g, w, h) => g.drawImage(frame, 0, 0, w, h)).toDataURL(
      'image/jpeg',
      0.769,
    )
    const full = frame.toDataURL('image/jpeg', 0.925)
    if (full.length < 1400) throw Error('empty image')
    const photo = {
      id,
      thumb,
      day: a.day,
      lens: G.rest?.outdoor ? Math.round(focal) : focal,
      area: G.flight ? -1 : zone(a),
      role: a.role,
      brief: cap ? p.brief : -1,
      target: cap?.i ?? -1,
    }
    if (G.mode === 'photo' && G.iris?.f) photo.iris = G.iris.f
    if (G.mode === 'photo' && !partner) {
      const mark = G.matchedAngle()
      if (mark != null) photo.scout = mark
    }
    if (driving) {
      photo.unit = partner.unit
      photo.rig = partner.rig
      if (partner.rig === 5) photo.subject = partner.subject
      if (partner.rig === 5 && nightShots[partner.gala]) photo.gala = partner.gala
      photo.take = partner.take
      photo.area = 15
    } else if (Number.isInteger(partner?.fitting)) {
      photo.fitting = true
      if (partner.entrance) photo.entrance = partner.entrance
      photo.role = partner.fitting
      photo.area = 8
    } else if (partner?.crew) photo.crew = true
    else if (partner) photo.pair = partner.id
    G.sound?.play('expose', 0.457)
    return this.archive(photo, full, cap)
  }
  archive(photo, full, cap = null) {
    const { G, p } = this,
      id = photo.id
    this.pending.set(id, full)
    p.album.unshift(photo)
    if (cap) {
      p.shots[cap.i] = id
      p.cut = null
    }
    if (G.relay) G.keep()
    else G.store.save(G.drive?.walkState ?? G.state)
    this.tx('put', id, full).then((ok) => {
      this.pending.delete(id)
      if (!ok && this.find(id)) {
        this.memory.set(id, full)
        G.hud.hint('本机只保存了缩略图，请从相册下载原图', 'download', 4600)
      }
    })
    return { photo, cap }
  }
  deskPhoto(shot) {
    const { G, p } = this
    if (p.album.length >= 48) return null
    const id = Math.max(Date.now(), p.stamp + 1)
    const { frame, lens, stamp, hit } = shot
    const thumb = canvas(304, 171, (g, w, h) => g.drawImage(frame, 0, 0, w, h)).toDataURL(
      'image/jpeg',
      0.803,
    )
    const full = frame.toDataURL('image/jpeg', 0.951)
    if (full.length < 1400) throw Error('empty image')
    const photo = {
      id,
      thumb,
      day: G.state.day,
      lens,
      area: 7,
      role: G.state.role,
      brief: -1,
      target: -1,
      editFrame: stamp,
      ...(shot.glass ? { glass: true } : {}),
      caught: !!hit,
    }
    p.stamp = id
    this.archive(photo, full)
    return photo
  }
  title(photo) {
    if (photo.glass) return photo.caught ? '5 号楼 · 镜片里的三支镜头' : '5 号楼 · 屏幕倒影'
    if (Number.isInteger(photo.editFrame))
      return photo.caught ? '5 号楼 · 齐远的第一眼' : '5 号楼 · 剪辑室花絮'
    if (photo.rig === 5 && nightShots[photo.gala]) return '天鲸夜航 · ' + nightShots[photo.gala].name
    if (photo.rig === 5) return '江面航拍 · ' + (airNames[photo.subject] || '自由航拍')
    if (unitSets[photo.unit])
      return unitSets[photo.unit].name + ' · ' + ['跟车', '驾驶位', '引擎盖', '侧后方', '摇臂'][photo.rig]
    if (photo.entrance) return roles[photo.role].name + ' · 四人出场 · ' + photo.entrance.slice(-3)
    if (photo.fitting) return roles[photo.role].name + ' · 试穿照'
    if (photo.crew) return '剧组合影'
    if (photo.pair) return '与' + people.find((o) => o.id === photo.pair)?.name + '合影'
    return photo.target >= 0 && briefs[photo.brief]
      ? briefs[photo.brief].labels[photo.target]
      : zones[photo.area] || '园区航拍'
  }
  async download(photo) {
    const url = await this.imageUrl(photo.id)
    if (!url) throw Error('Image missing')
    downloadUrl(url, `${prefix}-${this.title(photo).replaceAll('/', '-')}-${photo.id}.jpg`)
  }
  commit(ids, grade, brief = this.p.brief) {
    const p = this.p
    if (!ids.every((id) => this.find(id)) || ids.length !== 3) throw Error('Missing frames')
    const project =
      brief >= 0 && p.shots.every((id) => id && ids.includes(id)) && p.brief === brief && !p.released
    const same = p.films.find(
      (f) =>
        f.ids.every((id, i) => ids[i] === id) && grade === f.grade && f.brief === (project ? brief : -1),
    )
    if (same) {
      if (project) p.cut = same.id
      this.G.keep()
      return same
    }
    const film = {
      id: Math.max(Date.now(), p.stamp + 1),
      ids: [...ids],
      grade,
      brief: project ? brief : -1,
      day: this.G.state.day,
    }
    p.stamp = film.id
    p.films.unshift(film)
    if (project) p.cut = film.id
    this.G.store.save(this.G.state)
    return film
  }
  async frames(film) {
    return await Promise.all(film.ids.map(async (id) => loadImg(await this.imageUrl(id))))
  }
  filmName(film) {
    return briefs[film?.brief]?.name || assignmentTitle(film?.ids, this.p.album) || '我的园区三镜'
  }
  async poster(film) {
    const shots = await this.frames(film)
    const width = 1200,
      margin = 56,
      sw = width - margin * 2,
      sh = (sw * 9) / 16,
      h = sh * 3 + 402
    const cv = canvas(width, h, (g, w, h) => {
      g.fillStyle = '#13191c'
      g.fillRect(0, 0, w, h)
      mark(g, 88, 84, 71, '#ff8c54')
      txt(g, '开机日    /    园区摄影手记', 151, 83, 28, '#ffede0', 'left', cn, 700)
      txt(g, 'CAMERA ROLL     +     03', w - margin, 84, 27, '#afb8b7', 'right', en, 500)
      txt(g, this.filmName(film), margin, 174, 68, '#fff9f3', 'left', cn, 800)
      txt(g, gradeName(film.grade) + '  ·  16:9', w - margin, 184, 27, '#adb8b9', 'right', cn, 500)
      shots.forEach((im, i) => {
        const ph = this.find(film.ids[i]),
          top = 249 + i * (sh + 16)
        g.save()
        g.translate(margin, top)
        drawShot(g, im, sw, sh, film.grade)
        const grad = g.createLinearGradient(0, sh - 112, 0, sh)
        grad.addColorStop(0, '#131c2600')
        grad.addColorStop(1, '#0d141cc9')
        g.fillStyle = grad
        g.fillRect(0, sh - 112, sw, 112)
        txt(g, '0' + (i + 1), 30, sh - 39, 27, '#ffb072', 'left', en, 800)
        txt(g, this.title(ph), 91, sh - 39, 25, '#fff', 'left', cn, 600)
        txt(g, ph.lens + ' mm', sw - 31, sh - 35, 26, '#fff', 'right', en, 500)
        g.restore()
      })
      txt(g, '影视飓风园区漫游   /   非官方同人作品', margin, h - 56, 25, '#abb6b5', 'left', cn, 500)
      txt(g, 'OPEN FILM CAMPUS', w - margin, h - 56, 24, '#e2e0d8', 'right', en, 700)
    })
    downloadUrl(cv.toDataURL('image/jpeg', 0.94), prefix + '-' + this.filmName(film) + '-三镜海报.jpg')
  }
}
export class Screening {
  constructor(film, frames, parent) {
    this.film = film
    this.frames = frames
    this.G = parent
    this.duration = 9
    this.time = 0
    this.active = true
    this.next = -1
    this.cv = canvas(1280, 720)
    this.g = this.cv.getContext('2d')
    this.finals = frames.map((img) => canvas(1336, 752, (g, w, h) => drawShot(g, img, w, h, film.grade)))
    this.tex = texture(this.cv)
    this.tex.minFilter = T.LinearFilter
    this.tex.generateMipmaps = false
    this.home = parent.world.screen
    this.home.mat.map = this.tex
    this.drawAt(0)
  }
  drawAt(t) {
    const g = this.g,
      w = this.cv.width,
      h = this.cv.height
    const k = clamp(Math.floor(t / 3), 0, 2),
      q = (t - 3 * k) / 3
    function render(img, i, p) {
      const z = 1 + (i === 1 ? 1 - p : p) * 0.065
      g.drawImage(img, (1 - z) * w * (i === 0 ? 0.238 : 0.5), (1 - z) * h * 0.5, w * z, h * z)
    }
    render(this.finals[k], k, q)
    if (k > 0 && q < 0.137) {
      g.globalAlpha = 1 - smooth(q, 0, 0.137)
      render(this.finals[k - 1], k - 1, 1)
      g.globalAlpha = 1
    }
    this.tex.needsUpdate = true
  }
  update(dt) {
    if (!this.active) return
    this.time = clamp(this.time + dt, 0, this.duration)
    if (this.time >= this.next) {
      this.drawAt(this.time)
      this.next = this.time + 0.033
    }
    if (this.time >= this.duration) {
      this.active = false
      return true
    }
  }
  dispose() {
    this.home.mat.map = this.home.home
    this.tex.dispose()
    this.frames.length = 0
    this.finals.length = 0
  }
}
import { exportAVC } from './mp4.js'
export async function renderClip(sequence, progress) {
  try {
    const result = await exportAVC(sequence, progress)
    if (result) {
      saveBlob(result, prefix + '-三镜短片.mp4')
      return
    }
  } catch (err) {
    if (__DEV__) console.warn('AVC export unavailable', err.message)
  }
  progress?.(-1)
  const mime = [
    'video/mp4;codecs="avc1.42001f"',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ].find((f) => window.MediaRecorder?.isTypeSupported?.(f))
  if (!mime || !sequence.cv.captureStream) throw Error('Unsupported capture')
  const stream = sequence.cv.captureStream(30)
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5700000 })
  const chunks = []
  const done = new Promise((resolve, reject) => {
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    rec.onstop = () => resolve(new Blob(chunks, { type: mime }))
    rec.onerror = (e) => reject(e.error)
  })
  try {
    sequence.time = sequence.next = 0
    sequence.drawAt(0)
    sequence.active = false
    rec.start()
    const start = performance.now()
    await new Promise((resolve) => {
      const next = (now) => {
        const t = Math.min((now - start) / 1000, sequence.duration)
        sequence.time = t
        sequence.drawAt(t)
        if (t < sequence.duration) requestAnimationFrame(next)
        else resolve()
      }
      requestAnimationFrame(next)
    })
    if (rec.state !== 'inactive') rec.stop()
    const out = await done
    if (out.size < 1200) throw Error('Empty clip')
    saveBlob(out, prefix + '-三镜短片.' + (mime.startsWith('video/mp4') ? 'mp4' : 'webm'))
  } finally {
    if (rec.state !== 'inactive') rec.stop()
    for (const tr of stream.getTracks()) tr.stop()
  }
}
