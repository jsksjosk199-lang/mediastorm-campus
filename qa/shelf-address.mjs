// Open a normal release. Clipboard permission is simulated in this isolated
// browser, and no test writes to the user's actual system clipboard.
import { strict as a } from 'node:assert'
import { start } from './browser.mjs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { readPhoneAddress, phoneAddress } from '../game/phone-link.js'

const old = process.argv.includes('--before'),
  hand = !!process.env.MOBILE
const online = process.argv.includes('--public')
const app = process.env.SHELF_FILE || 'dist/影视飓风·开机日.html'
const root = 'https://jsksjosk199-lang.github.io/mediastorm-campus/'
const source = online ? root + 'play/' : pathToFileURL(resolve(app)).href
const stage = phoneAddress(0)
const testname = (process.env.PREFIX || 'product') + '-' + (hand ? 'hand' : 'desk')
const hash = (b) => createHash('sha256').update(b).digest('hex')
const folder = 'visuals/' + testname
const proof = {
  mobile: hand,
  old,
  online,
  local: online ? null : hash(fs.readFileSync(app)),
  links: [],
  screens: [],
  errors: [],
  remote: [],
  ok: false,
}
const screen = {
  viewport: hand ? { width: 390, height: 844 } : { width: 1380, height: 824 },
  isMobile: hand,
  hasTouch: hand,
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
}
let { browser, page: p } = await start(screen)
fs.mkdirSync(folder, { recursive: true })
p.setDefaultTimeout(54000)
p.on('pageerror', (e) => proof.errors.push(e.message))
p.on('request', (r) => {
  if (/^https?:/.test(r.url()) && (!online || !r.url().startsWith(root)))
    proof.remote.push(new URL(r.url()).origin)
})
const hashNow = () => new URL(p.url()).hash
const press = async (sel) => {
  let b = p.locator(sel + ':visible').first()
  await b.waitFor()
  const hit = await b.evaluate((el) => {
    const q = el.getBoundingClientRect()
    return el.contains(document.elementFromPoint(q.left + q.width * 0.5, q.top + q.height * 0.5))
  })
  a.ok(hit, 'unreachable ' + sel)
  await (hand ? b.tap() : b.click())
}
const act = (k) => press('[data-act="' + k + '"]')
const get = async () =>
  p.evaluate(() => {
    let selected = document.querySelector('.shelfStrip button:not(.shelfPoint)[aria-pressed=true]')
    let guide = document.querySelector('.station.guidePoint .shelfPoint[aria-pressed=true]')
    let value = document.querySelector('.station .stopUrl')
    return {
      number: selected ? Number(selected.dataset.act.split(':')[1]) : null,
      point: !!guide,
      manual: value?.value || null,
      title: document.querySelector('.station footer h2')?.innerText,
      precise: !!value && value.selectionStart === 0 && value.selectionEnd === value.value.length,
      show: !!value && !!value.offsetWidth,
      address: location.hash,
      count: history.length,
      made: window.saved?.slice(-1)[0] || null,
      stage: document.querySelector('[data-act=sayLine]')?.getAttribute('aria-pressed'),
    }
  })
const strip = async () => {
  await p.locator('body[data-ok="1"]').waitFor({ state: 'attached', timeout: 175000 })
  await p.locator('#boot').waitFor({ state: 'detached', timeout: 79000 })
  await p.locator('.shelfStrip:visible').waitFor()
  a.equal(await p.evaluate(() => typeof window.debugGame), 'undefined')
}
const record = async (t) => {
  await p.waitForTimeout(960)
  const bytes = await p.screenshot({ type: 'jpeg', quality: 95, path: folder + '/' + t + '.jpg' })
  a.ok(bytes.length > 15000)
  proof.screens.push({ file: t + '.jpg', sha: hash(bytes) })
}
const check = async (number, point, manual = false) => {
  const row = await get()
  a.equal(row.number, number)
  a.equal(row.point, point)
  if (number) a.ok(row.title.includes('第 ' + number + ' 台'))
  const key = old ? stage : phoneAddress(number, point)
  a.equal(row.address, key)
  if (manual) {
    a.ok(row.show && row.manual)
    a.equal(row.manual, (online ? source : root) + key)
    a.equal(new URL(row.manual).search, '')
  }
  if (!old) a.deepEqual(readPhoneAddress(row.address), { handset: number, guide: point })
  proof.links.push(row)
  return row
}
const copy = async (n, kind) => {
  const count = await p.evaluate(() => window.saved.length)
  await act('stopLink')
  await p.waitForFunction((i) => window.saved.length === i + 1, count)
  const result = await check(n, kind)
  a.equal(result.made, (online ? source : root) + result.address)
  return result.made
}

