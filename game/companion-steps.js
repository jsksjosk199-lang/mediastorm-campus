// Listener is the player even when the camera has pulled back. Rotate the
// stereo image with the actual view, not with the player's running direction.
import { contactHalf, runAmount } from './stride.js'

const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export function companionMix(person, ear, yaw, beat) {
  const dx = person.x - ear.x,
    dy = person.y - ear.y,
    dz = person.z - ear.z
  const distance = Math.hypot(dx, dy, dz)
  if (distance >= 10) return null
  const right = dx * Math.cos(yaw) - dz * Math.sin(yaw)
  const front = -dx * Math.sin(yaw) - dz * Math.cos(yaw)
  const behind = clamp(-front / Math.max(distance, 0.5), 0, 1)
  const pan = (0.78 * right) / Math.max(distance, 0.85)
  const fade = clamp((10 - distance) / 3, 0, 1)
  const level = (0.176 * fade) / Math.hypot(1, distance * 0.74)
  const volume = level * (1 - behind * 0.23) * clamp(person.speed / 2.42, 0.44, 1.24)
  // Change the order and pitch of the soles. The second pair should
  // remain audible even if both actors happen to land on the same beat.
  const pick = ((beat % 4) + 4) % 4
  const name = 'heel' + [2, 0, 3, 1][pick]
  const rate = 1.024 + 0.035 * Math.min(5, person.speed) + (pick % 2 ? 0.016 : -0.016)
  return { name, volume, rate, pan }
}

export class CompanionSteps {
  reset() {
    this.route = null
  }
  advance(person, ear, yaw) {
    if (!person?.follow) return this.reset()
    // At the start of stance the trailing foot finishes its swing.
    // The same speed-dependent interval drives the actor's ankle pose.
    const beat = Math.floor((person.gait + contactHalf(runAmount(person.speed))) / Math.PI)
    const delta = person.gait - this.gait
    this.gait = person.gait
    if (this.route !== person.follow || delta < 0 || delta >= Math.PI) {
      this.route = person.follow
      this.last = beat
      return
    }
    // Changing the stance width must never replay a contact, even if the
    // actor is braking, walking away from a wall, or turning in place.
    if (beat <= this.last) return
    this.last = beat
    if (delta <= 0 || person.speed < 0.24) return
    return companionMix(person, ear, yaw, beat)
  }
}
