import { build, transform } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

process.chdir(path.dirname(fileURLToPath(import.meta.url)))
const read = (f) => fs.readFileSync(f, 'utf8')
const dev = process.argv.includes('--dev')
const output = dev ? 'qa/play.html' : 'dist/影视飓风·开机日.html'
const target = ['chrome99', 'edge99', 'safari15.4', 'firefox102']
const js = (
  await build({
    entryPoints: ['game/main.js'],
    bundle: true,
    minify: !dev,
    format: 'iife',
    legalComments: 'none',
    target,
    charset: 'utf8',
    write: false,
    define: { __DEV__: String(dev) },
  })
).outputFiles[0].text
const css = (
  await transform(
    [
      'styles',
      'ui',
      'panels',
      'touch',
      'bench',
      'activities',
      'scout',
      'credits',
      'reference',
      'drive',
      'episode',
      'field',
      'cut',
      'cinema',
      'id-room',
      'edit-shot',
      'relay',
      'rooftops',
      'sundial',
      'space-walk',
      'finder',
      'clearance',
      'exchange',
      'company',
    ]
      .map((s) => read('game/' + s + '.css'))
      .join('\n'),
    {
      loader: 'css',
      charset: 'utf8',
      minify: !dev,
      target,
    },
  )
).code
const notice = [
  'Open Film Campus | Unofficial fan project',
  'Original source: https://github.com/jsksjosk199-lang/mediastorm-campus',
  'Face and hand data adapted from MakeHuman (CC0).',
  'Lunar map: NASA Scientific Visualization Studio, Ernie Wright (USRA), LRO/LROC, CGI Moon Kit #4720.',
  'Skies, road, upholstery and vegetation from Poly Haven (CC0). See NOTICE.md for artist credits.',
  'Three.js',
  read('node_modules/three/LICENSE'),
]
if (fs.existsSync('LICENSE')) notice.unshift(read('LICENSE'))
const html = read('game/shell.html')
  .replace('/*__CSS__*/', () => css)
  .replace('/*__TOUR__*/', () =>
    fs.existsSync('game/art/tour.webp') ? fs.readFileSync('game/art/tour.webp').toString('base64') : '',
  )
  .replace('/*__TAKES__*/', () =>
    fs.existsSync('game/art/takes.webp')
      ? 'data:image/webp;base64,' + fs.readFileSync('game/art/takes.webp').toString('base64')
      : '',
  )
  .replace('/*__STILL__*/', () =>
    fs.existsSync('game/art/intro.webp')
      ? 'background-image:url(data:image/webp;base64,' +
        fs.readFileSync('game/art/intro.webp').toString('base64') +
        ')'
      : '',
  )
  .replace('/*__JS__*/', () => js.replace(/<\/script/gi, '<\\/script'))
  .replace('<!--license-->', () => '<!--\n' + notice.join('\n') + '\n-->')
fs.mkdirSync(path.dirname(output), { recursive: true })
fs.writeFileSync(output, html)
if (!dev) {
  fs.mkdirSync('docs', { recursive: true })
  fs.writeFileSync('docs/index.html', html)
  fs.writeFileSync('docs/.nojekyll', '')
  const { packageOnline } = await import('./site/online.mjs')
  await packageOnline()
  const { writeRoom } = await import('./site/panorama/build.mjs')
  await writeRoom()
  const { writeInterview } = await import('./site/interview/build.mjs')
  await writeInterview()
}
console.log('Built', output, fs.statSync(output).size, 'bytes')
