import { mkdirSync } from 'node:fs'
mkdirSync('visuals', { recursive: true })
import { start } from './browser.mjs'
import { build } from 'esbuild'
const src = (
  await build({
    entryPoints: ['qa/crew-view.js'],
    bundle: true,
    minify: true,
    format: 'iife',
    legalComments: 'none',
    write: false,
    define: { __DEV__: 'true' },
  })
).outputFiles[0].text
const width = Number(process.env.W || 1236),
  height = Number(process.env.H || 618)
const { page, browser } = await start({ viewport: { width, height } })
page.on('console', (m) => {
  if (m.type() === 'error') console.error(m.text().slice(0, 1378))
})
try {
  await page.setContent(
    `<body style="margin:0"><canvas width="${width}" height="${height}"></canvas></body>`,
  )
  await page.addScriptTag({ content: src })
  const set = {
    bob: [[10, 12], 'face', 4.882, 0.02],
    bobProfile: [[10, 16], 'face', 2.691, -1.022],
    bobLeft: [[10, 16], 'face', 2.77, 0.94],
    off: [[1, 17], 'face', 4.799, -0.14],
    crown: [[6, 7], 'face', 4.799, -0.821],
    collar: [[7, 8, 15], 'portrait', 3.96, -0.105],
    crowns: [[6, 14, 9], 'portrait', 4.063, 0.2],
    eyes: [[10], 'eyes', 4.15, 0],
    iris: [[9], 'eyes', 4.25, 0.08],
    lash: [[9], 'eyes', 4.25, 0.29, 1, 1, 0.98],
    profile: [[10], 'eyes', 4.15, -0.83],
    wide: [[9, 10], 'face', 3.21, 0.39, 1, 1, -2],
    shoulder: [[2], 'gear', 3.28, 1.19],
    underside: [[2], 'gear', 3.28, -1.246],
    dials: [[4], 'gear', 3.28, 1.38],
    grip: [[2, 8], 'gear', 3.28, 0.05],
    controller: [[4, 11], 'gear', 3.28, -0.23],
    gripL: [[2, 4], 'gear', 4.23, 1.32],
    gripR: [[8, 11], 'gear', 3.39, -1.446],
    uniforms: [[9, 12, 13, 15], 'medium', 3.14, 0.13],
    kit: [[14, 16, 17, 11], 'medium', 2.01, -0.08],
    near: [[6, 8, 10, 16], 'full', 4.23, 0.17, 1, 1, -1, 0],
    middle: [[6, 8, 10, 16], 'full', 4.23, 0.17, 1, 1, -1, 1],
    far: [[6, 8, 10, 16], 'full', 4.23, 0.17, 1, 1, -1, 2],
    midcast: [[6, 8, 10, 16], 'medium', 4.23, 0.17, 1, 1, -1, 1],
    farcast: [[6, 8, 10, 16], 'medium', 4.23, 0.17, 1, 1, -1, 2],
    group: [[0, 1, 2, 3, 4, 5], 'full'],
    team: [[6, 10, 12, 13, 14, 15], 'full'],
    test: [[6, 7, 8], 'medium', 4.85, 0.16],
    cast4: [[8, 9, 11], 'portrait', 3.22, -0.29],
    cast5: [[13, 16, 17], 'portrait', 3.66, 0.17],
    he: [[6, 7, 8], 'portrait', 4.63, 0],
    cast: [[0, 1, 2], 'portrait', 5.5, 0.31],
    cast2: [[3, 4, 5], 'portrait', 3.132, 0],
    cast3: [[10, 12, 15], 'portrait', 2.19, -0.37],
    plain: [[6, 7], 'face', 4.799, 0.06, 1, 0],
    reel: [[7, 15], 'face', 1.118, 0.05],
    gaze: [[9, 10], 'face', 4, 0.09],
    gripface: [[8, 2], 'face', 4.22, 0.14],
    ears: [[6, 7], 'face', 4.799, 1.25],
    look: [[12, 17], 'face', 3.791, 0.24],
    sound: [[14, 5], 'face', 2.236, 0.96],
    angled: [[6, 7], 'face', 4.799, 0.68],
    flat: [[6, 7], 'face', 4.799, 0.06, 0],
    blink: [[6, 7], 'face', 4.799, 0.06, 1, 1, 1],
    lower: [[9, 10], 'face', 4.12, 0.049, 1, 1, 0.63],
    round: [[6, 7], 'lips', 4.799, 0.06, 1, 1, -3],
    press: [[6, 7], 'lips', 4.799, 0.06, 1, 1, -4],
    stretch: [[6, 7], 'lips', 4.799, 0.06, 1, 1, -5],
    half: [[6, 7], 'lips', 4.799, 0.73, 1, 1, -3],
    spoken: [[6, 7], 'lips', 4.799, 0.06, 1, 1, -2],
    smile: [[6, 7], 'lips', 4.799, 0.06, 1, 1, -9],
    lips: [[6, 7], 'lips', 4.799, 0.06],
    flesh: [[6, 7], 'lips', 4.799, 0.06, 1, 0],
    close: [[6, 7], 'face', 4.799, 0.06],
    side: [[6, 2, 5], 'portrait', 1.985, 1.45],
    back: [[6, 1, 2, 3, 4, 5], 'full', 4.3, 3.14],
    move: [[0, 2, 5, 6], 'walk', 0.2, 1.38],
    wave: [[6, 1, 4, 5], 'wave', 3.726, 0.1],
    talk: [[6, 1, 5], 'talk', 4.594, 0.1],
  }
  for (let n of process.argv.slice(2)) {
    const stats = await page.evaluate((args) => window.view(...args), set[n])
    await page.screenshot({
      path: 'visuals/' + (process.env.PREFIX || 'cast') + '-' + n + '.jpg',
      type: 'jpeg',
      quality: 95,
    })
    console.log(n, stats.join('/'))
  }
} finally {
  await browser.close()
}
