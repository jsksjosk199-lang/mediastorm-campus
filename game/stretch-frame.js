import { T, V, PI, lerp, clamp } from './kit.js'
import { FLOOR } from './data.js'

export const shots = ['四人广角', '前排双人', '四人中景', '后排双人', '斜侧合照']
export function gymFrame(shot, aspect, up = 0, stature = 1.656) {
  const rise = T.MathUtils.smoothstep(up, 0.021, 0.439)
  const narrow = clamp((1.142 - aspect) * 1.862, 0, 1)
  let fov
  if (shot === 0) {
    fov = (360 / PI) * Math.atan(Math.max(0.655, 0.738 / aspect))
    return {
      x: -39.812,
      y: FLOOR + 0.751,
      z: 37.439,
      yaw: -PI / 2,
      pitch: lerp(-0.2488, -0.091, narrow),
      fov,
    }
  } else if (shot === 2 || shot === 3) {
    // Keep the seam in the divider just behind the actors. A lower
    // camera makes the back row read through the gap between mats.
    const rear = shot === 3
    const tangent = rear ? 0.369 : 0.306
    fov = (360 / PI) * Math.atan(tangent * Math.max(1, 1.778 / aspect - (rear ? 0.45 : 0.185) * narrow))
    return {
      x: rear ? -37.577 : -39.829,
      y: FLOOR + (rear ? 0.562 : 1.136),
      z: rear ? 39.712 : 36,
      yaw: -PI / 2 + (rear ? 0.3336 : -0.3486),
      pitch: (rear ? -0.286 - 0.049 * rise : -0.04635) + 0.082 * narrow,
      fov,
    }
  } else {
    if (shot === 1) {
      const wide = T.MathUtils.smoothstep(aspect, 0.62, 1.605)
      const follow = T.MathUtils.smoothstep(up, 0.565, 0.995)
      const side = 0.456 + wide * (0.035 + 0.089 * follow)
      fov = (360 / PI) * Math.atan(Math.max(0.223, (0.371 + 0.025 * wide) / aspect))
      return {
        x: -39.527,
        y: FLOOR + 0.949 + (stature - 1.646) * 1.19,
        z: 38.142,
        yaw: -PI / 2 + side,
        pitch: -0.095 - 0.05 * rise + 0.044 * follow + 0.048 * narrow,
        fov,
      }
    }
    const eye = V(-38.543, FLOOR + 1.928, 40.369)
    const target = V(-35.749, FLOOR + 1.071, 37.946 + 0.076 * narrow)
    fov = (360 / PI) * Math.atan(Math.max(0.431, 0.748 / aspect))
    const d = eye.clone().sub(target)
    return {
      x: eye.x,
      y: eye.y,
      z: eye.z,
      yaw: Math.atan2(d.x, d.z),
      pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)),
      fov,
    }
  }
}
