import { $, btn, tool } from './hud.js'
import { icon } from './icons.js'
import fourthPhoto from './art/fourth.json'
import { partners } from './company-plan.js'
import { downloadUrl } from './gallery.js'
import { guests, lobbyX, pedestalZ } from './call.js'
import { printBadge } from './lobby-portraits.js'
import { boothAim, boothSize, exchangeMark, readExchange, rigCamera, rigCode, rigs } from './call-camera.js'
import { exposePrint, readPrints, proofPrint } from './proof-print.js'

function setAddress(mark) {
  if (location.hash === mark) return
  try {
    const url = new URL(location.href)
    url.hash = mark
    history.replaceState(history.state, '', url)
  } catch {
    // Some browsers disallow replaceState on a local file.
  }
}
const keyTip = (n) => `<kbd>${n}</kbd>`

export function guestCards(active) {
  return `<section class="dispatch" aria-label="第一人称拍摄"><div><strong>合伙人经营</strong><small>第一人称 · 共享项目</small></div>${guests.map((g, i) => `<button class="${active === i + 1 ? 'on' : ''}" data-act="officeRole:${i + 1}">${printBadge(i)}<span><b>${g.name}</b><small>${partners[i + 1].role}</small></span>${keyTip(7 + i)}</button>`).join('')}${btn('duo:0', '交换相机', 'guestHere', 'camera', '9')}</section>`
}

export function guestHit(g, x, y) {
  if (Math.abs(g.state.y) > 0.75 || !g.world.guests.visible) return -1
  const cam = g.camera.position
  for (const [i, o] of guests.entries()) {
    if (Math.hypot(g.state.x - o.x, g.state.z - pedestalZ) > 7.7) continue
    const dx = cam.x - o.x,
      dz = cam.z - pedestalZ
    if (dz * Math.cos(o.yaw) + dx * Math.sin(o.yaw) < 0.14) continue
    const p = g.project(o.x, 1.04, pedestalZ)
    const h = g.project(o.x, 1.9, pedestalZ)
    const r = Math.abs(h.y - p.y)
    if (p.behind || h.behind || r < 12 || Math.abs(x - p.x) > 0.44 * r + 3 || Math.abs(y - p.y) > r * 1.11)
      continue
    if (g.space.trace(cam, { x: o.x, y: 1.24, z: pedestalZ }, true, 0.012) > 0.975) return 2 - i
  }
  return -1
}

