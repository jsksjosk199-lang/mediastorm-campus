import assert from 'node:assert/strict'

// Verify the projection, drag gesture and resource lifetime with a temporary
// color card generated here. No third-party stills are bundled in the game.
export async function testGlass(t) {
  const { page } = t
  const state = () =>
    t.eval(() => [
      game.mode,
      !!game.glass,
      !!document.querySelector('.glassImage img'),
      document.body.classList.contains('stillBare'),
    ])
  const image = () => page.locator('.glassImage img')
  const visible = () => page.locator('.glassDrag').getAttribute('aria-valuenow')
  await t.hit('h')
  assert.deepEqual(await state(), ['stops', false, false, true])
  await t.hit('Escape')
  assert.deepEqual(await state(), ['stops', false, false, false])
  await t.tap('glassOpen')
  assert.deepEqual(await state(), ['stops', true, false, false])
  const check = async () => {
    const data = await t.eval(() => {
      const camera = game.camera,
        expect = debugGame.stops[game.stopNo].view
      const frame = document.querySelector('.glassFrame').getBoundingClientRect()
      const actual = (Math.tan((camera.fov * Math.PI) / 360) * frame.height) / innerHeight
      const shift = (-2 * camera.view.offsetY * innerHeight) / frame.height
      const area = Array.from(document.querySelectorAll('.glassTop button,.glassSource a')).map((el) =>
        el.getBoundingClientRect(),
      )
      return [
        Math.abs(frame.width / frame.height - 16 / 9),
        Math.abs(Math.tan((expect.fov * Math.PI) / 360) - actual),
        Math.abs(shift - expect.rise),
        area.every(
          (r) => r.left >= 0 && r.right <= innerWidth + 0.1 && r.top >= 0 && r.bottom <= innerHeight,
        ),
      ]
    })
    assert.ok(data.slice(0, 3).every((x) => x < 0.001) && data[3], JSON.stringify(data))
  }
  await check()
  const input = page.locator('.glassViewer input')
  await input.setInputFiles({ name: 'bad.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('invalid') })
  await page.waitForFunction(() => document.querySelector('.glassTip').innerText.includes('无法显示'))
  assert.equal(await image().count(), 0)
  const photo = await t.eval(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 180
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#177f96'
    ctx.fillRect(0, 0, 320, 180)
    return canvas.toDataURL().split(',')[1]
  })
  await input.setInputFiles({
    name: 'test.png',
    mimeType: 'image/png',
    buffer: Buffer.from(photo, 'base64'),
  })
  await image().waitFor({ state: 'visible' })
  assert.equal(await visible(), '50')
  await t.hit('ArrowLeft')
  assert.equal(await visible(), '48')
  await t.hit('ArrowRight')
  assert.equal(await visible(), '50')
  const b = await page.locator('.glassDrag').boundingBox()
  const y = b.y + b.height / 2
  if (await page.evaluate(() => navigator.maxTouchPoints)) {
    const cdp = await page.context().newCDPSession(page)
    const send = (type, f) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: f ? [{ x: b.x + b.width * f, y }] : [] })
    await send('touchStart', 0.5)
    await send('touchMove', 0.76)
    await send('touchEnd')
    await cdp.detach()
  } else {
    await page.mouse.move(b.x + b.width * 0.5, y)
    await page.mouse.down()
    await page.mouse.move(b.x + b.width * 0.76, y, { steps: 4 })
    await page.mouse.up()
  }
  assert.ok(Math.abs(Number(await visible()) - 76) < 1)
  await t.tap('glassGrid')
  assert.ok(await page.locator('.glassGuide').isVisible())
  await t.shot('frameSplit', 60)
  if (await page.evaluate(() => navigator.maxTouchPoints)) {
    // Verify the touch path after the slider has captured a pointer. Some
    // browsers suppress a click following a pan, even when pointerup arrives.
    const close = page.locator('[data-act="glassClose"]')
    const bounds = await close.boundingBox()
    const x = bounds.x + bounds.width / 2
    const y = bounds.y + bounds.height / 2
    const cdp = await page.context().newCDPSession(page)
    const touch = (type, dx = 0) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: ['touchStart', 'touchMove'].includes(type) ? [{ x: x + dx, y }] : [],
      })
    try {
      await touch('touchStart')
      await touch('touchMove', -65)
      await touch('touchEnd')
      await page.waitForTimeout(175)
      assert.ok(await close.isVisible(), 'Dragging away must not dismiss the viewer')
      await touch('touchStart')
      await touch('touchCancel')
      await page.waitForTimeout(175)
      assert.ok(await close.isVisible(), 'A cancelled tap must not close anything')
    } finally {
      await cdp.detach()
    }
    // Make the missing browser click deterministic on fast and slow hosts.
    await close.evaluate((button) => {
      button.addEventListener(
        'click',
        (e) => {
          if (e.isTrusted) e.stopImmediatePropagation()
        },
        { capture: true, once: true },
      )
    })
    await close.tap()
    await page.locator('.glassViewer').waitFor({ state: 'detached', timeout: 2700 })
    assert.deepEqual(await state(), ['stops', false, false, false])
    await t.tap('glassOpen')
    await page.waitForTimeout(180)
    assert.ok(await page.locator('.glassViewer').isVisible())
    console.log('Touch drag-off, cancel, missing click and reopen OK')
  }
  await t.hit('Escape')
  assert.deepEqual(await state(), ['stops', false, false, false])
  assert.equal(await page.locator('.glassViewer').count(), 0)
  assert.equal(await t.eval(() => game.stopNo), 2)
  await t.tap('glassOpen')
  assert.deepEqual(await state(), ['stops', true, false, false])
  await t.tap('glassClose')
  assert.equal(await t.eval(() => document.querySelectorAll('.glassViewer').length), 0)
  console.log('16:9 crop, guide, local image, slider, keyboard, cleanup OK')
}
