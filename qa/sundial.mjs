// Exercise public inputs, the actual JPEG download and the return to the same
// landing point. The composited picture is checked against both WebGL passes.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { Session, base, dims } from './session.mjs'
const mobile = !!process.env.MOBILE
const wide = dims(1280, 720)
const sample = mobile ? { ...dims(390, 844), isMobile: true, hasTouch: true, deviceScaleFactor: 1.4 } : wide
const prefix = process.env.PREFIX || 'light-plate-' + (mobile ? 'touch' : 'desk')
const session = new Session({ device: sample, prefix, url: base + '?manual#day-night' })
await session.execute(async (t) => {
  const p = t.page
  const q = (s) => p.locator(s)
  const press = async (target) => {
    const b = q('[data-act="' + target + '"]:visible')
    if (mobile) await b.tap()
    else await b.click()
  }
  const ready = async () => {
    await q('.sdPair[aria-busy=false]').waitFor({ timeout: 95000 })
    assert.equal(await q('.sdPair canvas').count(), 2)
  }
  const ui = async () => {
    const r = await t.eval(() => {
      const clips = []
      for (const b of document.querySelectorAll(
        '.visitOverlay button, .sdPair, .sdSheet header, .sdSheet .sdIntro, .sdSheet footer',
      )) {
        if (!b.offsetWidth || !b.offsetHeight) continue
        const z = b.getBoundingClientRect(),
          mid = document.elementFromPoint(z.left + z.width * 0.5, z.top + z.height * 0.5)
        if (
          z.left < -0.4 ||
          z.right > innerWidth + 0.6 ||
          z.top < -0.4 ||
          z.bottom > innerHeight + 0.6 ||
          !b.contains(mid) ||
          (b.scrollWidth > b.clientWidth + 2 && !b.matches('.sdPair'))
        )
          clips.push([b.className, b.dataset.act, b.clientWidth, b.scrollWidth])
      }
      const img = document.querySelector('.sdPair')?.getBoundingClientRect()
      const aspect = document.querySelector('.sdPortrait') ? 4 / 5 : 16 / 9
      if (img && Math.abs(img.width / img.height - aspect) > 0.007)
        clips.push(['aspect', img.width, img.height])
      return clips
    })
    assert.deepEqual(r, [])
  }
  const pose = () =>
    t.eval(() => {
      const g = game,
        h = g.rooftops
      return [
        g.state.day,
        g.state.x,
        g.state.z,
        g.state.role,
        g.p.album.length,
        g.mode,
        g.focus === h,
        h.house,
        h.index,
        h.az,
        h.el,
        g.el.width,
        g.el.height,
        g.camera.aspect,
        g.renderer.getPixelRatio(),
        g.scene.environmentIntensity,
        g.renderer.toneMappingExposure,
        g.light.hemi.intensity,
        g.light.sun.intensity,
        ...g.world.air.uniforms.skyMeter.value.toArray(),
        ...g.scene.fog.color.toArray(),
        ...(g.world.lighting?.uniforms.indoorTint.value.toArray() || []),
      ]
    })
  const compare = async (n, tall = mobile, label = '三栋楼') => {
    const job = p.waitForEvent('download')
    await press('visitSaveProof')
    const file = await job
    assert.ok(file.suggestedFilename().startsWith('开机日-' + label + '-'))
    assert.match(file.suggestedFilename(), /\.jpg$/)
    const jpg = await readFile(await file.path())
    await writeFile('visuals/' + prefix + '-export' + n + (n === 50 ? '-' + label : '') + '.jpg', jpg)
    assert.ok(jpg.length > 26000)
    const stats = await t.eval(
      async ({ src, n }) => {
        const img = new Image()
        img.src = src
        await img.decode()
        const { width: w, height: h } = img
        const out = document.createElement('canvas')
        out.width = w
        out.height = h
        const c = out.getContext('2d', { willReadFrequently: true })
        const [a, b] = document.querySelectorAll('.sdPair canvas')
        if (w !== a.width || w !== b.width || h !== a.height || h !== b.height) return { error: 'size' }
        const pixels = (i) => {
          c.drawImage(i, 0, 0)
          return c.getImageData(0, 0, w, h).data
        }
        const day = pixels(a),
          night = pixels(b),
          pic = pixels(img)
        let l = 0,
          d = 0,
          diff = 0,
          wrong = 0,
          m = 0,
          count = 0,
          av = [0, 0],
          num = [0, 0]
        const cut = Math.round((w * n) / 100)
        for (let i = 0; i < pic.length; i += 4) {
          const x = (i / 4) % w,
            side = +(x >= cut)
          if (Math.abs(x - cut) < 4) continue
          let e = 0,
            o = 0
          l += day[i + 1]
          d += night[i + 1]
          diff += Math.abs(day[i + 1] - night[i + 1])
          for (let j = i; j < i + 3; j++) {
            e += Math.abs(pic[j] - (side ? night[j] : day[j]))
            o += Math.abs(pic[j] - (side ? day[j] : night[j]))
          }
          av[side] += e
          num[side] += 3
          wrong += o
          m += e
          count++
        }
        return {
          w,
          h,
          day: l / count,
          night: d / count,
          contrast: diff / count,
          delta: m / (3 * count),
          reverse: wrong / (3 * count),
          parts: av.map((v, k) => v / (num[k] || 1)),
        }
      },
      { src: 'data:image/jpeg;base64,' + jpg.toString('base64'), n },
    )
    const valid = tall
      ? [
          [1280, 1600],
          [1024, 1280],
          [800, 1000],
        ]
      : [
          [1920, 1080],
          [1280, 720],
          [960, 540],
        ]
    assert.ok(!stats.error && valid.some(([w, h]) => w === stats.w && h === stats.h), JSON.stringify(stats))
    assert.ok(stats.day > stats.night + 15 && stats.contrast > 24, JSON.stringify(stats))
    assert.ok(
      stats.delta < 8 && stats.reverse > stats.delta * 4 && stats.parts.every((v) => v < 10),
      JSON.stringify(stats),
    )
    console.log('JPEG', n, JSON.stringify(stats))
  }
  const reveal = q('.sdGlass input')
  await ready()
  await ui()
  const initial = await pose()
  assert.equal(initial[5], 'visit')
  assert.equal(initial[6], true)
  await t.shot('open')
  // Capture only the value passed to the clipboard. Tests never replace
  // the operator's own clipboard, including the simulated permission refusal.
  await t.eval(() => {
    window.viewLinks = []
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (link) => {
          if (window.blockCopy) throw new DOMException('test', 'NotAllowedError')
          window.viewLinks.push(link)
        },
      },
    })
  })
  const expected = 'https://jsksjosk199-lang.github.io/mediastorm-campus/play/#day-night'
  // Change venue while preserving the slider, the clock and the original tour.
  const crops = new Set()
  const samplePhoto = () =>
    t.eval(() => {
      const src = document.querySelector('.sdPair canvas')
      const thumb = document.createElement('canvas')
      thumb.width = 8
      thumb.height = 6
      thumb.getContext('2d').drawImage(src, 0, 0, 8, 6)
      return thumb.toDataURL()
    })
  const all = await samplePhoto()
  crops.add(all)
  for (const [id, name] of [
    [6, '主楼'],
    [3, '3号楼'],
    [5, '5号楼'],
    [0, '三栋楼'],
  ]) {
    await press('visitPlate:' + id)
    await ready()
    await ui()
    assert.equal(await q('.sdMarks [aria-pressed=true]').count(), 1)
    assert.equal(await q('.sdMarks [aria-pressed=true]').getAttribute('data-act'), 'visitPlate:' + id)
    assert.equal(await reveal.inputValue(), '50')
    assert.deepEqual(await pose(), initial)
    if (id) {
      crops.add(await samplePhoto())
      await t.shot('house' + id)
      await compare(50, mobile, name)
      await press('visitLink')
      const want = expected + '-' + id + (mobile ? '-v' : '-w') + '50'
      assert.equal(await t.eval(() => window.viewLinks.at(-1)), want)
      if (id === 5) {
        await t.eval(() => {
          window.blockCopy = true
        })
        await press('visitLink')
        const link = q('.sdCopyPanel input')
        await link.waitFor()
        assert.equal(await link.inputValue(), want)
        assert.ok(
          await link.evaluate(
            (el) => el.readOnly && el.selectionStart === 0 && el.selectionEnd === el.value.length,
          ),
        )
        await t.shot('copy')
        if (mobile) await press('visitDismissLink')
        else await t.hit('Escape')
        assert.equal(await q('.sdCopyPanel').isVisible(), false)
        await t.eval(() => {
          window.blockCopy = false
        })
        assert.deepEqual(await pose(), initial)
      }
    } else {
      assert.equal((await pose())[9], initial[9])
    }
  }
  assert.equal(crops.size, 4)
  const box = await q('.sdPair').boundingBox()
  const move = async (k, target) => {
    const x = box.x + box.width * k,
      y = box.y + box.height * 0.53
    if (mobile) await p.touchscreen.tap(x, y)
    else await p.mouse.click(x, y)
    assert.ok(Math.abs(Number(await reveal.inputValue()) - target) <= 2, await reveal.inputValue())
  }
  await move(0.31, 31)
  await compare(Number(await reveal.inputValue()))
  await move(0.82, 82)
  await reveal.press('Home')
  assert.equal(await reveal.inputValue(), '0')
  await compare(0)
  const badges = () => t.eval(() => [...document.querySelectorAll('.sdGlass span')].map((z) => !z.hidden))
  assert.deepEqual(await badges(), [false, true])
  await reveal.press('End')
  assert.equal(await reveal.inputValue(), '100')
  await compare(100)
  assert.deepEqual(await badges(), [true, false])
  await reveal.press('ArrowLeft')
  assert.equal(await reveal.inputValue(), '99')
  assert.deepEqual(await pose(), initial)
  for (const [width, height] of [
    [320, 568],
    [320, 640],
    [336, 640],
    [350, 673],
    [360, 800],
    [412, 824],
    [425, 930],
    [692, 720],
    [712, 670],
    [568, 320],
    [640, 360],
    [844, 390],
    [390, 844],
    [1024, 768],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(120)
    await ui()
  }
  await p.setViewportSize(sample.viewport)
  await p.waitForTimeout(160)
  await press('visitShape')
  await ready()
  await ui()
  assert.equal(await reveal.inputValue(), '99')
  await reveal.press('ArrowLeft')
  await compare(98, !mobile)
  await t.shot('format')
  assert.deepEqual(await pose(), initial)
  await press('visitExitProof')
  await t.tick(0.1)
  await ui()
  assert.deepEqual(await pose(), initial)
  await t.shot('angle')
  await press('selectHouse:1')
  await press('visitRoom:1')
  await press('visitLight')
  await t.hit('ArrowRight')
  const selected = await pose()
  assert.equal(selected[0], 1)
  assert.deepEqual(selected.slice(7, 9), [1, 1])
  if (mobile) await press('visitProof')
  else await t.hit('KeyK')
  await ready()
  await ui()
  await press('visitLink')
  const angled = await t.eval(() => window.viewLinks.at(-1))
  assert.ok(angled.startsWith(expected + (mobile ? '-v' : '-w') + '50-a'))
  assert.equal(await t.eval(() => window.viewLinks.length), 4)
  await t.shot('turn')
  assert.deepEqual(await pose(), selected)
  await t.hit('Escape')
  await ui()
  assert.deepEqual(await pose(), selected)
  assert.equal(await q('.sdPair').count(), 0)
  await t.hit('Escape')
  assert.equal(await t.eval(() => game.state.day), initial[0])
  assert.equal(await t.eval(() => game.renderer.getContext().getError()), 0)
  assert.deepEqual(t.errors, [])
  console.log(
    'Two times, exact angle, day/split/night JPEG, controls, resizing and rollback passed',
    prefix,
  )
})
