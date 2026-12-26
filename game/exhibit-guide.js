// The exhibit ID is the only association. Imported audio never enters
// a save, a share link, an export, or the scene bundle.
const phones = [
  ['手机墙全景', '从左到右看看。七台手机里，哪一台的下沿是黑的？'],
  ['第一台 · 银色机背', '看最左边这台。银色机背下面，单独拼了一块黑色。'],
  ['第二台 · 弧面', '看这块白色的倒影。靠近边缘的时候，它跟着机背拐了个弯。'],
  ['第三台 · 倾角', '这台也有弧度，可它往后多靠了一点。你看，窗户的倒影挪了。'],
  ['第四台 · 银边', '从这一台开始，背面平了。黑色玻璃旁边那条银边，看到了吗？'],
  ['第五台 · 玻璃', '这一台跟左边那台最像。来回点两下，看看玻璃上的反光。'],
  ['第六台 · 圆角', '注意上边那条白线。到了圆角，它还沿着侧面绕了过去。'],
  ['第七台 · 粉色机背', '看最右边这台。再看一眼最左边。哪一台的下沿是黑的？'],
]
const truck = [
  ['车头 · 前厅入口', '先别往里走。看到红色圆镜了吗？从这边绕过去，就能看到车尾。'],
  ['车侧 · 侧窗', '隔着两层车窗，看看玻璃上的反光。挪一点，窗框就错开了。'],
  ['车尾 · 尾灯', '从尾灯旁边走进去，向右转，玻璃电梯就在前面。'],
]
export function exhibit(focus) {
  const vehicle = Number.isInteger(focus?.pickup)
  const n = vehicle ? focus.pickup : focus?.handset
  const entry = (vehicle ? truck : phones)[n]
  if (!Number.isInteger(n) || !entry) return null
  return { id: (vehicle ? 'truck' : 'case') + n, title: entry[0], line: entry[1] }
}
// An empty list is normal on some phones and in a fresh browser. Never
// choose a remote voice as a fallback for an unavailable local service.
export function localReader(voices) {
  const chinese = voices.filter(
    (v) =>
      v.localService === true &&
      /^(?:zh|cmn)(?:[-_](?:CN|SG|TW|Hans|Hant))?(?:[-_](?:CN|TW|SG))?$/i.test(v.lang),
  )
  return chinese.find((v) => /^zh[-_]CN$/i.test(v.lang)) || chinese[0]
}

const make = (tag, name, label) => {
  const el = document.createElement(tag)
  el.className = name
  if (label) el.textContent = label
  if (tag === 'button') el.type = 'button'
  return el
}
function closeAudio(a) {
  if (!a) return
  a.onerror = a.onended = a.oncanplay = null
  a.pause()
  const src = a.getAttribute('src')
  a.removeAttribute('src')
  if (src?.startsWith('blob:')) URL.revokeObjectURL(src)
  a.load()
}