export const Exchange = {
  useGuest(i) {
    const pose = rigCamera(i)
    const end = { x: pose.x, z: pose.z, yaw: pose.yaw, pitch: i ? 0.113 : 0.123 }
    if (i) return this.takeOffice(i, 'free', end)
    this.close()
    this.state.mode = 1
    this.p.settings.show = true
    this.warp(end)
    this.hud.sync()
    this.keep()
    this.hud.hint('点选立绘拍照，点工牌切换经营身份', 'camera', 2750)
  },
  enterExchange(i = 0, k) {
    if (!rigs[i] || this.trip || this.flight || this.unit || this.wander || this.drive) return
    if (!this.exchange) {
      const hash = readExchange(location.hash) ? '' : location.hash
      this.open('duo')
      this.exchange = { i, k: 0, hash, review: false }
      if (!this.proofs) {
        this.proofs = [null, null, null]
        const proofs = this.proofs
        readPrints(this).then((frames) => {
          if (this.proofs !== proofs) return
          for (let j = 0; j < 3; j++) if (!proofs[j]) proofs[j] = frames[j]
          if (this.exchange && !this.exchange.review) this.paintBooth()
        })
      }
    }
    const slot = this.exchange
    this.nonce++
    slot.review = false
    slot.bonus = false
    slot.i = i
    slot.k = k ?? this.proofs[i]?.k ?? 0
    if (!rigs[i].lenses[slot.k]) slot.k = 0
    setAddress(exchangeMark(i, slot.k))
    this.focus = rigCamera(i, slot.k)
    this.paintBooth()
    this.cameraPose(0, true)
    this.redraw = true
  },
  exitExchange() {
    if (!this.exchange) return
    if (readExchange(location.hash)) setAddress(this.exchange.hash)
    this.exchange = null
  },
  fitBooth() {
    const d = this.exchange
    if (!d || d.review) return
    const avail = $('overlay').clientHeight
    const id = innerWidth + '-' + innerHeight + '-' + avail
    if (d.box === id) return
    d.box = id
    const box = boothSize(innerWidth, innerHeight, avail, !!d.i)
    boothAim(this.focus, box, innerHeight)
    const crop = $('proofGate')
    Object.assign(crop.style, {
      left: box.x + 'px',
      top: box.y + 'px',
      width: box.width + 'px',
      height: box.height + 'px',
    })
    $('overlay').classList.toggle('lowCase', box.short)
  },
  paintBooth() {
    const slot = this.exchange
    const i = slot.i,
      k = slot.k,
      r = rigs[i]
    const seen = this.proofs.filter(Boolean).length
    const done = seen === 3
    const has = this.proofs[i]
    const overlay = $('overlay')
    overlay.hidden = false
    overlay.className = 'proofBooth'
    const rail = rigs
      .map((v, j) => {
        const t = this.proofs[j]
        return `<button data-act="duo:${j}" aria-pressed="${j === i}" aria-label="${v.button}${t ? '，已拍' : ''}">${t ? `<img src="${t.thumb}" alt="">` : j ? printBadge(j - 1) : icon('camera', 19)}<span>${v.button}</span>${t ? icon('check', 14) : keyTip(rigCode[j])}</button>`
      })
      .join('')
    overlay.innerHTML = `<div class="gate" id="proofGate"><i></i><i></i><i></i><i></i></div>
      <header class="boothHead"><div><b>交换相机</b><small>${seen} / 3</small></div>
      <span aria-live="polite">${r.label}</span></header>
      <div class="boothExit">${btn('walkFromCall', i ? '带相机走' : '走进大厅', 'wanderCase', 'walk', 'W')}${tool('close', 'x', '退出', 'Esc')}</div>
      <nav aria-label="选择机位" class="callRail">${rail}</nav>
      <div class="boothFoot">
      <button class="callLens" data-act="callLens" title="切换景别 [G]"><b>${r.angles[k]} <small>${r.lenses[k]} mm</small></b><span>${icon('swap', 13)} ${r.angles[(k + 1) % r.angles.length]} ${keyTip('G')}</span></button>
      <button class="callSnap" data-act="callSnap" aria-label="${has ? '重拍' : '拍照'}，${r.label}" title="快门 [F]"><i>${icon('camera', 22)}</i><small>${keyTip('F')}</small></button>
      <button class="callNext ${has ? 'accentCase' : ''}" data-act="${done ? 'callReview' : 'callNext'}">${icon(done ? 'album' : 'right', 16)}<b>${done ? '看三联照' : '下一镜'}</b>${keyTip('E')}</button></div>
      <span class="caseLabel">非官方同人 · AI 静态立绘</span>`
    slot.box = ''
    this.fitBooth()
  },
  async reviewBooth() {
    if (!this.proofs.every(Boolean)) return
    const d = this.exchange
    const serial = ++this.nonce
    const preview = await proofPrint(this.proofs)
    if (!this.exchange || serial !== this.nonce) return
    d.review = preview
    d.bonus = false
    const overlay = $('overlay')
    overlay.className = 'proofReview'
    overlay.innerHTML = `<div class="caseResult"><img class="proofPaper" src="${preview}" alt="双人合照、李四维和 Tim 的三联照"></div>
      <section><div><small>开机日 / 03</small><h2>三张都拍齐了</h2><p>点照片单独保存</p></div>
      <nav>${this.proofs.map((p, i) => `<button data-act="callSave:${i}" title="保存${rigs[i].film}原图"><img src="${p.thumb}" alt="${rigs[i].film}">${icon('download', 15)}</button>`).join('')}</nav>
      <div class="proofActions">${btn('callSave:3', '保存三联照', 'primary', 'download')}${btn('duo:' + d.i, '返回取景', 'outline', 'back')}${btn('fourth', '第四张', 'outline goldenCase', 'album', 'E')}</div>
      </section>${tool('close', 'x', '关闭')}`
  },
  seeFourth() {
    const d = this.exchange
    if (!d?.review || !this.proofs.every(Boolean)) return
    d.bonus = true
    const el = $('overlay')
    el.className = 'proofReview fourthPlate'
    el.innerHTML = `<div class="caseResult"><img class="proofPaper" src="${fourthPhoto}" alt="Tim 和李四维在中庭朝玩家举起摄影机的同人插画"></div>
      <section><div><small>交换相机 / 04</small><h2>这次，镜头对着你。</h2><p>留意左边的滑梯。可以走进游戏，站到这张画的取景位置。</p><strong>AI 同人插画 · 非实拍</strong></div>
      <div class="proofActions">${btn('visitFourth', '去中庭原机位', 'primary', 'walk', 'E')}${btn('saveFourth', '保存插画', 'outline', 'download')}${btn('threeAgain', '看三联照', 'plain', 'back')}</div>
      </section>${tool('close', 'x', '返回三联照')}`
  },
  visitFourth() {
    const target = { x: -21.23, z: 6.85, yaw: Math.atan2(-0.37, 9.95), pitch: -0.0632 }
    this.close()
    this.p.settings.show = true
    this.state.mode = 1
    this.warp(target)
    this.hud.sync()
    this.hud.hint('主楼中庭 · 从左边的滑梯找到第四张的机位', 'camera', 3100)
    this.keep()
  },
  exchangeAction(key, n) {
    const d = this.exchange
    if (!d) return
    const i = d.i
    if (d.bonus) {
      if (['threeAgain', 'close'].includes(key)) return this.reviewBooth()
      if (key === 'saveFourth') return downloadUrl(fourthPhoto, '开机日-第四张-AI同人插画.webp')
      if (['visitFourth', 'callNext', 'walkFromCall'].includes(key)) return this.visitFourth()
      return
    }
    if (key === 'close') return d.review ? this.enterExchange(i, d.k) : this.close()
    if (key === 'duo') return this.enterExchange(n)
    if (key === 'walkFromCall') return this.useGuest(i, true)
    if (d.review) {
      if (key === 'fourth' || key === 'callNext') return this.seeFourth()
      if (key === 'callSave') {
        if (n === 3) downloadUrl(d.review, '开机日-交换相机-三联照.jpg')
        else if (this.proofs[n]) downloadUrl(this.proofs[n].src, '开机日-' + rigs[n].film + '.jpg')
      }
      return
    }
    if (key === 'callReview') return this.reviewBooth()
    if (key === 'callNext' || key === 'interact' || key === 'enter') {
      if (this.proofs.every(Boolean)) return this.reviewBooth()
      const next = [(i + 1) % 3, (i + 2) % 3].find((j) => !this.proofs[j])
      return this.enterExchange(next ?? (i + 1) % 3)
    }
    if (key === 'callLens' || key === 'lens')
      return this.enterExchange(i, (d.k + 1) % rigs[i].angles.length)
    if (['photo', 'callSnap', 'jump'].includes(key)) {
      this.nonce++
      this.cameraPose(0, true)
      this.draw(0)
      this.proofs[i] = exposePrint(this, i, d.k)
      this.sound.play('expose', 0.457)
      this.hud.flash()
      this.paintBooth()
      this.redraw = true
      if (this.proofs.every(Boolean)) return this.reviewBooth()
    }
  },
}
