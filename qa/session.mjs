import { start } from './browser.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { performance } from 'node:perf_hooks'
import { strict as assert } from 'node:assert'
export const fileUrl = (file) => pathToFileURL(path.resolve(file)).href
export const base = fileUrl('qa/play.html')
export const dims = (w = 1264, h = 711) => ({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
export const wait = (ms) => new Promise((r) => setTimeout(r, ms))
export function opts() {
  const width = Number(process.env.W || 1280),
    height = Number(process.env.H || 720)
  return {
    viewport: { width, height },
    deviceScaleFactor: Number(process.env.RATIO || 1),
    hasTouch: !!process.env.MOBILE,
    isMobile: !!process.env.MOBILE,
  }
}
export class Session {
  constructor(options = {}) {
    this.errors = []
    this.warnings = []
    this.prefix = options.prefix ?? process.env.PREFIX ?? 'play'
    this.manual = options.manual !== false
    this.options = options
  }
  async open() {
    fs.mkdirSync('visuals', { recursive: true })
    const { browser, page } = await start(this.options.device || opts(), this.options.extra || [])
    this.browser = browser
    this.page = page
    page.setDefaultTimeout(75000)
    page.setDefaultNavigationTimeout(192000)
    page.on('pageerror', (e) => this.errors.push(e.message.slice(0, 256)))
    page.on('console', (m) => {
      if (
        m.type() === 'error' ||
        /GL_INVALID|WebGL: INVALID|GL_OUT_OF_MEMORY|WebGL context (?:was )?lost/i.test(m.text())
      )
        this.errors.push(m.text().slice(0, 250))
      if (m.type() === 'warning') this.warnings.push(m.text().slice(0, 250))
    })
    if (this.options.init) await page.addInitScript(this.options.init)
    const t = performance.now()
    await page.goto(this.options.url || base + (this.manual ? '?manual' : ''), {
      waitUntil: 'domcontentloaded',
    })
    await this.ready()
    console.log('playable in', Math.round(performance.now() - t), 'ms')
    if (this.manual) await this.tick(0.05)
    return this
  }
  async ready() {
    await this.page.waitForFunction(() => document.body?.dataset.ok, {}, { timeout: 205000 })
    assert.equal(await this.page.evaluate(() => document.body.dataset.ok), '1')
  }
  async eval(fn, x) {
    return this.page.evaluate(fn, x)
  }
  async tick(dt = 0.05, draw = true) {
    await this.page.evaluate(
      ([dt, draw]) => {
        if (draw) game.redraw = true
        game.frame(dt)
      },
      [dt, draw],
    )
  }
  async shot(n, pause = 270) {
    if (this.manual) await this.tick(0.024)
    await this.page.waitForTimeout(pause)
    return this.page.screenshot({
      path: 'visuals/' + this.prefix + '-' + n + '.jpg',
      type: 'jpeg',
      quality: 94,
      timeout: 120000,
    })
  }
  async fire(act, dt = 0.034) {
    return await this.page.evaluate(
      async ([act, dt]) => {
        await game.action(act)
        game.redraw = true
        game.frame(dt)
        return game.mode
      },
      [act, dt],
    )
  }
  async hit(code, delay = 0) {
    await this.page.keyboard.press(code)
    if (delay) await this.page.waitForTimeout(delay)
    if (this.manual) await this.tick()
    return await this.eval(() => window.game?.mode || null)
  }
  async tap(act) {
    await this.page
      .locator('[data-act="' + act + '"]:visible')
      .first()
      .click()
    if (this.manual) await this.tick()
    return await this.eval(() => window.game?.mode || null)
  }
  async stop() {
    if (this.page && !this.page.isClosed())
      await this.page.close({ runBeforeUnload: false }).catch(() => {})
    if (this.browser) await this.browser.close()
    assert.deepEqual(this.errors, [])
  }
  async execute(f) {
    try {
      await this.open()
      await f(this)
    } catch (e) {
      if (this.page && !this.page.isClosed())
        try {
          await this.page.screenshot({
            path: 'visuals/' + this.prefix + '-error.jpg',
            type: 'jpeg',
            quality: 91,
            timeout: 15000,
          })
        } catch {}
      throw e
    } finally {
      await this.stop()
    }
  }
}
if (path.basename(process.argv[1] || '') === 'session.mjs') {
  const s = new Session()
  await s.execute(async (t) => {
    let i = 0
    for (const part of process.argv.slice(2)) {
      let [param, file] = part.split('=')
      if (param === '-') param = 'noop'
      let skip = param.startsWith('!')
      if (skip) param = param.slice(1)
      if (param[0] === '#') {
        const [w, h] = param.slice(1).split('x').map(Number)
        await t.page.setViewportSize({ width: w, height: h })
        await t.page.waitForTimeout(230)
      } else if (param[0] === '@') await t.hit(param.slice(1))
      else if (param[0] === '+') await t.tick(+param.slice(1))
      else if (param[0] === '*') await t.tap(param.slice(1))
      else if (param !== 'noop') await t.fire(param)
      const name = file || String(i).padStart(2, '0')
      if (!skip) await t.shot(name)
      console.log(name, param, await t.eval(() => game.mode + ' ' + game.renderer.info.render.calls))
      i++
    }
  })
}
