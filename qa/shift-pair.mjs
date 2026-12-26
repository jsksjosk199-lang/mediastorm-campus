// Exercise the real package in two fresh browser profiles. Read the link
// from the sender's card. Reopen that route on the other form factor, then
// compare the contact sheets and identify the shot using the preview pixels.
import assert from 'node:assert/strict'
import { Session, fileUrl, dims } from './session.mjs'
import { readRelay } from '../game/turnover.js'

const web = process.argv.includes('--public')
const home = 'https://jsksjosk199-lang.github.io/mediastorm-campus/play/'
const root = web ? home : fileUrl((process.env.PORTABLE_DIR || 'dist') + '/影视飓风·开机日.html')
const firstPhone = !!process.env.MOBILE
const shotName = (web ? 'web' : 'kit') + (firstPhone ? '-phone' : '-desk') + '-shift'
function fresh(touch, href, role) {
  return new Session({
    url: href,
    manual: false,
    prefix: shotName + '-' + role,
    device: touch
      ? { ...dims(390, 844), isMobile: true, hasTouch: true, deviceScaleFactor: 1.32 }
      : dims(1376, 774),
  })
}
async function use(p, touch, target) {
  const el = p.locator(target + ':visible').first()
  await el.waitFor()
  if (touch) await el.tap()
  else await el.click()
}
const button = (id) => '[data-act="relay:' + id + '"]'
const title = (p, words) =>
  p.waitForFunction((s) => document.querySelector('#sTitle')?.textContent === s, words, { timeout: 60000 })

async function readPlates(page, selector) {
  return page.locator(selector).evaluateAll((nodes) =>
    nodes.map((image) => {
      const c = document.createElement('canvas')
      c.width = 96
      c.height = 54
      const g = c.getContext('2d', { willReadFrequently: true })
      g.imageSmoothingEnabled = true
      g.imageSmoothingQuality = 'high'
      g.drawImage(image, 0, 0, c.width, c.height)
      const rgba = g.getImageData(0, 0, c.width, c.height).data
      return Array.from({ length: c.width * c.height }, (_, i) =>
        Math.round((rgba[i * 4] + 2 * rgba[i * 4 + 1] + rgba[i * 4 + 2]) / 4),
      )
    }),
  )
}
const gap = (a, b) => a.reduce((sum, x, i) => sum + Math.abs(x - b[i]), 0) / a.length
function best(sample, roll) {
  assert.equal(roll.length, 3)
  assert.ok(sample.length === 96 * 54 && Math.max(...sample) - Math.min(...sample) > 65)
  const distance = roll.map((img) => gap(sample, img))
  const small = Math.min(...distance)
  assert.equal(distance.filter((x) => x < small + 8).length, 1, 'distinct views: ' + distance)
  return distance.indexOf(small)
}
async function ready(t) {
  const p = t.page
  if (!web) await p.context().setOffline(true)
  await p.locator('#boot').waitFor({ state: 'hidden' })
  assert.equal(await p.evaluate(() => typeof window.debugGame), 'undefined')
  return p
}
let hash, index, order
const send = fresh(firstPhone, root + '#relay', 'shoot')
await send.execute(async (t) => {
  const p = await ready(t)
  const turn = async (id, key) => (firstPhone ? use(p, true, button(id)) : p.keyboard.press(key))
  await title(p, '留一张样片')
  const count = firstPhone ? 1 : 2
  for (let i = 0; i < count; i++) await turn('right', 'ArrowRight')
  await t.shot('before')
  for (const [i, word] of [
    '取出存储卡',
    '贴好场记签',
    '扣上保护盒',
    '扫码还卡',
    '合上 037 号柜',
    '哪张是你拍的？',
  ].entries()) {
    await turn('next', i === 0 ? 'Space' : 'e')
    await title(p, word)
  }
  await t.shot('three')
  order = await readPlates(p, '#sRoll canvas')
  await turn('share', 'c')
  const field = p.locator('#deliveryURL')
  const address = await field.inputValue()
  assert.equal(p.url(), root + '#relay')
  const decoded = new URL(address)
  hash = decoded.hash
  assert.equal(address, home + hash)
  const entry = readRelay(hash)
  assert.equal(entry.slot, count)
  const [image] = await readPlates(p, 'dialog[open] canvas')
  index = best(image, order)
  assert.equal(entry.order[index], count)
  await t.shot('note')
  await use(p, firstPhone, '.ticketBack')
  await use(p, firstPhone, button('pick' + index))
  await title(p, '样片已上屏')
  await t.shot('match')
})
const receive = fresh(!firstPhone, root + hash, 'edit')
await receive.execute(async (t) => {
  const p = await ready(t)
  await p.locator('.ticketGo:visible').waitFor()
  assert.equal(await p.locator('#deliveryTitle').innerText(), '轮到你剪了')
  const [negative] = await readPlates(p, 'dialog[open] canvas')
  await t.shot('ready')
  await use(p, !firstPhone, '.ticketGo')
  await title(p, '哪一张是交给你的？')
  const contact = await readPlates(p, '#sRoll canvas')
  const selected = best(negative, contact)
  assert.equal(selected, index)
  for (const [i, img] of contact.entries())
    assert.equal(best(img, order), i, 'different slot in second session')
  await t.shot('find')
  await use(p, !firstPhone, button('pick' + ((index + 1) % 3)))
  await p.locator('#sTitle').filter({ hasText: '再看看' }).waitFor()
  await use(p, !firstPhone, button('again'))
  const [again] = await readPlates(p, 'dialog[open] canvas')
  assert.deepEqual(again, negative)
  await use(p, !firstPhone, '.ticketGo')
  assert.deepEqual(contact, await readPlates(p, '#sRoll canvas'))
  await use(p, !firstPhone, button('pick' + index))
  await title(p, '样片已上屏')
  await t.shot('screen')
  await use(p, !firstPhone, button('share'))
  assert.equal(await p.locator('#deliveryURL').inputValue(), home + hash)
  await use(p, !firstPhone, '.ticketBack')
  await use(p, !firstPhone, button('save'))
  await p.locator(button('album') + ':visible').waitFor()
  await use(p, !firstPhone, button('album'))
  const rows = p.locator('.galleryGrid .thumbnail')
  await rows.first().waitFor()
  assert.equal(await rows.count(), 1)
  await rows
    .first()
    .locator('img')
    .evaluate((img) => img.decode())
  const [saved] = await readPlates(p, '.galleryGrid .thumbnail img')
  assert.equal(best(saved, contact), selected)
  await t.shot('saved')
})
console.log(
  'Hand-off to a second browser passed',
  firstPhone ? 'phone to desktop' : 'desktop to phone',
  hash,
  index,
)
