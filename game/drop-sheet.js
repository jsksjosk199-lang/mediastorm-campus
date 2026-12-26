// The preview and the order both come from this browser's current roll.
// There is no upload. The only user-initiated external operation is copying
// an ordinary, inspectable web link to the clipboard.
import { icon } from './icons.js'
import { relayHash, shiftAddress } from './turnover.js'

export function showSheet(relay, send) {
  if (relay.dialog?.open || !relay.photo || !['find', 'done'].includes(relay.run.key)) return
  const code = relayHash(relay.run),
    address = shiftAddress(code, location)
  if (!address) return
  const panel = document.createElement('dialog')
  panel.className = 'handoverSheet' + (send ? ' handoverSend' : '')
  panel.setAttribute('aria-labelledby', 'deliveryTitle')
  panel.setAttribute('aria-describedby', 'deliveryHint')
  panel.innerHTML = `<section>
  <div class="ticketHead">
    <b>${icon('film', 21)} 主楼器材区 <i>→</i> 5 号楼</b>
    <span>037</span></div>
  <div class="ticketFilm">
    <canvas width="1024" height="576" role="img" aria-label="本次拍摄的样片"></canvas>
    <span>${send ? '交接样片' : '记住这张'}</span>
  </div>
  <div class="ticketCopy">
    <h2 id="deliveryTitle">${send ? '把这张交给朋友' : '轮到你剪了'}</h2>
    <p id="deliveryHint">${send ? '对方会看到同一组机位和相同的排列。照片由对方的浏览器重新拍摄，光线和人物可能有变化。' : '先看清样片。进剪辑室，从三张里找出刚才这张。想再看一眼，按 R 或点「重看样片」。'}</p>
    ${
      send
        ? `<label>接班链接<input id="deliveryURL" readonly spellcheck="false" autocomplete="off" type="text" aria-label="接班链接"></label>
       <span class="ticketResult" role="status" aria-live="polite">只分享题号，照片和存档留在本机。</span>`
        : ''
    }
    <div class="ticketActions">
      ${send ? '<button type="button" class="ticketBack">返回</button>' : ''}
      <button type="button" autofocus class="ticketGo">${icon(send ? 'link' : 'film', 20)}<span>${send ? '复制链接' : '记住了，去选片'}</span></button>
    </div>
  </div>
  </section>`
  const sheet = panel.querySelector('canvas')
  sheet.getContext('2d').drawImage(relay.photo, 0, 0, sheet.width, sheet.height)
  const action = panel.querySelector('.ticketGo')
  const close = () => {
    if (panel.open) panel.close()
    if (relay.dialog === panel) relay.dialog = null
    panel.remove()
  }
  // Do not let keyboard shortcuts activate the contact sheet under the note.
  panel.addEventListener('keydown', (event) => {
    event.stopPropagation()
    if (event.code === 'Escape') {
      event.preventDefault()
      close()
    }
  })
  panel.addEventListener('cancel', (e) => {
    e.preventDefault()
    close()
  })
  panel.addEventListener('close', close, { once: true })
  if (send) {
    const field = panel.querySelector('#deliveryURL')
    field.value = address
    field.addEventListener('click', () => field.select())
    const status = panel.querySelector('.ticketResult')
    panel.querySelector('.ticketBack').addEventListener('click', close)
    action.addEventListener('click', async () => {
      if (action.disabled || !panel.open) return
      action.disabled = true
      try {
        await navigator.clipboard.writeText(address)
        if (!panel.open) return
        action.querySelector('span').textContent = '已复制'
        status.textContent = '已复制链接，发给朋友就可以接班。'
      } catch {
        if (!panel.open) return
        field.focus()
        field.select()
        status.textContent = '链接已选中，请长按复制或按 Ctrl / ⌘ + C。'
      } finally {
        action.disabled = false
      }
    })
  } else action.addEventListener('click', close)
  relay.dialog = panel
  relay.el.append(panel)
  panel.showModal()
  action.focus({ preventScroll: true })
}