export class ExhibitGuide {
  constructor(game, el, cast) {
    this.cast = cast
    this.caption = el.querySelector('.station footer p')
    this.hint = this.caption.textContent
    this.stream = null
    this.g = game
    this.files = game.sessionNarration ??= new Map()
    this.enabled = false
    this.cue = exhibit(game.focus)
    this.synth = window.speechSynthesis
    this.listen = make('button', 'sayLine', '听讲解')
    this.listen.title = '切换展品时自动讲解 (L)'
    this.listen.dataset.act = 'sayLine'
    this.edit = make('button', 'chooseLine', '换录音')
    this.edit.title = '为当前展品选择本机录音'
    this.edit.addEventListener('click', () => this.panel())
    this.note = make('span', 'srLine')
    this.note.setAttribute('role', 'status')
    const meta = el.querySelector('.station footer small')
    this.bar = make('div', 'exhibitLine')
    meta.before(this.bar)
    this.bar.append(meta, this.listen, this.edit, this.note)
    this.refresh()
  }
  refresh(message = '') {
    this.listen.setAttribute('aria-pressed', String(this.enabled))
    this.listen.textContent = this.enabled ? '停讲解' : '听讲解'
    const recorded = this.files.has(this.cue.id)
    const role = !!this.cast && !this.g.deviceNarration && !recorded
    this.listen.dataset.role = role ? 'gao' : recorded ? 'file' : 'device'
    this.listen.setAttribute(
      'aria-label',
      this.enabled ? '停讲解' : role ? '听老高的 AI 讲解' : recorded ? '听自己的录音' : '听本机朗读',
    )
    this.edit.dataset.recorded = String(this.files.has(this.cue.id))
    this.edit.setAttribute('aria-label', this.cue.title + '，换录音')
    this.note.textContent = message
    if (!this.dialog?.open) return
    const f = this.files.get(this.cue.id)
    this.status.textContent =
      message ||
      (f
        ? '当前录音 · ' + f.name
        : role
          ? '老高 · 虚构角色的 AI 配音'
          : this.reader()
            ? '可用本机中文朗读'
            : '未找到本机中文声音，可以选一段自己的录音。')
    this.studio.setAttribute('aria-pressed', String(!this.g.deviceNarration))
    this.device.setAttribute('aria-pressed', String(!!this.g.deviceNarration))
    this.device.disabled = !this.g.deviceNarration && !this.reader()
    this.clear.disabled = !f
    this.test.disabled = !!this.check
    this.test.textContent = this.g.sound.enabled ? '试听' : '开启音效并试听'
  }
  reader() {
    return this.synth && window.SpeechSynthesisUtterance && localReader(this.synth.getVoices())
  }
  change() {
    const next = exhibit(this.g.focus)
    if (!next) return
    if (this.caption.textContent !== this.cue.line) this.hint = this.caption.textContent
    if (next.id === this.cue.id) {
      if (this.stream || this.utterance) this.caption.textContent = next.line
      return
    }
    this.cue = next
    this.refresh()
    if (this.enabled) this.play()
  }
  mouth() {
    if (!this.player || this.player.paused || !this.stream) return null
    return this.stream.at(this.player.currentTime)
  }
  silence() {
    this.stream = null
    this.caption.textContent = this.hint
    this.g.redraw = true
    if (this.utterance) {
      this.utterance.onend = this.utterance.onerror = null
      this.utterance = null
      this.synth.cancel()
    }
    if (this.player) {
      closeAudio(this.player)
      this.player = null
    }
  }
  stop() {
    this.silence()
    this.enabled = false
    this.refresh()
  }
  toggle() {
    if (this.enabled) {
      this.stop()
      return
    }
    if (!this.g.sound.enabled) {
      this.panel('游戏已静音，开启音效后可以试听。')
      return
    }
    if (this.g.deviceNarration && !this.files.has(this.cue.id) && !this.reader()) {
      this.panel()
      return
    }
    this.enabled = true
    this.play()
  }
  play() {
    this.silence()
    if (this.dead || !this.g.sound.enabled || document.hidden) return this.stop()
    const slot = this.cue
    const bad = () => {
      if (this.dead || this.cue !== slot) return
      this.stop()
      const message = '这段讲解没有播出，请检查本机声音或更换录音。'
      this.refresh(message)
      if (!this.dialog?.open) this.g.hud.hint(message, 'volume', 3600)
    }
    const file = this.files.get(slot.id)
    const voiceTrack = file || this.g.deviceNarration ? null : this.cast?.(slot)
    if (file || voiceTrack) {
      this.stream = voiceTrack
      if (voiceTrack) this.caption.textContent = slot.line
      const a = (this.player = new Audio())
      a.volume = 0.84
      a.onended = () => {
        if (this.player === a) this.silence()
      }
      a.onerror = () => {
        if (this.player === a) bad()
      }
      a.src = voiceTrack ? voiceTrack.src : URL.createObjectURL(file)
      a.play().catch(() => {
        if (this.player === a) bad()
      })
      this.refresh((voiceTrack ? '老高 · AI 配音 · ' : '本机录音 · ') + slot.title)
      return
    }
    const voice = this.reader()
    if (!voice) {
      this.stop()
      this.refresh('这件展品还没有录音。')
      if (!this.dialog?.open)
        this.g.hud.hint('没有本机中文声音。点「换录音」可以给这件展品配音。', 'volume', 3800)
      return
    }
    this.caption.textContent = slot.line
    const line = (this.utterance = new SpeechSynthesisUtterance(slot.line))
    line.voice = voice
    line.lang = voice.lang
    line.rate = 1
    line.volume = 0.84
    line.onerror = () => {
      if (this.utterance === line) bad()
    }
    line.onend = () => {
      if (this.utterance === line) {
        this.utterance = null
        this.caption.textContent = this.hint
      }
    }
    this.refresh('本机朗读 · ' + slot.title)
    try {
      this.synth.speak(line)
    } catch {
      bad()
    }
  }
  panel(message = '') {
    if (this.dialog?.open || this.dead) return
    this.stop()
    const d = (this.dialog = make('dialog', 'guideSound'))
    d.setAttribute('aria-labelledby', 'lineHeading')
    const head = make('h2', '', this.cue.title)
    head.id = 'lineHeading'
    const info = make('p', 'guideText', this.cue.line)
    const note = make(
      'p',
      'scopeLine',
      '请选择自己录制或已获授权的音频。点「试听」后，换展品会自动换讲解。录音留在本机，刷新后清空。',
    )
    const group = make('div', 'guideReaders')
    group.setAttribute('role', 'group')
    group.setAttribute('aria-label', '没有自己的录音时用什么声音')
    this.studio = make('button', 'studioGuide', '老高 · AI 配音')
    this.device = make('button', 'deviceGuide', '本机朗读')
    group.append(this.studio, this.device)
    const choose = (local) => {
      this.stop()
      this.g.deviceNarration = local
      this.refresh(this.files.has(this.cue.id) ? '当前优先播你选的录音。移除后可听默认讲解。' : '')
    }
    this.studio.onclick = () => choose(false)
    this.device.onclick = () => choose(true)
    const picker = make('input', '')
    picker.type = 'file'
    picker.hidden = true
    picker.accept = '.mp3,.m4a,.wav,.ogg,.opus,.flac,.aac,audio/*'
    const pick = make('button', 'newLine', '选本机录音')
    this.status = make('p', 'guideState')
    this.status.setAttribute('role', 'status')
    this.clear = make('button', 'forgetLine', '移除录音')
    this.test = make('button', 'tryLine', '试听')
    const done = make('button', 'finishLine', '返回')
    const row = make('div', 'lineOptions')
    row.append(pick, this.clear, this.test, done)
    d.append(head, info, group, note, picker, this.status, row)
    d.addEventListener('keydown', (e) => e.stopPropagation())
    d.addEventListener(
      'close',
      () => {
        if (this.dialog === d) this.dropCheck()
        this.synth?.removeEventListener('voiceschanged', voices)
        d.remove()
        if (this.dialog === d) this.dialog = null
      },
      { once: true },
    )
    const voices = () => {
      if (this.dialog === d && !this.check) this.refresh()
    }
    this.synth?.addEventListener('voiceschanged', voices)
    done.onclick = () => d.close()
    pick.onclick = () => picker.click()
    picker.onchange = () => {
      const f = picker.files?.[0]
      picker.value = ''
      if (f) this.inspect(f)
    }
    this.clear.onclick = () => {
      this.dropCheck()
      this.stop()
      this.files.delete(this.cue.id)
      this.refresh('已移除这件展品的录音。')
    }
    this.test.onclick = () => {
      if (!this.g.sound.enabled) this.g.action('sound')
      if (this.g.deviceNarration && !this.reader() && !this.files.has(this.cue.id)) {
        this.refresh('这台设备没有本机中文声音，请先选择录音。')
        return
      }
      this.enabled = true
      this.play()
    }
    document.body.append(d)
    d.showModal()
    this.refresh(message)
  }
  dropCheck() {
    if (this.check) {
      closeAudio(this.check)
      this.check = null
    }
  }
  inspect(file) {
    this.stop()
    this.dropCheck()
    const id = this.cue.id
    if (
      !file.size ||
      (!file.type.startsWith('audio/') && !/\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i.test(file.name))
    ) {
      this.refresh('请选择可以播放的音频。原来的设置已保留。')
      return
    }
    const a = (this.check = new Audio())
    const finish = (ok) => {
      if (this.check !== a || this.dead) return
      this.dropCheck()
      if (id !== this.cue.id || !this.dialog?.open) return
      if (ok) this.files.set(id, file)
      this.refresh(ok ? '已选录音 · ' + file.name : '录音没有打开，原来的设置已保留。')
    }
    a.oncanplay = () => finish(Number.isFinite(a.duration) && a.duration > 0)
    a.onerror = () => finish(false)
    a.preload = 'auto'
    a.src = URL.createObjectURL(file)
    this.refresh('正在检查录音…')
  }
  dispose() {
    this.dead = true
    this.dropCheck()
    this.stop()
    this.dialog?.close()
    this.bar.remove()
  }
}
