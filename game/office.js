// Colleagues at the desks. Workstation builders leave the actual chair poses,
// so occupants follow their furniture even when the room is rearranged.
import { T, V, clamp, dist, wrap, lerp } from './kit.js'
import { followThrough } from './follow-through.js'
import { expression, mouthCue } from './expression.js'
import { mousePass } from './attention.js'
import { keyboardHands, padProbes } from './hands.js'
import { deskProfiles, setFace } from './complexion.js'
import { shareLevels, detailLevels } from './detail-level.js'
import { createActor } from './actors.js'
import { editorLook } from './data.js'
import { deskStyle, hiddenPart, noGlasses } from './desk-style.js'
import { sculptDesk, liveCheeks } from './likeness.js'
import { plantSoles } from './seating.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

// The first two numbers pick the nearest available chair in that room.
// Conversations are fictional hints for the player, not quotes.
const fullNames = [
  '程昕',
  '沈南',
  '秦云',
  '许言',
  '麦嘉宁',
  '方川',
  '杨一粒',
  '顾佑',
  '余莉枝',
  '时雨',
  '汪知夏',
  '伍明',
  '齐远',
]
const desks = [
  [
    -27,
    0,
    0.6,
    6,
    0x737164,
    '小程',
    '策划',
    '我在找片子的第一镜。你觉得从门外拍，还是从楼梯往下拍？两张都试试，放到剪辑台上一比就知道了。',
    '打开相机',
    'photo',
  ],
  [
    -30,
    0,
    -5,
    1,
    0x41444c,
    '南哥',
    '分镜',
    '如果先看到这块木地板，你猜得到楼上有两条滑梯吗？顺着木楼梯上去，从高处看一眼。',
    '去找滑梯',
    'slide',
  ],
  [
    -28,
    0,
    -11,
    10,
    0x835e51,
    '云云',
    '编导',
    '拍剪辑室的时候，门边那块竖玻璃就能当画框。等一个人走进来，画面就活了。',
    '借一支镜头',
    'lens',
  ],
  [
    -30,
    4.5,
    -21,
    7,
    0xa0836c,
    '许言',
    '后期',
    '视频里这几间会议室像是浮在半空。站在对面把栏杆放进近景，就很容易拍出高度。',
    '看参考机位',
    'shots',
  ],
  [
    -28,
    4.5,
    0.6,
    3,
    0x454e45,
    '阿麦',
    '场记',
    '有卷胶片落在这层楼了。往发光的木台阶那边找找，别忘了看墙边。',
    '查看胶卷',
    'rolls',
  ],
  [
    -14,
    4.5,
    -9,
    5,
    0x625757,
    '方川',
    '导演助理',
    '赶片的时候，我们会先把最想拍的三张画出来。你手上有通告吗？一起看看。',
    '看我的通告',
    'project',
  ],
  [
    -19,
    4.5,
    19,
    9,
    0x447068,
    '粒粒',
    '美术',
    '同一块玻璃，白天透过去看的是树，晚上就映着办公室的灯。你也可以试试黄昏。',
    '切换时段',
    'day',
  ],
  [
    26,
    4.5,
    -13,
    2,
    0x503f34,
    '小佑',
    '产品摄影',
    '镜头靠近样衣看看，再往后退几步。焦距越长，越方便把画面里的杂物排出去。',
    '挑镜头',
    'lens',
  ],
  [
    27,
    4.5,
    -5,
    4,
    0x625344,
    '莉枝',
    '视觉设计',
    '我在试这季工作服的配色。你也选一件？换了身份，其他岗位的颜色也会保留。',
    '看看面料',
    'board',
  ],
  [
    23,
    4.5,
    0.6,
    11,
    0x3b465c,
    '时雨',
    '平面设计',
    '站上白色过道，朝天窗拍，树冠和桌面刚好一明一暗。我特别喜欢这个角度。',
    '试试广角',
    'wide',
  ],
  [
    14,
    4.5,
    -7,
    0,
    0xaa7054,
    '知夏',
    '陈列',
    '坐在树下的长凳上，抬头能看到整道屋脊。站在侧面拍，黄色地面就是一条引导线。',
    '看看地图',
    'map',
  ],
  [
    11,
    0,
    -6,
    8,
    0x293f54,
    '小伍',
    '调色',
    '傍晚在红色连廊取景，已经有很暖的颜色了。剪的时候，记得和原色对照。',
    '开剪辑台',
    'edit',
  ],
  [
    27,
    0,
    -12,
    12,
    editorLook.coat,
    '齐远',
    '剪辑',
    '想补一个剪辑室的花絮？从双屏摇过来，试试抓到我刚发现镜头的那一眼。',
    '试试抓拍',
    'desk',
  ],
]
// Leave the camera, apron, radio and field straps off a seated body.
// The editor wears the last costume in the bake table.
export const deskWardrobes = desks.map((d) => (d[3] === 12 ? 18 : d[3] + 6))

