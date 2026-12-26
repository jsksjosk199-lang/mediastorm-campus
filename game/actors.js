import { GroundFrame } from './footing.js'
import { followThrough } from './follow-through.js'
import { stepCycle, runAmount } from './stride.js'
import { expression } from './expression.js'
import { T, V, PI, lerp, clamp, blob } from './kit.js'
import { finishSkin } from './surface.js'
import { handle } from './hands.js'
import { Rig } from './rig.js'
import { appearance, face } from './portrait.js'
import { costume } from './costume.js'
export function createActor(desc) {
  const actor = actorBase(desc)
  const parts = dressActor(actor)
  while (!parts.next().done) {
    /* Direct caller needs all layers. */
  }
  return actor
}
// Routes and saved positions only need the anchor and eye height. They
// must remain stable when the full mesh and skeleton are attached.
export function actorBase(desc) {
  const look = appearance(desc)
  const group = new T.Group()
  group.name = desc.name || '职员'
  return { desc, group, look, eyes: 1.635 * look.tall }
}
export function* dressActor(actor) {
  const { group, look } = actor
  const rig = new Rig()
  yield* costume(rig, look)
  yield 'wardrobe'
  yield* face(rig, look)
  yield 'portrait'
  const b = rig.b,
    mesh = rig.finish()
  yield 'mesh'
  const gripLight = finishSkin(rig, look, mesh)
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
  const stance = Math.sin(look.features.seed * 31.48) > 0 ? 1 : -1
  const angleBias = 0.034 + 0.052 * Math.abs(Math.sin(0.149 * look.features.seed))
  const wristBias = Math.sin(0.271 * look.features.seed)
  const surface = new GroundFrame()
  const settle = followThrough(b, look.features.seed)
  const armLag = 0.091 + 0.047 * Math.cos(0.393 * look.features.seed)
  const armArc = 0.344 + 0.048 * Math.cos(0.264 * look.features.seed)
  function pose(t, gait = 0, speed = 0, turn = 0, chat = 0, opts = {}) {
    const clearance = opts.clearance ?? 0
    const contact = opts.ground
      ? surface.begin(opts.ground, group, clearance, opts.lift || 0, speed, t)
      : null
    const onStairs = contact?.mix || 0
    // Fade the two oscillators independently. Interpolating a phase
    // modulo 2π could reverse both arms at the end of the flight.
    const beat = onStairs ? contact.dir * (contact.phase + 1) * PI : gait
    const cycle = (lag = 0) => lerp(Math.sin(gait - lag), Math.sin(beat - lag), onStairs)
    const walk = clamp(speed / (1.55 - 0.64 * onStairs), 0, 1),
      run = runAmount(speed)
    const portrait = opts.portrait
    const waveSide = portrait?.side && look.style !== 2 && look.style !== 4 ? portrait.side : -1
    const wave = opts.wave || 0,
      air = opts.air || 0,
      sit = opts.sit || 0
    gripLight?.update(wave, opts.handsFree)
    const phase = t + offset
    const breath = Math.sin(phase * 2.09) * 0.0042
    const swing = cycle()
    const rest = (1 - walk) * (1 - sit) * (1 - air)
    const weight = rest * (stance * (0.021 + 0.012 * Math.sin(phase * 0.913)) + (portrait?.weight || 0))
    const shift = lerp(Math.sin(phase * 0.912) * 0.007, cycle(-PI * 0.5) * 0.022, walk) + weight
    const lead = (angleBias + (portrait?.lead || 0)) * rest * stance
    const r = 1 - sit,
      riding = opts.rider ? sit : 0
    const plant = opts.rider?.plant || 0
    const lean = plant * Math.sin(Math.pow(opts.rider?.rise || 0, 0.578) * PI)
    const drop = walk * (0.018 + 0.055 * swing * swing) - 0.048 * run * Math.cos(gait * 2)
    const base = 0.909 - drop + breath * 0.31 - 0.004 * rest
    b.root.position.set(shift * r, lerp(base, 0.184, sit) - 0.024 * riding, 0)
    b.root.rotation.set(
      0.015 + run * 0.089 - 0.24 * sit,
      walk * swing * 0.125 - lead * 0.61,
      0.014 * walk * cycle(-PI * 0.5) * 0.74 + 0.72 * weight,
    )
    b.spine.rotation.set(
      0.012 +
        run * 0.132 +
        breath * 1.5 -
        0.19 * sit +
        (onStairs && contact.dir > 0 ? onStairs * 0.087 * walk : 0),
      -walk * swing * 0.237 + turn * 0.185 + 0.009 * Math.sin(phase * 1.4) + lead * 1.38,
      -shift * 0.81 - 0.56 * weight,
    )
    b.head.rotation.set(
      -0.017 +
        breath * 3.6 -
        run * 0.182 +
        0.044 * chat * Math.sin(t * 7.55) +
        0.039 * wave +
        0.15 * sit +
        (opts.lookDown || 0),
      walk * swing * 0.088 + turn * 0.714 + 0.036 * Math.sin(phase * 1.18) * (1 - chat) - 0.62 * lead,
      -0.034 * Math.sin(phase * 0.89) * (1 - walk) + shift * 0.22,
    )
    // Fold the knees, plant the soles and lean forward as the hips leave the lip.
    if (plant) {
      b.root.rotation.x += 0.31 * plant * sit + 0.186 * lean
      b.spine.rotation.x += 0.214 * plant * sit + 0.342 * lean
      b.head.rotation.x -= 0.218 * lean
    }
    if (portrait?.torso) {
      b.spine.rotation.y += portrait.torso
      b.spine.rotation.x += portrait.lean || 0
      b.spine.rotation.z += portrait.side * (portrait.lean || 0) * 0.41
    }
    const speaking = expression(b, t, phase, chat, wave, turn, opts, look.features)
    actor.pairWeight = portrait?.settle || 0
    if (actor.pairWeight) {
      actor.pairBase ??= new T.Quaternion()
      actor.pairBase.copy(b.head.quaternion)
    }
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        angle = gait + PI * i
      const p = Math.sin(angle)
      const lift = Math.max(0, Math.cos(angle))
      const step = walk * (0.309 + run * 0.056)
      const y = walk * lift * lift * (0.093 + 0.17 * run) + 0.089
      const reach = step * p - 0.061 * run * lift + s * lead * (s * stance > 0 ? 0.773 : 0.607)
      const length = Math.hypot(reach, base - y)
      const bend = Math.acos(clamp(length / 0.824, -0.999, 0.999))
      const leg = Math.atan2(reach, base - y) + bend
      b['hip' + s].rotation.set(
        lerp(-leg + 0.019 - air * (i ? 0.68 : 0.238), -1.365, sit) - 0.172 * riding,
        s * (0.068 + 0.031 * rest) + lead * 0.44,
        s * (0.047 + rest * angleBias * 0.157) - shift * 1.28 - weight * 0.69,
      )
      b['knee' + s].rotation.x =
        lerp(bend * 2 - 0.036 + air * (i ? 0.54 : 0.86), 0.474, sit) - 0.083 * riding
      b['ankle' + s].rotation.set(
        lerp(leg - 2 * bend + lift * 0.248 * walk, -0.09, sit) - 0.271 * riding,
        s * 0.062,
        -s * (0.042 + rest * angleBias * 0.157) + shift * 1.28,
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
      const hand = s === waveSide ? wave : 0
      const elbow = s === waveSide ? (portrait?.elbow ?? wave) : 0
      const wrist = s === waveSide ? (portrait?.wrist ?? wave) : 0
      // The raised arm no longer drives the running cycle. Leave the
      // opposite arm free to balance the stride.
      const drive = 1 - T.MathUtils.smoothstep(hand, 0.142, 0.792)
      const speak = (0.24 * chat + 0.76 * speaking) * (s === stance ? 0.355 : 0.859)
      const loose = rest * (1 - wave) * (1 - 0.74 * chat) * (s * stance > 0 ? 1 : 0.26)
      const gesture = speak * (0.83 + 0.158 * Math.sin(t * 4.4 + i))
      // The wrist trails the shoulder. Flex on the forward swing, extend
      // on the return. A held camera uses its own two-hand contact solver.
      const pendulum = -s * cycle(armLag)
      const sway = walk * pendulum * (armArc + 0.304 * run) * (1 + s * stance * 0.044)
      const curl = walk * (1 - gesture) * (0.082 + 0.046 * run) * -s * cycle(0.403)
      b['arm' + s].rotation.set(
        lerp(
          0.172 +
            loose * (0.078 + 0.103 * wristBias) +
            drive * (sway + run * 0.11) +
            0.038 * Math.cos(phase * 1.48 + i) -
            gesture * 0.395 -
            0.61 * hand,
          -0.21,
          sit,
        ) +
          0.093 * riding,
        s * (gesture * 0.15 + hand * 0.74 - 0.19 * loose),
        s *
          (0.137 +
            0.093 * loose +
            (look.style === 7 ? 0.062 : 0) +
            drive * run * 0.106 +
            0.024 * Math.sin(phase * 1.24 + i) +
            drive * air * 0.869 +
            hand * 0.94 +
            gesture * 0.157 +
            sit * 0.52 -
            riding * 0.207),
      )
      b['elbow' + s].rotation.set(
        -0.294 -
          loose * (0.296 + 0.077 * wristBias) +
          drive * (curl - walk * (0.126 + run * 0.695)) -
          0.024 * Math.sin(phase * 2.13 + i) -
          gesture * 0.92 -
          1.91 * elbow -
          0.176 * sit,
        -s * (gesture * 0.185 + 0.102 + elbow * 0.81),
        -s * (0.091 + 0.111 * loose + 0.03 * walk - elbow * 0.35 + gesture * 0.225),
      )
      b['hand' + s].rotation.set(
        0.089 -
          walk * 0.048 * -s * cycle(0.285 - PI * 0.5) +
          gesture * 0.13 +
          wrist * (portrait?.still ? 0 : Math.sin(t * 9.27 + (portrait?.phase || 0)) * 0.31),
        -s * (0.186 + 0.303 * wristBias * rest + wrist * 1.39),
        s * (0.009 + 0.077 * gesture),
      )
      // Use the free inner hand for a small open question. A pilot or
      // camera operator keeps the grip fitted by handle() instead.
      const offer =
        portrait?.offer && s === -portrait.side && look.style !== 2 && look.style !== 4 ? portrait.offer : 0
      if (offer) {
        const arm = b['arm' + s],
          fore = b['elbow' + s],
          palm = b['hand' + s]
        arm.rotation.x = lerp(arm.rotation.x, -0.315, offer)
        arm.rotation.y = lerp(arm.rotation.y, s * 0.11, offer)
        arm.rotation.z = lerp(arm.rotation.z, s * 0.16, offer)
        fore.rotation.x = lerp(fore.rotation.x, -1.536, offer)
        fore.rotation.y = lerp(fore.rotation.y, s * 0.218, offer)
        fore.rotation.z = lerp(fore.rotation.z, -s * 0.104, offer)
        palm.rotation.x = lerp(palm.rotation.x, 0.21, offer)
        palm.rotation.y = lerp(palm.rotation.y, s * 1.1, offer)
        palm.rotation.z = lerp(palm.rotation.z, -s * 0.17, offer)
      }
      handle(b, look, s, phase, wrist, walk, Math.max(gesture, offer), opts.handsFree)
      const contact = 1 - lift * 0.73 * walk
      feet[i].position.x = 0.118 * s
      feet[i].position.z = (reach + 0.046) * look.tall
      feet[i].scale.set(0.252 * contact, 0.495 * contact, 1)
      feet[i].position.y = 0.019 - (plant ? opts.rider.pos.y : 0)
      if (plant) feet[i].position.z = Math.min(opts.rider.distance, 0.542) + 0.049
      feet[i].visible = !air && (!sit || plant > 0.67)
    }
    if (!opts.rider) {
      stepCycle(
        b,
        look,
        feet,
        gait,
        speed,
        lead,
        run,
        clearance,
        (1 - sit) * (1 - air),
        contact,
        opts.stance ?? portrait?.spread,
      )
      shadow.position.y = contact ? contact.center + 0.004 - clearance - contact.jump : 0.015
    }
    settle?.(t, gait, walk, run, air, sit, !!(opts.rider || opts.portrait))
    shadow.visible = !sit || plant > 0.178
    if (opts.rider) shadow.position.y = 0.021 - (plant ? opts.rider.pos.y : 0)
    shadow.position.z = 0
    shadow.scale.set(1.17 + air * 0.154, 0.86 + walk * 0.239, 1)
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
  Object.assign(actor, { mesh, shadow, feet, b, pose, dispose, focus, gripLight })
  yield 'skin'
}
