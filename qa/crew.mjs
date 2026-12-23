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
try {
  await page.setContent(
    `<body style="margin:0"><canvas width="${width}" height="${height}"></canvas></body>`,
  )
  await page.addScriptTag({ content: src })
  const set = {
    group: [[0, 1, 2, 3, 4, 5], 'full'],
    team: [[6, 10, 12, 13, 14, 15], 'full'],
    test: [[6, 7, 8], 'medium', 4.85, 0.16],
    cast4: [[8, 9, 11], 'portrait', 3.22, -0.29],
    cast5: [[13, 16, 17], 'portrait', 3.66, 0.17],
    he: [[6, 7, 8], 'portrait', 4.63, 0],
    cast: [[0, 1, 2], 'portrait', 5.5, 0.31],
    cast2: [[3, 4, 5], 'portrait', 3.132, 0],
    cast3: [[10, 12, 15], 'portrait', 2.19, -0.37],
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
