import { Session, dims, base } from './session.mjs'
import assert from 'node:assert/strict'
export async function checkout(t) {
  assert.equal(await t.hit('i'), 'meeting')
  assert.equal(await t.hit('e'), 'episode')
  assert.equal(await t.hit('e'), 'epMedia')
  await t.hit('e')
  await t.tick(2.1)
  await t.hit('e')
  await t.tick(1.2)
  assert.equal(await t.eval(() => game.p.episode.card), 1)
  assert.equal(await t.hit('e'), 'epShoot')
}
export async function quickRecord(t) {
  await checkout(t)
  for (let i = 0; i < 4; i++) {
    assert.equal(await t.eval(() => game.unit.i), i)
    await t.hit('e')
    await t.tick(5.017)
    assert.equal(await t.eval(() => game.p.episode.serial), i + 1)
    await t.hit('e')
  }
  assert.equal(await t.eval(() => game.mode), 'epMedia')
  await t.hit('e')
  await t.tick(2.1)
  await t.hit('e')
  await t.tick(2.6)
  assert.equal(await t.eval(() => game.p.episode.card), 2)
}
export function checkWindow(t) {
  return t.eval(() => {
    const b = game.el.getBoundingClientRect()
    return [
      Math.abs(b.width / b.height - 16 / 9) < 0.001,
      b.left >= -1,
      b.top >= 0,
      b.right <= innerWidth + 1,
      b.bottom <= innerHeight + 1,
      game.renderer.getContext().getError() === 0,
    ]
  })
}
async function simulate(t) {
  const state = () =>
    t.eval(() => ({
      stage: game.goal().step,
      i: game.unit?.i,
      frame: game.unit?.last,
      mode: game.mode,
      role: game.state.role,
      c: game.p.episode.card,
      serial: game.p.episode.serial,
    }))
  await checkout(t)
  assert.deepEqual(await checkWindow(t), Array(6).fill(true))
  assert.equal((await state()).i, 0)
  await t.hit('q')
  await t.hit('v')
  await t.tick(3.524)
  assert.equal((await state()).serial, 0)
  await t.hit('e')
  await t.tick(1)
  await t.hit('Escape')
  assert.equal((await state()).serial, 0)
  await t.tap('cam:path:2')
  await t.tap('cam:lens:1')
  const screen = t.page.locator('.camGlass')
  const b = await screen.boundingBox()
  await t.page.mouse.move(b.x + 0.2 * b.width, b.y + 0.44 * b.height)
  await t.page.mouse.down()
  await t.page.mouse.move(b.x + 0.261 * b.width, b.y + 0.5 * b.height, { steps: 5 })
  await t.page.mouse.up()
  await t.page.mouse.wheel(0, -127)
  await t.tick()
  assert.ok(await t.eval(() => game.unit.ideal[0] < -0.1))
  await t.tap('cam:take')
  await t.page.keyboard.down('ArrowRight')
  await t.tick(0.19)
  await t.tick(0.22)
  await t.tick(0.15)
  await t.page.keyboard.up('ArrowRight')
  await t.tick(4.61)
  assert.equal((await state()).serial, 1)
  const first = await t.eval(() => game.p.episode.rushes[0][0])
  assert.equal(first.rig, 2)
  assert.equal(first.lens, 3)
  assert.ok(first.keys[0] < -100 && first.keys.at(-4) > 20)
  assert.ok(first.keys[2] > 0)
  assert.deepEqual(await t.eval(() => game.p.episode.picks), [1, 0, 0, 0])
  for (let k = 2; k <= 3; k++) {
    await t.hit('r')
    await t.hit('e')
    await t.tick(5.1)
    assert.equal((await state()).serial, k)
  }
  await t.hit('r')
  assert.equal(await t.eval(() => game.unit.phase), 'review')
  await t.tap('cam:review:1')
  await t.tap('cam:pick')
  await t.tap('cam:review:3')
  await t.tap('cam:discard')
  await t.hit('Escape')
  assert.equal(await t.eval(() => game.unit.basket.length), 3)
  await t.tap('cam:discard')
  await t.tap('cam:drop')
  assert.equal(await t.eval(() => game.unit.basket.length), 2)
  assert.deepEqual(await t.eval(() => game.p.episode.picks), [1, 0, 0, 0])
  console.log('three takes, protected choices and discard dialog passed')
  for (let i = 1; i <= 3; i++) {
    await t.hit('e')
    const st = await state()
    assert.equal(st.i, i)
    assert.equal(st.role, i === 2 ? 4 : 2)
    if (i === 1) await t.tap('cam:stop:1')
    if (i === 2) await t.tap('cam:sun:2')
    await t.hit('e')
    await t.tick(3.675)
    await t.shot('shot-' + i)
    await t.tick(1.74)
    assert.equal((await state()).serial, i + 3)
    assert.deepEqual(await checkWindow(t), Array(6).fill(true))
  }
  assert.equal(await t.hit('e'), 'epMedia')
  assert.equal((await state()).role, 0)
  assert.equal(await t.eval(() => game.state.day), 0)
  assert.equal(await t.eval(() => game.el.parentNode === document.body), true)
  await t.hit('e')
  await t.tick(2.1)
  await t.hit('e')
  await t.tick(2)
  assert.equal((await state()).c, 1)
  await t.tick(0.55)
  assert.equal((await state()).c, 2)
  assert.equal((await state()).stage, 7)
  const saved = await t.eval(() => game.p.episode)
  assert.deepEqual(saved.picks, [1, 4, 5, 6])
  assert.equal(saved.rushes[1][0].stop, 2)
  assert.equal(saved.rushes[2][0].day, 2)
  assert.deepEqual(saved.draft.ids, saved.picks)
  await t.shot('delivered')
  await t.hit('Escape')
  await t.page.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.tick()
  assert.deepEqual(await t.eval(() => game.p.episode), saved)
  console.log('delivered', JSON.stringify(await state()))
  console.log(
    'WebCodecs',
    await t.eval(async () => ({
      video:
        !!globalThis.VideoEncoder &&
        (
          await VideoEncoder.isConfigSupported({
            codec: 'avc1.42001f',
            width: 1280,
            height: 720,
            framerate: 24,
            bitrate: 5000000,
            latencyMode: 'realtime',
            avc: { format: 'avc' },
          })
        ).supported,
      audio:
        !!globalThis.AudioEncoder &&
        (
          await AudioEncoder.isConfigSupported({
            codec: 'mp4a.40.2',
            sampleRate: 48000,
            numberOfChannels: 2,
            bitrate: 128000,
          })
        ).supported,
    })),
  )
}
if (process.argv[1].endsWith('field-monitor.mjs')) {
  const t = new Session({ prefix: 'monitor', url: base + '?manual', device: dims(1264, 711) })
  await t.execute(simulate)
}
