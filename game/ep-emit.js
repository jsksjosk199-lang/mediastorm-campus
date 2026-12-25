import { muxAVC } from './mp4.js'
import { frameRate, totalFrames } from './episode-spec.js'
import { startOf } from './ep-splice.js'
const rate = 48000
const stride = 1024
const defer = () => new Promise((resolve) => setTimeout(resolve, 6))
function check(signal) {
  if (signal?.aborted) throw new DOMException('User cancelled', 'AbortError')
}
const audioConfig = {
  codec: 'mp4a.40.2',
  sampleRate: rate,
  numberOfChannels: 2,
  bitrate: 160000,
  aac: { format: 'aac' },
}
export async function encodeStereo(buffer, signal) {
  if (!buffer || !globalThis.AudioEncoder?.isConfigSupported || !globalThis.AudioData) return null
  if (buffer.sampleRate !== rate || buffer.numberOfChannels !== 2) throw Error('Expected 48 kHz stereo mix')
  if (!(await AudioEncoder.isConfigSupported(audioConfig)).supported) return null
  check(signal)
  const frames = []
  let error, description
  const enc = new AudioEncoder({
    output(chunk, meta) {
      const data = new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      if (!description && meta?.decoderConfig?.description)
        description = new Uint8Array(meta.decoderConfig.description).slice()
      frames.push({ data, timestamp: chunk.timestamp })
    },
    error(e) {
      error = e
    },
  })
  try {
    enc.configure(audioConfig)
    const n = Math.ceil(buffer.length / stride)
    const space = new Float32Array(stride * 2)
    for (let i = 0; i < n; i++) {
      check(signal)
      if (error) throw error
      space.fill(0)
      for (let c = 0; c < 2; c++)
        space.set(buffer.getChannelData(c).subarray(i * stride, (i + 1) * stride), stride * c)
      const frame = new AudioData({
        format: 'f32-planar',
        sampleRate: rate,
        timestamp: Math.round((i * stride * 1e6) / rate),
        numberOfFrames: stride,
        numberOfChannels: 2,
        data: space,
      })
      try {
        enc.encode(frame)
      } finally {
        frame.close()
      }
      await drain(enc, signal, () => error, 32)
    }
    await enc.flush()
    check(signal)
    if (error || frames.length < n) throw error || Error('Incomplete AAC export')
    const preroll = Math.max(0, Math.round((-frames[0].timestamp * rate) / 1e6))
    const padding = (frames.length - n) * stride
    const lead = Math.min(preroll || padding, padding)
    return { frames, description, lead, bitrate: audioConfig.bitrate }
  } finally {
    if (enc.state !== 'closed') enc.close()
  }
}
async function drain(enc, signal, fault, limit) {
  if (enc.encodeQueueSize < limit) return
  const start = performance.now()
  while (enc.encodeQueueSize >= limit / 2) {
    check(signal)
    const err = fault()
    if (err) throw err
    if (performance.now() - start > 16000) throw Error('Encoder stalled')
    await defer()
  }
}

export async function printMovie(negative, d, mix, { width = 1280, signal, progress } = {}) {
  if (!globalThis.VideoEncoder?.isConfigSupported || !globalThis.VideoFrame) return null
  check(signal)
  const height = (width * 9) / 16
  const config = {
    codec: width === 1920 ? 'avc1.420028' : 'avc1.42001f',
    width,
    height,
    bitrate: width === 1920 ? 15200000 : 7850000,
    framerate: frameRate,
    latencyMode: 'realtime',
    avc: { format: 'avc' },
  }
  if (!(await VideoEncoder.isConfigSupported(config)).supported) return null
  check(signal)
  let audio = null
  if (mix) {
    try {
      audio = await encodeStereo(mix, signal)
    } catch (e) {
      check(signal)
    }
    if (audio && !audio.description) audio = null
  }
  check(signal)
  const frames = []
  let description, problem
  const enc = new VideoEncoder({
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
  const count = totalFrames(d),
    cuts = d.cuts.map((_, i) => startOf(d, i))
  const time = (k) => Math.round((k * 1e6) / frameRate)
  const before = negative.width
  // Closing the dialog can draw another cinema frame immediately, even
  // while the encoder is yielding. Return the preview buffer in the abort
  // event and never let this job resize a subsequent export in finally.
  let ownsSize = false
  const restore = () => {
    if (!ownsSize) return
    ownsSize = false
    if (!negative.stage.released) negative.resize(before)
  }
  try {
    enc.configure(config)
    if (before !== width) {
      ownsSize = true
      signal?.addEventListener('abort', restore, { once: true })
      negative.resize(width)
    }
    let clock = performance.now()
    for (let k = 0; k < count; k++) {
      check(signal)
      if (problem) throw problem
      const timestamp = time(k)
      const frame = new VideoFrame(negative.picture(d, k), {
        timestamp,
        duration: time(k + 1) - timestamp,
        alpha: 'discard',
      })
      try {
        enc.encode(frame, { keyFrame: cuts.includes(k) || k % (frameRate * 2) === 0 })
      } finally {
        frame.close()
      }
      await drain(enc, signal, () => problem, 6)
      if (performance.now() - clock > 85) {
        progress?.(k + 1, count)
        await defer()
        clock = performance.now()
      }
    }
    await enc.flush()
    check(signal)
    if (problem || frames.length !== count) throw problem || Error('Incomplete AVC export')
    let file
    try {
      file = muxAVC(width, height, description, frames, { fps: frameRate, audio })
    } catch (e) {
      if (!audio) throw e
      audio = null
      file = muxAVC(width, height, description, frames, { fps: frameRate })
    }
    progress?.(count, count)
    return { file, audio: !!audio, width, height, count }
  } finally {
    if (enc.state !== 'closed') enc.close()
    signal?.removeEventListener('abort', restore)
    restore()
  }
}
// A lossless alternative if the browser has AVC but no AAC encoder.
export function waveFile(b) {
  const bytes = 4 * b.length
  const a = new ArrayBuffer(44 + bytes)
  const p = new DataView(a)
  const write = (i, s) => {
    for (let j = 0; j < s.length; j++) p.setUint8(i + j, s.charCodeAt(j))
  }
  write(0, 'RIFF')
  p.setUint32(4, bytes + 36, true)
  write(8, 'WAVEfmt ')
  p.setUint32(16, 16, true)
  p.setUint16(20, 1, true)
  p.setUint16(22, 2, true)
  p.setUint32(24, b.sampleRate, true)
  p.setUint32(28, b.sampleRate * 4, true)
  p.setUint16(32, 4, true)
  p.setUint16(34, 16, true)
  write(36, 'data')
  p.setUint32(40, bytes, true)
  for (let c = 0; c < 2; c++) {
    const samples = b.getChannelData(c)
    for (let i = 0; i < samples.length; i++)
      p.setInt16(
        44 + 4 * i + 2 * c,
        Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32768))),
        true,
      )
  }
  return new Blob([a], { type: 'audio/wav' })
}