// Filter each LOD separately; the base remains read-only for the standing rig.
function deskIndex(mesh, source, person) {
  const g = mesh.geometry,
    src = source.geometry.index.array
  const removed = g.attributes.textile
  const ranges = source.userData.ranges || [src.length]
  const index = new src.constructor(src.length)
  let read = 0,
    write = 0
  const draw = []
  for (const count of ranges) {
    const last = read + count
    const start = write
    for (; read < last; read += 3) {
      const v = src[read]
      if (hiddenPart(person, Math.round(8 * removed.getW(v)), v, source.userData.styleParts)) continue
      index[write++] = src[read]
      index[write++] = src[read + 1]
      index[write++] = src[read + 2]
    }
    draw.push(write - start)
  }
  g.setIndex(new T.BufferAttribute(index.slice(0, write), 1))
  if (draw.length === 3) {
    mesh.userData.ranges = draw
    shareLevels(mesh, mesh)
  }
}
function sharedModel(actor, tint, index) {
  const mesh = clone(actor.mesh)
  if (noGlasses(index)) mesh.getObjectByName('Spectacles')?.removeFromParent()
  const base = actor.mesh.geometry,
    g = new T.BufferGeometry()
  for (const [k, a] of Object.entries(base.attributes))
    g.setAttribute(k, ['color', 'follicle', 'position', 'normal'].includes(k) ? a.clone() : a)
  sculptDesk(g.attributes.position, g.attributes.normal, index, actor.look.f)
  if (actor.gripLight) g.setAttribute('occlusion', actor.gripLight.rest)
  mesh.userData.skinProfile = deskProfiles[index]
  setFace(deskProfiles[index], mesh.userData.faceRange, g.attributes.follicle.array)
  const seed = 3.37 + index * 14.742
  const [first, last] = mesh.userData.faceRange
  const brightness = 0.969 + 0.111 * Math.sin(seed)
  const fibre = 0.94 + 0.292 * Math.cos(seed * 0.71)
  const head = mesh.skeleton.bones.find((b) => b.name === 'head')
  head.scale.set(1 + 0.038 * Math.cos(seed), 1 + 0.042 * Math.sin(seed * 1.648), 1 + 0.014 * Math.sin(seed))
  if (actor.look.editingJacket) {
    head.scale.set(1.113, 1.048, 1.08)
    mesh.setCheeks = liveCheeks(g, actor.look)
  }
  const textile = g.attributes.textile
  const a = g.attributes.color,
    c = new T.Color(actor.desc.coat),
    d = new T.Color(tint)
  for (let i = 0; i < a.count; i++) {
    const layer = Math.round(textile.getW(i) * 8)
    if (layer === 6 || layer === 2) {
      a.setXYZ(i, a.getX(i) * fibre, a.getY(i) * fibre, a.getZ(i) * fibre)
      continue
    }
    if (layer === 1 && i >= first && i < last) {
      a.setXYZ(
        i,
        a.getX(i) * brightness,
        a.getY(i) * brightness * (1 + 0.033 * Math.cos(seed)),
        a.getZ(i) * brightness,
      )
      continue
    }
    const r = a.getX(i) / c.r,
      g = a.getY(i) / c.g,
      b = a.getZ(i) / c.b
    if (r > 0.36 && r < 1.43 && Math.abs(r - g) + Math.abs(g - b) < 0.003)
      a.setXYZ(i, d.r * r, d.g * r, d.b * r)
  }
  mesh.geometry = g
  deskStyle(g, index, actor.mesh.userData.styleParts)
  delete mesh.userData.packedCounts
  deskIndex(mesh, actor.mesh, index)
  mesh.boundingSphere = new T.Sphere(V(0, 0.87, 0.15), 0.974)
  return mesh
}
export function occupants(scene, staff, root, player, pending = null) {
  const chairs = []
  const editor = createActor(editorLook)
  detailLevels(editor)
  const wardrobe = [...player, ...staff.map((person) => person.actor), editor]
  scene.traverse((o) => chairs.push(...(o.userData.workSeats || [])))
  const seated = []
  for (let i = 0; i < desks.length; i++) {
    const [x, y, z, avatar, coat, name, job, hi, skill, action] = desks[i]
    const valid = chairs
      .filter((c) => Math.abs(c.y - y) < 0.3)
      .sort((a, b) => dist(a, { x, z }) - dist(b, { x, z }))
    const chair = valid[0]
    if (!chair || dist(chair, { x, z }) > 3.95) continue
    chairs.splice(chairs.indexOf(chair), 1)
    const src = wardrobe[deskWardrobes[i]]
    const group = new T.Group()
    group.name = '工位 · ' + job
    group.position.set(chair.x, chair.y + 0.006, chair.z)
    group.rotation.y = chair.yaw
    root.add(group)
    const tall = src.look.tall
    // Pelvis rests on a 48 cm seat. Thighs and shins meet at a right angle.
    const seat = 0.552 / tall
    const eyes = 0.552 + 0.719 * tall
    const info = {
      ...chair,
      id: 'worker' + i,
      desk: true,
      icon: 'talk',
      action: 'workChat',
      index: avatar,
      byline: fullNames[i],
      angle: chair.yaw,
      name,
      job,
      hi,
      skill,
      tool: action,
      actor: {
        group,
        eyes,
        look: src.look,
      },
      attention: 0,
      turn: 0,
      time: -1,
    }
    const fit = () => {
      const mesh = sharedModel(src, coat, i)
      const bones = Object.fromEntries(mesh.skeleton.bones.map((b) => [b.name, b]))
      group.add(mesh)
      info.actor.mesh = mesh
      info.actor.focus = () => bones.head.localToWorld(V(0, 0.057, 0.119))
      const b = bones
      b.root.position.set(0, seat, -0.014)
      b.root.rotation.set(0.039, 0, 0)
      plantSoles(b, tall, -0.006)
      const settle = followThrough(b, i + 17)
      if (chair.keys.editing) info.padProbes = (out) => padProbes(b, out)
      const fixation = V()
      const loop = chair.keys.editing ? {} : null
      info.pose = (t, looking, dt, player) => {
        const phase = t + 1.937 * i,
          breath = 0.009 * Math.sin(phase * 2.13)
        const take = info.take
        const camera = !!take && take.stage !== 'work' && !looking
        const f = camera ? take.turn : 0
        const eyes = camera ? take.gaze : 0
        const arm = camera ? take.fingers : 0
        const shoulders = camera ? take.shoulder : 0
        const talk = looking ? 1 : 0
        const dx = player.x - info.x,
          dz = player.z - info.z
        const a = wrap(Math.atan2(dx, dz) - info.yaw)
        const lock = camera ? clamp(a, -1.843, 1.843) : 0
        const handMove = loop ? take?.mouse || mousePass((t * 24) % 144, loop) : null
        const screen = chair.keys.editing
          ? -0.031 + 0.19 * Math.sin(phase * 0.827) + 0.11 * Math.sin(phase * 1.878)
          : Math.sin(phase * 0.717) * 0.079
        const target = looking ? clamp(a, -1.477, 1.477) : screen
        info.turn = lerp(info.turn, target, 1 - Math.exp(-dt * 5.5))
        info.attention = lerp(info.attention, talk, 1 - Math.exp(-dt * 8.1))
        const focus = info.attention
        const engage = Math.max(f, focus)
        const hands = Math.max(arm, focus)
        const cycle = phase * 1.37
        const typing =
          (chair.keys.paper ? 0 : 1) * (1 - hands) * clamp((Math.sin(cycle) + 0.096) * 3.45, 0, 1)
        const thinking = (1 - hands) * (1 - typing) * (0.5 + 0.5 * Math.sin(phase * 1.73))
        const rest = chair.keys.editing ? 0.059 : 0.104
        const weight = lerp(rest + breath - 0.027 * thinking, 0.009, Math.max(focus, shoulders))
        const neck = lerp(info.turn * 0.72, lock * 0.708, f)
        const chest = lerp(info.turn * 0.285, lock * 0.292, shoulders)
        const grin = camera ? take.grin || 0 : 0
        const slant = 0.025 * Math.sin(phase * 0.872) + (camera ? take.answer * 0.035 : 0) - grin * 0.116
        b.spine.rotation.set(weight, chest, -0.017 * Math.sin(phase * 1.1))
        const nod =
          clamp(Math.atan2(info.y + info.actor.eyes - player.y, Math.hypot(dx, dz)), -0.566, 0.521) - 0.053
        const downward = -0.017 + 0.082 * Math.sin(phase * 0.753) + 0.081 * typing
        b.head.rotation.set(
          lerp(lerp(downward, -0.158 + 0.021 * Math.sin(t * 5), focus), nod, f),
          neck,
          slant,
        )
        const track = lerp(info.turn * 0.13, clamp((lock - neck - chest) * 2.41, -1, 1), eyes)
        expression(b, t, phase, focus, 0, track, {
          cue: mouthCue(info, t, looking),
          focus: engage,
          grin: grin * 1.09,
          clearEyes: camera ? take.clearEyes : 0,
        })
        mesh.setCheeks?.(grin)
        if (camera) {
          const brow = take.answer * 0.0032
          b.brow1.position.y += brow
          b['brow-1'].position.y += brow * 0.677
          // Resolve the lens in head space. A moving camera keeps the
          // fixation point after the shoulders have caught up with the eyes.
          b.head.worldToLocal(fixation.copy(player))
          fixation.y -= 0.057
          fixation.z -= 0.116
          fixation.normalize()
          const travel = (v) => clamp(v * 0.0111, -0.00241, 0.00241)
          b.iris.position.x = lerp(b.iris.position.x, travel(fixation.x), eyes * 0.946)
          b.iris.position.y = lerp(b.iris.position.y, 0.057 + travel(fixation.y), eyes * 0.862)
          b.jaw.rotation.x += 0.025 * grin * grin + 0.024 * take.answer
          const skew = 0.00182 * grin
          b.corner1.position.y += skew
          b.bottom1.position.y += skew
          b.squint.position.y += grin * 0.00066
          b.lid.position.y += 0.00086 * take.answer
        }
        keyboardHands(b, tall, chair.keys, phase, typing, thinking, hands, take?.press || 0, handMove)
        settle?.(t, 0, 0, 0, 0, 1)
      }
      info.pose(0, false, 0, info)
      return group
    }
    if (pending && !chair.keys.editing) {
      group.visible = false
      pending.push(fit)
    } else fit()
    seated.push(info)
  }
  function render(t, camera, player, chatId, closeup) {
    for (const o of seated) {
      if (closeup && o !== closeup) {
        o.actor.group.visible = false
        continue
      }
      const d = dist(camera.position, o),
        height = camera.position.y - o.y
      o.actor.group.visible = d < 27 && height > -1.84 && height < 7.94 && (d > 0.44 || height > 1.74)
      if (!o.actor.group.visible) continue
      if (d > 13 && t - o.time < 0.164) continue
      const speaking = chatId === o.id
      o.pose(
        t,
        speaking,
        clamp(t - o.time, 0, 0.14),
        speaking || (o.take?.stage && o.take.stage !== 'work') ? camera.position : player,
      )
      o.time = t
    }
  }
  return { seated, render }
}
