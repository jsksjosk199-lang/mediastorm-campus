import { T, V, clamp, PI, lerp } from './kit.js'
import { onCourt, takePaddle } from './paddle-pose.js'
import { radiansPerMetre } from './stride.js'
import { meetWrist } from './stretch-pose.js'
import { fingers } from './hands.js'

const smooth = T.MathUtils.smoothstep
const end = 8.132
const pose = new T.Quaternion(),
  angles = new T.Euler(),
  wrist = V(),
  pole = V()
// In the middle of the sentence the two hands come together briefly.
// The listener keeps the elbows lower, then leads the turn with the gaze.
function gesture(b, t, listener) {
  const beat = smooth(t, 2.552, 2.784) * (1 - smooth(t, 2.837, 3.179))
  const u = listener
    ? smooth(t, 1.374, 2.217) * (1 - smooth(t, 3.004, 3.716))
    : smooth(t, -0.546, 0.167) * (1 - smooth(t, 3.444, 4.092))
  if (!u) return
  for (const s of [-1, 1]) {
    const pulse = Math.sin(t * 5.645 + s * 1.217)
    const flutter = (1 - beat) * pulse
    const lift = listener ? 0.097 + 0.012 * pulse : 0.249 + 0.038 * flutter + 0.039 * beat
    const gap = listener ? 0.097 : 0.206 + 0.04 * flutter - 0.165 * beat
    wrist.set(s * gap, lift, listener ? 0.273 : 0.309 + 0.044 * flutter)
    const angle = listener ? -0.486 : -0.22 - 0.056 * flutter + 0.127 * beat
    pose.setFromEuler(
      angles.set(
        listener ? -1.624 : -1.826 - 0.139 * beat + 0.104 * flutter,
        s * angle,
        s * (listener ? 0.071 : 0.123),
        'YXZ',
      ),
    )
    meetWrist(b, s, wrist, pose, pole.set(0.935 * s, -1.229, -0.487), u)
    fingers(
      b,
      s,
      lerp(0.69, listener ? 0.382 : 0.173 - 0.089 * beat, u),
      0,
      null,
      u * (listener ? 0.073 : 0.377),
    )
  }
}

// Paths are in table coordinates, measured along and across the long
// centre line. A separate lane keeps the two walkers clear of each other
// in the narrow space between the billiard table and the net.
function lane(start, duration, points, fromYaw, toYaw) {
  const path = new T.CatmullRomCurve3(points.map(([x, z]) => V(x, 0, z)))
  const length = path.getLength()
  const position = V()
  return (time) => {
    const u = clamp((time - start) / duration, 0, 1)
    const t = u * u * (3 - 2 * u)
    path.getPointAt(t, position)
    const speed = (length * 6 * u * (1 - u)) / duration
    const gait = length * t * radiansPerMetre(speed)
    return {
      along: position.x,
      across: position.z,
      speed,
      gait,
      yaw: lerp(fromYaw, toYaw, smooth(u, 0.16, 1)),
    }
  }
}

