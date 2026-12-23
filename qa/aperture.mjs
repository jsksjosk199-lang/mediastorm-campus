import { Session } from './session.mjs'
import { strict as a } from 'node:assert'
import fs from 'node:fs'
await new Session().execute(async (t) => {
  const g = (cb) => t.eval(cb),
    page = t.page
  const iris = () => g(() => game.iris)
  const photo = async (name) => {
    const before = await g(() => game.p.album.length)
    await t.tap('shutter')
    const p = await g(() => game.p.album[0])
    a.equal(await g(() => game.p.album.length), before + 1)
    a.equal(p.iris, (await iris()).f || undefined)
    const bytes = await g(() => game.gallery.imageUrl(game.p.album[0].id))
    fs.writeFileSync(
      'visuals/' + t.prefix + '-' + name + '.jpg',
      Buffer.from(bytes.split(',')[1], 'base64'),
    )
    console.log('saved', name, p.lens, p.iris, bytes.length)
  }
  const dist = await g(() => {
    const G = game
    G.setQuality(2)
    G.p.settings.sound = false
    if (!G.warp({ x: -3.315, z: 14.721, yaw: 0.58, pitch: 0.065 })) throw Error('blocked: entry')
    const o = G.staff[0],
      a = G.state
    a.yaw = Math.atan2(a.x - o.x, a.z - o.z)
    const d = Math.hypot(a.x - o.x, a.z - o.z)
    a.pitch = Math.atan2(G.eyeHeight() - o.actor.eyes + 0.021, d)
    G.photo(50)
    G.frame(0.04)
    return d
  })
  const stage = async (name) => {
    if (!process.env.QUICK) await t.shot(name)
  }
  await stage('view')
  await t.hit('v')
  a.equal((await iris()).f, 1.4)
  await t.hit('q')
  let f = await iris()
  console.log('distance', dist, 'focused', f)
  a.ok(Math.abs(f.focus - dist) < 0.37, 'depth')
  await stage('actor')
  await photo('portrait')
  const hit = async (x, y) => {
    const r = await page.locator('.sensor').boundingBox()
    if (process.env.MOBILE) await page.touchscreen.tap(r.x + r.width * x, r.y + r.height * y)
    else await page.mouse.click(r.x + r.width * x, r.y + r.height * y)
    await t.tick(0.088)
  }
  await hit(0.22, 0.41)
  console.log('near->far', await iris())
  a.ok((await iris()).focus > dist + 0.7, 'background')
  await stage('background')
  await photo('far')
  await hit(0.505, 0.489)
  a.ok(Math.abs((await iris()).focus - dist) < 0.37, 'foreground')
  for (let n of [2.8, 5.6, 11]) {
    await t.tap('aperture')
    a.equal((await iris()).f, n)
  }
  await photo('f11')
  await t.hit('q')
  a.equal((await iris()).focus, 0)
  await t.hit('v')
  a.equal((await iris()).f, 0)
  a.ok(await g(() => game.depthPass == null))
  await t.hit('v')
  await t.hit('q')
  await t.hit('=')
  await stage('long')
  await photo('wideopen')
  await t.hit('Escape')
  a.ok(await g(() => game.mode === 'play' && !game.depthPass))
  const visit = await g(() => {
    let ok = game.warp({ x: -11.616, z: -8.943, yaw: -1.912, pitch: 0.166 })
    if (!ok) ok = game.warp({ x: -12.04, z: -6.9, yaw: -1.57, pitch: 0.24 })
    game.photo(70)
    game.frame(0.03)
    return ok
  })
  console.log('gear allowed', visit)
  await t.tap('aperture')
  await t.tap('af')
  await hit(0.5, 0.56)
  console.log('gear focus', await iris())
  await stage('detail')
  await photo('prime')
  const missing = []
  for (const [w, h] of [
    [1366, 768],
    [1024, 768],
    [851, 393],
    [667, 375],
    [841, 686],
    [768, 1024],
    [412, 869],
    [320, 540],
    [521, 578],
    [370, 722],
    [544, 354],
    [896, 414],
    [428, 926],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1)))),
    )
    await t.tick()
    let occluded = await g(() => {
      const screen = document.getElementById('cameraUI')
      return [...screen.querySelectorAll('button')]
        .map((b) => {
          const r = b.getBoundingClientRect(),
            x = r.x + r.width / 2,
            y = r.y + r.height / 2
          if (!r.width || !r.height || b.contains(document.elementFromPoint(x, y))) return null
          return [b.dataset.act, document.elementFromPoint(x, y)?.outerHTML.slice(0, 50)]
        })
        .filter(Boolean)
    })
    if (occluded.length) missing.push([w, h, occluded])
    if (occluded.length || [412, 521, 667, 841, 544, 896, 428, 320].includes(w)) await stage(w)
  }
  await t.hit('p')
  console.log('blocked buttons', JSON.stringify(missing), 'warnings', t.warnings.slice(0, 4))
  a.ok(await g(() => !game.depthPass && game.mode === 'album'))
  a.deepEqual(missing, [])
})
