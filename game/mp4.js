// Single-track, silent AVC writer for the three-shot contact sheet.
// The browser supplies length-prefixed access units and the avcC record.
// Files are bounded to 270 frames. No B frames, edit lists or 64-bit offsets.
const ascii = (s) => new TextEncoder().encode(s)
const pad = (n) => new Uint8Array(n)
const u16 = (...xs) => new Uint8Array(xs.flatMap((x) => [x >>> 8, x]))
const u32 = (...xs) => new Uint8Array(xs.flatMap((x) => [x >>> 24, x >>> 16, x >>> 8, x]))
const concat = (...parts) => {
  const a = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let i = 0
  for (const p of parts) {
    a.set(p, i)
    i += p.length
  }
  return a
}
const box = (type, ...parts) =>
  concat(u32(8 + parts.reduce((n, p) => n + p.length, 0)), ascii(type), ...parts)
const full = (type, ...parts) => box(type, u32(0), ...parts)
const unity = u32(65536, 0, 0, 0, 65536, 0, 0, 0, 1073741824)
const tick = 3000,
  timescale = tick * 30
export function muxAVC(width, height, description, frames) {
  const count = frames.length,
    duration = count * tick
  if (!count || !description?.length) throw Error('Empty AVC stream')
  const sizes = frames.map((o) => o.data.length)
  const keys = frames.flatMap((o, i) => (o.key ? [i + 1] : []))
  if (keys[0] !== 1 || frames.some((o, i) => i && o.timestamp <= frames[i - 1].timestamp))
    throw Error('Expected closed GOP baseline AVC')
  const size = sizes.reduce((n, v) => n + v, 0)
  const ftyp = box('ftyp', ascii('isom'), u32(512), ascii('isomiso2avc1mp41'))
  const mvhd = full(
    'mvhd',
    u32(0, 0, timescale, duration, 65536),
    u16(256),
    pad(10),
    unity,
    pad(24),
    u32(2),
  )
  const tkhd = box('tkhd', u32(7, 0, 0, 1, 0, duration), pad(16), unity, u32(width * 65536, height * 65536))
  const mdhd = full('mdhd', u32(0, 0, timescale, duration), u16(0x55c4, 0))
  const hdlr = full('hdlr', u32(0), ascii('vide'), pad(12), ascii('Campus\0'))
  const vmhd = box('vmhd', u32(1), pad(8))
  const dinf = box('dinf', full('dref', u32(1), box('url ', u32(1))))
  const avc = box(
    'avc1',
    pad(6),
    u16(1),
    pad(16),
    u16(width, height),
    u32(72 * 65536, 72 * 65536, 0),
    u16(1),
    pad(32),
    u16(24, 65535),
    box('avcC', description),
  )
  const tables = concat(
    full('stsd', u32(1), avc),
    full('stts', u32(1, count, tick)),
    full('stss', u32(keys.length, ...keys)),
    full('stsc', u32(1, 1, count, 1)),
    full('stsz', u32(0, count, ...sizes)),
  )
  const movie = (offset) => {
    const stbl = box('stbl', tables, full('stco', u32(1, offset)))
    const mdia = box('mdia', mdhd, hdlr, box('minf', vmhd, dinf, stbl))
    return box('moov', mvhd, box('trak', tkhd, mdia))
  }
  const moov = movie(ftyp.length + movie(0).length + 8)
  return new Blob([ftyp, moov, u32(size + 8), ascii('mdat'), ...frames.map((f) => f.data)], {
    type: 'video/mp4',
  })
}

// The presentation clock is independent of GPU load, timers and display FPS.
export async function exportAVC(sequence, progress) {
  if (!globalThis.VideoEncoder?.isConfigSupported || !globalThis.VideoFrame) return null
  const { width, height } = sequence.cv
  const config = {
    codec: 'avc1.42001f',
    width,
    height,
    bitrate: 6500000,
    framerate: 30,
    latencyMode: 'quality',
    avc: { format: 'avc' },
  }
  if (!(await VideoEncoder.isConfigSupported(config)).supported) return null
  const frames = []
  let description, problem
  const encoder = new VideoEncoder({
    output(chunk, meta) {
      const data = new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      if (meta?.decoderConfig?.description && !description)
        description = new Uint8Array(meta.decoderConfig.description).slice()
      frames.push({ data, key: chunk.type === 'key', timestamp: chunk.timestamp })
    },
    error(e) {
      problem = e
    },
  })
  try {
    encoder.configure(config)
    const count = 30 * sequence.duration
    sequence.active = false
    let clock = performance.now()
    for (let i = 0; i < count; i++) {
      if (problem) throw problem
      sequence.time = i / 30
      sequence.drawAt(i / 30)
      const timestamp = Math.round((i * 1e6) / 30),
        duration = Math.round(((i + 1) * 1e6) / 30) - timestamp
      const frame = new VideoFrame(sequence.cv, { timestamp, duration, alpha: 'discard' })
      try {
        encoder.encode(frame, { keyFrame: i % 90 === 0 })
      } finally {
        frame.close()
      }
      if (encoder.encodeQueueSize >= 9) {
        // Yield even on browsers where dequeue notifications arrive in batches.
        const since = performance.now()
        while (encoder.encodeQueueSize > 4) {
          if (problem) throw problem
          await new Promise((resolve) => setTimeout(resolve, 6))
          if (performance.now() - since > 12000) throw Error('Encoder stalled')
        }
      }
      if (performance.now() - clock > 140) {
        progress?.(i / count)
        await new Promise((resolve) => setTimeout(resolve, 0))
        clock = performance.now()
      }
    }
    await encoder.flush()
    if (problem || frames.length !== count) throw problem || Error('Incomplete AVC export')
    const result = muxAVC(width, height, description, frames)
    sequence.time = sequence.next = sequence.duration
    sequence.drawAt(sequence.duration)
    return result
  } finally {
    if (encoder.state !== 'closed') encoder.close()
  }
}
