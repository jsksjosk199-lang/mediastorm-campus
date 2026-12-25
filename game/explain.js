import { T, lerp } from './kit.js'
import { fingers } from './hands.js'

const smooth = T.MathUtils.smoothstep
// The sentence outlasts a stride. The free elbow follows the step until
// the palm turns up, then the wrist and fingers land slightly after it.
export function explain(actor, t, guest) {
  const b = actor.b
  const s = guest ? -1 : 1
  const pulse = (a, z, r) => smooth(t, a, a + r) * (1 - smooth(t, z - r, z))
  const main = guest
    ? pulse(0.366, 1.44, 0.414) + pulse(4.794, 6.633, 0.47) + pulse(8.269, 9.786, 0.411)
    : pulse(1.362, 4.834, 0.539) + pulse(6.277, 8.468, 0.472)
  if (main <= 0) return
  const wave = t * 4.719 + (guest ? 1.47 : 0.26)
  const forward = (guest ? 0.123 : 0.216) + Math.sin(wave) * 0.096
  const beat = Math.sin(wave - 0.626)
  const lift = guest ? 0.892 : 1
  const arm = b['arm' + s].rotation,
    fore = b['elbow' + s].rotation,
    hand = b['hand' + s].rotation
  arm.x = lerp(arm.x, -forward, main)
  arm.y = lerp(arm.y, -s * (0.205 + 0.078 * beat), main)
  arm.z = lerp(arm.z, s * (0.137 + 0.059 * Math.cos(wave * 0.379)), main)
  fore.x = lerp(fore.x, (-1.782 - 0.149 * beat) * lift, main)
  fore.y = lerp(fore.y, -s * (0.233 + 0.215 * beat), main)
  fore.z = lerp(fore.z, -s * (0.369 + 0.132 * Math.cos(wave)), main)
  hand.x = lerp(hand.x, -0.093 + 0.153 * Math.sin(wave - 0.973), main)
  hand.y = lerp(hand.y, s * (0.539 + 0.219 * beat), main)
  hand.z = lerp(hand.z, s * (0.079 + 0.127 * Math.cos(wave - 0.721)), main)
  fingers(b, s, 0.739 - (0.354 + 0.092 * beat) * main, 0, null, 0.233 * main)
}
