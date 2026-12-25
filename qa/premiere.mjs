// Exercise the public interaction path, including cancellable local rendering.
import { Session, dims, base } from './session.mjs'
import { quickRecord } from './field-monitor.mjs'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'

export async function tryCut(t) {
  const { page } = t
  await quickRecord(t)
  assert.equal(await t.hit('e'), 'epEdit')
  const read = () => t.eval(() => JSON.parse(JSON.stringify(game.unit.draft)))
  const first = await read()
  await t.tap('cam:onion')
  await t.tap('cam:fit')
  await t.tap('cam:undo')
  assert.deepEqual(await read(), first)
  await t.hit('q')
  await t.hit('q')
  await t.tap('cam:join:2')
  await t.tap('cam:grade:2')
  await t.tap('cam:bars')
  const color = await read()
  assert.equal(color.join, 2)
  assert.equal(color.grade, 2)
  await t.tap('cam:undo')
  assert.equal((await read()).bars, first.bars)
  await t.hit('v')
  await t.tick(8.83)
  assert.equal(await t.eval(() => game.unit.running), true)
  const cut = await read()
  assert.equal(await t.hit('e'), 'epShow')
  assert.deepEqual(await t.eval(() => game.p.episode.print), cut)
  assert.equal(await t.eval(() => game.p.episode.shown), false)
  await t.tick(1.45)
  await t.hit('e')
  const k = await t.eval(() => game.unit.k)
  await t.tick(0.394)
  assert.equal(await t.eval(() => game.unit.k), k)
  await t.hit('ArrowRight')
  assert.equal(await t.eval(() => game.unit.k), k + 1)
  await t.hit('e')
  for (let i = 0; i < 10; i++) await t.tick(2.08)
  assert.equal(await t.eval(() => game.p.episode.shown), true)
  assert.equal(await t.eval(() => game.unit.review), true)
  const list = new Set()
  for (let i = 0; i < 4; i++) {
    assert.deepEqual(await t.eval(() => game.unit.house.actors.map((x) => x.actor.group.visible)), [
      true,
      true,
      true,
      true,
    ])
    list.add(await page.locator('.prNotes b').innerText())
    await t.tap('cam:ask')
  }
  assert.equal(list.size, 4)
  await t.tap('cam:deliver')
  await page.waitForFunction(() => game.unit.audio.buffer || game.unit.audio.failed, null, {
    timeout: 30000,
  })
  assert.equal(await t.eval(() => game.unit.audio.buffer?.sampleRate), 48000)
  const w = await t.eval(() => game.el.width)
  await t.tap('cam:hd')
  await page.waitForFunction(() => game.el.width === 1280 || !game.unit.delivery.job)
  await t.tap('cam:cancel')
  const restored = await t.eval(() => {
    const u = game.unit,
      gl = game.renderer.getContext()
    return [game.el.width, u.negative.width, u.negative.cv.width, u.house.surface.width, gl.getError()]
  })
  assert.deepEqual(restored, [w, w, w, w, 0])
  assert.equal(await t.eval(() => game.unit.delivery.result == null), true)
  console.log('Cancelled render, restored monitor', w)
  if (process.env.FULL_MOVIE) {
    const start = Date.now()
    await t.hit('d')
    await t.tap(process.env.FULL_MOVIE === '1080' ? 'cam:full' : 'cam:hd')
    await page.waitForFunction(() => !game.unit.delivery.job, null, { timeout: 840000 })
    const status = await page.locator('.prDialog section').innerText()
    console.log(status)
    assert.equal(await t.eval(() => game.unit.delivery.result?.audio), true, status)
    for (const kind of ['wave', 'save']) {
      const download = page.waitForEvent('download')
      await t.tap('cam:' + kind)
      const item = await download
      assert.equal(await item.failure(), null)
      const name = (process.env.CLIP || 'visuals/premiere') + (kind === 'wave' ? '.wav' : '.mp4')
      await item.saveAs(name)
      assert.ok(fs.statSync(name).size > 8192)
      console.log(item.suggestedFilename(), name, fs.statSync(name).size, Date.now() - start)
    }
    await t.hit('Escape')
  }
  assert.equal(await t.hit('e'), 'epShow')
  assert.equal(await t.eval(() => game.unit.running), true)
  assert.equal(await t.hit('r'), 'epEdit')
  assert.deepEqual(await read(), cut)
  assert.equal(await t.hit('Escape'), 'play')
  assert.deepEqual(
    await t.eval(() => [
      game.world.screen.mat.map === game.world.screen.home,
      game.unit === null,
      !game.scriptView,
      game.renderer.getContext().getError(),
    ]),
    [true, true, true, 0],
  )
  await t.hit('i')
  assert.equal(await t.tap('ep:screen'), 'epShow')
  assert.equal(await t.hit('Escape'), 'play')
  console.log('Saved edit, playback and teardown verified')
}
if (process.argv[1].endsWith('premiere.mjs')) {
  const t = new Session({ prefix: 'premiere', url: base + '?manual', device: dims(1280, 720) })
  await t.execute(tryCut)
}
