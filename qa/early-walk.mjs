// Local timing and touch acceptance with the actual WebGL view. No outside requests.
import assert from 'node:assert/strict'
import { writeFileSync, mkdirSync } from 'node:fs'
import { Session, base, fileUrl } from './session.mjs'
const [tag = 'bench', variant = 'new', mode = 'spot-10', suite = 'time'] = process.argv.slice(2)
if (![tag, mode].every((p) => /^[a-z0-9-]+$/.test(p))) throw Error('label')
// To time an earlier build, point CAMPUS_BASELINE at its local HTML.
const file = variant === 'new' ? base : fileUrl(process.env.CAMPUS_BASELINE)
const device = {
  viewport: { width: 390, height: 720 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 1,
}
const s = new Session({
  device,
  manual: true,
  url: file + '?manual#' + mode,
  prefix: tag,
  init: () => {
    window.timing = []
    window.vtrace = []
    window.touchEvents = []
    const mo = new MutationObserver(() => {
      const node = document.getElementById('load'),
        label = node?.textContent
      if (label && timing.at(-1)?.[0] !== label) timing.push([label, Math.round(performance.now())])
      if (document.body?.dataset.ok === '1' && !window.readyAt) window.readyAt = performance.now()
    })
    mo.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-ok'] })
    document.addEventListener(
      'pointerdown',
      (e) =>
        window.touchEvents.push([
          e.target?.id,
          e.target?.closest?.('[data-act]')?.dataset.act,
          performance.now(),
        ]),
      true,
    )
  },
})
const results = { tag, variant, mode, suite }
const folder = 'visuals/' + tag
mkdirSync(folder, { recursive: true })
await s.execute(async (t) => {
  const p = t.page
  const read = (fn) => t.eval(fn)
  const shot = async (n) => {
    await p.screenshot({ path: folder + '/' + n + '.jpg', quality: 91, type: 'jpeg', timeout: 120000 })
  }
  results.begin = await read(() => ({
    time: timing,
    ready: Math.round(window.readyAt),
    start: Math.round(performance.now()),
    mode: game.mode,
    mark: game.stopNo,
    size: [game.el.width, game.el.height],
    pos: game.camera.position.toArray(),
    programs: game.renderer.info.programs.length,
    mesh: game.renderer.info.memory,
    casts: game.population.seated.filter((o) => !!o.actor.mesh).length,
    hasCar: !!game.vehicle,
    errors: game.sound.errors.length,
    on: document.body.classList.contains('liftedTouch'),
    footer: document.querySelector('.station [data-act="stopEnter"]')?.getBoundingClientRect().bottom,
  }))
  console.log('ready', JSON.stringify(results.begin))
  if (mode.startsWith('spot-')) {
    assert.equal(results.begin.mode, 'stops')
    assert.equal(results.begin.mark, +mode.substring(5) - 1)
    const go = p.locator('[data-act="stopEnter"]')
    await go.tap()
    results.enter = await read(() => ({
      input: Math.round(touchEvents.at(-1)[2]),
      mode: game.mode,
      time: Math.round(performance.now()),
      pos: [game.state.x, game.state.z],
      role: game.state.role,
    }))
    assert.equal(results.enter.mode, 'play')
    await t.tick(0.025)
    results.firstWalk = await read(() => ({
      at: Math.round(performance.now()),
      stats: game.renderer.info.memory,
    }))
    console.log('entered', results.enter, results.firstWalk)
  }
  await shot('walking')
  if (suite === 'full') {
    await read(() => {
      const cover = document.createElement('div')
      cover.id = 'shell-mock'
      cover.innerHTML =
        '<span style="left:8px;width:44px">×</span><span style="left:50%;width:min(49vw,212px);translate:-50% 0">模拟网址栏　⋮</span>'
      for (const b of cover.children)
        b.style.cssText +=
          ';position:fixed;bottom:18px;height:44px;display:grid;place-items:center;background:white;color:#334552;z-index:88888;border-radius:29px;box-shadow:0 1px 10px #4566'
      document.body.appendChild(cover)
    })
    const cases = []
    const box = async (name, selectors) => {
      const data = await t.eval((sel) => {
        const hidden = (n) => !n || n.getBoundingClientRect().width === 0
        return sel.map((q) => {
          const n = document.querySelector(q)
          if (hidden(n)) return [q, 'absent']
          const a = n.getBoundingClientRect(),
            x = a.left + a.width / 2,
            y = a.top + a.height / 2
          const node = document.elementFromPoint(x, y)
          const overlap = [...document.querySelectorAll('#shell-mock span')].some((r) => {
            const b = r.getBoundingClientRect()
            return (
              Math.min(a.right, b.right) > Math.max(a.left, b.left) &&
              Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top)
            )
          })
          return [
            q,
            !n.contains(node) ? 'blocked' : overlap ? 'covered' : 'ok',
            Math.round(x),
            Math.round(y),
            node?.closest('[data-act]')?.dataset.act || node?.id,
          ]
        })
      }, selectors)
      cases.push([name, data])
      console.log(name, JSON.stringify(data.filter((x) => x[1] !== 'ok')))
      await shot(name)
    }
    const tappable = (sel) => p.locator(sel).first().tap({ timeout: 10000 })
    const tap = async (act) => {
      await tappable('[data-act="' + act + '"]:visible')
      await t.tick(0.033)
      await p.waitForTimeout(230)
    }
    for (const [width, height] of [
      [390, 720],
      [568, 320],
      [844, 390],
    ]) {
      await p.setViewportSize({ width, height })
      await t.tick(0.02)
      await p.waitForTimeout(260)
      const id = 'w' + width
      await box(id + '-play', [
        '#idcard',
        '#tools [data-act="album"]',
        '#tools [data-act="photo"]',
        '#tools [data-act="view"]',
        '#ability',
        '#joy',
        '.touchJump',
        '#utils [data-act="help"]',
      ])
      const before = await read(() => game.state.mode)
      await tap('view')
      assert.notEqual(await read(() => game.state.mode), before)
      await tap('album')
      await box(id + '-album', ['#overlay [data-act="close"]'])
      await t.fire('close')
      await t.fire('lens')
      await p.waitForTimeout(300)
      const btns = await read(() =>
        [...document.querySelectorAll('#overlay button')]
          .filter((b) => b.offsetWidth && !b.disabled)
          .map((x) => x.dataset.act)
          .filter(Boolean),
      )
      results.rigButtons = btns
      assert.ok(btns.length >= 5, JSON.stringify(btns))
      const lens = btns
        .filter((x) => /tryLens|rigView|putLens|lensEquip|mount|^close$/.test(x))
        .map((x) => '#overlay [data-act="' + x + '"]')
      await box(id + '-lens', lens)
      await tap('tryLens:14')
      await tap('lensEquip')
      assert.equal(await read(() => game.mode), 'photo')
      assert.equal(await read(() => game.photoLens), 14)
      await t.fire('close')
      await tap('photo')
      await box(id + '-camera', ['#shutter', '.focusBar button', '.finderFoot button', '#joy'])
      const contact = await read(() => {
        const selectors = ['#shutter', '.focusBar', '.finderFoot', '#joy']
        const rects = selectors.map((s) => document.querySelector(s).getBoundingClientRect())
        return rects.flatMap((r, i) =>
          rects.slice(i + 1).flatMap((b, j) => {
            const overlap =
              Math.max(0, Math.min(b.right, r.right) - Math.max(b.left, r.left)) *
              Math.max(0, Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top))
            return overlap > 1 ? [[selectors[i], selectors[i + j + 1], overlap]] : []
          }),
        )
      })
      assert.deepEqual(contact, [])
      if (height > width) {
        const [low, high] = await t.eval(() => [
          document.querySelector('.sensor').getBoundingClientRect().bottom,
          document.querySelector('.focusBar').getBoundingClientRect().top,
        ])
        assert.ok(high >= low - 2, [low, high].join('/'))
      }
      await t.fire('close')
      await read(() => {
        game.stop(9)
        game.draw(0.02)
      })
      await p.waitForTimeout(200)
      await box(id + '-station', [
        '[data-act="stopEnter"]',
        '[data-act="stopPhoto"]',
        '[data-act="stopPrev"]',
        '[data-act="atMark"]',
      ])
      await tap('stopEnter')
      await t.fire('roles')
      await box(id + '-role', ['#overlay header button'])
      await t.fire('close')
      await read(() => {
        game.talk(game.staff[0])
        game.cameraPose(0.02, true)
        game.draw(0.02)
      })
      const hasChat = await read(() => !!document.querySelector('.chat'))
      assert.ok(hasChat)
      await p.waitForTimeout(210)
      await box(id + '-chat', [
        '.chat .chatOptions button',
        '.chat [data-act="ask"]',
        '.chat [data-act="invite"]',
        '.chat button[data-act="close"]',
      ])
      await t.fire('close')
    }
    results.cases = cases
    await p.setViewportSize({ width: 780, height: 434 })
    await read(() => {
      document.getElementById('shell-mock')?.remove()
      game.close()
      game.state.mode = 2
      game.state.pitch = 0.58
      game.state.yaw = Math.PI / 2
      game.viewY = 0
      game.state.y = 0
      game.state.z = 40.92
    })
    // Physically walk along the open strip between the stanchions and the glass.
    // Jumping straight through a railing is not a valid way to test the camera.
    const poses = []
    const route = await read(() => {
      const g = game,
        a = g.state
      Object.assign(a, { x: 2.25, y: 0, z: 40.15 })
      const out = []
      const path = g.space.path(a, { x: -11.71, z: 40.45, y: g.space.height(-11.71, 40.45, 0) })
      if (!path.length) throw Error('Moored outside the entrance')
      const record = (i) => {
        g.viewY = a.y
        g.cameraPose(1 / 60, !i)
        const eye = g.camera.position
        const canopy = g.space.items.filter(
          (x) => x.canopy && eye.x >= x.x0 && eye.x <= x.x1 && eye.z >= x.z0 && eye.z <= x.z1,
        )
        const max = canopy.length ? Math.min(...canopy.map((r) => r.y0)) : null
        out.push([a.x, a.y, eye.x, eye.y, max, g.followDistance, a.z, eye.z])
      }
      record(0)
      for (const node of path) {
        let n = 0
        while (++n < 320) {
          const dx = node.x - a.x,
            dz = node.z - a.z
          const d = Math.hypot(dx, dz)
          if (d < 0.037) break
          const k = Math.min(0.06 / d, 1)
          g.space.move(a, k * dx, k * dz)
          record(out.length)
        }
        if (n >= 320) throw Error('Path stopped at ' + JSON.stringify([a.x, a.z, node]))
      }
      return out
    })
    results.crossing = route
    console.log(
      'crossing',
      route[0],
      route.at(-1),
      'clipped',
      route.filter((r) => r[4] && r[3] > r[4]).length,
    )
    assert.ok(route.at(-1)[0] < -10.3, 'player must be able to enter')
    assert.equal(route.filter((r) => r[4] && r[3] > r[4]).length, 0, 'camera must stay beneath the canopy')
    for (const x of [0.1, -2.06, -4.18, -7.1, -10.2]) {
      const nearest = route.reduce((p, r) => (Math.abs(r[0] - x) < Math.abs(p[0] - x) ? r : p))
      const r = await t.eval(
        ([x, y, z]) => {
          const g = game
          Object.assign(g.state, { x, y, z })
          g.viewY = y
          g.cameraPose(1 / 30, true)
          g.draw(0)
          return { x, eye: g.camera.position.toArray(), distance: g.followDistance }
        },
        [nearest[0], nearest[1], nearest[6]],
      )
      poses.push(r)
      await shot('door' + x)
    }
    console.log('passage', JSON.stringify(poses))
    results.poses = poses
  }
  results.errors = t.errors
  writeFileSync(folder + '/details.json', JSON.stringify(results, null, 2))
  if (results.cases)
    assert.deepEqual(
      results.cases.flatMap(([type, boxes]) => boxes.filter((x) => x[1] !== 'ok').map((x) => [type, ...x])),
      [],
    )
})
