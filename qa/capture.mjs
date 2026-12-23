import { Session, opts } from './session.mjs'
import { shots, install } from './direction.mjs'
import { performance } from 'node:perf_hooks'
import fs from 'node:fs'
import path from 'node:path'
const B = process.env
const master = process.argv.includes('--master')
const folder = B.TAKE || 'visuals/' + (master ? 'master' : 'proof')
fs.mkdirSync(folder, { recursive: true })
const out = (name) => path.join(folder, name)
const toFile = (n) => out(String(n).padStart(5, '0') + '.jpg')
const first = Number(B.START || 0),
  last = Number(B.END || 4499)
const sparse = (B.PICKS || '').split(',').filter(Boolean).map(Number)
const stride = Math.max(1, Number(B.STRIDE || 1))
const q = +(B.Q || 2)
const device = opts()
if (!B.W) {
  device.viewport = master ? { width: 1920, height: 1080 } : { width: 1536, height: 864 }
  device.deviceScaleFactor = master ? 1 : 0.625
}
// Verify what Chromium actually returned. Some versions expose CSS pixel captures
// even when the WebGL drawing buffer and device scale describe a larger image.
function checkCapture(bytes, n) {
  if (
    bytes.length < 4629 ||
    bytes.readUInt16BE(0) !== 0xffd8 ||
    bytes.readUInt16BE(bytes.length - 2) !== 0xffd9
  )
    throw Error('Incomplete JPEG at frame ' + n)
  if (!master) return
  for (let offset = 2; offset + 9 < bytes.length; ) {
    if (bytes[offset] !== 0xff) break
    const kind = bytes[offset + 1]
    if ([0xc0, 0xc1, 0xc2].includes(kind)) {
      const w = bytes.readUInt16BE(offset + 7)
      const h = bytes.readUInt16BE(offset + 5)
      const expectedW = Math.round(device.viewport.width * device.deviceScaleFactor)
      const expectedH = Math.round(device.viewport.height * device.deviceScaleFactor)
      if (w !== expectedW || h !== expectedH)
        throw Error(
          'JPEG ' +
            n +
            ' is ' +
            w +
            'x' +
            h +
            '. Expected ' +
            expectedW +
            'x' +
            expectedH +
            '. Set W and H explicitly with RATIO=1 and use a new TAKE directory.',
        )
      return
    }
    if (kind === 0xda) break
    offset += 2 + bytes.readUInt16BE(offset + 2)
  }
  throw Error('JPEG header unavailable for frame ' + n)
}
const t = new Session({ device })
const log = (...args) => {
  const line = args.join(' ')
  fs.appendFileSync(out('take.log'), line + '\n')
  console.log(line)
}
const saveAudio = master || B.FOLEY
const start = performance.now()
log('Starting', new Date().toISOString(), JSON.stringify(device), 'quality', q, 'start', first, 'end', last)
await t.execute(async () => {
  const c = await t.page.context().newCDPSession(t.page)
  await t.eval(install, { shots, quality: q, ...device.viewport })
  log(
    'Display',
    JSON.stringify(
      await t.eval(() => [innerWidth, innerHeight, devicePixelRatio, game.el.width, game.el.height]),
    ),
  )
  const list =
    master || stride > 1
      ? Array.from({ length: Math.ceil((last - first + 1) / stride) }, (_, i) => i * stride + first)
      : Array.from(
          new Set(
            (sparse.length
              ? sparse
              : shots.flatMap(([a, b]) => [a + 5, Math.floor((a + b) * 0.5), b - 5])
            ).concat([last]),
          ),
        ).sort((a, b) => a - b)
  const timeline = []
  let writes = 0,
    bits = 0,
    skip = 0,
    lastPrinted = -1e5
  try {
    for (let n of list) {
      if (n < first || n > last) continue
      const name = toFile(stride > 1 ? (n - first) / stride : n)
      if (B.RESUME && n !== last && fs.existsSync(name) && fs.statSync(name).size > 7190) {
        checkCapture(fs.readFileSync(name), n)
        skip++
        continue
      }
      const report = await t.eval((n) => take.playTo(n), n)
      const snap = await c.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: master ? 97 : 87,
        optimizeForSpeed: true,
        fromSurface: true,
        captureBeyondViewport: false,
      })
      const raw = Buffer.from(snap.data, 'base64')
      checkCapture(raw, n)
      fs.writeFileSync(name, raw)
      bits += raw.length
      writes++
      timeline.push(report)
      if (
        n === last ||
        n - lastPrinted >= (master || stride > 1 ? 192 : 451) ||
        performance.now() - start > (timeline.next || Infinity)
      ) {
        const ms = performance.now() - start
        timeline.next = ms + 31000
        log(
          'Frame',
          n,
          'mode',
          report[1],
          'saved',
          writes,
          'reused',
          skip,
          'size',
          Math.round(bits / 1048576) + 'MB',
          'time',
          Math.round(ms / 1e3) + 's',
        )
        lastPrinted = n
      }
    }
    if (list.at(-1) < last) await t.eval((n) => take.playTo(n, false), last)
    let r = await t.eval(() => take.report())
    log('Slides', r.slides, 'album', JSON.stringify(r.shots), 'order', JSON.stringify(r.order))
    if (saveAudio && last === 4499) {
      const length = await t.eval(() => take.mix())
      const f = fs.openSync(out('foley.s16le'), 'w')
      try {
        for (let start = 0; start < length; start += 96000) {
          const block = await t.eval((a) => take.part(a), [start, Math.min(length - start, 96000)])
          fs.writeSync(f, Buffer.from(block, 'base64'))
        }
      } finally {
        fs.closeSync(f)
      }
      log('In-game audio', length, 'frames per channel')
    }
    fs.writeFileSync(
      out('replay.json'),
      JSON.stringify({
        shots,
        steps: timeline,
        report: r,
        errors: t.errors,
        warnings: t.warnings,
        bytes: bits,
      }),
    )
    log('Completed', writes, 'new frames', JSON.stringify(t.errors), JSON.stringify(t.warnings.slice(0, 2)))
  } catch (e) {
    log('Stopped', String(e).slice(0, 600))
    throw e
  } finally {
    await c.detach().catch(() => {})
  }
})
