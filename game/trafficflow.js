// Arc-length traffic. The four streams share the same metric road and
// respond to a stopped tracking car and to the car immediately in front.
const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
export const lanes = [2.26, 6.56, -2.26, -6.56]
export function trafficFlow(route, entry = 453) {
  let seed = 21673197
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const cars = [],
    queues = lanes.map((side, lane) => {
      const n = [16, 19, 17, 20][lane],
        dir = lane < 2 ? 1 : -1
      const desired = [20.73, 15.46, 21.41, 16.28][lane]
      const row = []
      for (let j = 0; j < n; j++) {
        const station = route.wrap(
          entry + dir * ((route.length / n) * (j + (rand() - 0.5) * 0.23) + [65, 39, -65, -24][lane]),
        )
        const van = lane % 2 === 1 && j % 4 === 2
        const car = {
          id: cars.length,
          lane,
          side,
          dir,
          s: station,
          prev: station,
          travel: station,
          length: van ? 2.49 : 2.246,
          radius: van ? 0.996 : 0.938,
          van,
          model: van ? 2 : j % 3 === 0 ? 1 : 0,
          colour: (j * 5 + lane * 4) % 9,
          desired,
          speed: desired,
          target: desired,
          brake: 0,
        }
        row.push(car)
        cars.push(car)
      }
      return row
    })
  function move(dt, hero = null) {
    for (let q of queues) {
      for (let i = 0; i < q.length; i++) {
        const a = q[i],
          next = q[(i + 1) % q.length]
        let gap = route.wrap((next.s - a.s) * a.dir) - next.length - a.length
        let front = next.speed
        let opposing = false
        if (hero && Math.abs(hero.side - a.side) < 2.19) {
          const delta = route.signed(hero.s, a.s) * a.dir
          const space = delta - 2.41 - a.length
          if (delta > 0 && space < gap) {
            gap = space
            front = hero.speed * a.dir
            opposing = front < -0.56
          }
        }
        const safe = opposing ? 7 : 2.75
        a.gap = gap
        a.target = clamp((gap - safe) * (opposing ? 0.69 : 0.827) + front * 0.841, 0, a.desired)
      }
    }
    for (let a of cars) {
      const desired = a.target - a.speed
      const accel = clamp(desired * 3.71, -10.627, 3.921)
      a.speed = clamp(a.speed + accel * dt, 0, Math.max(0, (a.gap - 0.294) / Math.max(dt, 0.001)))
      a.brake += (+(accel < -1.1 || a.speed < 0.81) - a.brake) * (1 - Math.exp(-dt * 9.87))
      a.prev = a.s
      a.travel += dt * a.speed
      a.s = route.wrap(a.s + dt * a.speed * a.dir)
    }
  }
  function ahead(hero, lane) {
    const side = lanes[lane]
    let lead = null,
      distance = Infinity,
      tail = Infinity,
      tailSpeed = 0
    for (const a of queues[lane]) {
      const delta = route.signed(a.s, hero.s)
      if (delta >= 0 && delta < distance) {
        distance = delta
        lead = a
      }
      if (delta < 0 && -delta < tail) {
        tail = -delta
        tailSpeed = a.speed
      }
    }
    return { distance, velocity: lead ? lead.speed : 48, lead, side, tail, tailSpeed }
  }
  function vacancy(s, side, min = 5.26) {
    return !cars.some((a) => Math.abs(route.signed(a.s, s)) < min && Math.abs(a.side - side) < 2.08)
  }
  function clearStation(s, side) {
    if (vacancy(s, side, 13)) return route.wrap(s)
    for (let i = 1; i < 55; i++)
      for (let j of [-1, 1]) if (vacancy(s + i * j, side, 13)) return route.wrap(s + i * j)
    return route.wrap(s)
  }
  return { cars, queues, move, ahead, vacancy, clearStation }
}
