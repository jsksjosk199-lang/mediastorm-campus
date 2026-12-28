// The public walk has an optional contact card. No fetch, tracking, form
// submission or account is needed. Other hosts and offline copies omit it.
const leads = [
  ['展厅演示', '想让客户在来访前看一遍我们的展厅，重点看一台设备。'],
  ['访客找路', '想把从公司大门到接待室的路线做成手机能打开的导览。'],
  ['招聘介绍', '想让候选人面试前，先走一遍团队的工作区。'],
  ['影棚选景', '我们有间影棚，想让拍访谈的客人在手机上挑背景，把选好的机位发回来。'],
]
export function showOwnerLink() {
  return (
    (location.origin === 'https://jsksjosk199-lang.github.io' &&
      location.pathname.startsWith('/mediastorm-campus/')) ||
    (__DEV__ && location.protocol === 'file:' && new URL(location.href).searchParams.has('walk-preview'))
  )
}
export function contactSheet(tour) {
  const el = document.createElement('section')
  const g = tour.g
  const launcher = tour.by('walkContact')
  let active = -1,
    turn = 0
  el.className = 'wsContact'
  el.hidden = true
  el.setAttribute('role', 'dialog')
  el.setAttribute('aria-label', '联系作者')
  el.setAttribute('aria-modal', 'true')
  el.innerHTML = `
    <div class="wsBrief">
      <header><b>想把哪儿做成这样？</b>
      <button type="button" data-act="walkCancel" aria-label="关闭合作说明">×</button></header>
      <small>选个用途。去 X 留言时，把例句换成你的场地和需求。</small>
      <div class="wsCases" role="group" aria-label="导览用途">${leads.map(([label], i) => `<button type="button" data-act="walkUse:${i}">${label}</button>`).join('')}</div>
      <p tabindex="0"></p>
      <div class="wsNext">
        <button type="button" data-act="walkCopyBrief">复制这句</button>
        <a target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" href="https://x.com/yangshuvvw2">去 X 留言 ↗</a>
      </div>
      <small aria-live="polite"></small>
    </div>`
  tour.root.append(el)
  const note = el.querySelector('small:last-child')
  const body = el.querySelector('p')
  const cases = [...el.querySelectorAll('.wsCases button')]
  const cancel = el.querySelector('[data-act=walkCancel]')
  const link = el.querySelector('a')
  function select(i) {
    if (!leads[i]) return
    turn++
    active = i
    cases.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)))
    body.textContent = leads[i][1]
    note.textContent = '联系同人项目作者 @yangshuvvw2。不会自动发送，公开留言请省略地址和电话。'
  }
  function close(focus = true) {
    if (el.hidden) return
    turn++
    el.hidden = true
    tour.dialogOnly()
    document.body.classList.remove('walkBrief')
    if (focus) launcher.focus({ preventScroll: true })
  }
  async function copy() {
    const seq = ++turn
    try {
      await navigator.clipboard.writeText(leads[active][1])
      if (tour.g.wander === tour && seq === turn)
        note.textContent = '已复制。到 X 修改后再发送，公开留言请省略地址和电话。'
    } catch {
      if (tour.g.wander !== tour || seq !== turn) return
      body.focus()
      const range = document.createRange()
      range.selectNodeContents(body)
      const selection = getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      note.textContent = '浏览器未允许写入剪贴板。可以长按或手动复制选中的这句话。'
    }
  }
  function command(key, arg) {
    if (key === 'close' || key === 'walkCancel') close()
    if (key === 'walkUse') {
      select(+arg)
      cases[active].focus({ preventScroll: true })
    }
    if (key === 'walkCopyBrief') {
      tour.by('walkCopyBrief').focus({ preventScroll: true })
      return copy()
    }
  }
  el.addEventListener('keydown', (e) => {
    if (e.code !== 'Tab') return
    if (e.target === link && !e.shiftKey) {
      e.preventDefault()
      cancel.focus()
    } else if (e.target === cancel && e.shiftKey) {
      e.preventDefault()
      link.focus()
    }
  })
  el.addEventListener('click', (e) => {
    if (e.target === el) close()
  })
  function open() {
    g.input.clear()
    document.body.classList.add('walkBrief')
    // An earlier copy request may still be waiting for permission.
    tour.hideLink()
    tour.dialogOnly(el)
    el.hidden = false
    select(active < 0 ? (tour.room?.id === 'lounge' ? 3 : 0) : active)
    cancel.focus({ preventScroll: true })
  }
  return { open, close, command, el }
}
