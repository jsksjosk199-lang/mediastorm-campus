import assert from 'node:assert/strict'
import { Session } from './session.mjs'
import fs from 'node:fs'
await new Session().execute(async (t) => {
  const g = (fn) => t.eval(fn),
    log = []
  const p = t.page
  const cards = await g(() => {
    game.setQuality(2)
    return debugGame.stops
  })
  const pose = () =>
    g(() => {
      const c = game.camera
      return [
        ...c.position.toArray(),
        ...c.quaternion.toArray(),
        Math.tan((c.fov * Math.PI) / 360) * Math.min(1, c.aspect / (16 / 9)),
        c.projectionMatrix.elements[9] / Math.min(1, c.aspect / (16 / 9)),
      ]
    })
  const snap = async (name) => {
    const n = await g(() => game.p.album.length)
    await t.tap('shutter')
    assert.equal(await g(() => game.p.album.length), n + 1)
    const url = await g(() => game.gallery.imageUrl(game.p.album[0].id))
    fs.writeFileSync('visuals/' + t.prefix + '-' + name + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
  }
  const ids = process.argv.length > 2 ? process.argv.slice(2).map(Number) : cards.map((_, i) => i)
  const problems = []
  for (let i of ids) {
    await t.fire('tourPick:' + i)
    const orig = await pose(),
      v = cards[i].view
    // Both table sequences use a live lens, including the narrower phone
    // lens. Static marks restore the calibrated 16:9 view, even if the phone
    // preview panned a little to keep a subject visible.
    const ref =
      cards[i].rack || cards[i].rally
        ? orig.slice()
        : orig.slice(0, 7).concat(Math.tan((v.fov * Math.PI) / 360), v.rise || 0)
    const { width, height } = t.page.viewportSize()
    if ((i === 0 || cards[i].phonePan) && width / height < 0.98)
      ref.splice(
        3,
        4,
        ...(await t.eval((v) => {
          const q = game.camera.quaternion.clone()
          const e = game.camera.rotation.clone()
          e.set(-v.pitch, v.yaw, 0, 'YXZ')
          return q.setFromEuler(e).toArray()
        }, v)),
      )
    if (cards[i].phonePan && width / height < 0.98) {
      const angle = await g(() => game.camera.rotation.y)
      assert.ok(Math.abs(angle - v.yaw - cards[i].phonePan) < 0.001, 'portrait preview')
    }
    assert.equal(i % 2 ? await t.tap('atMark') : await t.hit('f'), 'photo')
    await t.tick(0.144)
    const shot = await pose()
    const error = Math.max(...ref.map((v, k) => Math.abs(v - shot[k])))
    const mm = await g(() => game.photoLens)
    if (error > 0.001 || mm < 14 || mm > 135) problems.push([i, mm, error, shot, ref])
    log.push([i, mm, error])
    if ([0, 2, 10, 35, 36].includes(i)) {
      await snap('p' + i)
      if (i === 35) {
        await t.shot('optics')
        const r = await p.locator('.sensor').boundingBox()
        await p.mouse.click(r.x + 0.18 * r.width, r.y + 0.42 * r.height)
        await t.tick()
        await snap('racked')
      }
      if (i === 36) {
        const r = await p.locator('.sensor').boundingBox()
        await p.mouse.click(r.x + 0.267 * r.width, r.y + 0.376 * r.height)
        await t.tick()
        await snap('wall')
      }
    }
    assert.equal(await t.hit('f'), 'play')
    assert.equal(await g(() => game.presetEye), null)
    await t.tick(0.012)
    assert.ok(Math.abs((await pose())[8]) < 0.00001)
    if (cards[i].sky) await t.fire('leaveDrone')
  }
  console.log(
    'Verified',
    ids.length,
    'presets',
    JSON.stringify({
      worst: Math.max(...log.map((x) => x[2])),
      mm: [Math.min(...log.map((x) => x[1])), Math.max(...log.map((x) => x[1]))],
    }),
  )
  await t.fire('tourPick:1')
  await t.tap('atMark')
  await p.keyboard.down('w')
  for (let i = 0; i < 8; i++) await t.tick(0.11)
  await p.keyboard.up('w')
  if (await g(() => !!game.presetEye)) problems.push('walking did not release height')
  await t.fire('close')
  const lost = await g(() => game.renderer.getContext().isContextLost())
  assert.equal(lost, false)
  console.log('Issues', JSON.stringify(problems.slice(0, 3)), 'warnings', t.warnings.slice(0, 3))
  assert.deepEqual(problems, [])
})
