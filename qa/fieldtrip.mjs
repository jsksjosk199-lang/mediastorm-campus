// Exercise the actual single-file game with browser input only. No scene hooks.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { Session, fileUrl, opts } from './session.mjs'
const portable = process.env.PORTABLE_DIR
const remote = process.env.GAME_URL
const game = portable
  ? fileUrl(path.join(portable, '影视飓风·开机日.html'))
  : remote || fileUrl('dist/影视飓风·开机日.html')
const mobile = !!process.env.MOBILE
const prefix = 'walk-' + (remote ? 'web' : portable ? 'zip' : 'file') + (mobile ? '-touch' : '')
const numbers = [6, 13, 15, 34, 35, 38]
const session = new Session({ prefix, url: game + '#scout-4', manual: false, device: opts() })
await session.execute(async (t) => {
  const p = t.page
  if (portable) await p.context().setOffline(true)
  const click = async (sel) => {
    const item = p.locator(sel + ':visible').first()
    if (mobile) await item.tap({ timeout: 20000 })
    else await item.click({ timeout: 20000 })
  }
  const act = (name) => click('[data-act="' + name + '"]')
  const loaded = async () => {
    await p.locator('#boot').waitFor({ state: 'hidden' })
    await p.locator('.scoutPage').waitFor({ state: 'visible' })
    assert.equal(await p.locator('.scoutHeading h2').innerText(), '五号楼的天光')
    const order = await p
      .locator('.scoutTake')
      .evaluateAll((xs) => xs.map((x) => Number(x.dataset.act.split(':')[1]) + 1))
    assert.deepEqual(order, numbers)
    assert.ok(
      await p.evaluate(
        () => (!window.game || window.game === document.getElementById('game')) && !window.debugGame,
      ),
    )
  }
  await loaded()
  await act('scoutTake:5')
  for (const [i, num] of numbers.entries()) {
    const panel = p.locator('#shootInfo button')
    await panel.waitFor({ state: 'visible' })
    const label = String(num).padStart(2, '0')
    assert.ok((await panel.textContent()).includes(label))
    if (i % 2 === 1) {
      const before = await panel.textContent()
      if (mobile) await click('#shootInfo button')
      else await p.keyboard.press('n')
      await p.waitForFunction(
        (old) => document.querySelector('#shootInfo button')?.textContent !== old,
        before,
      )
    }
    await act('shutter')
    await p.waitForFunction(
      (n) => document.querySelector('#previewSnap strong')?.textContent?.includes(n + ' / 6'),
      i + 1,
    )
    await click('.finderFoot button.accent')
  }
  await loaded()
  assert.equal(await p.locator('.scoutCard.stamped').count(), 6)
  await t.shot('six')
  const [download] = await Promise.all([p.waitForEvent('download', { timeout: 46000 }), act('scoutExport')])
  assert.equal(download.suggestedFilename(), '开机日-勘景本-04-五号楼的天光.jpg')
  const file = 'visuals/' + prefix + '.jpg'
  await download.saveAs(file)
  assert.ok(fs.statSync(file).size > 120000)
  const size = await t.eval(
    async (src) => {
      const im = new Image()
      im.src = src
      await im.decode()
      return [im.naturalWidth, im.naturalHeight]
    },
    'data:image/jpeg;base64,' + fs.readFileSync(file).toString('base64'),
  )
  assert.deepEqual(size, [1620, 2160])
  await p.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  await loaded()
  assert.equal(await p.locator('.scoutCard.stamped').count(), 6)
  assert.deepEqual(t.errors, [])
  console.log(prefix, 'scout-4', numbers.join('/'), 'export', size.join('x'), 'reload OK')
})
