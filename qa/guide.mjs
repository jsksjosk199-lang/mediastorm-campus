// Browser checks for the lightweight directory. No external requests unless opted in.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { start } from './browser.mjs'
import { archive, stops } from '../game/stops.js'
const remote = process.env.GUIDE_URL
const pack = process.env.PORTABLE_DIR
const base = pack
  ? pathToFileURL(path.resolve(pack) + path.sep)
  : remote
    ? new URL(remote)
    : new URL('../docs/guide/', import.meta.url)
const gameRoot = pack ? './影视飓风·开机日.html' : '../'
const play = !!process.env.WITH_VIDEO
const tag = pack ? 'portable' : remote ? 'online' : 'local'
const { page, browser } = await start({ reducedMotion: 'reduce' }, ['--disable-gpu'])
const log = [],
  errors = []
page.setDefaultTimeout(55000)
page.setDefaultNavigationTimeout(87000)
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 50)))
page.on('request', (r) => {
  const a = new URL(r.url())
  if (
    (a.protocol === 'https:' || a.protocol === 'http:') &&
    a.origin !== base.origin &&
    !(
      !pack &&
      play &&
      ['github.com', 'release-assets.githubusercontent.com', 'objects.githubusercontent.com'].includes(
        a.hostname,
      )
    )
  )
    errors.push(a.hostname)
})
fs.mkdirSync('visuals', { recursive: true })
const dims = [
  [320, 568],
  [360, 780],
  [390, 844],
  [568, 320],
  [704, 710],
  [705, 640],
  [706, 680],
  [768, 1024],
  [844, 390],
  [1080, 860],
  [1081, 720],
  [1366, 768],
  [1780, 918],
]
try {
  if (pack || (!remote && !play)) await page.context().setOffline(true)
  for (const en of [false, true]) {
    const name = en ? 'en' : 'zh'
    const shot = (s) =>
      page.screenshot({
        type: 'jpeg',
        quality: 90,
        path: 'visuals/guide-' + tag + '-' + name + '-' + s + '.jpg',
      })
    const filename = pack
      ? en
        ? 'Open-Film-Campus-Guide.html'
        : '开机日-试玩指南.html'
      : en
        ? 'en.html'
        : 'index.html'
    await page.goto(new URL(filename, base).href, { waitUntil: 'load' })
    await page.evaluate(() => document.fonts.ready)
    const all = await page
      .locator('article')
      .evaluateAll((elements) =>
        elements.map((el) => [el.querySelector('.station').href, el.querySelector('.ref')?.href || null]),
      )
    assert.equal(all.length, 40)
    for (const [i, [link, ref]] of all.entries()) {
      const url = new URL(gameRoot + '#spot-' + (i + 1), base)
      assert.equal(link, url.href)
      const item = stops[i],
        source = archive[item.source]
      if (source) assert.equal(ref, 'https://www.bilibili.com/video/' + source.id + '/?t=' + item.time)
      else assert.equal(ref, null)
    }
    assert.equal(await page.locator('.ref').count(), 32)
    assert.equal(
      await page
        .locator('.intro .action a')
        .first()
        .evaluate((a) => a.href),
      new URL(gameRoot + '#desk', base).href,
    )
    const lounge = await page.locator('#lounge a').evaluateAll((links) => links.map((a) => a.href))
    const turn = pack ? './开机日-选景单.html' : '../turn/'
    const shoot = pack ? './开机日-访谈试镜.html' : '../interview/'
    assert.deepEqual(
      lounge,
      [turn, turn + '#look-0_1580', shoot + '#sofa-wide-1', shoot + '#bar-wide-1'].map(
        (href) => new URL(href, base).href,
      ),
    )
    const finder = await page.locator('#finder a').evaluateAll((items) => items.map((a) => a.href))
    assert.deepEqual(
      finder,
      ['#space-slide-f00_-20627_4500_-4841_62732_-4814--ca17_35h255', '#space'].map(
        (hash) => new URL(gameRoot + hash, base).href,
      ),
    )
    const daylight = await page.locator('#dayNight a').evaluateAll((links) => links.map((a) => a.href))
    assert.deepEqual(
      daylight,
      ['#day-night', '#day-night-6', '#day-night-3', '#day-night-5', '#spot-8'].map(
        (hash) => new URL(gameRoot + hash, base).href,
      ),
    )
    const transfer = await page.locator('#handover a').evaluateAll((links) => links.map((a) => a.href))
    assert.deepEqual(
      transfer,
      ['#relay', '#spot-29', '#point-3', '#phone-3', '#spot-7', '#pickup-side', '#pickup-rear'].map(
        (hash) => new URL(gameRoot + hash, base).href,
      ),
    )
    const friends = await page.locator('#workmates a').evaluateAll((items) => items.map((a) => a.href))
    assert.deepEqual(
      friends,
      ['#desk', '#glint', '#pass', '#pass-0o160q0g01'].map((hash) => new URL(gameRoot + hash, base).href),
    )
    const filming = await page.locator('#episode a').evaluateAll((items) => items.map((a) => a.href))
    assert.deepEqual(
      filming,
      ['match', 'seat', 'episode', 'desk', 'frame', 'iris', 'drive', 'river', 'show'].map(
        (id) =>
          new URL(id === 'desk' ? (pack ? './开机日-对照室.html' : '../iris/') : gameRoot + '#' + id, base)
            .href,
      ),
    )
    const extra = await page.locator('#locations a').evaluateAll((items) => items.map((a) => a.href))
    assert.deepEqual(
      extra,
      ['compare-1', 'compare-2', 'compare-3', 'tim', 'siwei'].map(
        (id) => new URL(gameRoot + '#' + id, base).href,
      ),
    )
    assert.ok(await page.evaluate(() => document.querySelector('.watch img').naturalWidth > 300))
    for (const [width, height] of dims) {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => {
        scrollTo(0, 0)
        document.activeElement.blur()
        document.querySelectorAll('details').forEach((d) => (d.open = false))
      })
      await page.waitForTimeout(44)
      const bounds = await page.evaluate(() => {
        const rect = (s) => document.querySelector(s).getBoundingClientRect()
        return {
          w: innerWidth,
          h: innerHeight,
          over: document.documentElement.scrollWidth - innerWidth,
          cta: Math.floor(rect('.hero .action').bottom),
          nav: Math.round(rect('header nav').left - rect('header b').right),
          cols: getComputedStyle(document.querySelector('#grid')).gridTemplateColumns.split(' ').length,
          ctaH: Math.round(rect('.action').height),
          head: Math.round(rect('.intro').height),
        }
      })
      log.push({ name, ...bounds })
      if ([320, 390, 706, 844, 1366].includes(width)) await shot('head-' + width)
      assert.equal(bounds.over, 0, JSON.stringify(bounds))
      assert.ok(bounds.nav >= 0, JSON.stringify(bounds))
      assert.equal(bounds.cols, width <= 705 ? 2 : width <= 1080 ? 3 : 4)
      if (height >= 540) assert.ok(bounds.cta < height, JSON.stringify(bounds))
      await page.evaluate(() => (location.hash = '#lounge'))
      await page.waitForFunction(() => document.querySelector('#lounge').open)
      assert.ok(await page.locator('#lounge a').first().isVisible())
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
      if ([390, 1366].includes(width)) await shot('lounge-' + width)
      await page.locator('#lounge summary').click()
      await page.locator('header a[href="#how"]').click()
      await page.locator('#finder summary').click()
      assert.ok(await page.locator('#finder').evaluate((n) => n.open))
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
      await page.locator('#finder summary').click()
      await page.locator('#handover summary').click()
      assert.ok(await page.locator('#handover').evaluate((n) => n.open))
      await page.locator('#handover summary').click()
      await page.locator('#locations summary').click()
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
      await page.locator('#locations summary').click()
      await page.locator('#first summary').click()
      await page.locator('#focus summary').click()
      await page.locator('#focus').evaluate((n) => n.scrollIntoView({ block: 'start' }))
      await page.locator('#faceSample').evaluate((n) => n.decode())
      await page.locator('#wallSample').evaluate((n) => n.decode())
      assert.equal(await page.locator('#faceSample').isVisible(), true)
      if ([390, 1366].includes(width)) await shot('focus-' + width)
      await page.locator('.compare [data-pick="wall"]').click()
      assert.equal(await page.locator('#wallSample').isVisible(), true)
      assert.equal(await page.locator('.targets [data-pick="wall"]').getAttribute('aria-pressed'), 'true')
      if ([390, 1366].includes(width)) await shot('wall-' + width)
      await page.locator('.targets [data-pick="face"]').click()
      assert.equal(await page.locator('#wallSample').isVisible(), false)
      assert.ok((await page.locator('.lesson a').getAttribute('href')).endsWith('#spot-37'))
      assert.ok(await page.locator('#how').evaluate((n) => n.open))
      await page.locator('#scout summary').click()
      await page.locator('#scout').evaluate((n) => n.scrollIntoView({ block: 'start' }))
      await page.locator('.scoutSample img').evaluate((n) => n.decode())
      assert.equal(await page.locator('.routeList a').count(), 7)
      for (const [i, href] of (
        await page.locator('.routeList a').evaluateAll((a) => a.map((b) => b.href))
      ).entries())
        assert.equal(href, new URL(gameRoot + '#scout-' + (i + 1), base).href)
      assert.ok((await page.locator('.sharePicture').getAttribute('href')).endsWith('/discussions/1'))
      if ([320, 390, 706, 1366].includes(width)) await shot('routes-' + width)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
      await page.locator('#views').evaluate((n) => n.scrollIntoView({ block: 'start' }))
      if ([320, 390, 1366].includes(width)) await shot('gallery-' + width)
      for (const k of [1, 2, 3, 4, 0]) {
        await page.locator('[data-tab="' + k + '"]').click()
        const hits = await page.locator('article:visible').evaluateAll((a) => a.map((n) => n.dataset.group))
        assert(hits.length > 0 && hits.every((n) => !k || Number(n) === k))
        assert.equal(Number(await page.locator('#count').textContent()), hits.length)
      }
      for (const q of ['#39', '３９', '39']) {
        await page.locator('#query').fill(q)
        assert.equal(await page.locator('.station:visible').count(), 1)
        assert.equal(
          await page.locator('.station:visible strong').textContent(),
          en ? 'The fast slide' : '快速滑梯起点',
        )
      }
      for (const q of ['下沉客厅', 'lounge']) {
        await page.locator('#query').fill(q)
        assert((await page.locator('.station:visible').count()) > 0)
      }
      await page.locator('#query').fill('mars火星')
      await page.locator('#empty button').click()
      assert.equal(await page.locator('.station:visible').count(), 40)
      assert.equal(await page.evaluate(() => document.activeElement.id), 'query')
    }
    if (play) {
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.locator('#show').click()
      await page.waitForFunction(() => document.querySelector('video').currentTime > 0.4, null, {
        timeout: 90000,
      })
      const state = await page.evaluate(() => {
        const v = document.querySelector('video')
        return [v.duration, v.videoWidth, v.videoHeight, v.paused, v.textTracks[0]?.cues?.length || 0]
      })
      assert.deepEqual(state, [75, 1920, 1080, false, en ? 39 : 0])
      await page.evaluate(() => {
        document.querySelector('video').pause()
      })
      for (const [width, height] of [
        [320, 568],
        [390, 844],
        [568, 320],
        [844, 390],
        [1280, 800],
      ]) {
        await page.setViewportSize({ width, height })
        const fit = await page.locator('dialog').evaluate((d) => {
          const r = d.getBoundingClientRect()
          return (
            r.top >= 0 &&
            r.left >= 0 &&
            r.bottom <= innerHeight + 1 &&
            r.right <= innerWidth + 1 &&
            d.scrollWidth <= d.clientWidth
          )
        })
        assert.ok(fit, 'Modal clipping at ' + width)
        await shot('video-' + width)
      }
      await page.locator('#chapter').selectOption('2752')
      await page.waitForFunction(() => {
        const v = document.querySelector('video')
        return !v.seeking && v.readyState >= 2 && Math.abs(v.currentTime - 2752 / 60) < 0.05
      })
      assert.equal(
        await page.locator('#jump').evaluate((el) => el.href),
        new URL(gameRoot + '#spot-13', base).href,
      )
      await page.locator('#chapter').selectOption('3262')
      assert.equal(
        await page.locator('#jump').evaluate((el) => el.href),
        new URL(gameRoot + '#spot-10', base).href,
      )
      await page.keyboard.press('Escape')
      await page.locator('dialog').waitFor({ state: 'hidden' })
      assert.ok(await page.locator('video').evaluate((v) => v.paused))
      console.log(name, 'playback, captions and chapter links passed')
    }
    await page.locator('.lang').click()
    await page.waitForFunction((wanted) => document.documentElement?.lang === wanted, en ? 'zh-CN' : 'en')
    console.log(name, '13 layouts with 40 stops and 32 video references passed')
  }
  assert.deepEqual(errors, [])
} finally {
  fs.writeFileSync('visuals/guide-' + tag + '-qa.json', JSON.stringify({ log, errors }, null, 2))
  await browser.close()
}
