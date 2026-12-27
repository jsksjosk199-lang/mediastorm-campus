// Hold a real press with the camera clock ticking. Neither down nor a
// cancelled gesture commits an image. Release still uses the existing
// EditShot shutter, grading window and full-resolution gallery path.
import assert from 'node:assert/strict'
import { Session, base, dims } from './session.mjs'

const mobile = !!process.env.MOBILE
const device = mobile
  ? { ...dims(390, 844), hasTouch: true, isMobile: true, deviceScaleFactor: 1.35 }
  : dims(1280, 720)
const session = new Session({
  url: base + '?manual#desk',
  device,
  prefix: process.env.PREFIX || 'shutter-hold',
})
await session.execute(async (t) => {
  const p = t.page
  const handle = p.locator('#jitFire')
  const target = await handle.boundingBox()
  assert.ok(target)
  const x = target.x + target.width / 2,
    y = target.y + target.height / 2
  const touch = mobile ? await p.context().newCDPSession(p) : null
  const event = (type, ...points) =>
    touch.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints: points })
  const down = async () => {
    if (mobile) return event('Start', { x, y, id: 11 })
    await p.mouse.move(x, y)
    await p.mouse.down()
  }
  const move = async (offset) =>
    mobile ? event('Move', { x, y: y + offset, id: 11 }) : p.mouse.move(x, y + offset)
  const release = async () => (mobile ? event('End') : p.mouse.up())
  const seen = () =>
    t.eval(() => {
      const shot = game.editShot
      if (!shot) return { mode: game.mode }
      return {
        time: game.t,
        ms: shot.take.elapsed,
        frame: shot.take.frame,
        serial: shot.serial,
        stage: shot.stage,
        locked: !!shot.shutterHeld,
        key: document.querySelector('#jitFire')?.classList.contains('captured'),
        stamp: document.querySelector('#jitStamp')?.textContent,
        note: document.querySelector('#jitNote')?.innerText,
        grade: document.querySelector('#jitGrade')?.textContent,
        album: game.p.album.length,
        photo: shot.proof && [shot.proof.ms, shot.proof.stamp, shot.proof.hit],
      }
    })
  await down()
  const hold = await seen()
  assert.ok(hold.locked && hold.key && hold.note.includes('松手'))
  await t.tick(0.721)
  assert.deepEqual(await seen(), hold)
  await move(-125)
  await move(0)
  await release()
  await t.tick(0.142)
  const clear = await seen()
  assert.ok(
    !clear.locked &&
      !clear.key &&
      clear.time > hold.time &&
      clear.serial === hold.serial &&
      clear.stage === 'live',
  )
  await down()
  await p.keyboard.press('Escape')
  await release()
  let escape = await seen()
  assert.ok(!escape.locked && escape.stage === 'live' && escape.serial === hold.serial)
  if (mobile) {
    await down()
    await event('Cancel')
    assert.ok(!(await seen()).locked)
    await event('Start', { x, y, id: 3 }, { x: 88, y: 317, id: 4 })
    await event('End')
    assert.equal((await seen()).serial, hold.serial)
  }
  await t.hit('d')
  for (let i = 0; i < 23 && !(await handle.evaluate((e) => e.classList.contains('ready'))); i++)
    await t.tick(0.085)
  assert.ok(await handle.evaluate((e) => e.classList.contains('ready')))
  await down()
  const frame = await seen()
  assert.ok(frame.locked && frame.ms >= 0.454 && frame.ms <= 1.231)
  await t.tick(1.728)
  await t.shot('held')
  assert.deepEqual(await seen(), frame)
  await release()
  await p.locator('#jitGrade').waitFor()
  const photo = await seen()
  assert.equal(photo.serial, hold.serial + 1)
  assert.equal(photo.stage, 'proof')
  assert.ok(!photo.locked && !photo.key)
  assert.deepEqual(photo.photo, [Math.round(frame.ms * 1000), frame.frame, true])
  assert.equal(photo.grade, '眼神对上了')
  assert.equal(photo.album, hold.album)
  await t.shot('released')
  if (touch) await touch.detach()
  assert.deepEqual(t.errors, [])
  console.log(
    'Released on original frame; drag, Escape and duplicate events checked',
    mobile ? 'touch' : 'desktop',
    photo.photo,
  )
})
