// Static PMREM probes are captured once from the actual Three.js halls.
// A logarithmic curve gives the bright windows headroom without losing the
// dark seats. The mirrors, characters, door panels and pond remain live.
import { T, canvas } from './kit.js'
import { maps } from './art/env.json'
export async function readProbes() {
  if (__DEV__ && typeof location !== 'undefined' && new URL(location.href).searchParams.has('bakeEnv'))
    return {}
  const out = {}
  if (!maps?.room) return out
  await Promise.all(
    Object.entries(maps).map(async ([key, record]) => {
      try {
        const img = new Image()
        img.src = record.source
        await img.decode()
        const w = img.naturalWidth,
          h = img.naturalHeight
        if (w !== record.size[0] || h !== record.size[1]) throw Error('Dimensions of ' + key)
        const cv = canvas(w, h, null, true),
          g = cv.getContext('2d')
        g.drawImage(img, 0, 0)
        const raw = g.getImageData(0, 0, w, h).data
        const linear = new Uint16Array(256)
        for (let i = 0; i < 256; i++)
          linear[i] = T.DataUtils.toHalfFloat((Math.pow(2, (i * record.range) / 255) - 1) / 29)
        const data = new Uint16Array(raw.length)
        for (let i = 0; i < raw.length; i += 4) {
          data[i] = linear[raw[i]]
          data[i + 1] = linear[raw[i + 1]]
          data[i + 2] = linear[raw[i + 2]]
          data[i + 3] = 15360
        }
        const env = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType, T.CubeUVReflectionMapping)
        env.minFilter = T.LinearFilter
        env.magFilter = T.LinearFilter
        env.name = 'Radiance ' + key
        env.colorSpace = T.LinearSRGBColorSpace
        env.generateMipmaps = false
        env.needsUpdate = true
        out[key] = { texture: env }
      } catch (error) {
        if (__DEV__) console.warn('Fallback to live probe for ' + key, error.message)
      }
    }),
  )
  return out
}
