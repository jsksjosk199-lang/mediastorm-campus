// The speech stub checks selection, interruption and cancellation only.
// An actual local MP3 (room sound from the game) exercises playback.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Session, base } from './session.mjs'
const touch = !!process.env.MOBILE
const mp3 = Buffer.from(JSON.parse(readFileSync('game/art/foley.json', 'utf8')).inside[1], 'base64')
const desk = new Session({ url: base + '?manual#spot-29', extra: ['--mute-audio'] })
await desk.execute(async (t) => {
  console.log('Device reports local Mandarin', await t.eval(() => !!game.exhibitGuide.reader()))
  const p = t.page,
    unknown = []
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) unknown.push(r.resourceType())
  })
  const tap = async (sel) => {
    const button = p.locator(sel)
    if (touch) await button.tap()
    else await button.click()
    await t.tick(0.02)
  }
  const audio = () =>
    t.eval(() => {
      const x = game.exhibitGuide
      return {
        active: x?.enabled,
        key: x?.cue.id,
        visible: !!x?.dialog?.open,
        file: x?.files.get(x?.cue.id)?.name,
        playing: !!x?.player && !x?.player.paused,
        time: x?.player?.currentTime,
        count: game.sessionNarration.size,
        marks: window.voiceLog?.slice(),
        urls: window.voiceUrls?.size,
        muted: !game.sound.enabled,
      }
    })
  await t.eval(() => {
    const e = game.exhibitGuide
    window.voiceLog = []
    window.voiceUrls = new Set()
    const create = URL.createObjectURL.bind(URL),
      revoke = URL.revokeObjectURL.bind(URL)
    URL.createObjectURL = (file) => {
      let s = create(file)
      if (file instanceof File) voiceUrls.add(s)
      return s
    }
    URL.revokeObjectURL = (s) => {
      voiceUrls.delete(s)
      revoke(s)
    }
    game.p.settings.sound = true
    const mock = (window.voiceDevice = new EventTarget())
    mock.available = true
    mock.cancel = () => voiceLog.push('stop')
    mock.speak = (line) => voiceLog.push([line.voice.name, line.text])
    mock.getVoices = () => [
      { name: 'online', lang: 'zh-CN', localService: false },
      ...(mock.available ? [{ name: 'device', lang: 'zh-CN', localService: true }] : []),
    ]
    game.deviceNarration = true
    e.synth = mock
    // The browser rejects non-native voice objects. Supply a minimal
    // utterance holder here. File playback always uses the real decoder.
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: class {
        constructor(text) {
          this.text = text
        }
      },
      configurable: true,
    })
  })
  assert.equal((await audio()).key, 'case0')
  if (touch) await tap('.sayLine')
  else await t.hit('l')
  assert.deepEqual(
    (await audio()).marks.map((m) => m[0]),
    ['device'],
  )
  await tap('[data-act="shelf:4"]')
  await t.tick(0.9)
  let info = await audio()
  assert.equal(info.key, 'case4')
  assert.equal(info.marks.at(-2), 'stop')
  assert.match(info.marks.at(-1)[1], /银边/)
  const before = info.marks.length
  await tap('.shelfPoint')
  await t.tick(0.93)
  assert.equal((await audio()).marks.length, before, 'same target should not restart speech')
  await tap('.sayLine')
  await t.eval(() => (voiceDevice.available = false))
  await tap('.sayLine')
  assert.ok((await audio()).visible)
  assert.match(await p.locator('.guideState').innerText(), /未找到/)
  await t.shot('fallback')
  const upload = async (name, buffer) => {
    await p.locator('.guideSound input[type=file]').setInputFiles({ name, mimeType: 'audio/mpeg', buffer })
    await p.waitForFunction(() => !game.exhibitGuide.check)
  }
  await upload('room sample.mp3', mp3)
  assert.equal((await audio()).file, 'room sample.mp3')
  await upload('incomplete.mp3', Buffer.from([1, 2, 3, 4, 5]))
  assert.equal((await audio()).file, 'room sample.mp3')
  assert.match(await p.locator('.guideState').innerText(), /保留/)
  await tap('.tryLine')
  await p.waitForFunction(() => game.exhibitGuide.player?.currentTime > 0.025)
  assert.ok((await audio()).playing)
  await t.shot('sample')
  const colors = await p.locator('.tryLine').evaluate((el) => {
    const s = getComputedStyle(el)
    return [s.color, s.backgroundColor]
  })
  assert.deepEqual(colors, ['rgb(37, 32, 26)', 'rgb(255, 220, 132)'])

  await tap('.finishLine')
  assert.equal((await audio()).urls, 1)
  await tap('[data-act="shelf:1"]')
  info = await audio()
  assert.ok(!info.playing && !info.active && !info.visible && info.urls === 0)
  await tap('[data-act="shelf:4"]')
  await tap('.sayLine')
  await p.waitForFunction(() => game.exhibitGuide.player?.currentTime > 0.035)
  await t.hit('0')
  info = await audio()
  assert.ok(info.muted && !info.active && info.urls === 0)
  await t.hit('0')
  await tap('.chooseLine')
  await p.keyboard.press('Escape')
  await p.waitForFunction(() => !document.querySelector('dialog[open]'))
  assert.equal(await t.eval(() => game.mode), 'stops')
  await t.eval(() => {
    game.stop(6)
    game.exhibitGuide.synth = voiceDevice
    voiceDevice.available = true
  })
  await t.tick(0.06)
  await tap('.sayLine')
  assert.equal((await audio()).key, 'truck0')
  await tap('[data-act="truckView:2"]')
  const truck = await audio()
  assert.match(truck.marks.at(-1)[1], /尾灯/)
  assert.equal(truck.file, undefined)
  await t.eval(() => {
    game.stop(28)
    game.exhibitGuide.synth = voiceDevice
  })
  await tap('[data-act="shelf:4"]')
  await tap('.chooseLine')
  assert.equal((await audio()).file, 'room sample.mp3')
  await tap('.forgetLine')
  assert.equal((await audio()).count, 0)
  await tap('.finishLine')
  await tap('.sayLine')
  await tap('[data-act="stopEnter"]')
  assert.equal(await t.eval(() => game.exhibitGuide), null)
  assert.equal((await audio()).marks.at(-1), 'stop')
  assert.ok(await t.eval(() => !JSON.stringify(game.p).includes('room sample.mp3')))
  assert.deepEqual(unknown, [])
  console.log('Local MP3, wrong file, fallback, focus, switching, silence, cleanup, privacy passed')
})
