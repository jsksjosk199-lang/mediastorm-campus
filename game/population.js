import cachedBadges from './art/badges.json'
import { radiansPerMetre } from './stride.js'
import { T, PI, lerp, clamp, dist, wrap, blob, canvas } from './kit.js'
import { mouthCue } from './expression.js'
import { gateHair } from './hair-visibility.js'
import { detailLevels } from './detail-level.js'
import { printPass } from './press-pass.js'
import { Rig } from './rig.js'
import { actorBase, dressActor } from './actors.js'
import { occupants } from './office.js'
import { people, roles, reels, spots } from './data.js'

// Isolate each six-person row so shoulders never occlude adjacent portraits.
function portraitSheet(renderer, cast, warm = false) {
  const sc = new T.Scene()
  const main = new T.DirectionalLight(0xffefe3, 2.056)
  main.position.set(-2, 4, 3.3)
  const rim = new T.DirectionalLight(0xffeed9, 2.13)
  rim.position.set(2, 3, -3)
  sc.add(main, rim, new T.HemisphereLight(0xf6fcff, 0xffe9d9, 1.997))
  const cols = warm ? 1 : 6,
    rows = Math.ceil(cast.length / cols),
    size = 192
  const cam = new T.OrthographicCamera((-size * cols) / 2, (size * cols) / 2, size / 2, -size / 2, 1, 1100)
  cam.position.set(0, 0, 700)
  const rt = new T.WebGLRenderTarget(size * cols, size, { samples: 2 })
  rt.texture.colorSpace = T.SRGBColorSpace
  const cv = warm ? null : canvas(size, size),
    g = cv?.getContext('2d'),
    buf = warm ? null : new Uint8Array(rt.width * rt.height * 4)
  const old = renderer.getRenderTarget(),
    back = new T.Color(),
    alpha = renderer.getClearAlpha()
  renderer.getClearColor(back)
  try {
    renderer.setClearColor(0, 0)
    renderer.setRenderTarget(rt)
    const result = []
    for (let row = 0; row < rows; row++) {
      const part = cast.slice(row * cols, (row + 1) * cols)
      for (let [i, a] of part.entries()) {
        a.group.scale.setScalar(size / (0.573 * a.look.tall))
        a.group.position.set((i - cols / 2 + 0.5) * size, -1.559 * a.group.scale.y * a.look.tall, 0)
        a.group.rotation.y = i % 3 === 0 ? 0.234 : -0.208
        const t0 = (a.look.s * 0.3852 + 0.586 * a.look.style) % 5.48
        a.pose(6.01 - t0)
        sc.add(a.group)
      }
      renderer.render(sc, cam)
      if (!warm) renderer.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, buf)
      for (let [i, a] of part.entries()) {
        a.group.removeFromParent()
        a.group.position.set(0, 0, 0)
        a.group.scale.setScalar(1)
        a.group.rotation.y = 0
        if (warm) continue
        const pixels = g.createImageData(size, size)
        for (let y = 0; y < size; y++) {
          const j = ((size - y - 1) * size * cols + i * size) * 4
          pixels.data.set(buf.subarray(j, j + size * 4), y * size * 4)
        }
        g.putImageData(pixels, 0, 0)
        result.push(cv.toDataURL())
        printPass(a.desc, cv)
      }
    }
    return result
  } finally {
    renderer.setRenderTarget(old)
    renderer.setClearColor(back, alpha)
    rt.dispose()
  }
}
function kitten() {
  const b = new Rig(),
    c = 0xc6793a,
    c2 = 0xe9ac66,
    stripe = 0x8d4b26,
    fur = 0xffecd4
  b.bone('body', null, 0, 0, 0)
  b.ball(0, 199, -51, 203, 302, 251, c, 0.198, 0, 0, 18)
  b.ball(0, 267, 28, 177, 217, 187, c2, 0, 0, 0, 16)
  b.ball(0, 211, 79, 124, 215, 94, fur)
  for (let s of [-1, 1]) {
    b.ball(s * 81, 102, -66, 119, 173, 184, c, 0, 0, -0.16 * s)
    b.ball(s * 92, 34, 1, 74, 59, 127, c2)
    b.ball(s * 55, 138, 91, 55, 239, 66, c2, 0.047)
    b.ball(s * 56, 28, 119, 65, 53, 92, fur)
    for (let i = 0; i < 3; i++) b.ball(s * 55, 115 + i * 28, 118, 43, 12, 19, stripe, 0, 0, -0.238 * s)
    for (let i = 0; i < 4; i++)
      b.ball(s * (49 + i * 10), 312 - i * 39, -80, 37, 16, 123, stripe, 0, -0.3 * s, -0.07)
  }
  b.loft(
    [
      [302, 76, 86, 0, 27],
      [318, 79, 89, 0, 32],
    ],
    0x327b6d,
  )
  b.ball(0, 303, 119, 24, 29, 27, 0xd4ae4e)
  b.bone('head', 'body', 0, 357, 53)
  b.ball(0, 385, 66, 192, 174, 164, c2, 0, 0, 0, 21)
  b.ball(0, 356, 102, 158, 99, 118, fur, 0, 0, 0, 17)
  for (let s of [-1, 1]) {
    b.loft(
      [
        [412, 44, 39, s * 61, 62],
        [455, 31, 27, s * 73, 61],
        [513, 3, 4, s * 94, 49],
      ],
      c,
      { n: 11 },
    )
    b.loft(
      [
        [439, 28, 15, s * 68, 84],
        [458, 19, 13, s * 76, 80],
        [496, 2, 3, s * 89, 62],
      ],
      0xde9378,
      { n: 8 },
    )
    b.ball(s * 41, 393, 139, 40, 35, 25, 0x2e261f, 0, 0.129 * s, 0.16 * s, 14)
    b.ball(s * 41, 393, 144, 34, 30, 23, 0x9e944e, 0, 0.14 * s, 0.166 * s, 14)
    b.ball(s * 41, 393, 152, 16, 27, 9, 0x221e1c)
    b.ball(s * 36, 399, 155, 8, 8, 4, 0xffffff)
    b.ball(s * 18, 355, 159, 49, 36, 27, fur)
    b.line(
      [
        [s * 37, 448, 96, 6],
        [s * 57, 428, 116, 4.8],
        [s * 62, 408, 112, 2],
      ],
      stripe,
      7,
    )
    for (let i = 0; i < 3; i++)
      b.rod([s * 32, 354 + i * 5, 171], [s * (134 - i * 9), 344 + i * 16, 183], 0.78, fur, 4)
  }
  for (let i = -1; i <= 1; i++)
    b.line(
      [
        [i * 19, 462, 99, 6],
        [i * 16, 442, 126, 5],
        [i * 12, 422, 139, 1],
      ],
      stripe,
      8,
      5,
    )
  b.ball(0, 367, 170, 25, 15, 11, 0x7e4840)
  b.bone('tail', 'body', -51, 73, -84)
  b.line(
    [
      [-46, 79, -105, 33],
      [-121, 38, -176, 27],
      [-176, 40, -81, 27],
      [-159, 38, 71, 26],
      [-108, 41, 153, 22],
    ],
    c,
    19,
    10,
  )
  b.line(
    [
      [-108, 41, 153, 22],
      [-88, 41, 173, 21],
      [-70, 41, 177, 9],
    ],
    fur,
    6,
    9,
  )
  const o = b.finish(),
    r = new T.Group()
  const spot = spots[14]
  r.position.set(spot.x, 0, spot.z)
  r.rotation.y = 2.97
  r.add(o)
  const p = blob(0.746, 0.794)
  p.position.y = 0.028
  r.add(p)
  const bones = b.b
  return {
    r,
    update(t, a, love) {
      const dx = a.x - spot.x,
        dz = a.z - spot.z,
        near = Math.hypot(dx, dz) < 3.3
      bones.head.rotation.y = near
        ? clamp(wrap(Math.atan2(dx, dz) - r.rotation.y), -1.03, 1.03)
        : 0.36 * Math.sin(t * 0.927)
      bones.head.rotation.x = near ? -0.308 : 0.042 * Math.sin(t * 1.02)
      bones.head.rotation.z = 0.103 * Math.sin(t * 0.776) + love * 0.152 * Math.sin(t * 6.345)
      bones.body.scale.y = 1 + 0.011 * Math.sin(t * 3.4)
      bones.tail.rotation.x = 0.088 + 0.081 * Math.sin(t * 2.255)
    },
  }
}
function makeRoll() {
  const b = new Rig()
  b.bone('0', null, 0, 0, 0)
  const pale = 0xffcd75,
    black = 0x242323,
    brass = 0xefa632
  b.rod([0, -104, 0], [0, 104, 0], 64, black, 18)
  b.rod([0, -83, 0], [0, 83, 0], 65, brass, 18)
  b.rod([0, 103, 0], [0, 123, 0], 28, black, 16)
  b.box(0, 12, 63, 66, 31, 7, black)
  b.box(0, -49, 63, 59, 11, 6, pale)
  b.box(0, 15, -63, 53, 39, 9, black)
  b.box(87, -2, -55, 115, 136, 5, 0x794732)
  for (let i = 0; i < 6; i++) for (let s of [-1, 1]) b.box(53 + i * 16, s * 52, -55, 6, 11, 7, brass)
  return b.finish().geometry
}
// Warm the small UI pictures during campus construction. Rendering six
// portrait strips on every initial page load forces synchronous GPU reads.
export async function prepareBadges() {
  if (__DEV__ && new URL(location.href).searchParams.get('badges') === 'live') return null
  try {
    await Promise.all(
      [...roles, ...people].map(async (desc) => {
        const im = new Image()
        const uri = cachedBadges[desc.en || desc.id]
        if (!uri) throw Error('crew changed')
        im.src = uri
        await im.decode()
        printPass(desc, im)
      }),
    )
    return cachedBadges
  } catch {
    return null
  }
}
export function populate(scene, renderer, badges = null, ground = null, pending = null) {
  const staff = people.map((desc, i) => ({
    ...desc,
    seed: i,
    f: !!desc.f,
    baseAngle: desc.angle,
    wait: i * 0.43 + 1.1,
    step: 1,
    gait: 0,
    speed: 0,
    y: desc.y || 0,
    turn: 0,
    chat: 0,
    index: i,
  }))
  // Each occupied chair reuses a body from the roaming crew. Always
  // finish those meshes before preparing a seated variant.
  const cast = [...roles, ...staff].map(actorBase)
  for (const actor of cast) {
    const parts = dressActor(actor)
    const fit = () => {
      const part = parts.next()
      if (!part.done) {
        fit.layer = part.value
        return null
      }
      detailLevels(actor)
      return actor.group
    }
    if (pending) pending.push(fit)
    else
      while (!fit()) {
        /* Compile every detail tier before the first walk. */
      }
  }
  const portraits = badges ? cast.map((a) => badges[a.desc.en || a.desc.id]) : portraitSheet(renderer, cast)
  const root = new T.Group()
  root.name = '剧组成员'
  scene.add(root)
  for (const a of cast) {
    root.add(a.group)
    a.group.visible = false
  }
  const player = cast.slice(0, roles.length)
  const faces = portraits.splice(roles.length)
  // A first sRGB render after fitting can wash out skin on some OpenGL paths.
  // Prime one portrait lazily as the wardrobe opens. Skip readback so cancel
  // leaves both the cached portraits and the printed passes untouched.
  let portraitReady = !badges
  function preparePortrait() {
    if (!portraitReady) refreshBadges(true)
  }
  // Committed outfits repaint all six badges together in the original pose.
  function refreshBadges(warm = false) {
    const batch = warm ? player.slice(0, 1) : player
    const before = batch.map(({ group: g }) => ({
      g,
      parent: g.parent,
      visible: g.visible,
      p: g.position.clone(),
      q: g.quaternion.clone(),
      s: g.scale.clone(),
    }))
    try {
      for (const { g } of before) g.visible = true
      const updated = portraitSheet(renderer, batch, warm)
      if (!warm) portraits.splice(0, player.length, ...updated)
      portraitReady = true
    } finally {
      for (const { g, parent, visible, p, q, s } of before) {
        if (parent) parent.add(g)
        g.visible = visible
        g.position.copy(p)
        g.quaternion.copy(q)
        g.scale.copy(s)
      }
    }
  }
  for (let [i, p] of staff.entries()) p.actor = cast[roles.length + i]
  const cat = kitten()
  root.add(cat.r)
  const co = occupants(scene, staff, root, player, pending)
  const prepareHair = gateHair(scene, [...cast, ...co.seated.map((r) => r.actor)])
  // Render a separate contact sheet for the desk workers in their own
  // clothes, using the same neutral pose as the field team badges.
  if (badges && co.seated.every((o) => badges[o.id])) {
    for (const o of co.seated) o.face = badges[o.id]
  } else {
    const desks = co.seated.map((o) => {
      const { group, mesh, look } = o.actor
      const skeleton = mesh.skeleton
      const before = skeleton.bones.map((b) => [b.position.clone(), b.quaternion.clone(), b.scale.clone()])
      const head = skeleton.bones.find((b) => b.name === 'head')
      const size = head.scale.clone()
      skeleton.pose()
      head.scale.copy(size)
      return {
        group,
        look,
        desc: o,
        pose: () => {},
        restore() {
          before.forEach(([p, q, s], i) => {
            const b = skeleton.bones[i]
            b.position.copy(p)
            b.quaternion.copy(q)
            b.scale.copy(s)
          })
          group.position.set(o.x, o.y + 0.006, o.z)
          group.rotation.y = o.yaw
          root.add(group)
        },
      }
    })
    const deskFaces = portraitSheet(renderer, desks)
    desks.forEach((d, i) => {
      d.restore()
      co.seated[i].face = deskFaces[i]
    })
  }
  const geo = makeRoll(),
    mat = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.447,
      metalness: 0.161,
      envMapIntensity: 0.433,
    })
  const tokens = reels.map((r, i) => {
    const m = new T.Mesh(geo, mat)
    m.scale.setScalar(1.77)
    m.position.set(r.x, (r.y || 0) + 0.971, r.z)
    m.receiveShadow = true
    root.add(m)
    return m
  })
  function simulate(t, dt, a, chatId, freeze = false) {
    const ease = 1 - Math.exp(-dt * 5)
    for (let p of staff) {
      if (p.follow || p.returning) continue
      const d = dist(p, a),
        talking = p.id === chatId
      const approach = d < 3.524 && Math.abs(p.y - a.y) < 1.12
      let target = p.baseAngle,
        speed = 0
      if (approach || talking) target = Math.atan2(a.x - p.x, a.z - p.z)
      else if (!freeze && p.path) {
        p.wait -= dt
        if (p.wait <= 0) {
          const to = p.path[p.step],
            dx = to[0] - p.x,
            dz = to[1] - p.z,
            l = Math.hypot(dx, dz)
          const d = Math.min(1.047 * dt, l)
          if (l > 0.012) {
            target = Math.atan2(dx, dz)
            p.x += (dx / l) * d
            p.z += (dz / l) * d
            p.gait += d * radiansPerMetre(1.047)
            speed = 1.375
          } else {
            p.step = (p.step + 1) % p.path.length
            p.wait = 1.23 + p.step * 0.785
          }
        }
      }
      const delta = wrap(target - p.angle)
      p.angle += delta * ease * 0.816
      p.turn = clamp(delta, -0.739, 0.739)
      p.chat = lerp(p.chat, +talking, ease)
      p.attention = lerp(p.attention || 0, +(approach || talking), ease)
      p.speed = lerp(p.speed, speed, ease)
      if (approach && p.distant) p.waveAt = t
      p.distant = !approach
    }
  }
  function display(t, camera, a, p, chatId, catLove, meeting, guest, closeup, walker) {
    for (const o of staff) {
      if (closeup) {
        o.actor.group.visible = false
        continue
      }
      if (meeting || o === guest || o === walker) continue
      const { actor } = o
      const d = dist(camera.position, o)
      actor.group.visible =
        d < 43 && Math.abs(camera.position.y - o.y) < 12.56 && (d > 0.458 || camera.position.y > o.y + 2.34)
      if (!actor.group.visible) continue
      actor.group.position.set(o.x, o.y + 0.016, o.z)
      actor.group.rotation.y = o.angle
      const greet = clamp((t - (o.waveAt ?? -5)) / 1.36, 0, 1)
      actor.pose(t, o.gait, o.speed, o.turn, o.chat, {
        clearance: 0.016,
        ground,
        portrait: o.portraitAim,
        pitch:
          (o.attention || 0) *
          clamp(Math.atan2(o.y + actor.eyes - (a.y + 1.608), Math.max(0.7, dist(o, a))), -0.235, 0.235),
        focus: o.attention || 0,
        cue: mouthCue(o, t, chatId === o.id),
        wave: o.poseWave ?? (chatId ? 0 : Math.pow(Math.sin(greet * PI), 0.87)),
      })
    }
    co.render(t, camera, a, chatId, closeup)
    if (closeup) {
      cat.r.visible = false
      return
    }
    cat.r.visible = dist(camera.position, cat.r.position) < 28
    if (cat.r.visible) cat.update(t, a, catLove)
    for (let i = 0; i < tokens.length; i++) {
      const r = tokens[i]
      r.visible = !p.reels.includes(i) && dist(camera.position, reels[i]) < 27
      if (!r.visible) continue
      r.rotation.set(-0.031, 0.628 + t * 0.96 + 0.21 * i, 0.116)
      r.position.y = (reels[i].y || 0) + 0.91 + 0.058 * Math.sin(t * 2 + i)
    }
  }
  return {
    staff,
    seated: co.seated,
    portraits,
    faces,
    root,
    player,
    prepareHair,
    cat,
    tokens,
    simulate,
    display,
    preparePortrait,
    refreshBadges,
  }
}
