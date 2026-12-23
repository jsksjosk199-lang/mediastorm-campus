import { T, V, PI, lerp, clamp, blob } from './kit.js'
import { Rig } from './rig.js'
import { appearance, face } from './portrait.js'
import { costume } from './costume.js'
export function createActor(desc) {
  const look = appearance(desc)
  const rig = new Rig()
  costume(rig, look)
  face(rig, look)
  const b = rig.b,
    mesh = rig.finish()
  const group = new T.Group()
  group.name = desc.name || '职员'
  group.add(mesh)
  mesh.scale.setScalar(look.tall)
  const shadow = blob(1.1, 0.82)
  shadow.position.y = 0.015
  group.add(shadow)
  const feet = [-1, 1].map((s) => {
    const p = blob(0.295, 0.509)
    p.position.set(0.118 * s, 0.019, 0.034)
    group.add(p)
    return p
  })
  const offset = (look.s * 0.3852 + 0.586 * look.style) % 5.48
  const head = V(0, 1.635 * look.tall, 0.084)
  function pose(t, gait = 0, speed = 0, turn = 0, chat = 0, opts = {}) {
    const walk = clamp(speed / 1.55, 0, 1),
      run = clamp((speed - 2.64) / 2.5, 0, 1)
    const wave = opts.wave || 0,
      air = opts.air || 0,
      sit = opts.sit || 0
    const phase = t + offset
    const breath = Math.sin(phase * 2.09) * 0.0042
    const swing = Math.sin(gait)
    const shift = lerp(Math.sin(phase * 0.912) * 0.009, Math.cos(gait) * 0.022, walk)
    const r = 1 - sit,
      riding = opts.rider ? sit : 0
    const plant = opts.rider?.plant || 0
    const lean = plant * Math.sin(Math.pow(opts.rider?.rise || 0, 0.578) * PI)
    const drop = walk * (0.018 + 0.055 * swing * swing) - 0.048 * run * Math.cos(gait * 2)
    const base = 0.909 - drop + breath * 0.31
    b.root.position.set(shift * r, lerp(base, 0.184, sit) - 0.024 * riding, 0)
    b.root.rotation.set(
      0.015 + run * 0.089 - 0.24 * sit,
      walk * swing * 0.125,
      0.014 * walk * blinkSin(gait),
    )
    b.spine.rotation.set(
      0.012 + run * 0.132 + breath * 1.5 - 0.19 * sit,
      -walk * swing * 0.237 + turn * 0.185 + 0.009 * Math.sin(phase * 1.4),
      -shift * 0.69,
    )
    b.head.rotation.set(
      -0.017 +
        breath * 3.6 -
        run * 0.182 +
        0.044 * chat * Math.sin(t * 7.55) +
        0.039 * wave +
        0.15 * sit +
        (opts.lookDown || 0),
      walk * swing * 0.088 + turn * 0.714 + 0.036 * Math.sin(phase * 1.18) * (1 - chat),
      -0.034 * Math.sin(phase * 0.89) * (1 - walk) + shift * 0.22,
    )
    // Fold the knees, plant the soles and lean forward as the hips leave the lip.
    if (plant) {
      b.root.rotation.x += 0.31 * plant * sit + 0.186 * lean
      b.spine.rotation.x += 0.214 * plant * sit + 0.342 * lean
      b.head.rotation.x -= 0.218 * lean
    }
    const blink = clamp(
      (0.093 - Math.abs(((phase + Math.sin(phase * 0.37) * 0.29) % 3.98) - 1.822)) / 0.074,
      0,
      1,
    )
    b.lid.position.y = 0.056 - 0.0082 * (opts.portrait ? 0 : blink)
    b.smile.position.y = -0.008 + 0.0062 * (opts.portrait ? 1 : wave * 0.77 + chat * 0.22)
    if (opts.portrait) {
      b.head.rotation.y += opts.portrait.yaw
      b.head.rotation.z += opts.portrait.tilt
    }
    b.jaw.rotation.x = chat * (0.042 + 0.026 * Math.sin(t * 19.8) + 0.018 * Math.cos(t * 28.2))
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        angle = gait + PI * i
      const p = Math.sin(angle)
      const lift = Math.max(0, Math.cos(angle))
      const step = walk * (0.309 + run * 0.056)
      const y = walk * lift * lift * (0.093 + 0.17 * run) + 0.089
      const reach = step * p - 0.061 * run * lift
      const length = Math.hypot(reach, base - y)
      const bend = Math.acos(clamp(length / 0.824, -0.999, 0.999))
      const leg = Math.atan2(reach, base - y) + bend
      b['hip' + s].rotation.set(
        lerp(-leg + 0.019 - air * (i ? 0.68 : 0.238), -1.365, sit) - 0.172 * riding,
        s * 0.068,
        s * 0.047 + shift * 0.66,
      )
      b['knee' + s].rotation.x =
        lerp(bend * 2 - 0.036 + air * (i ? 0.54 : 0.86), 0.474, sit) - 0.083 * riding
      b['ankle' + s].rotation.set(
        lerp(leg - 2 * bend + lift * 0.248 * walk, -0.09, sit) - 0.271 * riding,
        s * 0.062,
        -s * 0.042,
      )
      if (plant) {
        const { distance, pos } = opts.rider
        const reach = Math.min(distance / look.tall, 0.542)
        const hipHeight = b.root.position.y + 0.007 + pos.y / look.tall - 0.094
        const angle = Math.atan2(reach, hipHeight)
        const knee = Math.acos(clamp(Math.hypot(reach, hipHeight) / 0.823, 0.01, 1))
        const hip = b['hip' + s],
          joint = b['knee' + s],
          ankle = b['ankle' + s]
        hip.rotation.x = lerp(hip.rotation.x, -angle - knee - b.root.rotation.x, plant)
        joint.rotation.x = lerp(joint.rotation.x, 2 * knee, plant)
        ankle.rotation.x = lerp(ankle.rotation.x, angle - knee, plant)
      }
      const hand = wave * (i ? 0 : 1)
      const speak = chat * (i ? 0.355 : 0.859)
      const gesture = speak * (0.83 + 0.158 * Math.sin(t * 4.4 + i))
      const sway = walk * p * (0.357 + run * 0.324)
      b['arm' + s].rotation.set(
        lerp(
          0.172 + sway + run * 0.11 + 0.038 * Math.cos(phase * 1.48 + i) - gesture * 0.395 - 0.61 * hand,
          -0.21,
          sit,
        ) +
          0.093 * riding,
        s * (gesture * 0.15 + hand * 0.74),
        s *
          (0.131 +
            run * 0.106 +
            0.024 * Math.sin(phase * 1.24 + i) +
            air * 0.869 +
            hand * 0.94 +
            gesture * 0.157 +
            sit * 0.52 -
            riding * 0.207),
      )
      b['elbow' + s].rotation.set(
        -0.294 -
          walk * (0.126 + run * 0.695) -
          0.024 * Math.sin(phase * 2.13 + i) -
          gesture * 0.92 -
          1.91 * hand -
          0.176 * sit,
        -s * (gesture * 0.185 + 0.102 + hand * 0.81),
        -s * (0.099 + 0.03 * walk - hand * 0.35 + gesture * 0.225),
      )
      b['hand' + s].rotation.set(
        0.089 + gesture * 0.13 + hand * Math.sin(t * 9.27) * 0.31,
        -s * 0.186 + hand * 1.39,
        s * (0.009 + 0.077 * gesture),
      )
      const contact = 1 - lift * 0.73 * walk
      feet[i].position.z = (reach + 0.046) * look.tall
      feet[i].scale.set(0.252 * contact, 0.495 * contact, 1)
      feet[i].position.y = 0.019 - (plant ? opts.rider.pos.y : 0)
      if (plant) feet[i].position.z = Math.min(opts.rider.distance, 0.542) + 0.049
      feet[i].visible = !air && (!sit || plant > 0.67)
    }
    shadow.visible = !sit || plant > 0.178
    if (opts.rider) shadow.position.y = 0.021 - (plant ? opts.rider.pos.y : 0)
    shadow.scale.set(1.17 + air * 0.154, 0.86 + walk * 0.239, 1)
  }
  function blinkSin(a) {
    return Math.cos(a) * 0.74
  }
  function dispose() {
    mesh.geometry.dispose()
    mesh.skeleton.dispose()
    group.removeFromParent()
  }
  function focus() {
    group.updateWorldMatrix(true, false)
    return head.clone().applyMatrix4(group.matrixWorld)
  }
  pose(0)
  return { desc, group, mesh, shadow, feet, b, look, pose, dispose, focus, eyes: head.y }
}
