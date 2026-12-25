import { canvas } from './kit.js'
import { printPass } from './press-pass.js'
import { readPose, replacePortrait } from './sitting-spec.js'
import { PortraitSet, castList } from './portrait-set.js'
export function thumbnail(g, i) {
  return i < 12 ? g.faces[i] : g.population.seated[i - 12].face
}
function mount(g, i, address, image, sitting) {
  if (i < 12) {
    g.faces[i] = address
    printPass(g.population.staff[i], image, sitting)
  } else g.population.seated[i - 12].face = address
}
function install(g, v, photo) {
  const cv = canvas(192, 192)
  const ctx = cv.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(photo, 0, 0, photo.width, photo.width, 0, 0, 192, 192)
  mount(g, v.id, cv.toDataURL('image/webp', 0.934), photo, true)
}
// The save only contains at most 25 short recipes. Re-render local thumbnails
// at badge resolution and preserve the default art for an individual reset.
export function restoreHeadshots(g) {
  g.stockPhotos = castList(g).map((_, id) => thumbnail(g, id))
  if (!g.p.headshots?.length) return
  let set
  try {
    set = new PortraitSet(g)
    for (const key of g.p.headshots) {
      const v = readPose(key)
      if (v) install(g, v, set.photo(v, 192, 3))
    }
  } catch (error) {
    if (__DEV__) console.warn('Could not relight a crew thumbnail', error)
    g.portraitWarning = true
  } finally {
    set?.dispose()
  }
}
export function usePhoto(g, v, photo) {
  install(g, v, photo)
  g.p.headshots = replacePortrait(g.p.headshots, v)
  g.keep()
}
export async function resetPhoto(g, v) {
  const src = g.stockPhotos[v.id],
    img = new Image()
  img.src = src
  await img.decode()
  mount(g, v.id, src, img, false)
  g.p.headshots = replacePortrait(g.p.headshots, v, true)
  g.keep()
}
