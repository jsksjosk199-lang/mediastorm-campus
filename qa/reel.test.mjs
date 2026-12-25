import test from 'node:test'
import assert from 'node:assert/strict'
import { sampleCut, encodeCut, decodeCut, screeningAddress, markCut, readMark } from '../game/ep-link.js'
import { negative } from '../game/ep-move.js'
import { finishEdit, totalFrames, assignment, record, ship, decodeEpisode } from '../game/episode-spec.js'
import { muxAVC } from '../game/mp4.js'
import { waveFile } from '../game/ep-emit.js'
import { notes } from '../game/ep-notes.js'

test('a guest reel can be cut again without the original project', () => {
  const ep = sampleCut(),
    token = encodeCut(ep)
  assert.ok(token.length < 95)
  assert.match(token, /^#reel-[a-zA-Z0-9_-]+$/)
  const out = decodeCut(token)
  assert.deepEqual(out, ep)
  out.draft.join = 2
  finishEdit(out, out.draft)
  assert.notEqual(encodeCut(out), token)
  assert.equal(ep.print.join, 0)
  const here = new URL('https://example.org/film/?mode=mine#discard')
  assert.equal(screeningAddress(ep, here), 'https://example.org/film/' + token)
  assert.equal(
    screeningAddress(ep, new URL('file:///tmp/film.html')),
    'https://jsksjosk199-lang.github.io/mediastorm-campus/' + token,
  )
})
test('a review pin opens on the same frame, without modifying the movie or leaking another URL', () => {
  const ep = sampleCut()
  const token = encodeCut(ep)
  const end = totalFrames(ep.print)
  for (const frame of [0, 1, 89, 205, 206, 207, end - 1])
    for (const x of [0, 1, 511, 512, 1023]) {
      const point = { frame, x, y: 1023 - x }
      const m = markCut(ep, point)
      assert.match(m, /^#pin-[0-9a-z]{6}-[a-zA-Z0-9_-]+$/)
      assert.deepEqual(readMark(m), { ep, point })
      const url = screeningAddress(ep, new URL('https://example.org/test/?user=me#here'), point)
      assert.equal(url, 'https://example.org/test/' + m)
    }
  assert.equal(encodeCut(ep), token)
  const mark = markCut(ep, { frame: 36, x: 256, y: 1023 })
  for (const f of [
    null,
    '',
    token,
    mark.slice(0, -2),
    mark + '0',
    'x' + mark,
    mark.replace('-10', '-1.'),
    mark.replace('-10', '-zz'),
    mark.replace('sf-', 'sg-'),
    mark.replace('sf-', 'sf_'),
    mark.repeat(100),
  ])
    assert.equal(readMark(f), null)
  for (const [frame, x, y] of [
    [end, 0, 17],
    [0, -1, 124],
    [0, 10, 1024],
    [12.1, 15, 35],
    [1, 0, NaN],
    [-1, 0, 0],
  ])
    assert.equal(markCut(ep, { frame, x, y }), null)
})
test('the four selected moves including all 976 samples round-trip bit for bit', () => {
  for (let j = 0; j < 12; j++) {
    const ep = assignment(j % 3)
    ep.card = 1
    for (let i = 0; i < 4; i++) {
      for (let t = 0; t < 3; t++) {
        const m = negative(i, j % 3)
        m.rate = i % 2 ? 50 : 150
        m.seed = [0, 255, 256, 65535][i]
        m.lens = (j + i) % 8
        m.stop = i
        m.bias = i % 2 ? 15 : -15
        m.keys = m.keys.map((x, n) =>
          j === 1 ? 1024 : j === 0 ? -1024 : ((n * 739 + j * i * 113 + t + 61) % 2049) - 1024,
        )
        assert.ok(record(ep, i, m))
      }
    }
    assert.ok(ship(ep))
    Object.assign(ep.draft, {
      adjust: [
        [1999, -499, 175],
        [2000, 500, -500],
      ],
      cuts: [
        [0, 24],
        [47, 81],
        [96, 120],
        [0, 120],
      ],
      grade: j % 4,
      sound: j % 3,
      join: (j + 1) % 3,
      caption: j % 2 === 0,
      bars: j % 3 === 0,
    })
    assert.ok(finishEdit(ep, ep.draft))
    const token = encodeCut(ep)
    assert.ok(screeningAddress(ep).length < 1950)
    const pin = { frame: 23, x: 0, y: 1023 }
    const note = markCut(ep, pin)
    assert.ok(screeningAddress(ep, undefined, pin).length < 1960)
    assert.deepEqual(readMark(note).point, pin)
    assert.equal(encodeCut(readMark(note).ep), token)
    const cut = decodeCut(token)
    assert.deepEqual(cut.print, { ...ep.print, ids: [1, 2, 3, 4] })
    for (let i = 0; i < 4; i++) {
      assert.equal(cut.rushes[i].length, 1)
      assert.deepEqual(cut.rushes[i][0], { ...ep.rushes[i][2], id: i + 1 })
    }
    // Never carry changes to a discarded take, personal settings or a pending draft.
    ep.rushes[0][0].stop = 2
    ep.guestName = 'not exported'
    ep.draft.sound = 0
    assert.equal(encodeCut(ep), token)
    assert.equal(encodeCut(cut), token)
  }
})
test('an old reel keeps the wheel it was shot with, including marked frames and saves', () => {
  const first = '#reel-AQAAAAEBAW0GaQlrDHHoAwAAAADoAwAAAAAAAQIBZA9dBQAAAQUBZA9dBQAAAgMBZA9dBQAAAgEBZA9dBQA'
  const ep = decodeCut(first)
  assert.equal(ep.plate, 1)
  assert.equal(encodeCut(sampleCut()), first)
  assert.equal(assignment().plate, 2)
  const archive = structuredClone(ep)
  delete archive.plate
  assert.deepEqual(decodeEpisode(archive, true), ep)
  const mark = { frame: 207, x: 328, y: 624 }
  const v2 = sampleCut(2)
  const next = encodeCut(v2)
  assert.equal(next.length, first.length)
  assert.notEqual(next, first)
  for (const cut of [ep, v2]) {
    assert.deepEqual(decodeCut(encodeCut(cut)), cut)
    assert.deepEqual(readMark(markCut(cut, mark)), { ep: cut, point: mark })
    assert.deepEqual(decodeEpisode(cut, true), cut)
  }
  for (const invalid of [null, '1', 0, 3, 1.5]) {
    assert.equal(decodeEpisode({ ...v2, plate: invalid }), null)
  }
  assert.equal(decodeCut(first.replace('AQAA', 'AwAA')), null)
})
test('discard truncated, noncanonical and unsupported fragments', () => {
  const token = encodeCut(sampleCut())
  for (const v of [
    null,
    '',
    '%',
    'javascript:noop',
    'x' + token,
    token.repeat(55),
    token + '==',
    token + 'AA',
    '#reel-ABCD' + token.slice(10),
    token.slice(0, 8) + '__' + token.slice(10),
  ])
    assert.equal(decodeCut(v), null)
  for (let i = 0; i < token.length; i++) assert.equal(decodeCut(token.slice(0, i)), null)
  assert.equal(encodeCut(assignment()), null)
})
test('on-screen reactions distinguish a bad fit, timing and muted audio', () => {
  const ep = sampleCut(),
    d = ep.print
  const reference = notes(ep, d)
  assert.equal(reference.length, 4)
  assert.match(reference[0][1], /硬切/)
  d.adjust[1] = [1840, 103, 0]
  d.cuts[2][1] = 60
  d.sound = 0
  const next = notes(ep, d)
  assert.match(next[0][1], /像素/)
  assert.match(next[2][1], /出点/)
  assert.match(next[3][1], /静音/)
})
test('AVC mux still accepts the old silent film. Track order and offsets follow decode order.', async () => {
  const desc = Uint8Array.of(1, 66, 0, 31)
  const frames = [0, 1].map((i) => ({ key: i === 0, data: Uint8Array.of(7, 0, i), timestamp: i * 41667 }))
  const meta = {
    frames: Array.from({ length: 4 }, (_, i) => ({
      data: Uint8Array.of(2, 0, i),
      timestamp: Math.round((i * 1024000) / 48),
    })),
    description: Uint8Array.of(17, 144),
    lead: 0,
    bitrate: 160000,
  }
  const bytes = async (a) => new Uint8Array(await a.arrayBuffer())
  const legacy = await bytes(muxAVC(720, 406, desc, frames))
  assert.ok(!new TextDecoder().decode(legacy).includes('mp4a'))
  const clip = await bytes(muxAVC(1280, 720, desc, frames, { fps: 24, audio: meta }))
  const src = String.fromCharCode(...clip)
  assert.ok(src.indexOf('moov') < src.indexOf('mdat'))
  const offsets = Array.from(src.matchAll(/stco/g), (m) => m.index + 8)
  assert.equal(offsets.length, 2)
  const view = new DataView(clip.buffer)
  for (let i = 0; i < 2; i++) {
    const off = offsets[i],
      n = i ? 4 : 2
    assert.equal(view.getUint32(off), n)
    for (let j = 0; j < n; j++) {
      const pos = view.getUint32(off + 4 + j * 4)
      assert.deepEqual(clip.slice(pos, pos + 3), (i ? meta.frames : frames)[j].data)
    }
  }
  assert.throws(() => muxAVC(1280, 720, desc, frames.slice().reverse()))
  assert.throws(() => muxAVC(1280, 720, desc, frames, { fps: 24, audio: { ...meta, lead: 2048 } }))
})
test('stereo wave sidecar clamps samples and does not swap left and right', async () => {
  const wave = waveFile({ sampleRate: 48000, length: 2, getChannelData: (c) => (c ? [0, 2] : [-2, 0.125]) })
  const dv = new DataView(await wave.arrayBuffer())
  assert.equal(dv.getUint32(24, true), 48000)
  assert.deepEqual(
    [44, 46, 48, 50].map((n) => dv.getInt16(n, true)),
    [-32768, 0, 4096, 32767],
  )
})