try {
  if (!online) await p.context().setOffline(true)
  await p.addInitScript(() => {
    window.saved = []
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (s) => {
          if (window.next === 'delay')
            return new Promise((ok, bad) => {
              window.refuse = () => bad(Error('deferred'))
            })
          if (window.next === 'deny') throw Error('refused')
          window.saved.push(s)
        },
      },
    })
  })
  await p.goto(source + (online ? '' : '?room=sample') + stage, {
    waitUntil: 'domcontentloaded',
    timeout: 177000,
  })
  await strip()
  const initial = await check(0, false)
  await act('shelf:8')
  await check(1, true)
  await act('shelf:7')
  const t = Date.now()
  await check(7, true)
  await p.waitForTimeout(102)
  await act('shelf:3')
  proof.interval = Date.now() - t
  const three = await copy(3, true)
  await record('point')
  await act('shelf:3')
  const atItem = await copy(3, false)
  await record('back')
  a.equal((await get()).count, initial.count)
  if (!old) {
    a.notEqual(three, atItem)
    await p.evaluate(() => {
      window.next = 'deny'
    })
    await act('stopLink')
    const box = await check(3, false, true)
    a.ok(box.precise)
    await act('shelf:8')
    await check(3, true, true)
    await act('shelf:7')
    await check(7, true, true)
    await act('shelf:3')
    await check(3, true, true)
    await act('shelf:3')
    await check(3, false, true)
    await record('manual')
    await act('stopLink')
    await p.evaluate(() => {
      window.next = 'delay'
    })
    await act('stopLink')
    await p.waitForFunction(() => typeof window.refuse === 'function')
    await act('shelf:1')
    await p.evaluate(() => window.refuse())
    await p.locator('.stopUrl').waitFor()
    await check(1, false, true)
    await act('stopLink')
    await p.evaluate(() => {
      window.next = 'ok'
    })
    await act('shelf:3')
    await check(3, false)
    await act('tourIndex')
    await p.locator('.tourGrid').waitFor()
    await p.keyboard.press('Escape')
    await p.locator('.shelfStrip:visible').waitFor()
    await check(3, false)
    await act('stopNext')
    await p.waitForFunction(() => location.hash === '#spot-30')
    await act('stopPrev')
    await p.locator('.shelfStrip:visible').waitFor()
    await check(0, false)
    await act('tourIndex')
    const tile = p.locator('[data-act="tourPick:28"]').first()
    await tile.scrollIntoViewIfNeeded()
    await act('tourPick:28')
    await check(0, false)
    for (let n of [1, 2, 3, 4, 5, 6, 7]) {
      if (hand) await act('shelf:' + n)
      else await p.keyboard.press(String(n))
      await check(n, false)
      await act('shelf:8')
      await check(n, true)
      await act('shelf:0')
      await check(0, false)
    }
    await p.evaluate((k) => {
      location.hash = k
    }, new URL(three).hash)
    await p.locator('.guidePoint [data-act="shelf:3"][aria-pressed=true]').waitFor()
    await check(3, true)
    await p.evaluate((k) => {
      location.hash = k
    }, new URL(atItem).hash)
    await p.locator('.station:not(.guidePoint) [data-act="shelf:3"][aria-pressed=true]').waitFor()
    await check(3, false)
  }
  // New navigations use no local save or path from the first context.
  const reopen = old
    ? [[atItem, 0, false, 'legacy']]
    : [
        [atItem, 3, false, 'open'],
        [three, 3, true, 'reopen'],
      ]
  // Exercise all shared item numbers in fresh, offline profiles in the long pass.
  if (!old && !online && process.argv.includes('--all')) {
    reopen.push([root + stage, 0, false, 'whole'])
    for (let i = 1; i <= 7; i++) {
      if (i === 3) continue
      for (const point of [false, true])
        reopen.push([root + phoneAddress(i, point), i, point, (point ? 'point-' : 'back-') + i])
    }
  }
  for (const [arrive, want, point, label] of reopen) {
    await p.context().close()
    p = await browser.newPage(screen)
    p.setDefaultTimeout(54000)
    p.on('pageerror', (e) => proof.errors.push(e.message))
    p.on('request', (r) => {
      if (/^https?:/.test(r.url()) && (!online || !r.url().startsWith(root)))
        proof.remote.push(new URL(r.url()).origin)
    })

    if (!online) await p.context().setOffline(true)
    await p.addInitScript(() => {
      window.saved = []
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (s) => {
            if (window.next === 'delay')
              return new Promise((ok, bad) => {
                window.refuse = () => bad(Error('deferred'))
              })
            if (window.next === 'deny') throw Error('refused')
            window.saved.push(s)
          },
        },
      })
    })

    await p.goto(online ? arrive : source + new URL(arrive).hash, {
      waitUntil: 'domcontentloaded',
      timeout: 188000,
    })
    await strip()
    await check(want, point)
    a.equal(await p.evaluate(() => window.saved.length), 0)
    a.equal(await p.locator('.stopUrl').count(), 0)
    a.equal(await copy(want, point), arrive)
    await record(label)
    console.log('Restored', label, hashNow())
  }
  a.deepEqual(proof.errors, [])
  a.deepEqual(proof.remote, [])
  proof.ok = true
  console.log(
    'Phone links',
    testname,
    old ? 'old shelf only' : 'item and guide',
    proof.interval,
    proof.links.length,
    three,
    atItem,
  )
} catch (e) {
  proof.reason = String(e).slice(0, 294)
  await record('issue').catch(() => {})
  throw e
} finally {
  fs.writeFileSync(folder + '/checks.json', JSON.stringify(proof, null, 2))
  await browser.close()
}
