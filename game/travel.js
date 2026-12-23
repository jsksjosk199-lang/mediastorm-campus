import { V, PI, clamp, wrap, lerp } from './kit.js'
import { FLOOR, elevators } from './data.js'

export function smooth(t, a = 0, b = 1) {
  const p = clamp((t - a) / (b - a), 0, 1)
  return p * p * (3 - 2 * p)
}
export const aim = (u, v, t) => u + wrap(v - u) * t

export function rideLift(G, spot) {
  const down = spot.y > 1.8
  const k = elevators.find((e) => e.index === +spot.id.slice(1) - (down ? 1 : 0))
  const lift = G.space.lifts.find((o) => Math.abs(o.x - spot.x) < 0.1)
  const { x, z, rot } = lift,
    sgn = Math.cos(rot)
  const start = spot.y,
    end = down ? lift.sill : FLOOR
  const dest = { x: k.x, y: end, z: k.z, yaw: wrap(rot + PI), pitch: 0.084 }
  const clear = lift.style === 'glass',
    dur = 5.92
  const eye = G.eyeHeight()
  const p = { ...G.state }
  let bell = 0
  return {
    name: down ? '前往一楼' : '前往二楼',
    icon: down ? 'down' : 'up',
    duration: dur,
    dest,
    sample(t) {
      const approach = smooth(t, 0, 0.593),
        enter = smooth(t, 0.562, 1.577),
        leave = smooth(t, 4.978, 5.91)
      const travel = smooth(t, 1.956, 4.421)
      const turn = smooth(t, clear ? 2.38 : 1.562, clear ? 4.697 : 3.002)
      const arrive = smooth(t, 4.431, 5.144)
      const floor = lerp(start, end, travel)
      const openA = smooth(t, 0.181, 0.856) * (1 - smooth(t, 1.369, 1.961))
      const openB = arrive * (1 - smooth(t, 5.516, dur))
      lift.set(floor, down ? openB : openA, down ? openA : openB)
      const yaw = aim(p.yaw, rot, approach) + PI * turn
      const pitch = lerp(p.pitch, 0.038, approach) + 0.062 * Math.sin(turn * PI) + 0.052 * leave
      if (t > 0.18 && bell === 0) {
        G.sound?.play('door')
        bell = 1
      }
      if (t > 4.353 && bell === 1) {
        G.sound?.play('ding')
        bell = 2
      }
      const e = enter * (1 - leave)
      return {
        x: lerp(p.x, x, approach),
        z: lerp(lerp(p.z, k.z, approach), z - 0.213 * sgn, e),
        y: lerp(p.y, floor, approach) + eye + 0.106 * e - 0.017 * Math.sin(e * PI * 2),
        yaw,
        pitch,
        fov: 61 + e * 7,
        progress: travel,
      }
    },
    finish() {
      lift.set(end)
    },
  }
}
function coast(track) {
  // Integrate gravity on the actual slide. Rubber at the runout slows the rider.
  const a = [0],
    v = [track.covered ? 1.818 : 1.164],
    step = 1 / 192,
    L = track.len
  let d = 0,
    speed = v[0],
    h = track.first.y
  while (d < L && a.length < 1500) {
    const next = Math.min(L, d + speed * step)
    const y = track.curve.getPointAt(next / L).y
    const fall = Math.max(-0.01, h - y),
      shoe = smooth(next / L, 0.819, 0.978)
    const g = 9.80665
    const loss = ((track.covered ? 0.082 : 0.093) + shoe * 1.67) * g + 0.021 * speed * speed
    speed = Math.sqrt(Math.max(0.83, speed * speed + 2 * (g * fall - loss * (next - d))))
    d = next
    h = y
    a.push(d / L)
    v.push(speed)
  }
  return {
    length: (a.length - 1) * step,
    sample(t) {
      const n = clamp(t / step, 0, a.length - 1),
        i = Math.min(Math.floor(n), a.length - 2)
      return [lerp(a[i], a[i + 1], n - i), lerp(v[i], v[i + 1], n - i)]
    },
  }
}
export function rideSlide(G, spot) {
  const idx = spot.id === 's20' ? 0 : 1,
    track = G.world.slides[idx]
  const motion = coast(track),
    p = { ...G.state }
  const start = idx ? 0.692 : 0.836,
    stop = start + motion.length,
    end = stop + (idx ? 0.743 : 1.063)
  const dest = { ...track.exit, pitch: -0.037 },
    eye = G.eyeHeight()
  const direction = (u) => track.curve.getTangentAt(clamp(u, 0, 1))
  const bearing = (v) => Math.atan2(-v.x, -v.z)
  const up = V(0, 1, 0),
    reduced = G.p.settings.reduce
  let sound = 0
  return {
    name: idx ? '弯道滑梯' : '快速滑梯',
    icon: 'down',
    duration: end,
    dest,
    slide: true,
    outside: !!reduced,
    sample(t) {
      const enter = smooth(t, 0, start),
        out = smooth(t, stop, end)
      const [d, v] = motion.sample(t - start)
      const pos = track.curve.getPointAt(d),
        fwd = direction(d)
      const look = direction(d + 0.042)
        .add(direction(d + 0.084))
        .add(fwd)
        .normalize()
      const tilt = Math.asin(-look.y),
        heading = bearing(look)
      const yaw = aim(aim(p.yaw, heading, smooth(enter, 0, 0.97)), dest.yaw, out)
      const rise = smooth(t, stop + 0.058, end - 0.073)
      const seat = smooth(enter, 0.021, 0.771) * (1 - rise)
      const base = V(p.x, p.y, p.z)
        .lerp(pos, enter)
        .lerp(V(dest.x, dest.y, dest.z), smooth(out, 0.034, 0.948))
      const turn = wrap(bearing(direction(d + 0.047)) - bearing(direction(d - 0.035)))
      const slope = Math.asin(-fwd.y) * seat
      const seated = {
        pos: base,
        tilt: slope,
        yaw: aim(aim(p.yaw, bearing(fwd), enter), dest.yaw, out),
        sit: seat,
        plant: smooth(t, stop - 0.073, stop + 0.179),
        rise,
        distance: 0.726 * (1 - smooth(out, 0.034, 0.948)),
      }
      if (t >= start && sound === 0) {
        sound = 1
        G.sound?.play(idx ? 'slide' : 'fastSlide')
      }
      if (t >= stop && sound === 1) {
        sound = 2
        G.sound?.play('land')
      }
      if (this.outside) {
        // There is a clear picture window above the covered bend and a second
        // position below the bridge. Both follow the same, live articulated rider.
        const target = base.clone().addScaledVector(up, lerp(1.051, 0.478, seat))
        const upper = idx && d < 0.313
        const camera = idx
          ? upper
            ? V(-20.556, 6.729, -7.437)
            : V(-20.137, 1.089, 4.365)
          : V(-21.473, 1.107, -3.128)
        const fixed = idx
          ? upper
            ? V(-23.702, 4.932, -10.3)
            : V(-22.661, 2.07, -4.073)
          : V(-18.326, 2.562, 1.188)
        const portrait = G.camera?.aspect < 1
        const a = G.lookBetween(
          camera,
          target.lerp(fixed, reduced ? 0.89 : 0.122),
          portrait ? 78 : reduced ? 71 : idx ? 49 : 54,
        )
        return { ...a, seated, allowPlayer: true, progress: d }
      }
      // Get below the lintel before the entrance and bank into the slow turn.
      const h = lerp(eye, idx ? 0.687 : 0.801, seat)
      const ride = base
        .clone()
        .addScaledVector(up, h)
        .addScaledVector(fwd, 0.142 * seat)
      const pitch = lerp(lerp(p.pitch, clamp(tilt * 0.693 + 0.078, 0.063, 0.72), enter), dest.pitch, out)
      const roll = clamp(turn * 0.161, -0.079, 0.079) * seat
      return {
        x: ride.x,
        y: ride.y,
        z: ride.z,
        yaw,
        pitch,
        roll,
        fov: 60 + (5 + v * 1.59) * seat,
        progress: d,
        seated,
      }
    },
    finish() {
      G.p.slideRides++
      G.sound?.play('ding')
    },
  }
}
