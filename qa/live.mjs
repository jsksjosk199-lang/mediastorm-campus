// Production-file smoke test. Uses visible controls, no test hooks in the app.
import { Session, fileUrl, opts } from './session.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const file = process.env.GAME_URL || fileUrl('dist/影视飓风·开机日.html')
const mobile = !!process.env.MOBILE,
  prefix = process.env.PREFIX || 'prod'
const sample = Number(process.env.MEASURE || 2)
const s = new Session({
  url: file,
  manual: false,
  prefix,
  device: opts(),
  init: () => {
    window.deltas = []
    let last = 0
    function step(t) {
      if (last > 0 && window.deltas.length < 50000) window.deltas.push(t - last)
      last = t
      requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  },
})
const details = { runs: [], nav: [], errors: s.errors, warnings: s.warnings, requests: [], prefix }
async function probe(name, seconds = sample) {
  await s.eval(() => {
    window.deltas.length = 0
  })
  await s.page.waitForTimeout(Math.round(seconds * 1000))
  const t = await s.eval(() => {
    const k = document.querySelector('#game')
    const list = window.deltas.slice(1)
    const sort = list.slice().sort((a, b) => a - b)
    return {
      count: list.length,
      mean: Math.round(list.reduce((a, b) => a + b, 0) / list.length),
      median: Math.round(sort[Math.floor(0.5 * sort.length)]),
      p90: Math.round(sort[Math.floor(0.9 * sort.length)]),
      size: [k.width, k.height],
      css: [innerWidth, innerHeight],
      scale: devicePixelRatio,
      zone: document.querySelector('#zone').innerText,
    }
  })
  t.name = name
  details.runs.push(t)
  console.log(name, JSON.stringify(t))
  if (!process.env.NOSHOTS) await s.shot(name)
}
async function use(act, after) {
  const b = s.page.locator('[data-act="' + act + '"]:visible').first()
  if (mobile) await b.tap()
  else await b.click()
  if (after) await s.page.locator(after).first().waitFor({ state: 'visible' })
  details.nav.push(act)
}
try {
  await s.execute(async () => {
    const p = s.page
    // Only the single main document reload below may use the network on Pages.
    let expectedReload = false
    const doc = new URL(file)
    doc.hash = ''
    p.on('request', (r) => {
      if (!/^https?:/.test(r.url())) return
      if (
        expectedReload &&
        r.isNavigationRequest() &&
        r.frame() === p.mainFrame() &&
        r.url() === doc.href
      ) {
        expectedReload = false
        return
      }
      details.requests.push(new URL(r.url()).hostname)
    })
    assert.ok(
      await s.eval(
        () => (!window.game || window.game === document.getElementById('game')) && !window.debugGame,
      ),
      'Debug hooks in public build',
    )
    await p.locator('#boot').waitFor({ state: 'hidden' })
    await probe('entrance')
    const k = await s.eval(() => {
      const gl = document.querySelector('#game').getContext('webgl2')
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      return ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
    })
    details.gpu = k
    console.log('device', k)
    await use('near:he', '.chat')
    await use('accept:brief', '.startCard')
    await use('briefPick:0', '.projectPage .callout')
    await use('advance:warp', '#shutter')
    await use('shutter', '.finderFoot [data-act="advance:warp"]')
    await use('close', '#task')
    await use('roles', '.roleCard')
    await use('role:2', '#idcard')
    assert.ok((await p.locator('#idcard').innerText()).includes('摄影师'), 'wrong role')
    await use('map', '.mapPage')
    await use('location:3', '.mapPage')
    await use('mapGo', '#task')
    await p.waitForFunction(() => document.querySelector('#zone')?.textContent.includes('器材'))
    await probe('equipment')
    await use('map', '.mapPage')
    await use('location:9', '.mapPage')
    await use('mapGo', '#task')
    await probe('club')
    await use('roles', '.roleCard')
    await use('role:4', '#idcard')
    await use('ability', '#droneUI:not([hidden]) > button')
    await probe('aerial')
    await use('leaveDrone', '#task')
    await use('album', '.thumbnail')
    assert.ok((await p.locator('.thumbnail').count()) === 1)
    await use('close', '#task')
    if (!process.env.QUICK) {
      expectedReload = true
      await p.reload()
      expectedReload = false
      await s.ready()
      await p.locator('#boot').waitFor({ state: 'hidden' })
      await use('album', '.thumbnail')
      assert.equal(await p.locator('.thumbnail').count(), 1, 'reload lost image')
      await use('close', '#task')
      await use('help', '.settingsGrid')
      await use('home', '#task')
      if (mobile) {
        const pad = await p.locator('#joy').boundingBox()
        assert.ok(pad?.width > 45, 'no usable touch pad')
        const cdp = await p.context().newCDPSession(p)
        const x = pad.x + pad.width / 2,
          y = pad.y + pad.height / 2
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x, y: y - pad.height * 0.37, id: 1 }],
        })
        await probe('walking', 2)
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await cdp.detach()
      } else {
        await p.keyboard.down('w')
        await probe('walking', 2)
        await p.keyboard.up('w')
      }
      await p.keyboard.press('r')
      await p.locator('.roleCard').first().waitFor()
      await p.keyboard.press('Escape')
    }
    assert.deepEqual(details.requests, [], 'unexpected in-game requests')
  })
} finally {
  fs.mkdirSync('visuals', { recursive: true })
  fs.writeFileSync('visuals/' + prefix + '-smoke.json', JSON.stringify(details, null, 2))
}
