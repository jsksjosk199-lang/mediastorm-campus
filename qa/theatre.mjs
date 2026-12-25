// Exercise the public file with real pointer and keyboard events. No dev hooks.
import { Session, opts, fileUrl } from './session.mjs'
import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import { timecode } from '../game/ep-move.js'
import { encodeCut, sampleCut, markCut } from '../game/ep-link.js'
const remote = process.env.GAME_URL,
  folder = process.env.PORTABLE_DIR
const base = remote || fileUrl(path.join(folder || 'dist', '影视飓风·开机日.html'))
const prefix =
  'cinema-' + (remote ? 'public' : folder ? 'portable' : 'offline') + (process.env.MOBILE ? '-mobile' : '')
const session = new Session({ prefix, manual: false, device: opts(), url: base + '#seat' })
const full = process.env.FULL_MOVIE
await session.execute(async (t) => {
  const p = t.page
  if (!remote) await p.context().setOffline(true)
  const control = (id) => p.locator('[data-act="cam:' + id + '"]:visible').first()
  const tap = async (id) => {
    const btn = control(id)
    if (process.env.MOBILE) await btn.tap()
    else await btn.click()
  }
  const current = async () => p.locator('.cutCopy input').inputValue()
  const act = (key) => p.keyboard.press(key)
  const frame = (label) => t.shot(label, 80)
  const film = async (id) => {
    await tap(id)
    await p.waitForFunction(() => !document.querySelector('.prDialog progress'), null, { timeout: 900000 })
    const result = await p.locator('.prDialog section').innerText()
    assert.match(result, /含双声道现场声/, result)
    for (const [button, ext] of [
      ['save', '.mp4'],
      ['wave', '.wav'],
    ]) {
      const ready = p.waitForEvent('download')
      await tap(button)
      const file = await ready
      const name = (process.env.CLIP || 'visuals/' + prefix) + ext
      await file.saveAs(name)
      assert.equal(await file.failure(), null)
      const size = fs.statSync(name).size
      assert.ok(size > 1024)
      console.log(name, size)
    }
  }
  await control('sit').waitFor()
  assert.ok(
    await p.evaluate(
      () => (!window.game || window.game === document.getElementById('game')) && !window.debugGame,
    ),
  )
  assert.match(await control('sit').textContent(), /坐下看片/)
  const timer = p.locator('.prTC')
  const before = await timer.innerText()
  await frame('fifth')
  assert.equal(await timer.innerText(), before)
  await tap('sit')
  await tap('photog')
  assert.equal(await control('photog').getAttribute('aria-pressed'), 'true')
  await p.waitForTimeout(1310)
  await frame('left')
  await tap('editor')
  assert.equal(await control('editor').getAttribute('aria-pressed'), 'true')
  await p.waitForTimeout(1510)
  await frame('right')
  await tap('front')
  await tap('deliver')
  const original = await current()
  assert.equal(new URL(original).hash, encodeCut(sampleCut()))
  if (remote) assert.equal(original, base + encodeCut(sampleCut()))
  if (full) await film(full === '1080' ? 'full' : 'hd')
  await tap('back')
  await tap('edit')
  assert.equal(await p.locator('.cutClip').count(), 4)
  await tap('join:2')
  assert.equal(await control('join:2').getAttribute('aria-pressed'), 'true')
  await frame('dissolve')
  await tap('lock')
  await tap('deliver')
  const shared = await current()
  assert.notEqual(shared, original)
  const hash = new URL(shared).hash
  assert.ok(hash.startsWith('#reel-'))
  // A genuinely new visit, even if only the fragment differs.
  await p.goto('about:blank')
  await p.goto(base + hash, { waitUntil: 'domcontentloaded' })
  await t.ready()
  await tap('edit')
  assert.equal(await control('join:2').getAttribute('aria-pressed'), 'true')
  await act('a')
  assert.equal(await control('join:0').getAttribute('aria-pressed'), 'true')
  await act('Escape')
  await p.locator('.cutSession:visible').waitFor({ state: 'hidden' })
  await p.locator('#game:visible').waitFor()
  // The public page also accepts a second incoming review in the same tab.
  const point = { frame: 209, x: 584, y: 379 }
  const pin = markCut(sampleCut(), point)
  await p.goto(base + pin, { waitUntil: 'domcontentloaded' })
  const counter = p.locator('.pinJog output')
  await counter.waitFor()
  assert.equal(await counter.textContent(), timecode(point.frame))
  await p.locator('.pinRing:visible').waitFor()
  await frame('mark')
  await tap('right')
  assert.equal(await counter.textContent(), timecode(point.frame + 1))
  await tap('original')
  assert.equal(await counter.textContent(), timecode(point.frame))
  await tap('unmark')
  await p.locator('.pinBar').waitFor({ state: 'hidden' })
  await act('Escape')
  await p.locator('#game:visible').waitFor()
  assert.equal(await p.evaluate(() => document.querySelector('#game').getContext('webgl2').getError()), 0)
  console.log(
    prefix,
    'screened, remixed, opened share URL, returned to campus. URL characters',
    shared.length,
  )
})
