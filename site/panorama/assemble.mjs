// Compile the viewer and QR encoder into a single self-contained HTML page.
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { resolve, dirname } from 'node:path'
import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { readWalk } from '../../game/walk-link.js'

const dir = dirname(fileURLToPath(import.meta.url))
const root = resolve(dir, '../..')
const text = (f) => readFileSync(resolve(dir, f), 'utf8').replace(/\r\n/g, '\n')
export async function assemble({ slug, image, hosted = false, room = 'lounge' }) {
  assert.equal(room, 'lounge')
  assert.equal(slug, '#space-lounge-f00_-18578_-390_39065_15708_1580')
  assert.ok(
    Buffer.isBuffer(image) &&
      image.length > 20000 &&
      image.length < 2300000 &&
      image.subarray(8, 12).toString() === 'WEBP',
  )
  const snap = readWalk(slug)
  assert.equal(snap.room.id, room)
  assert.equal(snap.mode, 1)
  assert.ok(!snap.cast && snap.day === 0)
  const base = 'https://jsksjosk199-lang.github.io/mediastorm-campus/'
  const game = base + 'play/' + slug.split('_').slice(0, -2).join('_') + '_'
  const share = hosted ? base + 'turn/' : ''
  const angles = [
    ['白沙发', snap.pose.yaw, snap.pose.pitch],
    ['吧台', 6.2498, -0.027],
    ['门厅', 4.87, 0.085],
    ['长窗', 3.1416, 0.088],
  ]
  // Keep local file names out of the clipboard and the printable codes.
  const launch = hosted ? game : './影视飓风·开机日.html' + slug.split('_').slice(0, -2).join('_') + '_'
  const initial = launch + slug.split('_').slice(-2).join('_')
  const settings = { game, share, angles, launch }
  const bundle = await build({
    entryPoints: [resolve(dir, 'turn.js')],
    absWorkingDir: root,
    format: 'iife',
    platform: 'browser',
    target: 'es2020',
    bundle: true,
    minify: true,
    write: false,
    legalComments: 'none',
    charset: 'utf8',
  })
  const license = text('../../licenses/QRCODE.txt')
  assert.ok(
    license.includes('Copyright (c) 2009 Kazuhiko Arase') &&
      license.includes('Permission is hereby granted'),
  )
  const content = Object.assign({ image: 'data:image/webp;base64,' + image.toString('base64') }, settings)
  const script =
    '/*! ' + license + ' */\nwindow.__place=' + JSON.stringify(content) + ';\n' + bundle.outputFiles[0].text
  assert.ok(!script.toLowerCase().includes('</script'))
  const output = text('turn.html')
    .replace('__DEFAULT__', initial)
    .replace('__SCRIPT__', () => script)
  assert.ok(!/__DEFAULT__|__SCRIPT__|__IMAGE__|__SETTINGS__/.test(output))
  assert.ok(
    !/fetch\(|XMLHttpRequest|localStorage|document\.cookie|sessionStorage|file:\/\/|[a-z]:\\Users|<iframe|<audio|<video|onbeforeunload|postMessage/iu.test(
      output,
    ),
  )
  assert.equal(output.match(/data:image\/webp;base64,/g).length, 1)
  assert.ok(!output.includes('yangshuvvw2'))
  assert.equal(output.match(/<script>/g).length, 1)
  return { output, initial, settings }
}
