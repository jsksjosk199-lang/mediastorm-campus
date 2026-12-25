// Fast-start MP4 for local, bounded clips. The two encoders provide AVC
// access units in decode order (no B pictures) and raw stereo AAC-LC.
// Keep one sample per chunk: interleaving needs just two 32-bit offset tables.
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

const timescale = 90000,
  rate = 48000,
  block = 1024
const dinf = box('dinf', full('dref', u32(1), box('url ', u32(1))))
const descriptor = (type, ...records) => {
  const data = concat(...records)
  if (data.length >= 128) throw Error('Unexpected MPEG-4 descriptor length')
  return concat(new Uint8Array([type, data.length]), data)
}
function aacEntry(audio) {
  const cfg = audio.description
  // mp4a.40.2, ISO/IEC 14496-3 AAC-LC, two channels, 48 kHz.
  if (
    !cfg ||
    cfg.length < 2 ||
    cfg[0] >> 3 !== 2 ||
    (cfg[0] & 7) * 2 + (cfg[1] >> 7) !== 3 ||
    ((cfg[1] >> 3) & 15) !== 2
  )
    throw Error('Expected 48 kHz stereo AAC-LC')
  const esds = full(
    'esds',
    descriptor(
      3,
      u16(2),
      pad(1),
      descriptor(
        4,
        new Uint8Array([0x40, 0x15, 0, 0x18, 0]),
        u32(384000, audio.bitrate),
        descriptor(5, cfg),
      ),
      descriptor(6, new Uint8Array([2])),
    ),
  )
  return box('mp4a', pad(6), u16(1), pad(8), u16(2, 16, 0, 0), u32(rate * 65536), esds)
}
function track({ id, clock, width = 0, height = 0, entry, frames, step, duration, lead = 0 }) {
  const sound = id === 2,
    count = frames.length
  const keys = sound ? [] : frames.flatMap((o, i) => (o.key ? [i + 1] : []))
  if (
    !count ||
    (!sound && keys[0] !== 1) ||
    frames.some(
      (o, i) =>
        !o.data?.length || !Number.isFinite(o.timestamp) || (i && o.timestamp <= frames[i - 1].timestamp),
    )
  )
    throw Error(sound ? 'Invalid AAC access units' : 'Expected closed GOP baseline AVC')
  const tkhd = box(
    'tkhd',
    u32(7, 0, 0, id, 0, duration),
    pad(8),
    u16(0, 0, sound ? 256 : 0, 0),
    unity,
    u32(width * 65536, height * 65536),
  )
  const edit = sound ? box('edts', full('elst', u32(1, duration, lead, 65536))) : pad(0)
  const mdhd = full('mdhd', u32(0, 0, clock, count * step), u16(0x55c4, 0))
  const hdlr = full(
    'hdlr',
    u32(0),
    ascii(sound ? 'soun' : 'vide'),
    pad(12),
    ascii(sound ? 'Wild track\0' : 'Campus\0'),
  )
  const mh = sound ? full('smhd', pad(4)) : box('vmhd', u32(1), pad(8))
  const tables = concat(
    full('stsd', u32(1), entry),
    full('stts', u32(1, count, step)),
    sound ? pad(0) : full('stss', u32(keys.length, ...keys)),
    full('stsc', u32(1, 1, 1, 1)),
    full('stsz', u32(0, count, ...frames.map((o) => o.data.length))),
  )
  const offsets = new Array(count)
  return {
    chunks: frames.map((o, i) => ({
      data: o.data,
      ms: ((i * step - lead) * 1000) / clock,
      set: (p) => {
        offsets[i] = p
      },
    })),
    atoms(offset) {
      const stbl = box('stbl', tables, full('stco', u32(count, ...offsets.map((x) => x + offset))))
      const mdia = box('mdia', mdhd, hdlr, box('minf', mh, dinf, stbl))
      return box('trak', tkhd, edit, mdia)
    },
  }
}
export function muxAVC(width, height, description, frames, { fps = 30, audio = null } = {}) {
  const tick = timescale / fps
  if (!description?.length || !Number.isInteger(tick) || tick <= 0 || frames.length > 1800)
    throw Error('Invalid AVC stream')
  const duration = frames.length * tick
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
  const tracks = [
    track({ id: 1, width, height, entry: avc, clock: timescale, step: tick, frames, duration }),
  ]
  if (audio) {
    const lead = audio.lead ?? 0
    if (
      !Number.isInteger(lead) ||
      lead < 0 ||
      audio.frames.length > 3000 ||
      audio.frames.length * block - lead < Math.round((duration * rate) / timescale)
    )
      throw Error('Short AAC track')
    tracks.push(
      track({
        id: 2,
        entry: aacEntry(audio),
        clock: rate,
        step: block,
        frames: audio.frames,
        lead,
        duration,
      }),
    )
  }
  const ftyp = box('ftyp', ascii('isom'), u32(512), ascii('isomiso2avc1mp41'))
  const mvhd = full(
    'mvhd',
    u32(0, 0, timescale, duration, 65536),
    u16(256),
    pad(10),
    unity,
    pad(24),
    u32(tracks.length + 1),
  )
  const movie = (start) => box('moov', mvhd, ...tracks.map((t) => t.atoms(start)))
  const parts = tracks.flatMap((t) => t.chunks).sort((a, b) => a.ms - b.ms)
  let size = 0
  const data = parts.map((p) => {
    p.set(size)
    size += p.data.length
    return p.data
  })
  const start = ftyp.length + movie(0).length + 8
  if (start + size >= 2 ** 32) throw Error('Movie too large')
  return new Blob([ftyp, movie(start), u32(size + 8), ascii('mdat'), ...data], { type: 'video/mp4' })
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