export function arriveAtTable(g, actors, hold = null) {
  // The photographer can stop both players between two footsteps. Keep
  // the original clock for breathing, facial expressions and finger curl.
  const origin = hold?.origin ?? g.t
  const table = g.world.ping
  const quiet = g.p.settings.reduce
  const before = [
    lane(
      -0.274,
      2.322,
      [
        [-0.668, -1.337],
        [-2.02, -1.017],
        [-2.607, -0.788],
      ],
      0.344,
      1.463,
    ),
    lane(
      -0.195,
      2.617,
      [
        [0.351, -1.312],
        [-1.224, -1.216],
        [-1.773, -0.717],
      ],
      0.076,
      1.239,
    ),
  ]
  const after = [
    lane(
      3.416,
      1.226,
      [
        [-2.607, -0.788],
        [-2.292, -0.533],
        [-1.872, -0.116],
      ],
      1.463,
      PI,
    ),
    lane(
      3.632,
      3.343,
      [
        [-1.773, -0.717],
        [-1.514, -1.262],
        [0.148, -1.357],
        [1.686, -1.207],
        [1.873, 0.119],
      ],
      2.986,
      5.825,
    ),
  ]
  const eye = V(),
    aim = V()
  const time = () => hold?.at ?? (quiet ? end : clamp(g.t - origin, 0, end))
  function place(i, t) {
    const next = i === 0 ? 3.416 : 3.632
    const p = before[i](t)
    if (t <= next) {
      if (i) p.yaw += 1.747 * smooth(t, 3.144, 3.632)
      return p
    }
    const q = after[i](t)
    if (i) {
      q.yaw =
        2.986 +
        1.031 * smooth(t, 3.632, 4.111) -
        0.926 * smooth(t, 4.13, 5.013) -
        3.091 * smooth(t, 5.64, 6.964)
    }
    q.gait += p.gait
    return q
  }
  const lastStep = [0, 1].map((i) => Math.floor(place(i, 0).gait / PI + 0.26))
  let last = 0
  return {
    exposure() {
      return { origin, at: time() }
    },
    get running() {
      return !hold && time() < end
    },
    step() {
      const t = time()
      if (hold || quiet || t <= last) return
      for (let i = 0; i < 2; i++) {
        const { gait, speed } = place(i, t)
        const n = Math.floor(gait / PI + 0.26)
        if (n !== lastStep[i] && speed > 0.34 && t - last < 0.17) {
          g.sound.play(
            'heel' + ((n + i * 2) % 4),
            0.091 * clamp(speed, 0.56, 1.499),
            0.906 + 0.039 * speed + i * 0.037,
            i ? 0.223 : -0.194,
          )
        }
        lastStep[i] = n
      }
      last = t
    },
    camera() {
      if (hold) return null
      const t = time()
      const aspect = g.camera.aspect
      const portrait = aspect < 1.05
      const push = smooth(t, 1.862, 2.945) * (1 - smooth(t, 3.392, 5.304))
      const release = smooth(t, 3.76, 6.549)
      const widen = portrait ? 1 : 0
      // Drift back before the nearer player bends. A phone previews
      // the whole portrait view, but only the central 16:9 strip is saved.
      const reach = smooth(t, 2.924, 4.196) * (1 - smooth(t, 4.917, 5.933))
      const easeOut = reach * (1 - 0.71 * smooth(aspect, 1.36, 1.77))
      onCourt(
        eye,
        table,
        -3.469 + 0.47 * push + 0.866 * release - widen * 0.391 - 0.134 * easeOut,
        1.529 + 0.092 * push + 0.173 * release + 0.343 * widen,
        2.367 - 0.622 * push + 0.616 * release + widen * 0.417 + 0.342 * easeOut,
      )
      onCourt(
        aim,
        table,
        -2.099 - 0.127 * push + release * 1.83,
        1.117 + 0.135 * push - 0.185 * release + 0.122 * widen - 0.12 * easeOut,
        -0.723 - 0.066 * push + 0.604 * release + 0.06 * easeOut,
      )
      const fov = 40.19 - 8.51 * push + 7.345 * release + 5.18 * easeOut
      const fit = Math.min(
        96,
        (2 *
          Math.atan(Math.tan((fov * PI) / 360) * Math.max(1, (portrait ? 1.16 : 1.553) / aspect)) *
          180) /
          PI,
      )
      return g.lookBetween(eye, aim, fit)
    },
    draw() {
      const t = time()
      for (let i = 0; i < 2; i++) {
        const actor = actors[i],
          b = actor.b
        const p = place(i, t)
        const q = smooth(t, 1.939, 2.752) * (1 - smooth(t, 3.377, 4.156))
        const talk = i ? 0 : smooth(t, -0.38, 0.24) * (1 - smooth(t, 2.732, 3.926))
        const turn = i
          ? -0.457 * smooth(t, 1.542, 2.124) +
            1.447 * smooth(t, 2.442, 2.96) -
            0.994 * smooth(t, 3.144, 3.928)
          : 0.282 + 0.684 * q - 0.409 * smooth(t, 3.447, 5.179)
        actor.group.visible = true
        onCourt(actor.group.position, table, p.along, 0.016, p.across)
        actor.group.rotation.set(0, p.yaw, 0)
        actor.pose(origin + t, p.gait, p.speed, turn, talk, {
          ground: g.world.footing,
          clearance: 0.016,
          handsFree: true,
          lookDown: (i ? 0.148 : 0.224) * smooth(t, 3.398, 4.356),
        })
        gesture(b, t, i)
        takePaddle(actor, table, i ? 1 : -1, t - (i ? 7.193 : 4.772))
        if (i) b.head.rotation.x += 0.071 * q
      }
    },
  }
}
