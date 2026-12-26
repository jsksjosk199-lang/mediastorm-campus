// Verify the actual mix bus even when the automation browser mutes its speakers.
import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { Session, dims, base } from './session.mjs'

const s = new Session({ prefix: 'sound', url: base + '?manual#drive-rain', device: dims(1016, 572) })
await s.execute(async (t) => {
  const { page } = t
  const wait = () => page.waitForFunction(() => game.sound.onAir(), {}, { timeout: 10000 })
  const meter = async (ms = 440) => {
    // The envelopes advance in audio time. Under CPU load the browser can
    // deliver fewer render quanta than wall time would imply.
    if (ms) {
      const until = (await t.eval(() => game.sound.ctx.currentTime)) + ms / 1000
      await page.waitForFunction(
        (time) => game.sound.ctx.state === 'running' && game.sound.ctx.currentTime >= time,
        until,
        { timeout: 12000, polling: 24 },
      )
    }
    return t.eval(() => {
      const a = game.sound
      if (!a.meter) {
        a.meter = a.ctx.createAnalyser()
        a.meter.fftSize = 4096
        a.gate.connect(a.meter)
      }
      const signal = new Float32Array(a.meter.fftSize)
      a.meter.getFloatTimeDomainData(signal)
      return {
        on: a.enabled,
        context: a.ctx.state,
        rms: Math.sqrt(signal.reduce((p, v) => p + v * v, 0) / signal.length),
        peak: signal.reduce((p, v) => Math.max(p, Math.abs(v)), 0),
        gate: a.gate.gain.value,
        space: a.space.gain.value,
        pass: a.acoustics.frequency.value,
        layers: Object.fromEntries(Object.entries(a.loops).map(([k, v]) => [k, v.level])),
        events: a.played,
        gear: game.chassis?.gear,
        rpm: a.loops.rev?.rate,
      }
    })
  }
  assert.equal(await t.eval(() => !!game.sound.ctx), false)
  await t.hit('2')
  await wait()
  const samples = await t.eval(() => {
    const a = game.sound
    return [
      a.errors,
      Object.keys(a.samples).sort(),
      Object.values(a.samples).every((s) => s.end - s.head > 0.018),
    ]
  })
  const sounds = JSON.parse(readFileSync(new URL('../game/art/foley.json', import.meta.url), 'utf8'))
  assert.deepEqual(samples, [[], Object.keys(sounds).sort(), true])
  for (const name of ['softA', 'softB', 'softC', 'stopKey', 'rollKey'])
    assert.ok(samples[1].includes(name), name)
  await meter(0)
  const wet = await meter()
  assert.ok(
    wet.rms > 0.001 && wet.peak < 1 && wet.layers.rain > 0.3 && wet.layers.road > 0.1 && wet.pass < 4800,
    JSON.stringify(wet),
  )
  await t.eval(() => game.drive.place(1530, 1, 34))
  await t.tick(0.25)
  const inside = await meter(600)
  assert.ok(inside.rms > 0.001 && inside.space > 0.471 && inside.layers.rain === 0, JSON.stringify(inside))
  await t.hit('1')
  const outside = await meter()
  assert.ok(outside.pass > 10000)
  await t.eval(() => {
    game.drive.place(802, 0, 0)
    game.chassis.setCruise(false)
  })
  await t.tick(0.27)
  const stopped = await meter()
  assert.ok(stopped.layers.idle > 0.2 && stopped.rpm !== inside.rpm, JSON.stringify(stopped))
  await t.hit('f')
  assert.ok((await meter(0)).events > stopped.events)
  await t.hit('Enter')
  const silent = await meter()
  assert.ok(silent.gate < 0.00001 && silent.rms < 0.0001, JSON.stringify(silent))
  await t.hit('Enter')
  await t.hit('l')
  const night = await meter()
  assert.ok(
    night.layers.water > 0 && !night.layers.rain && !night.layers.rev && night.rms > 0.0005,
    JSON.stringify(night),
  )
  await t.hit('0')
  await page.waitForFunction(() => game.sound.ctx.state === 'suspended')
  assert.equal((await meter(0)).on, false)
  await t.hit('j')
  assert.equal(await t.eval(() => game.mode), 'play')
  await t.fire('help')
  await t.tap('setting:sound')
  await wait()
  await t.hit('Escape')
  await t.tick(0.1)
  const studio = await meter()
  assert.ok(
    studio.on && studio.layers.city > 0 && !studio.layers.water && studio.rms > 0.0005,
    JSON.stringify(studio),
  )
  assert.equal(await t.hit('F3'), 'desk')
  const bay = await meter()
  assert.ok(
    bay.layers.inside > 0 && !bay.layers.city && bay.rms > 0.0001 && bay.peak < 1,
    JSON.stringify(bay),
  )
  // Record successful source starts on the real mix bus. A turn should
  // trigger exactly one key down, and one more when playback resumes.
  const changes = await t.eval(async () => {
    const audio = game.sound
    const play = audio.play
    const seen = []
    audio.play = function (name, ...rest) {
      const source = play.call(this, name, ...rest)
      if (source && (name === 'stopKey' || name === 'rollKey'))
        seen.push([name, game.editShot.take.hold, source.buffer === this.samples[name].buffer])
      return source
    }
    try {
      await game.action('pan:1')
      game.frame(0.75)
      await game.action('pan:-1')
      game.frame(1.02)
    } finally {
      audio.play = play
    }
    return seen
  })
  assert.deepEqual(changes, [
    ['stopKey', true, true],
    ['rollKey', false, true],
  ])
  assert.equal(await t.hit('Escape'), 'play')
  // Inspect actual AudioBuffer starts, not requests. The white ball
  // scratches; the lighter one taps the lip and the flat rail, then bounces
  // progressively more quietly, farther left of the 16:9 lens.
  const foley = await t.eval(() => {
    const sound = game.sound,
      start = sound.play,
      heard = []
    sound.play = function (name, level, rate, pan) {
      const source = start.call(this, name, level, rate, pan)
      if (source && this.samples[name].buffer === source.buffer) heard.push([name, level, rate, pan])
      return source
    }
    try {
      game.stop(26)
      game.frame(0.02)
      game.frame(3.877)
      game.action('rerack')
      game.frame(1.858)
      game.close()
      return heard
    } finally {
      sound.play = start
    }
  })
  assert.deepEqual(
    foley.slice(0, 6).map((e) => e[0]),
    ['cueTip', 'hollow', 'paddle', 'return', 'paddle', 'paddle'],
  )
  const taps = foley.filter(([name]) => name === 'paddle')
  assert.equal(taps.length, 3)
  assert(taps[0][1] > taps[1][1] && taps[1][1] > taps[2][1])
  const landings = foley.filter((s) => s[0] === 'floorTick')
  assert(landings.length >= 2 && landings[0][1] > landings[1][1] && landings[0][3] < -0.18)
  assert(foley.some((row) => row[0] === 'scatter'))
  assert(foley.every((row) => row.slice(1).every(Number.isFinite)))
  console.log('Spot 27 Foley', foley.map((row) => row[0]).join(' '))
  await t.eval(() => window.dispatchEvent(new Event('pagehide')))
  await page.waitForFunction(() => game.sound.ctx.state === 'suspended')
  await t.hit('j')
  await wait()
  await t.tap('unit:sound')
  await page.waitForFunction(() => game.sound.ctx.state === 'suspended')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await t.ready()
  await t.hit('1')
  assert.deepEqual(await t.eval(() => [game.sound.enabled, !!game.sound.ctx]), [false, false])
  await t.tap('unit:sound')
  await wait()
  console.log(
    JSON.stringify({ wet, inside, outside, stopped, silent, night, studio, bay, changes }, null, 2),
  )
  console.log(
    'Gesture, MP3 trims, cabin, tunnel, RPM, shutter, pause, night, campus, edit bay, pagehide, mute restore passed',
  )
})
