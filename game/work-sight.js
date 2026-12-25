import { V } from './kit.js'
import { newTake, stepTake } from './attention.js'
const center = V(),
  clip = V(),
  forward = V()
// Check the real plane of either display as well as room dividers.
// Room coordinates are metres in the editing bay's two local axes.
export function blocked(p, q) {
  const ox = p.z + 12.358,
    oz = 27.7545 - p.x,
    dx = q.z - p.z,
    dz = p.x - q.x
  for (const [x, z, yaw] of [
    [-0.747, -0.833, 0.305],
    [-0.038, -0.847, -0.264],
  ]) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const det = dx * s + dz * c
    if (Math.abs(det) < 1e-5) continue
    const u = -((ox - x) * s + (oz - z) * c) / det
    if (u <= 0 || u >= 1) continue
    const width = (ox - x + u * dx) * c - (oz - z + u * dz) * s
    const height = p.y + u * (q.y - p.y) - 1.112
    if (Math.abs(width) < 0.37 && Math.abs(height) < 0.216) return true
  }
  return false
}
export function inShot(g, o, recent) {
  const cam = g.camera,
    p = cam.position
  const dx = p.x - o.x,
    dz = p.z - o.z
  const r = Math.hypot(dx, dz)
  if (r < 0.476 || r > (recent ? 3.57 : 3.22)) return false
  const facing = Math.sin(o.yaw) * dx + Math.cos(o.yaw) * dz
  if (facing < -(recent ? 0.468 : 0.388) * r) return false
  const head = o.actor.eyes + o.y
  if (Math.abs(p.y - head) > Math.min(1.037, r * 0.948)) return false
  // An offset from the chair pivot is stable even across detailed blinks.
  const f = 0.084
  center.set(o.x + f * Math.sin(o.yaw), head - 0.015, o.z + f * Math.cos(o.yaw))
  clip.copy(center).project(cam)
  if (clip.z > 1 || clip.z < -1 || Math.abs(clip.x) > 0.95 || Math.abs(clip.y) > 0.94) return false
  cam.getWorldDirection(forward)
  clip.copy(center).sub(p)
  const d = clip.dot(forward)
  if (d <= 0) return false
  const miss = clip.addScaledVector(forward, -d).length()
  if (miss > (recent ? 0.235 : 0.097) + d * (recent ? 0.105 : 0.056)) return false
  if (g.space.trace(p, center, true, 0.007) < 0.999) return false
  if (o.keys.editing && blocked(p, center)) return false
  return true
}
export function observe(g, dt) {
  const cam = g.mode === 'desk' || g.mode === 'photo'
  for (const [i, o] of g.population.seated.entries()) {
    const t = (o.take ??= newTake(i))
    const isNear =
      !g.editShot?.glass?.active && cam && inShot(g, o, t.stage === 'turn' || t.stage === 'watch')
    const changed = stepTake(t, dt, isNear, g.chatId === o.id)
    t.aimed = isNear
    if (o.keys.editing) {
      const p = g.camera.position
      const near = Math.hypot(p.x - o.x, p.z - o.z, p.y - 1.1)
      if (near < 3.2 && (cam || g.mode === 'play' || g.mode === 'deskChat')) {
        const level = Math.min(1, (3.2 - near) * 0.741)
        if (changed) g.sound?.play(changed === 'pause' ? 'stopKey' : 'rollKey', level * 0.422, 1, -0.07)
        if (t.mouse && t.mouse.selected !== !!t.highlight) {
          t.highlight = t.mouse.selected
          if (!t.hold && t.mouse.click > 0.1) g.sound?.play('softA', level * 0.131, 1.29, 0.266)
        }
        if (t.stage === 'work' && t.press < 0.16 && g.t > (t.lastTap ?? -1) + 0.089) {
          const phase = g.t + 1.937 * i
          const busy = (Math.sin(phase * 1.37) + 0.096) * 3.45
          if (busy > 0.72) {
            for (const j of [1, 2, 3, 4]) {
              if (t.mouse?.grip > 0.08 && j % 2 === 0) continue
              const a = 13 + j * 0.883
              const u = (phase * a + j * 2.2 + (j % 2 ? 1 : -1) * 1.71) / (2 * Math.PI)
              if (Math.floor(u) > Math.floor(u - (dt * a) / (2 * Math.PI))) {
                t.lastTap = g.t
                g.sound?.play(
                  ['softB', 'softA', 'softC', 'softB'][j - 1],
                  level * (0.174 + 0.088 * Math.cos(12 * u)),
                  1 + 0.078 * Math.cos(phase * 2.1),
                  j % 2 ? -0.23 : 0.08,
                )
                break
              }
            }
          }
        }
      }
      if (g.mode === 'desk') g.editShot?.meter(t)
    }
  }
}
