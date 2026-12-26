import { $ } from './hud.js'
import { icon } from './icons.js'
import { V, PI, T, clamp } from './kit.js'
import { LightResponse } from './light-response.js'
import { GlassMeter } from './glass-meter.js'
import { timeCode } from './attention.js'

// The rail sits between the displays and the subject. It is operated from
// behind the screens: the editor keeps cutting, the visible reel never seeks.
const bay = (x, y, z) => V(27.7545 - z, y, x - 12.358)
export class GlassRail {
  constructor(shot, surface) {
    this.shot = shot
    this.surface = surface
    this.meter = new GlassMeter(surface, surface.material.uniforms.rightDisplay.value)
    this.dark = true
    this.aim = V()
    this.axis = V()
    this.outgoing = V()
    this.normalMatrix = new T.Matrix3()
    this.center = V().applyMatrix4(this.meter.inverse.clone().invert())
    this.mask = 0
    this.room = shot.g.world.lighting?.uniforms?.bayBlackout
    this.iris = shot.g.world.lighting?.uniforms?.bayPupil
    this.response = new LightResponse()
    this.dimmer = surface.material.uniforms.bayBlackout
    this.active = false
  }
  power(dark) {
    this.dark = dark
    const setting = Number(this.active && dark)
    if (this.room) this.room.value = setting
    this.dimmer.value = setting
    if (this.active) this.response.switchTo(dark, this.shot.g.p.settings.reduce)
    else this.response.reset()
    this.update(0)
    $('glassLamp').innerHTML =
      icon(dark ? 'sun' : 'moon', 17) + '<span>' + (dark ? '开顶灯' : '关顶灯') + '</span>'
    $('glassLamp').setAttribute('aria-label', dark ? '打开剪辑室顶灯' : '关闭剪辑室顶灯')
    $('glassLamp').setAttribute('aria-pressed', String(!dark))
  }
  update(dt) {
    if (this.iris) this.iris.value = this.response.step(dt)
  }
  engage(on) {
    if (this.active === on) return
    const s = this.shot
    this.active = on
    if (on) {
      this.returnTo = [s.target, s.progress, s.zoom, s.lensShift]
      s.aim(0)
      s.progress = 0
      s.setZoom(0.5)
      s.lensShift = 0.5
      this.mask = 0
      this.lock = false
    } else {
      const [target, pos, zoom, shift] = this.returnTo
      s.aim(target)
      s.progress = pos
      s.setZoom(zoom)
      s.lensShift = shift
    }
    s.drag = null
    s.g.redraw = true
    const control = $('glassSwitch')
    control.innerHTML = icon(on ? 'back' : 'focus', 17) + (on ? '回工位' : '拍倒影')
    control.setAttribute('aria-pressed', String(on))
    $('glassLamp').hidden = !on
    $('glassRead').hidden = !on
    $('jitFocus').hidden = true
    $('jitRig').classList.toggle('glassRail', on)
    $('jitView').setAttribute(
      'aria-label',
      on ? '左右划移动微距机位，双指变焦，轻点按下快门' : '左右摇镜，双指变焦，点人物或屏幕切换构图',
    )
    const labels = on ? ['左移', '居中', '右移'] : ['双屏', '全景', '齐远']
    document.querySelectorAll('.jitPans button').forEach((button, i) => {
      button.firstChild.nodeValue = labels[i]
    })
    this.power(this.dark)
  }
  compose() {
    const s = this.shot,
      g = s.g
    this.surface.updateWorldMatrix(true, false)
    // Fit to the actual centre vertex. Face motion and idle posture shift
    // the reflection, but the focus target stays on the glass.
    this.aim
      .fromBufferAttribute(this.surface.geometry.attributes.position, 0)
      .applyMatrix4(this.surface.matrixWorld)
    const u = s.progress
    // Half-stabilised close focus: follow a fraction of the chief ray from
    // the centre of the program display. The subject can still lean out.
    this.normalMatrix.getNormalMatrix(this.surface.matrixWorld)
    this.axis
      .fromBufferAttribute(this.surface.geometry.attributes.normal, 0)
      .applyNormalMatrix(this.normalMatrix)
    const ray = this.outgoing.subVectors(this.aim, this.center).normalize().reflect(this.axis)
    const distance = clamp((28.4045 - this.aim.x) / Math.max(0.35, ray.x), 0, 0.87)
    const x = clamp(this.aim.z + ray.z * distance + 12.358, -0.6, 0.6)
    const y = clamp(this.aim.y + ray.y * distance - 1.14, -0.175, 0.194)
    const eye = bay(-0.03 + 0.62 * x + 0.466 * u, 1.14 + 0.62 * y + 0.024 * u * u, -0.65 + 0.047 * u * u)
    const dist = Math.max(0.16, this.aim.distanceTo(eye))
    const w = 0.118 - 0.061 * s.lensShift
    this.focus = dist
    s.lens = (36 * dist) / w
    s.baseFov = (360 / PI) * Math.atan((w * 9) / (32 * dist))
    const angle = (360 / PI) * Math.atan(w / (2 * dist * Math.min(16 / 9, g.camera.aspect)))
    g.focus = g.lookBetween(eye, this.aim, angle)
  }
  finish() {
    const s = this.shot,
      cam = s.g.camera
    this.compose()
    const { x, y, z } = s.g.focus
    cam.position.set(x, y, z)
    cam.lookAt(this.aim)
    if (cam.fov !== s.g.focus.fov) {
      cam.fov = s.g.focus.fov
      cam.updateProjectionMatrix()
    }
    cam.updateMatrixWorld()
    this.mask = this.meter.read(cam)
    this.lock = this.live(s.take.frame) && this.mask === 7
    if (s.stage !== 'live') return
    const count = (this.mask & 1) + ((this.mask >> 1) & 1) + (this.mask >> 2)
    const live = this.live(s.take.frame)
    const got = live ? count : 0
    const lamps = $('glassRead')
    lamps.classList.toggle('acquired', this.lock)
    const text = got + ' / 3'
    const seen = live ? this.mask : 0
    if (this.reading !== seen) {
      this.reading = seen
      lamps.lastElementChild.textContent = text
      // The last lens on the physical display sits on the left in the glass.
      for (let k = 0; k < 3; k++)
        lamps.firstElementChild.children[k].classList.toggle('on', !!(seen & (4 >> k)))
    }
    $('jitFire').classList.toggle('ready', this.lock)
    const prompt = s.drag?.pinch
      ? '变焦  ·  ' + Math.round(s.lens) + ' mm'
      : this.lock
        ? '三支都在，按快门！'
        : s.take.hold
          ? '等他继续剪…'
          : !live
            ? '等三支镜头映进眼镜'
            : this.nudge()
    if ($('jitNote').textContent !== prompt) $('jitNote').textContent = prompt
  }
  nudge() {
    const left = !(this.mask & 4)
    const right = !(this.mask & 1)
    if (left && right) return '按「居中」找回整排镜头'
    if (right) return '向右移一点，右边还缺一截'
    if (left) return '向左移一点，左边还缺一截'
    return '点「居中」收全三支镜头'
  }
  live(stamp) {
    return stamp >= 96 && stamp < 144 && this.surface.material.uniforms.sheetReady.value === 1
  }
  // The LCD and glasses sample the same 12×12 sheet. Retain just the
  // tile exposed at the shutter, independently of the running desk.
  compareStill(stamp) {
    const { rush, sheetReady } = this.surface.material.uniforms
    const image = rush.value.image
    if (!sheetReady.value || !image?.naturalWidth || !image.naturalHeight) return
    const panel = document.createElement('canvas')
    const w = (panel.width = image.naturalWidth / 12)
    const h = (panel.height = image.naturalHeight / 12)
    const ctx = panel.getContext('2d')
    if (!ctx) return
    ctx.drawImage(image, (stamp % 12) * w, Math.floor(stamp / 12) * h, w, h, 0, 0, w, h)
    panel.setAttribute('aria-label', '右屏原帧 ' + timeCode(stamp))
    const compare = document.createElement('button')
    compare.id = 'matchGlass'
    compare.dataset.act = 'matchGlass'
    compare.setAttribute('aria-pressed', 'false')
    compare.setAttribute('aria-label', '对照快门时刻的右屏')
    const caption = document.createElement('span')
    caption.textContent = '看右屏'
    compare.append(panel, caption)
    $('jitStill').append(compare)
  }
  swapStill() {
    const still = $('jitStill')
    const button = $('matchGlass')
    if (!button || !still.contains(button)) return
    const main = still.firstElementChild,
      other = button.firstElementChild
    // Keep the original photo as the sole export and album source, even
    // when the visitor saves while looking at the comparison frame.
    still.insertBefore(other, main)
    button.prepend(main)
    const preview = main === this.shot.proof.frame
    button.setAttribute('aria-pressed', String(preview))
    button.setAttribute('aria-label', preview ? '回看镜片照片' : '对照快门时刻的右屏')
    button.lastElementChild.textContent = preview ? '看镜片' : '看右屏'
  }
  result(stamp) {
    const count = (this.mask & 1) + ((this.mask >> 1) & 1) + (this.mask >> 2)
    const hit = this.mask === 7 && this.live(stamp)
    const quality = hit
      ? '三支都拍进去了'
      : !this.live(stamp)
        ? '这一帧还没切到镜头'
        : count
          ? '只拍进了' + count + '支'
          : '错过了右屏的倒影'
    const guide = hit
      ? '放大看镜片。右屏在 ' + timeCode(stamp) + ' 的画面也在里面。'
      : !this.live(stamp)
        ? '等屏幕切到三支镜头再按快门。'
        : this.nudge() + '。'
    return { hit, quality, guide, glass: true, mask: this.live(stamp) ? this.mask : 0 }
  }
}
