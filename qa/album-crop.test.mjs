import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const outfile = path.resolve('bake/island-test/album-camera.mjs')
await build({
  stdin: {
    contents: "export {IslandVisit} from './game/tree-visit.js'; export {normalize} from './game/progress.js'",
    resolveDir: process.cwd(),
  },
  bundle: true, platform: 'node', format: 'esm', outfile,
  define: { __DEV__: 'false' },
})
const { IslandVisit, normalize } = await import(pathToFileURL(outfile))

// Normalization only reads metadata here. The browser test saves actual
// JPEGs through the gallery and opens them again after a reload.
const base = {
  version: 2, brief: -1, met: [], talk: [], visits: [], reels: [],
  actors: [0], done: [], shots: [null, null, null], films: [],
}
const thumb = 'data:image/jpeg;base64,/9j/' + 'A'.repeat(144)
const photo = (id, lens) => ({ id, lens, area: 8, role: 2, brief: -1, target: -1, day: 1, thumb })

test('changing screen shape does not change the stored tree-lounge lens', () => {
  for (const [width, height] of [[320, 812], [344, 882], [360, 844], [390, 844], [400, 800], [768, 1024], [1280, 720]]) {
    const album = []
    const g = { camera: { aspect: width / height }, lookBetween: (_, __, fov) => ({ fov }) }
    for (let shot = 0; shot < 3; shot++) {
      IslandVisit.prototype.frame.call({ g, side: 1, motion: { cut: true, bend: 1 }, x: 20.514, shot })
      assert.ok(Number.isFinite(g.focus.fov) && g.focus.fov > 0 && g.focus.fov < 150)
      album.push(photo(shot + 1, g.photoLens))
    }
    assert.deepEqual(album.map((s) => s.lens), [25, 29, 20])
    assert.deepEqual(normalize({ ...base, album }, true).album, album)
  }
})

test('valid old tree-lounge photos keep their ids and three-shot edits', () => {
  const album = [photo(17, 13), photo(18, 14), photo(19, 11)]
  const films = [{ id: 26, ids: [17, 18, 19], grade: 1, day: 0, brief: -1 }]
  const source = { ...base, album, films }
  const a = normalize(source, true)
  const b = normalize(a)
  assert.deepEqual(b.album, album)
  assert.deepEqual(b.films, films)
  for (const edit of [
    { area: 7 }, { area: 9 }, { area: 99 }, { day: 9 }, { crew: true }, { scout: 6 }, { fitting: true },
    { target: 0, brief: 0 }, { lens: 0 }, { lens: 11.5 }, { lens: 136 }, { lens: '13' },
    { thumb: null }, { id: -1 }, { editFrame: 1 }, { unit: 1, rig: 0 },
  ]) {
    const bad = { ...source, album: [{ ...album[0], ...edit }, ...album.slice(1)] }
    assert.throws(() => normalize(bad, true), /Invalid album entry/)
    assert.equal(normalize(bad).album.length, 2)
    assert.deepEqual(normalize(bad).films, [])
  }
})
