// Art-directed response at film speed. The light changes now, the pupil
// follows later. Step over the latency boundary without losing any time.
export class LightResponse {
  constructor() {
    this.reset()
  }
  reset() {
    this.iris = 0
    this.target = 0
    this.wait = 0
  }
  switchTo(dark, reduce = false) {
    const next = dark ? 1 : 0
    if (next !== this.target) this.wait = dark ? 0.24 : 0.16
    this.target = next
    if (reduce) {
      this.iris = next
      this.wait = 0
    }
  }
  step(dt) {
    if (!(dt > 0) || this.target === this.iris) return this.iris
    const delay = Math.min(dt, this.wait)
    this.wait -= delay
    // Reach the lit size faster than the dark size. Exponential integration
    // also handles reversing the light during a partial movement.
    const rate = this.target ? 2.35 : 6.1
    this.iris += (this.target - this.iris) * -Math.expm1(-rate * (dt - delay))
    if (Math.abs(this.target - this.iris) < 0.0001) this.iris = this.target
    return this.iris
  }
}
