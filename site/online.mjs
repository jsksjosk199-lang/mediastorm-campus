// Build a separate HTTPS entry point. The offline game remains a single file.
// The program, proxy reels and tour sheet are taken from the *same* build.
// Hash each part independently so an interrupted transfer can resume.
import { createHash } from 'node:crypto'
import { gzipSync, gunzipSync } from 'node:zlib'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { transform } from 'esbuild'
import { houses, address, locate } from '../game/visit-frame.js'
import { stops } from '../game/stops.js'
import { phoneAddress } from '../game/phone-link.js'
import { truckViews } from '../game/vehicle-view.js'
const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.dirname(here)
const from = path.join(root, 'docs', 'index.html')
const out = path.join(root, 'docs', 'play')
const hash = (b) => createHash('sha256').update(b).digest('hex')

export function split(html) {
  const tag = '<script>'
  const a = html.indexOf(tag),
    b = html.lastIndexOf('</script>')
  assert(a > 0 && b > a, 'Missing game entry point')
  const app = html.slice(a + tag.length, b)
  // A literal <script> may occur in source text. Check the entire closing tag.
  assert(!app.includes('</script>') && app.length > 1000000)
  const all = [
    html.match(/id="editTakes"[^>]*data-src="([^"]+)"/)?.[1],
    html.match(/id="tourSheet"[^>]*src="([^"]+)"/)?.[1],
  ]
  for (const item of all) assert(item?.startsWith('data:image/webp;base64,') && !item.includes('\n'))
  const first = html
    .slice(0, a)
    .replace('data-src="' + all[0] + '"', 'data-src=""')
    .replace('src="' + all[1] + '"', '')
  const end = html.slice(b + 9)
  // Keep only the small loading shell on the initial response. The
  // full stylesheet belongs to the verified stream alongside the game.
  const theme = first.match(/<style>([\s\S]+?)<\/style>/)?.[1]
  assert(theme && theme.length > 1000)
  const themeLength = Buffer.byteLength(theme)
  const body = Buffer.from(all[0] + '\n' + all[1] + '\n' + app + theme)
  // Keep the program and encoded assets in separate parts. A physics or
  // translation change should not make a returning player fetch the sky,
  // skin textures, recorded takes and every light probe all over again.
  // latin1 supplies byte offsets, including for multi-byte Chinese text.
  const groups = [],
    lanes = [],
    plan = []
  const cap = 2048 * 1024
  const append = (lane, lo, hi) => {
    while (lo < hi) {
      let part = lanes[lane]
      if (!part || part.size === cap) {
        part = { id: groups.length, size: 0, blocks: [] }
        groups.push(part)
        lanes[lane] = part
      }
      const length = Math.min(cap - part.size, hi - lo)
      plan.push([part.id, part.size, length])
      part.blocks.push(body.subarray(lo, lo + length))
      part.size += length
      lo += length
    }
  }
  const stream = body.toString('latin1')
  const firstClip = stream.indexOf('\n')
  const program = stream.indexOf('\n', firstClip + 1) + 1
  // Part zero carries only the tour sheet, with its original newline
  // delimiters. Keep the offline byte stream intact, including the reel
  // that precedes the sheet when the full program is reassembled.
  assert(firstClip > 0 && firstClip <= cap && program > firstClip + 1)
  append(0, firstClip, program)
  let pos = program
  const encoded = /[a-zA-Z0-9+/]+=*/g
  encoded.lastIndex = program
  for (let hit; (hit = encoded.exec(stream));) {
    if (hit[0].length < 49152) continue
    append(1, pos, hit.index)
    pos = hit.index + hit[0].length
    const field = stream.slice(Math.max(program, hit.index - 40), hit.index)
    append(field.includes('raw:') ? 3 : 2, hit.index, pos)
  }
  append(1, pos, body.length)

  // Reuse spare capacity at the tail. Prepending the reel to one part
  // avoids splitting every other cached asset at a different byte offset.
  let pocket = groups.findLast((p) => p.id !== 0 && p.size + firstClip <= cap)
  if (!pocket) {
    pocket = { id: groups.length, size: 0, blocks: [] }
    groups.push(pocket)
  }
  for (const range of plan) {
    if (range[0] === pocket.id) range[1] += firstClip
  }
  pocket.blocks.unshift(body.subarray(0, firstClip))
  pocket.size += firstClip
  plan.unshift([pocket.id, 0, firstClip])
  const files = new Map()
  let length = 0
  const map = groups.map(({ blocks, size }) => {
    const flat = Buffer.concat(blocks, size)
    const bytes = gzipSync(flat, { level: 8 })
    assert.deepEqual(gunzipSync(bytes), flat)
    const h = hash(bytes)
    files.set(h + '.bin', bytes)
    length += bytes.length
    return [h, bytes.length, size]
  })
  const decoded = map.map(([h]) => gunzipSync(files.get(h + '.bin')))
  const rebuilt = Buffer.concat(plan.map(([id, at, n]) => decoded[id].subarray(at, at + n)))
  assert.deepEqual(rebuilt, body)
  return {
    first,
    end,
    body,
    files,
    manifest: { length, decoded: body.length, hash: hash(body), map, plan, themeLength },
  }
}
export async function packageOnline() {
  const source = fs.readFileSync(from, 'utf8')
  const { first, end, files, manifest } = split(source)
  const code = fs.readFileSync(path.join(here, 'entry.js'), 'utf8')
  const webp = (name) => fs.readFileSync(path.join(here, 'preview', name + '.webp')).toString('base64')
  const photos = ['front', 'side', 'rear'].map(webp)
  const focus = '#space-slide-f00_-20627_4500_-4841_62732_-4814--ca17_35h255'
  const lensOptions = [
    [focus, 'A　17 mm', '看左下角那道阳光。换成 B，还在吗？'],
    [focus.replace('--ca', '--cb'), 'B　35 mm', '光没动。换了支镜头，它就出画了。'],
  ]
  // Positions on the exported 1024x576 opening view, not geolocation data.
  const spots = [
    [35.7, 40],
    [51.6, 73.2],
    [62.5, 22.4],
  ]
  const overview = houses.map((building, i) => {
    const cells = building.marks.map(([, room], k) => {
      const url = address(i, k)
      assert.deepEqual(locate(url), { house: i, index: k })
      return [url, room]
    })
    assert.equal(cells.length, 4)
    return [building.name, building.label, cells, ...spots[i], building.id]
  })
  assert.equal(overview.length, 3)
  const hints = [
    '红色小圆镜在右侧。沿这一边走，可以绕到车尾。',
    '侧窗里透出前厅。走近看看车门和轮胎。',
    '车尾正对黄墙，玻璃电梯在画面右侧。',
  ]
  assert.equal(truckViews.length, photos.length)
  const marks = truckViews.map(({ name, url }, i) => [url, name, hints[i]])
  const shellStyles = fs.readFileSync(path.join(here, 'launch.css'), 'utf8')
  const critical = (await transform(shellStyles, { loader: 'css', minify: true })).code
  // Parts are appended in stream order within each lane. Omit the redundant byte
  // offsets in the entry HTML only, and prove that every range is contiguous.
  assert(stops.length === 40 && manifest.plan[0][0] > 0)
  assert.deepEqual(manifest.plan[1], [0, 0, manifest.map[0][2]])
  const heads = manifest.map.map(() => 0)
  const ranges = manifest.plan.map(([id, offset, n]) => {
    assert(id < 32 && heads[id] === offset)
    heads[id] += n
    return 32 * n + id
  })
  assert.deepEqual(
    heads,
    manifest.map.map(([, , size]) => size),
  )
  // Instruction-specific stops already have a line of copy in the loader.
  // Keep only the fallback names here and preserve their original indices.
  const names = stops.map((s, i) => (code.includes("'#spot-" + (i + 1) + "':") ? '' : s.name))
  assert(!names.some((s) => s.includes('|')))
  const start = await transform(code, {
    minify: true,
    target: 'es2021',
    charset: 'utf8',
    format: 'iife',
    define: {
      __PARTS__: JSON.stringify({ ...manifest, plan: ranges.map((r) => r.toString(36)).join('.') }),
      __STOP_NAMES__: JSON.stringify(names.join('|')),
      __OVERVIEW__: JSON.stringify(overview),
      __PICKUP_VIEWS__: JSON.stringify(photos),
      __PICKUP_MARKS__: JSON.stringify(marks),
      __LENS_MARKS__: JSON.stringify(lensOptions),
      __PHONE_MARKS__: JSON.stringify(
        Array.from({ length: 7 }, (_, n) => [phoneAddress(n + 1), phoneAddress(n + 1, true)]).flat(),
      ),
      __LENS_VIEWS__: JSON.stringify(['lens-17', 'lens-35'].map(webp)),
    },
  })
  const style = (
    await transform(fs.readFileSync(path.join(here, 'entry.css'), 'utf8'), { minify: true, loader: 'css' })
  ).code
  const html =
    first
      .replace(
        /<style>[\s\S]*?<\/style>/,
        () => '<style id="foyer">' + critical + '</style><style>' + style + '</style>',
      )
      .replace(
        /background-image:url\(data:image\/webp;base64,[A-Za-z0-9+/=]+\)/,
        () => 'background-image:url(data:image/webp;base64,' + webp('aerial') + ')',
      )
      .replace('<div id="boot"', '<div data-phase="network" id="boot"') +
    '<script>' +
    start.code.replace(/<\/script/gi, '<\\/script') +
    '</script>' +
    end
  assert(Buffer.byteLength(html) < 308000 && html.includes(manifest.hash))
  fs.mkdirSync(out, { recursive: true })
  for (const [key, bytes] of files) fs.writeFileSync(path.join(out, key), bytes)
  fs.writeFileSync(path.join(out, 'index.html'), html)
  for (const name of fs.readdirSync(out)) {
    // Only prune obsolete content-addressed parts created by this generator.
    if (!/^[0-9a-f]{64}\.bin$/.test(name) || files.has(name)) continue
    const file = path.join(out, name)
    if (!fs.lstatSync(file).isFile() || hash(fs.readFileSync(file)) + '.bin' !== name) continue
    fs.unlinkSync(file)
  }
  console.log(
    'Online entry',
    Buffer.byteLength(html),
    'bytes,',
    files.size,
    'parts,',
    manifest.length,
    'bytes. Offline SHA-256',
    hash(source),
  )
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await packageOnline()
