// Hosted and portable shot tests use the same camera data from the bake.
// A standalone copy goes to the public walk. The extracted kit opens locally.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
import { readWalk } from '../../game/walk-link.js'
import { transform } from 'esbuild'

const folder = path.dirname(fileURLToPath(import.meta.url))
const read = (f) => fs.readFileSync(path.join(folder, f))
const text = (f) => read(f).toString('utf8').replace(/\r\n/g, '\n')
const base = 'https://jsksjosk199-lang.github.io/mediastorm-campus/'
export const interviewAddress = base + 'interview/'
const checksum = (b) => createHash('sha256').update(b).digest('hex')
export function loadImages() {
  const data = JSON.parse(text('cameras.json'))
  const items = {}
  for (const room of ['sofa', 'bar']) {
    for (const aspect of ['wide', 'vertical']) {
      let previous
      for (let key = 0; key < 3; key++) {
        const id = room + '-' + aspect + '-' + key
        const { mm, normal, place, actors, sha256 } = data[id]
        const bytes = read(id + '.webp')
        assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
        assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
        assert.equal(checksum(bytes), sha256)
        assert.equal(bytes.readUInt32LE(4) + 8, bytes.length)
        assert.equal(actors.length, 2)
        if (previous) assert.deepEqual(actors, previous)
        previous = actors
        assert.ok(mm >= 15 && mm <= 105 && Math.abs(Math.hypot(...normal) - 1) < 1e-6)
        for (const person of actors) {
          const side = normal.reduce((sum, f, i) => sum + f * (place[i] - person.eye[i]), 0)
          assert.ok(side > 1.0)
        }
        items[id] = { mm, normal, place, actors, url: 'data:image/webp;base64,' + bytes.toString('base64') }
      }
    }
  }
  assert.equal(Object.keys(items).length, 12)
  assert.equal(new Set(Object.values(data).map((i) => i.sha256)).size, 12)
  return items
}
export async function assembleShots(items, portable = false) {
  const rooms = {}
  for (const [tag, angle] of [
    ['sofa', '15708_1580'],
    ['bar', '0_1580'],
  ]) {
    const hash = '#space-lounge-f00_-18578_-390_39065_' + angle
    const info = readWalk(hash)
    assert.ok(info.room.id === 'lounge' && !info.cast && info.mode === 1 && info.day === 0)
    rooms[tag] = (portable ? './影视飓风·开机日.html' : base + 'play/') + hash
  }
  const payload = JSON.stringify({ items, rooms, portable, share: interviewAddress })
  const script = await transform(text('scene.js'), {
    loader: 'js',
    target: 'es2020',
    minify: true,
    charset: 'utf8',
    legalComments: 'none',
  })
  assert.ok(!script.code.includes('</script>'))
  const page = text('scene.html')
    .replace('__PLATES__', () => 'window.__SET=' + payload + ';')
    .replace('__VIEW__', () => script.code)
  assert.equal(page.split('data:image/webp;base64,').length, 13)
  assert.equal(page.split('<script>').length, 3)
  assert.ok(Buffer.byteLength(page) < 5200000)
  assert.ok(
    page.includes("connect-src 'none'") &&
      !/fetch\(|XMLHttpRequest|sendBeacon|document\.cookie|localStorage|sessionStorage|<form[\s>]|<audio|<video|<iframe|__PLATES__|__VIEW__/iu.test(
        page,
      ),
  )
  return page
}
export async function writeInterview() {
  const assets = loadImages()
  for (const portable of [false, true]) {
    const file = portable ? 'dist/开机日-访谈试镜.html' : 'docs/interview/index.html'
    const dest = path.resolve(folder, '../..', file)
    const page = await assembleShots(assets, portable)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.writeFileSync(dest, page)
    console.log('Interview', file, Buffer.byteLength(page))
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await writeInterview()
