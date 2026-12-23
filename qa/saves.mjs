import { Session } from './session.mjs'
import { strict as assert } from 'node:assert'
import fs from 'node:fs/promises'
const session = new Session({ prefix: 'portable' })
await session.execute(async (s) => {
  const page = s.page
  const input = async (data) => {
    const buffer = Buffer.from(JSON.stringify(data), 'utf8')
    await page
      .locator('#archiveFile')
      .setInputFiles({ name: 'demo.json', mimeType: 'application/json', buffer })
    await page.waitForFunction(() => !game.busy)
    return s.eval(() => game.mode)
  }
  const switchTo = async (i) => {
    const link = page.locator('[data-act="slot:' + i + '"]')
    await Promise.all([page.waitForEvent('domcontentloaded', { timeout: 100000 }), link.click()])
    await s.ready()
    await s.tick(0.034)
    assert.equal(await s.eval(() => game.store.slot), i)
  }
  async function signature() {
    return await s.eval(async () => {
      const { p, state, gallery } = game
      const photos = []
      for (const a of p.album) {
        const full = await gallery.imageUrl(a.id)
        const im = new Image()
        im.src = full
        await im.decode()
        photos.push([a.id, im.width, im.height, full.length, a.lens])
      }
      return {
        photos,
        films: p.films,
        actors: p.actors,
        role: state.role,
        visits: p.visits,
        day: state.day,
      }
    })
  }
  await s.hit('3')
  for (let i = 0; i < 3; i++) {
    await s.eval((i) => {
      game.setQuality(i)
      game.warp(debugGame.places[[1, 7, 3][i]])
      game.changeDay(i)
      game.photo([35, 14, 50][i])
      game.frame(0.1)
    }, i)
    await s.fire('shutter')
    await s.fire('close')
  }
  await s.eval(() => {
    const ids = game.p.album.map((f) => f.id).reverse()
    game.gallery.commit(ids, 2, -1)
  })
  const initial = await signature()
  assert.equal(initial.photos.length, 3)
  assert.deepEqual(
    initial.photos.map((a) => a[1]),
    [1920, 1600, 1280],
  )
  await s.hit('Escape')
  await s.tap('saves')
  await s.shot('start')
  const [download] = await Promise.all([page.waitForEvent('download'), s.tap('saveExport')])
  const file = 'visuals/portable-sample.json'
  await download.saveAs(file)
  const data = JSON.parse(await fs.readFile(file, 'utf8'))
  console.log('bundle', data.format, data.images.length, 'photos', data.progress.films.length, 'films')
  assert.equal(data.images.length, 3)
  assert.equal(data.progress.films.length, 1)
  assert.deepEqual(
    data.images.map((r) => r.full.length),
    initial.photos.map((a) => a[3]),
  )
  for (const damage of [
    (x) => x.images.pop(),
    (x) => (x.images[0].full = 'data:image/jpeg;base64,broken'),
    (x) => (x.progress.album[0].thumb = 'not a picture'),
    (x) => (x.progress.album[0].area = 'not a valid zone'),
    (x) => (x.progress.films[0].grade = -1),
    (x) => (x.progress.films[0].ids[0] = -1000),
    (x) => (x.format = 'unknown'),
  ]) {
    const temp = structuredClone(data)
    damage(temp)
    assert.equal(await input(temp), 'saves')
    assert.ok(await s.eval(() => document.querySelector('.saveStatus')?.textContent.includes('不完整')))
    assert.ok(await s.eval(() => !localStorage.getItem('open-film-campus-v2-1')))
  }
  console.log('7 invalid backups left existing save unchanged')
  assert.equal(await input(data), 'savePreview')
  await s.shot('confirm')
  assert.equal(await s.tap('saves'), 'saves')
  assert.deepEqual(await signature(), initial)
  assert.ok(await s.eval(() => !localStorage.getItem('open-film-campus-v2-1')))
  assert.equal(await input(data), 'savePreview')
  assert.equal(await s.fire('commitSave'), 'saves')
  await s.shot('two')
  console.log(await s.eval(() => document.querySelector('.saveStatus')?.textContent))
  assert.equal(await s.eval(() => game.store.slot), 0)
  for (const [width, height] of [
    [412, 869],
    [320, 640],
    [896, 414],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height })
    await s.tick(0.02)
    await s.shot('size' + width, 165)
    const spill = await s.eval(() =>
      [...document.querySelectorAll('#overlay .panel,#overlay .content,.saveCard,.saveInfo')]
        .filter((n) => n.scrollWidth > n.clientWidth + 2)
        .map((n) => n.className),
    )
    assert.deepEqual(spill, [])
  }
  await switchTo(1)
  assert.deepEqual(await signature(), initial)
  assert.ok(
    await s.eval(
      (data) =>
        Promise.all(game.p.album.map((a) => game.gallery.imageUrl(a.id))).then((items) =>
          items.every((item, i) => item === data[i].full),
        ),
      data.images,
    ),
  )
  console.log('all full-resolution images identical after import and switch')
  await s.hit('5')
  await s.hit('Escape')
  await s.tap('saves')
  assert.equal(await s.tap('drop:0'), 'drop')
  await s.tap('saves')
  await switchTo(0)
  assert.deepEqual(await signature(), initial)
  await s.hit('Escape')
  await s.tap('saves')
  await s.tap('drop:1')
  await s.fire('dropOK:1')
  assert.ok(await s.eval(() => !localStorage.getItem('open-film-campus-v2-1')))
  assert.deepEqual(await signature(), initial)
  console.log('separate cards confirmed, inactive card cleared')
})
