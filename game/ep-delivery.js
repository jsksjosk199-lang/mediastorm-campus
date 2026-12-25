import { btn, tool } from './hud.js'
import { screeningAddress } from './ep-link.js'
import { epTitle, frameRate, totalFrames } from './episode-spec.js'
import { looks, joins, soundNames } from './ep-render.js'
import { printMovie, waveFile } from './ep-emit.js'
const press = (id, label, kind = 'epOutline', icon = 'download') => btn('cam:' + id, label, kind, icon)
export class Delivery {
  constructor(owner, node) {
    this.owner = owner
    this.node = node
    this.open = false
  }
  show() {
    this.owner.pause()
    this.open = true
    this.node.hidden = false
    this.paint()
    const { audio } = this.owner
    if (!audio.buffer && this.owner.draft.sound) {
      audio.pending?.then((buffer) => {
        if (!this.open || this.job || !buffer) return
        const footer = this.node.querySelector('footer')
        if (footer && !footer.querySelector('[data-act="cam:wave"]'))
          footer.insertAdjacentHTML('beforeend', press('wave', '另存混音 WAV', 'camGhost'))
      })
    }
  }
  close() {
    this.stop()
    this.open = false
    this.node.hidden = true
    this.node.innerHTML = ''
    this.owner.redraw = true
  }
  stop() {
    this.job?.abort()
    this.job = null
  }
  dispose() {
    this.stop()
    this.result = null
  }
  paint() {
    const { node, owner, job, result } = this
    const { draft: d } = owner
    const ready = !!owner.audio.buffer
    const sound = ready ? press('wave', '另存混音 WAV', 'camGhost') : ''
    const info = [
      (totalFrames(d) / frameRate).toFixed(2) + ' 秒',
      '24 fps',
      looks[d.grade],
      joins[d.join],
      soundNames[d.sound],
    ].join('　·　')
    const muted = !d.sound
      ? '按剪辑设置导出静音片。'
      : owner.audio.failed
        ? '音轨未能载入。可继续导出无声画面。'
        : '浏览器支持 AAC 时会合并现场声。其他情况可单独保存混音。'
    let actions, tip
    if (job) {
      actions = press('cancel', '取消导出', 'epOutline', 'x')
      tip = `<div class="proofMeter"><progress value="0" max="1"></progress><span>准备音画</span></div>请将页面保持在前台。影片会逐帧绘制。`
    } else if (result) {
      const mb = (result.file.size / 1048576).toFixed(1)
      actions = press('save', '保存 MP4', 'epOk') + sound + press('other', '换画质', 'camGhost', 'refresh')
      tip = `<b>${result.height}p　·　${mb} MB　·　${result.audio ? '含双声道现场声' : '静音'}</b><br>${result.audio ? '影片已在本机生成。' : d.sound && ready ? '此版本未合并音频，请同时保存混音。' : '这支影片只有画面。'}`
    } else {
      actions = press('hd', '生成 720p', 'epOk') + press('full', '1080p') + sound
      tip = this.issue || muted
    }
    node.innerHTML = `<section role="dialog" aria-label="本机导出">
   <header><span>03　 /　 本机导出</span>${tool('cam:back', 'x', '返回放映')}</header>
   <h2>${epTitle}</h2>
   <small>${info}</small>
   <div role="status">${tip}</div>
   <footer>${actions}</footer>
   ${
     job
       ? ''
       : `<div class="cutCopy">
     <label>发给朋友试剪 <small>链接里只有四个镜头和剪辑参数</small></label>
     <div><input readonly aria-label="试剪链接" dir="ltr">${press('copy', '复制链接', 'camGhost', 'film')}</div>
     <small role="status" id="copyHint">对方能看、能改，也可以发回自己的版本。</small>
   </div>`
   }
   </section>`
    if (!job) {
      const input = node.querySelector('.cutCopy input')
      input.value = screeningAddress(owner.ep, location)
      input.onfocus = () => input.select()
    }
  }
  async copy() {
    const el = this.node.querySelector('.cutCopy input')
    const hint = this.node.querySelector('#copyHint')
    if (!el || !hint) return
    try {
      await navigator.clipboard.writeText(el.value)
      hint.textContent = '已复制。粘贴给朋友就可以一起看。'
    } catch {
      el.focus()
      el.select()
      hint.textContent = '已选中链接，按 Ctrl+C 或长按复制。'
    }
  }
  async start(width) {
    const { owner } = this
    const ctrl = (this.job = new AbortController())
    const current = () => this.job === ctrl && !ctrl.signal.aborted
    this.issue = ''
    this.paint()
    const bar = this.node.querySelector('progress')
    try {
      const mix = await owner.audio.prepare(owner.ep, owner.draft)
      if (!current()) return
      const result = await printMovie(owner.negative, owner.draft, mix, {
        width,
        signal: ctrl.signal,
        progress: (i, n) => {
          if (!current()) return
          const value = i / n
          bar.value = value
          bar.nextElementSibling.textContent = Math.floor(value * 100) + '%　' + i + ' / ' + n
        },
      })
      if (!current()) return
      if (!result)
        this.issue =
          width === 1920
            ? '当前浏览器无法生成 1080p。可以选择 720p。'
            : '当前浏览器不支持 H.264 导出，仍可在这里看片。可尝试在桌面 Chrome 或 Edge 的安全页面上制作。'
      this.result = result
    } catch {
      if (current()) this.issue = '导出中断。可以复制试剪链接留个备份，或关闭其他页面后重试 720p。'
    } finally {
      if (current()) {
        this.job = null
        owner.redraw = true
        this.paint()
      }
    }
  }
  save(wave) {
    const b = wave ? this.owner.audio.buffer : this.result?.file
    if (!b) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(wave ? waveFile(b) : b)
    a.download = '开机日-' + epTitle + (wave ? '-混音.wav' : '-' + this.result.height + 'p.mp4')
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
  command(key) {
    if (key === 'escape' || key === 'back') return this.close()
    if (key === 'cancel') return this.close()
    if (this.job) return
    if (key === 'copy') return this.copy()
    if (key === 'other') {
      this.result = null
      this.paint()
    }
    if (key === 'hd' || key === 'full') this.start(key === 'full' ? 1920 : 1280)
    if (key === 'save' || key === 'wave') this.save(key === 'wave')
  }
}
