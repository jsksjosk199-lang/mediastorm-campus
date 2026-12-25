// Source data are normally stored in C,Y,Z,X order. Keeping adjacent rows
// of a horizontal slice together helps the 32 KiB DEFLATE dictionary.
export function fieldBytes(data, raw) {
  const [w, h, d] = data.size,
    planes = data.channels
  if (![1, 3, 4].includes(planes) || w * h * d * planes !== raw.length || data.raw !== raw.length)
    throw new Error('Incorrect light-field length')
  const stride = planes === 1 ? 1 : 4
  if (!data.layout) {
    if (planes !== 3) return raw
    const out = new Uint8Array(4 * w * h * d)
    for (let i = 0, j = 0; i < raw.length; i += 3, j += 4) {
      out[j] = raw[i]
      out[j + 1] = raw[i + 1]
      out[j + 2] = raw[i + 2]
      out[j + 3] = 255
    }
    return out
  }
  if (data.layout !== 'cyzx') throw new Error('Unknown light-field layout')
  const out = new Uint8Array(w * h * d * stride)
  // Scatter by contiguous x runs, padding three channels for texStorage3D.
  for (let c = 0, src = 0; c < planes; c++) {
    for (let y = 0; y < h; y++) {
      for (let z = 0; z < d; z++) {
        let dest = (z * h + y) * w * stride + c
        if (stride === 1) {
          out.set(raw.subarray(src, src + w), dest)
          src += w
        } else {
          for (let x = 0; x < w; x++, dest += 4) out[dest] = raw[src++]
        }
      }
    }
  }
  if (planes === 3) for (let j = 3; j < out.length; j += 4) out[j] = 255
  return out
}

export async function decodeField(data) {
  let binary
  if (typeof Uint8Array.fromBase64 === 'function') binary = Uint8Array.fromBase64(data.source)
  else {
    const source = atob(data.source)
    binary = new Uint8Array(source.length)
    for (let i = 0; i < source.length; i++) binary[i] = source.charCodeAt(i)
  }
  const stream = new Blob([binary]).stream().pipeThrough(new DecompressionStream('gzip'))
  const raw = new Uint8Array(await new Response(stream).arrayBuffer())
  return fieldBytes(data, raw)
}
