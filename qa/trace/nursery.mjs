// Optional offline compiler for licensed CC0 trees. Zero network access.
// node qa/trace/nursery.mjs path/to/source/directory [output.json]
// Expected layout: <root>/<asset>/<asset>_1k.gltf with all referenced
// buffers/textures in that subdirectory. See NOTICE for asset IDs.
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { start } from '../browser.mjs'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const here = path.dirname(fileURLToPath(import.meta.url))
if (!process.argv[2]) throw new Error('Pass directory containing the CC0 model directories')
const root = fs.realpathSync(process.argv[2])
const out = process.argv[3] || 'game/art/nursery.json'
const demo = process.env.TREE_TEST
const names = demo
  ? demo.split(' ')
  : [
      'island_tree_02',
      'tree_small_02',
      'island_tree_01',
      'island_tree_03',
      'wild_rooibos_bush',
      'grass_bermuda_01',
    ]
const references = [],
  allowed = new Set()
for (const name of names) {
  assert.match(name, /^[a-z0-9_]+$/)
  const uri = name + '/' + name + '_1k.gltf',
    loc = path.join(root, uri)
  const doc = JSON.parse(fs.readFileSync(loc))
  const sha = createHash('sha256')
  for (const f of [
    uri,
    ...doc.buffers.map((x) => name + '/' + x.uri),
    ...doc.images.map((x) => name + '/' + x.uri),
  ]) {
    assert.match(f, /^[a-zA-Z0-9_./-]+$/)
    const file = fs.realpathSync(path.join(root, f))
    assert(file.startsWith(root + path.sep))
    sha.update(fs.readFileSync(file))
    allowed.add(f)
  }
  references.push({ id: name, sha256: sha.digest('hex') })
}
const server = http.createServer((request, response) => {
  const f = decodeURIComponent(request.url.slice(1))
  if (f === '' || f === 'favicon.ico') {
    response.writeHead(200, { 'content-type': 'text/html' })
    response.end('<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">')
  } else if (allowed.has(f)) {
    const p = path.join(root, f)
    const mime = {
      '.gltf': 'model/gltf+json',
      '.bin': 'application/octet-stream',
      '.jpg': 'image/jpeg',
      '.png': 'image/png',
    }[path.extname(p)]
    response.writeHead(200, { 'content-type': mime, 'content-length': fs.statSync(p).size })
    fs.createReadStream(p).pipe(response)
  } else {
    response.writeHead(404)
    response.end()
  }
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const { browser, page } = await start({ viewport: { width: 896, height: 896 } })
try {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 560))
  })
  const source = await build({
    entryPoints: [path.join(here, 'nurseryStage.js')],
    bundle: true,
    write: false,
    format: 'iife',
    target: 'chrome120',
  })
  await page.goto('http://127.0.0.1:' + server.address().port + '/')
  await page.addScriptTag({ content: source.outputFiles[0].text })
  const result = await page.evaluate((names) => nursery(names), names)
  assert.deepEqual(errors, [])
  for (const k of Object.keys(result.maps)) {
    const map = result.maps[k]
    assert(map.startsWith('data:image/webp;base64,'))
    console.log(k, map.length)
    if (demo)
      fs.writeFileSync(
        path.join(path.dirname(out), 'sample-' + k + '.webp'),
        Buffer.from(map.split(',')[1], 'base64'),
      )
  }
  fs.writeFileSync(out, JSON.stringify({ ...result, references }) + '\n')
  console.log('ok', fs.statSync(out).size)
} finally {
  await browser.close()
  server.close()
}
