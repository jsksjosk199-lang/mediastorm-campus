// Package both editions from one set of reference frames and UI sources.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { build, transform } from 'esbuild'
import { recipes } from './iris-codec.mjs'
const read = (name) => fs.readFileSync(new URL(name, import.meta.url), 'utf8')
const files = ['glass.webp', 'straight.webp', 'curved.webp']
const data = files.map((file) => {
  const bytes = fs.readFileSync(new URL('../docs/iris/' + file, import.meta.url))
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  return 'data:image/webp;base64,' + bytes.toString('base64')
})
const css = (await transform(read('review.css'), { loader: 'css', minify: true })).code
const source = read('review.html')
fs.mkdirSync(new URL('../dist/', import.meta.url), { recursive: true })
for (const [portable, name] of [
  [false, '../docs/iris/index.html'],
  [true, '../dist/开机日-对照室.html'],
]) {
  const result = await build({
    entryPoints: ['site/review.js'],
    bundle: true,
    write: false,
    minify: true,
    platform: 'browser',
    target: 'es2020',
    format: 'iife',
    charset: 'utf8',
    define: {
      REVIEW_PINS: JSON.stringify(recipes),
      REVIEW_FILES: JSON.stringify(portable ? data : files),
      PORTABLE_BUILD: JSON.stringify(portable),
    },
  })
  const code = result.outputFiles[0].text
  assert(!/<\/script/i.test(code) && !/<\/style/i.test(css))
  const markup = portable ? source.replace(/<meta (?:property="og:|name="twitter:)[^>]+>/g, '') : source
  const html = markup.replace('/*CSS*/', () => css).replace('/*JS*/', () => code)
  fs.writeFileSync(new URL(name, import.meta.url), html)
  console.log(name, Buffer.byteLength(html), 'bytes')
}
