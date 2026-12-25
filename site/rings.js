// Work in pixels on the full 1920 × 1080 film negative. The viewer crops
// 420 px on each side. Pins use the same 10-bit coordinates as the editor.
const full = 2 * Math.PI
const wrap = (a) => ((a % full) + full) % full
const radial = (r) => Math.min(420, Math.max(228, r))
const pad = (n) => n.toString(36).padStart(2, '0')
export const first = () => ({ plate: 1, angle: (full * 340) / 720, r: 346 })
export function clock(angle) {
  const m = (Math.round((wrap(angle) * 144) / full) % 144) * 5
  return String(Math.floor(m / 60) || 12) + ':' + String(m % 60).padStart(2, '0')
}
export function position({ angle, r }) {
  return { dx: r * Math.sin(angle), dy: -r * Math.cos(angle) }
}
export function pointAt(state, dx, dy) {
  // Leave the direction alone at the singularity.
  return {
    ...state,
    angle: Math.hypot(dx, dy) < 2 ? state.angle : wrap(Math.atan2(dx, -dy)),
    r: radial(Math.hypot(dx, dy)),
  }
}
export function move(state, turns, step) {
  return { ...state, angle: wrap(state.angle + (turns * full) / 144), r: radial(state.r + step) }
}
export function pixel(state) {
  const { dx, dy } = position(state)
  return { x: Math.round((0.5 + dx / 1920) * 1023), y: Math.round((0.5 + dy / 1080) * 1023) }
}
export function hashFor(state) {
  const { x, y } = pixel(state)
  return '#' + state.plate + '-' + pad(x) + pad(y)
}
export function readHash(hash) {
  const p = /^#([12])-([a-z0-9]{2})([a-z0-9]{2})$/.exec(hash)
  if (!p) return null
  const dx = (parseInt(p[2], 36) / 1023 - 0.5) * 1920
  const dy = (parseInt(p[3], 36) / 1023 - 0.5) * 1080
  // Allow the half-quantum roundoff at the inner and outer edges. No
  // malformed bookmark can take the loupe outside the negative.
  const r = Math.hypot(dx, dy)
  if (r < 226.9 || r > 421.1) return null
  // Preserve the quantized point when opening a link repeatedly.
  return { plate: Number(p[1]), angle: wrap(Math.atan2(dx, -dy)), r }
}
// The two recipes are cooked at build time by the actual game codec.
export function gamePin(recipes, state) {
  const { x, y } = pixel(state)
  return recipes[state.plate - 1].replace('@xy@', pad(x) + pad(y))
}
