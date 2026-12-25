import { Vector3 } from 'three'

// The clock has three open shutters and three dissolves. A user can
// revisit a cue instead of having to wait through a complete performance.
export const nightShots = [
  { name: '天鲸', direction: '低空跟拍，留住月亮和鲸尾', time: 0, pose: [-307, 14.4, -11, 70.2, 42] },
  {
    name: '光圈',
    direction: '让月亮落在光圈正中',
    time: 21.16,
    pose: [-210, 30.88, 94.26, 103.9, 42.25],
  },
  { name: '花火', direction: '拉远，拍下两岸灯光与花火', time: 35.72, pose: [-305, 19, -46, 71.21, 44.18] },
]
export const nightAlbum = (album) =>
  nightShots.map((_, i) => album.find((p) => p.gala === i && p.rig === 5)?.id || 0)
export const period = 56
export const phaseAt = (t) => (((t + 6) % period) + period) % period
export const sequenceAt = (t) => {
  const phase = phaseAt(t)
  if (phase <= 18.1 || phase > 55.7) return 0
  if (phase > 25.67 && phase < 31.86) return 1
  if (phase > 40.37 && phase < 45.17) return 2
  return -1
}
const center = new Vector3()
export function framed(air, index, time) {
  if (!air || index < 0 || index >= nightShots.length) return false
  const g = air.g,
    view = g.camera
  // Evaluate the actual 16:9 negative. The viewfinder may be vertical.
  if (Math.abs(view.position.x) > 353) return false
  const a = (phaseAt(time) * Math.PI) / 28
  center.set(0, index === 1 ? 99.7 : 92, 362)
  if (index === 0) {
    const x = 41 * Math.sin(a - 0.874),
      z = 9.47 * Math.sin(a * 2 - 1)
    const r = 1.119 + 0.126 * Math.sin(3 * a)
    center.set(
      x * Math.cos(r) - z * Math.sin(r),
      92 + 19.3 * Math.sin(a * 2 - 0.72),
      362 + x * Math.sin(r) + z * Math.cos(r),
    )
  }
  center.applyMatrix4(view.matrixWorldInverse)
  if (center.z >= -0.1) return false
  const halfHeight = -center.z * Math.tan((air.field * Math.PI) / 360)
  const halfWidth = (halfHeight * 16) / 9
  const x = [72, 55, 79][index],
    y = [29, 54, 44][index]
  return halfHeight < 243 && Math.abs(center.x) + x <= halfWidth && Math.abs(center.y) + y <= halfHeight
}
