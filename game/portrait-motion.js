// Keep a two-person portrait live. Absolute game time lets a rapid second
// button press take over at the current pose without a reset to neutral.
const rest = () => ({ arm: 0, elbow: 0, wrist: 0, eyes: 0, head: 0, torso: 0 })
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (10 - 15 * x + 6 * x * x))

export class PortraitMotion {
  constructor() {
    this.from = [rest(), rest()]
    this.pose = 0
    this.start = 0
  }
  choose(pose, t, reduce = false) {
    this.from = [this.sample(t, false), this.sample(t, true)]
    this.pose = pose
    this.start = t
    this.reduce = reduce
  }
  sample(t, guest) {
    const before = this.from[Number(guest)]
    const elapsed = t - this.start - (guest ? 0.128 : 0)
    const wave = Number(this.pose === 1),
      look = Number(this.pose === 2)
    const move = (key, to, delay, duration) =>
      this.reduce ? to : before[key] + (to - before[key]) * ease((elapsed - delay) / duration)
    return {
      arm: move('arm', wave, 0, 0.416),
      elbow: move('elbow', wave, 0.046, 0.42),
      wrist: move('wrist', wave, 0.112, 0.43),
      eyes: move('eyes', look, 0, 0.154),
      head: move('head', look, 0.062, 0.473),
      torso: move('torso', look, 0.142, 0.573),
    }
  }
  resolve(t, guest, direction, base, pitch) {
    const weight = this.sample(t, guest)
    const sign = guest ? -direction : direction
    const head = weight.head
    const follow = weight.eyes - weight.head
    return {
      wave: weight.arm,
      elbow: weight.elbow,
      wrist: weight.wrist,
      // Keep the outer arm clear of the other person's face.
      side: -sign,
      phase: guest ? 1.253 : 0,
      // Keep both shoes on their marks while the speaker leans in.
      spread: guest ? 0.157 : 0.184,
      lead: guest ? 0.039 : 0.023,
      weight: -sign * (guest ? 0.023 : 0.032),
      lean: (guest ? 0.032 : 0.065) * weight.torso,
      offer: guest ? weight.torso : 0,
      still: this.reduce,
      yaw: sign * (base * 0.57 * (1 - head) + head * 0.879),
      tilt: -sign * (0.024 + 0.053 * head),
      pitch: pitch * head,
      gaze: sign * (0.00182 * weight.eyes + 0.000542 * follow),
      settle: ease((Math.min(head, weight.torso) - 0.57) / 0.43),
      torso: sign * 0.401 * weight.torso,
    }
  }
}
