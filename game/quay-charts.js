// Pack the same survey twice, here for the WebGL vertex attributes and
// offline in the Embree exporter for the irradiance compiler. Store texel
// centres, allowing bilinear filtering to the very edge of a chart. There
// are no atlas mip levels. A two-texel gutter also protects WebP chroma.
const pad = 2
const span = 3072
const limit = 4096
const density = 11
const ceil = (x) => Math.max(2, Math.ceil(x))
const sizeOf = (l, k) => Math.min(1024, ceil(l * k))
export function charts(plan) {
  const list = []
  // A deterministic layout tag prevents using an older irradiance field
  // after modifying a facade or moving a lamp.
  let tag = 937
  function add(x) {
    tag = (Math.imul(tag, 16777619) ^ Math.round(x * 256)) >>> 0
  }
  for (const b of plan.blocks) {
    if (!b.charts.length) continue
    b.coords = new Uint16Array(2 * b.size)
    const a = b.vertices
    for (const f of b.charts) {
      const k = f.start * 15
      const y = (a[k + 1] + a[k + 31]) * 0.5
      const l = b.density * density * (y < 4.74 ? 1 : y < 9.7 ? 0.628 : 0.391)
      const nx = sizeOf(f.width, l),
        ny = sizeOf(f.height, l)
      const turn = nx < ny
      f.turn = turn
      f.w = turn ? ny : nx
      f.h = turn ? nx : ny
      for (let i = 0; i < 4; i++) {
        const j = k + i * 15
        add(a[j])
        add(a[j + 1])
        add(a[j + 2])
      }
      add(a[k + 8])
      add(a[k + 9])
      add(a[k + 10])
      add(a[k + 11])
      add(nx)
      add(ny)
      list.push({ f, b })
    }
  }
  for (const { pos, rgb, reach, nh, right, high } of plan.lights) {
    for (const v of [pos, rgb, nh, right, high]) for (const x of v.toArray()) add(x)
    add(reach)
  }
  list.sort((a, b) => b.f.h - a.f.h || b.f.w - a.f.w)
  let top = 0,
    area = 0
  const shelves = []
  for (const { f } of list) {
    const dx = f.w + pad * 2,
      dy = f.h + pad * 2
    let shelf
    for (let k = shelves.length - 1; k >= 0; k--)
      if (shelves[k].end + dx <= span) {
        shelf = shelves[k]
        break
      }
    if (!shelf) {
      shelf = { end: 0, y: top }
      top += dy
      shelves.push(shelf)
    }
    f.x = shelf.end + pad
    f.y = shelf.y + pad
    shelf.end += dx
    area += f.w * f.h
  }
  const height = Math.max(16, Math.ceil(top / 16) * 16)
  if (height > limit) throw Error('Waterfront lightmap exceeds its page: ' + height)
  for (const { f, b } of list) {
    const x0 = Math.round(((f.x + 0.5) * 65535) / span)
    const x1 = Math.round(((f.x + f.w - 0.5) * 65535) / span)
    const y0 = Math.round(((f.y + 0.5) * 65535) / height)
    const y1 = Math.round(((f.y + f.h - 0.5) * 65535) / height)
    b.coords.set(f.turn ? [x0, y0, x0, y1, x1, y1, x1, y0] : [x0, y0, x1, y0, x1, y1, x0, y1], f.start * 2)
  }
  return { width: span, height, tag, pad, list, area }
}
