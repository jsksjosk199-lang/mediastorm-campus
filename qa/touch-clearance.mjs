// Real game UI templates and CSS, no 3D context needed. The two test overlays
// approximate embedded browser controls. They do not stand in for a real phone.
import { build } from 'esbuild'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { start } from './browser.mjs'
const html = readFileSync('qa/play.html', 'utf8')
const css = html.split('<style>')[1].split('</style>')[0]
assert.ok(css.includes('.liftedTouch'))
const app = (
  await build({
    stdin: {
      contents:
        "import {HUD} from './game/hud.js';import {storage,normalize} from './game/progress.js';import {Menus} from './game/menus.js';window.setup=()=>{const p=storage().p;const state={day:0,x:0,y:0,z:16,mode:1,role:0};const g={...Menus,p,state,mode:'play',goal:()=>({icon:'clap',title:'片场报到',step:0,sub:'去主楼'}),portraits:Array(6).fill('data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='),world:{doors:[]},cameraPose(){},open(m){this.mode=m;document.body.classList.toggle('dialog',m!=='play')},keep(){this.persisted=normalize(JSON.parse(JSON.stringify(p))).settings}};g.hud=new HUD(g,p);window.current=g;document.getElementById('ui').addEventListener('click',e=>{const a=e.target.closest('[data-act]')?.dataset.act;if(a==='setting:liftControls')g.menuAction('setting',NaN,'liftControls')});return [normalize({...p,settings:{}}).settings.liftControls,normalize({...p,settings:{liftControls:'true'}}).settings.liftControls]};",
      resolveDir: process.cwd(),
    },
    write: false,
    bundle: true,
    format: 'iife',
    minify: true,
  })
).outputFiles[0].text
const sizes = [
  [320, 568],
  [344, 882],
  [360, 640],
  [375, 667],
  [390, 720],
  [390, 844],
  [412, 915],
  [430, 932],
  [480, 840],
  [768, 1024],
  [1024, 768],
  [480, 270],
  [480, 288],
  [568, 300],
  [640, 330],
  [640, 414],
  [736, 414],
  [844, 393],
  [912, 420],
  [844, 440],
  [896, 441],
  [920, 460],
  [960, 480],
  [480, 320],
  [568, 320],
  [640, 360],
  [667, 375],
  [687, 375],
  [688, 375],
  [720, 390],
  [812, 375],
  [844, 390],
  [932, 430],
  [1133, 744],
]
const { browser, page } = await start({
  viewport: { width: 390, height: 720 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 1,
})
const failures = [],
  records = []
const suffix = process.argv[2] || 'matrix'
assert.match(suffix, /^[a-z0-9-]+$/)
const folder = 'visuals/clearance-' + suffix
mkdirSync(folder, { recursive: true })
page.on('pageerror', (e) => failures.push(e.message.slice(0, 200)))
try {
  await page.setContent(
    '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>' +
      css +
      'body{background:#95a7ad}*{animation:none!important;transition:none!important}.probe{position:fixed;z-index:99999;display:grid;place-items:center;border-radius:44px;background:white;color:#22303a;box-shadow:0 1px 10px #4355684d;font-size:12px}</style><canvas id="game"></canvas><div id="ui"></div><div id="exitMock" class="probe">×</div><div id="urlMock" class="probe">模拟网址栏 ⋮ </div>',
  )
  await page.addScriptTag({ content: app })
  const normal = await page.evaluate(() => setup())
  assert.deepEqual(normal, [true, true])
  const run = async (mode, bar, on, role) =>
    page.evaluate(
      ({ mode, bar, on, role }) => {
        const g = current,
          u = (id) => document.getElementById(id)
        const w = innerWidth,
          h = innerHeight
        const b = bar === 0 ? Math.round(Math.min(w, 430) * 0.0196) : 18
        const tall = bar === 0 ? Math.round(Math.min(w, 430) * 0.088) : 44
        const wide = bar === 0 ? Math.min(w, 580) * 0.386 : Math.min(212, w * 0.49)
        const shell = [u('exitMock'), u('urlMock')]
        shell.forEach((el, i) =>
          Object.assign(el.style, {
            left: (i ? (w - wide) / 2 : 0.0157 * w) + 'px',
            bottom: b + 'px',
            height: tall + 'px',
            width: (i ? wide : tall) + 'px',
          }),
        )
        g.hud.close()
        g.p.settings.liftControls = on
        g.faces = g.portraits
        g.buddy = bar === 1 ? { index: 0, id: 'probe', name: '伙伴' } : null
        g.wish = () => [0]
        g.state.role = role
        g.flight = mode === 'flight' ? { x: -61, z: 86, y: 83 } : null
        g.open('play')
        g.hud.sync()
        if (mode === 'flight') {
          u('height').textContent = '83 m'
          u('riverFlight').classList.add('atEdge')
        }
        if (mode === 'help') g.help()
        if (mode === 'station') g.stop(9)
        if (mode === 'board') g.stop(0)
        if (mode === 'lens') g.stop(3)
        if (mode === 'play') {
          u('interact').hidden = false
          u('interact').innerHTML = '<span>与同事交谈</span>'
        }
        const sel =
          mode === 'play'
            ? [
                '#idcard',
                '#tools [data-act="album"]',
                '#tools [data-act="view"]',
                '#tools [data-act="photo"]',
                '#ability',
                '.touchJump',
                '#joy',
                '#interact',
                '#mini',
                '#task',
                '#time',
                '#zone',
                '[data-act="help"]',
                '[data-act="drive"]',
                '[data-act="scout"]',
                '[data-act="ep:book"]',
                ...(bar === 1 ? ['#buddy [data-act="company"]', '#buddy [data-act="together"]'] : []),
              ]
            : mode === 'flight'
              ? [
                  '#idcard',
                  '#tools [data-act="album"]',
                  '#tools [data-act="photo"]',
                  '#ability',
                  '#joy',
                  '#mini',
                  '#time',
                  '#zone',
                  '[data-act="help"]',
                  '[data-act="scout"]',
                  '[data-act="leaveDrone"]',
                  '[data-act="fly:wide"]',
                  '[data-act="fly:top"]',
                  '#orbit',
                  '#riverFlight',
                  '#droneUI [data-held="ascend"]',
                  '#droneUI [data-held="descend"]',
                ]
              : mode === 'help'
                ? ['#overlay header button', '#overlay footer [data-act="close"]']
                : [
                    '[data-act="stopEnter"]',
                    '[data-act="stopPrev"]',
                    '[data-act="stopNext"]',
                    '[data-act="atMark"]',
                    '[data-act="stopPhoto"]',
                    '[data-act="tourIndex"]',
                    '#overlay [data-act="close"]',
                  ]
        const targets = sel.map((s) => document.querySelector(s))
        const rect = (n) => n.getBoundingClientRect()
        const area = (a, b) =>
          Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
          Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
        const boxes = targets.map((el, j) => {
          if (!el) return [sel[j], 'absent']
          const r = rect(el),
            at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
          const overlap = Math.round(Math.max(...shell.map((k) => area(r, rect(k)))))
          const other = targets.filter((e, k) => k !== j && e && area(r, rect(e)) > 2)
          const edge = r.left < -0.25 || r.right > w + 0.25 || r.top < -0.25 || r.bottom > h + 0.25
          const issue = [
            r.width < 20 || r.height < 20 ? 'size' : '',
            el.contains(at) ? '' : 'blocked',
            overlap ? 'bar' : '',
            other.length ? 'overlap' : '',
            edge ? 'edge' : '',
          ]
            .filter(Boolean)
            .join(' ')
          return [
            sel[j],
            issue,
            ...[r.x, r.y, r.width, r.height].map(Math.round),
            overlap,
            other.map((o) => o.id || o.dataset.act),
          ]
        })
        return { mode, bar, on, role, size: [w, h], boxes, errors: boxes.filter((x) => x[1]) }
      },
      { mode, bar, on, role },
    )
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    for (const mode of ['play', 'flight', 'station', 'board', 'lens', 'help'])
      for (const bar of [0, 1]) {
        const t = await run(mode, bar, true, bar === 0 ? 0 : 2)
        records.push(t)
        if (t.errors.length) failures.push([width, height, mode, bar, t.errors])
        if (
          (t.errors.length && bar === 1 && failures.length < 17) ||
          ([390, 568].includes(width) && mode === 'play') ||
          ([480, 688].includes(width) && [288, 375].includes(height) && mode === 'flight' && bar === 1)
        ) {
          await page.screenshot({
            path: folder + '/' + width + 'x' + height + '-' + mode + '-' + bar + '.png',
          })
        }
      }
  }
  await page.setViewportSize({ width: 390, height: 720 })
  const initial = await run('play', 0, false, 0)
  assert.ok(initial.errors.filter((x) => x[1].includes('bar')).length >= 2)
  await page.screenshot({ path: folder + '/baseline.png' })
  await run('help', 0, true, 0)
  const control = page.locator('[data-act="setting:liftControls"]')
  for (const val of ['false', 'true']) {
    await control.scrollIntoViewIfNeeded()
    await control.tap()
    assert.equal(await control.getAttribute('aria-pressed'), val)
    assert.equal(await page.evaluate(() => String(current.persisted?.liftControls)), val)
    assert.equal(await page.evaluate(() => document.body.classList.contains('liftedTouch')), val === 'true')
  }
  writeFileSync(
    folder + '/results.json',
    JSON.stringify(
      { kind: 'touch HUD layout against simulated external browser controls', initial, records, failures },
      null,
      2,
    ),
  )
  console.log(
    'Touch HUD',
    sizes.length,
    'sizes',
    records.length,
    'states',
    failures.length,
    'failed',
    JSON.stringify(failures.slice(0, 4)),
  )
  assert.equal(failures.length, 0)
} finally {
  await browser.close()
}
